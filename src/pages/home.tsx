import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { AdminGeneral } from "@/components/admin-general";
import { lireConfiguration, suivreConfiguration, depotsPour, statutsPour, tauxGlobalPour, type ConfigurationGlobale } from "@/lib/global-config";
import { BadgeDollarSign, ChevronLeft, ChevronRight, Pencil, Save, Settings2, Trash2, TriangleAlert, Plus, X, Receipt, Printer, CircleCheck, Undo2, Cloud, CloudOff, LoaderCircle, Upload, Copy, CalendarCheck, Layers, ClipboardCopy, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { adresseDepot, distanceKm, lienGoogleMaps } from "@/lib/itineraire";
import {
  CHARTE_AGENT_DEFAUT, DEPOTS, ferie, SEUIL_KM_ANNUEL, STATUTS, TAUX_2026, TAUX_DEFAUT, type Depot, type Taux,
} from "@/data/reference";

/* ---------- Types & stockage ---------- */
interface Entry {
  depot: string; statut: string;
  trajetsPA: number; trajetsDom: number; kmAutre: number;
  /** Km de l'aller (départ → dépôt) et du retour (dépôt → retour), remplis par le calcul ou à la main. */
  kmAller: number; kmRetour: number;
  dejeuner: boolean; diner: boolean; souper: boolean; fauxFrais: boolean;
  location: number; essence: number; hotel: number;
  hebParente: number; ffParente: number; autres: number;
  remarques: string;
  /** Identifiant de série : journées créées par « Copier sur d'autres dates ». */
  serie?: string;
  /** Trajet : point de départ et de retour (bureau chef ou domicile). */
  depart?: Origine; retour?: Origine; retourManuel?: boolean; kmManuel?: boolean;
  /** Ancien mode (v4) : conservé pour lire les journées déjà saisies. */
  kmSource?: "charte" | "calcule"; kmCalcule?: number;
}
type Origine = "chef" | "domicile";
const ORIGINE_LABEL: Record<Origine, string> = { chef: "Bureau chef", domicile: "Domicile" };
interface PeriodeTaux { debut: string; taux: Taux }
interface Settings { nom: string; region: "Montréal" | "Québec"; tauxPeriodes: PeriodeTaux[]; charte: Record<string, number>; domicile: string; bureauChef: string }
/** Compte de dépenses : regroupe des journées ; « paye » colore les journées en vert. */
interface Compte { id: string; nom: string; dates: string[]; statut: "attente" | "paye"; creeLe: string; payeLe: string }
interface Payload { version: 3; entries: Record<string, Entry>; settings: Settings; comptes: Compte[] }

const APP_ID = "3921dfd1-04cf-470e-87ef-9dd99ef4b49a";
const KEY = `aether:${APP_ID}:records`;
const MIGRE_KEY = `cpc:migre-nuage`;
/** Petit résumé lu par la page d'accueil (index.html). */
const RESUME_KEY = "cpc:resume";
const DEFAULT_SETTINGS: Settings = { nom: "", region: "Montréal", tauxPeriodes: [{ debut: "2000-01-01", taux: TAUX_2026 }, { debut: "2027-01-01", taux: TAUX_DEFAUT }], charte: CHARTE_AGENT_DEFAUT, domicile: "", bureauChef: "" };
const EMPTY_ENTRY: Entry = {
  depot: "", statut: "", trajetsPA: 0, trajetsDom: 0, kmAutre: 0, kmAller: 0, kmRetour: 0, dejeuner: false, diner: false, souper: false, fauxFrais: false,
  location: 0, essence: 0, hotel: 0, hebParente: 0, ffParente: 0, autres: 0, remarques: "",
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
/** Km d'un trajet : toujours arrondi au km entier supérieur (23,1 → 24). */
const kmEntier = (v: unknown) => { const n = num(v); return n > 0 ? Math.ceil(Math.round(n * 1000) / 1000) : 0 };
const kmTexte = (v: string) => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) && n > 0 ? String(kmEntier(n)) : v };
function normEntry(v: unknown): Entry | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  return {
    depot: typeof o.depot === "string" ? o.depot : "", statut: typeof o.statut === "string" ? o.statut : "",
    trajetsPA: num(o.trajetsPA), trajetsDom: num(o.trajetsDom), kmAutre: kmEntier(o.kmAutre), kmAller: kmEntier(o.kmAller), kmRetour: kmEntier(o.kmRetour),
    dejeuner: o.dejeuner === true, diner: o.diner === true, souper: o.souper === true, fauxFrais: o.fauxFrais === true,
    location: num(o.location), essence: num(o.essence), hotel: num(o.hotel),
    hebParente: num(o.hebParente), ffParente: num(o.ffParente), autres: num(o.autres),
    remarques: typeof o.remarques === "string" ? o.remarques : "",
    ...(typeof o.serie === "string" && o.serie ? { serie: o.serie } : {}),
    ...(o.depart === "chef" || o.depart === "domicile" ? { depart: o.depart } : {}),
    ...(o.retour === "chef" || o.retour === "domicile" ? { retour: o.retour } : {}),
    ...(o.retourManuel === true ? { retourManuel: true } : {}),
    ...(o.kmManuel === true ? { kmManuel: true } : {}),
    ...(o.kmSource === "calcule" ? { kmSource: "calcule" as const, kmCalcule: kmEntier(o.kmCalcule) } : {}),
  };
}
function lireTaux(v: unknown): Taux {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>; const t = { ...TAUX_DEFAUT };
  for (const k of Object.keys(t) as (keyof Taux)[]) if (typeof o[k] === "number" && Number.isFinite(o[k])) t[k] = o[k] as number;
  return t;
}
/** v2 : périodes de taux datées. v1 (un seul jeu de taux) devient une période unique. */
function lirePeriodes(s: Record<string, unknown>): PeriodeTaux[] {
  if (Array.isArray(s.tauxPeriodes)) {
    const l = (s.tauxPeriodes as unknown[]).flatMap((p) => {
      const o = p as Record<string, unknown>;
      return o && typeof o.debut === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.debut) ? [{ debut: o.debut, taux: lireTaux(o.taux) }] : [];
    });
    // Ancienne valeur par défaut (taux 2027 appliqués dès 2026) : remplacée par 2026-et-avant + 2027
    if (l.length === 1 && l[0].debut === "2026-01-01" && JSON.stringify(l[0].taux) === JSON.stringify(TAUX_DEFAUT)) return DEFAULT_SETTINGS.tauxPeriodes;
    if (l.length) return l.sort((a, b) => a.debut.localeCompare(b.debut));
  }
  if (s.taux) return [{ debut: "2000-01-01", taux: TAUX_2026 }, { debut: "2027-01-01", taux: lireTaux(s.taux) }];
  return DEFAULT_SETTINGS.tauxPeriodes;
}
function tauxPour(date: string, _s: Settings): Taux {
  void _s;
  return tauxGlobalPour(date);
}
function parsePayload(raw: string): Payload | null {
  try {
    const p = JSON.parse(raw) as Record<string, unknown>;
    if (!p || typeof p !== "object" || typeof p.entries !== "object" || p.entries === null) return null;
    const entries: Record<string, Entry> = {};
    for (const [k, v] of Object.entries(p.entries as Record<string, unknown>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
      const e = normEntry(v); if (e) entries[k] = e;
    }
    const s = (p.settings ?? {}) as Partial<Settings> & Record<string, unknown>;
    const settings: Settings = {
      nom: typeof s.nom === "string" ? s.nom : DEFAULT_SETTINGS.nom,
      region: s.region === "Québec" ? "Québec" : "Montréal",
      tauxPeriodes: lirePeriodes(s),
      charte: s.charte && typeof s.charte === "object" ? s.charte : { ...CHARTE_AGENT_DEFAUT },
      domicile: typeof s.domicile === "string" ? s.domicile : "",
      bureauChef: typeof s.bureauChef === "string" ? s.bureauChef : "",
    };
    const comptes: Compte[] = Array.isArray(p.comptes) ? (p.comptes as unknown[]).flatMap((c) => {
      const o = c as Record<string, unknown>;
      if (!o || typeof o.id !== "string" || !Array.isArray(o.dates)) return [];
      const dates = (o.dates as unknown[]).filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
      return [{ id: o.id, nom: typeof o.nom === "string" ? o.nom : "Compte", dates, statut: o.statut === "paye" ? "paye" as const : "attente" as const,
        creeLe: typeof o.creeLe === "string" ? o.creeLe : "", payeLe: typeof o.payeLe === "string" ? o.payeLe : "" }];
    }) : [];
    return { version: 3, entries, settings, comptes };
  } catch { return null }
}
type LoadState = "ok" | "unavailable" | "invalid";
function readStore(): { payload: Payload; state: LoadState } {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === null) return { payload: { version: 3, entries: {}, settings: DEFAULT_SETTINGS, comptes: [] }, state: "ok" };
    const p = parsePayload(raw);
    return p ? { payload: p, state: "ok" } : { payload: { version: 3, entries: {}, settings: DEFAULT_SETTINGS, comptes: [] }, state: "invalid" };
  } catch {
    return { payload: { version: 3, entries: {}, settings: DEFAULT_SETTINGS, comptes: [] }, state: "unavailable" };
  }
}

const VIDE: Payload = { version: 3, entries: {}, settings: DEFAULT_SETTINGS, comptes: [] };

/* ---------- Calculs ---------- */
const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const JOURS_COURTS = ["D", "L", "M", "M", "J", "V", "S"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromIso = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const money = (n: number) => n.toLocaleString("fr-CA", { style: "currency", currency: "CAD" });
const kmFmt = (n: number) => `${n.toLocaleString("fr-CA", { maximumFractionDigits: 1 })} km`;
const longDate = (d: Date) => d.toLocaleDateString("fr-CA", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
let depotByCode = new Map(DEPOTS.map((d) => [d.code, d]));
let depotsSorted = [...DEPOTS].sort((a, b) => a.code.localeCompare(b.code, "fr", { numeric: true }));
function actualiserDepots(date: string) {
  const l = depotsPour(date);
  depotByCode = new Map(l.map(d => [d.code, d]));
  depotsSorted = [...l].sort((a,b) => a.code.localeCompare(b.code, 'fr', {numeric:true}));
}

interface Calc { km: number; montantKm: number; subsistance: number; longue: number; total: number }
const ZERO: Calc = { km: 0, montantKm: 0, subsistance: 0, longue: 0, total: 0 };
function chartKm(d: Depot | undefined, region: Settings["region"]) { return d ? num(region === "Montréal" ? d.kmMtl : d.kmQc) : 0 }
function kmCharte(e: Entry, s: Settings, date: string) { return kmEntier(chartKm(depotsPour(date).find(d => d.code === e.depot), s.region)) * e.trajetsPA + kmEntier(s.charte[e.depot]) * e.trajetsDom }
/** Km du trajet : aller + retour ; les anciennes journées gardent leurs trajets de la charte. */
const trajetSaisi = (e: Pick<Entry, "kmAller" | "kmRetour">) => e.kmAller > 0 || e.kmRetour > 0;
function kmTrajet(e: Entry, s: Settings, date: string) { return trajetSaisi(e) ? kmEntier(e.kmAller) + kmEntier(e.kmRetour) : e.kmSource === "calcule" ? kmEntier(e.kmCalcule) : kmCharte(e, s, date) }
function calc(e: Entry | undefined, s: Settings, date: string): Calc {
  if (!e) return ZERO;
  const t = tauxPour(date, s);
  const km = kmTrajet(e, s, date) + kmEntier(e.kmAutre);
  const montantKm = km * t.km;
  const subsistance = (e.dejeuner ? t.dejeuner : 0) + (e.diner ? t.diner : 0) + (e.souper ? t.souper : 0) + (e.fauxFrais ? t.fauxFrais : 0);
  const longue = e.location + e.essence + e.hotel + e.hebParente * t.hebergementParente + e.ffParente * t.fauxFraisParente + e.autres;
  return { km, montantKm, subsistance, longue, total: montantKm + subsistance + longue };
}
function add(a: Calc, b: Calc): Calc { return { km: a.km + b.km, montantKm: a.montantKm + b.montantKm, subsistance: a.subsistance + b.subsistance, longue: a.longue + b.longue, total: a.total + b.total } }

/* ---------- Brouillon du formulaire ---------- */
const NUM_FIELDS = ["trajetsPA", "trajetsDom", "kmAutre", "kmAller", "kmRetour", "location", "essence", "hotel", "hebParente", "ffParente", "autres"] as const;
type NumField = (typeof NUM_FIELDS)[number];
const KM_FIELDS = new Set<NumField>(["kmAller", "kmRetour", "kmAutre"]);
type Draft = Omit<Entry, NumField> & Record<NumField, string>;
function toDraft(e: Entry | undefined): Draft {
  const x = e ?? EMPTY_ENTRY; const d = { ...x } as unknown as Draft;
  for (const f of NUM_FIELDS) d[f] = x[f] ? String(KM_FIELDS.has(f) ? kmEntier(x[f]) : x[f]) : "";
  return d;
}
function fromDraft(d: Draft): Entry {
  const e = { ...d } as unknown as Entry;
  for (const f of NUM_FIELDS) { const v = parseFloat(String(d[f]).replace(",", ".")); e[f] = Number.isFinite(v) && v >= 0 ? v : 0 }
  // Chaque trajet (aller, retour) est arrondi au km entier supérieur.
  e.kmAller = kmEntier(e.kmAller); e.kmRetour = kmEntier(e.kmRetour); e.kmAutre = kmEntier(e.kmAutre);
  return e;
}
const sansSerie = (e: Entry): Entry => { const { serie: _s, ...r } = e; void _s; return r };
const isEmpty = (e: Entry) => JSON.stringify(sansSerie(e)) === JSON.stringify(EMPTY_ENTRY);

/* ---------- Composants ---------- */
function NumField({ id, label, value, onChange, suffix, step = "1", entier = false }: { id: string; label: string; value: string; onChange: (v: string) => void; suffix?: string; step?: string; entier?: boolean }) {
  return (
    <div className="grid gap-1">
      <Label htmlFor={id} className="text-xs font-medium">{label}</Label>
      <div className="relative">
        <Input id={id} type="number" inputMode={entier ? "numeric" : "decimal"} min={0} step={entier ? "1" : step} value={value} onChange={(ev) => onChange(ev.target.value)}
          onBlur={entier ? () => { const r = kmTexte(value); if (r !== value) onChange(r) } : undefined} className={cn("h-9 tabular-nums", suffix && "pr-10")} />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground" aria-hidden="true">{suffix}</span>}
      </div>
    </div>
  );
}

function Chip({ pressed, onClick, children, sub }: { pressed: boolean; onClick: () => void; children: React.ReactNode; sub: string }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick}
      className={cn("flex flex-col items-start rounded-xl border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        pressed ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted")}>
      <span className="font-medium">{pressed ? "✓ " : ""}{children}</span>
      <span className={cn("text-xs tabular-nums", pressed ? "text-primary-foreground" : "text-muted-foreground")}>{sub}</span>
    </button>
  );
}


/* ---------- Trajet : bureau chef ou domicile, distances OpenStreetMap ---------- */
type Distances = { chef: number | null; domicile: number | null };
function TrajetBloc({ draft, settings, depot, patch, preselect, onParametres }: {
  draft: Draft; settings: Settings; depot: Depot | undefined;
  patch: (p: Partial<Draft>) => void; preselect: (p: Partial<Draft>) => void; onParametres: () => void;
}) {
  const dest = depot ? adresseDepot(depot) : "";
  const origines: Record<Origine, string> = { chef: settings.bureauChef.trim(), domicile: settings.domicile.trim() };
  const [dist, setDist] = useState<Distances>({ chef: null, domicile: null });
  const [etat, setEtat] = useState<"" | "calcul" | "erreur">("");
  useEffect(() => {
    let annule = false; setDist({ chef: null, domicile: null });
    if (!dest || (!origines.chef && !origines.domicile)) { setEtat(""); return }
    setEtat("calcul");
    (async () => {
      const r: Distances = { chef: null, domicile: null }; let erreur = false;
      for (const o of ["chef", "domicile"] as Origine[]) {
        if (!origines[o]) continue;
        try { r[o] = kmEntier(await distanceKm(origines[o], dest)) } catch { erreur = true }
        if (annule) return;
        setDist({ ...r });
      }
      setEtat(erreur ? "erreur" : "");
    })();
    return () => { annule = true };
  }, [dest, origines.chef, origines.domicile]);

  const ar = (o: Origine) => (dist[o] === null ? null : dist[o]! * 2);
  const plusCourt: Origine | null = dist.chef !== null && dist.domicile !== null ? (dist.domicile < dist.chef ? "domicile" : "chef")
    : dist.chef !== null ? "chef" : dist.domicile !== null ? "domicile" : null;
  const depart = draft.depart ?? plusCourt ?? "chef";
  const retour = draft.retour ?? depart;
  const kmVide = !(parseFloat(draft.kmAller) > 0) && !(parseFloat(draft.kmRetour) > 0);
  const ancienne = kmVide && (parseFloat(draft.trajetsPA) > 0 || parseFloat(draft.trajetsDom) > 0 || draft.kmSource === "calcule");
  const kmTxt = (o: Origine, sinon: string) => (dist[o] !== null ? String(kmEntier(dist[o])) : sinon);

  // Journée sans km : on présélectionne le trajet le plus court et on remplit l'aller et le retour
  // (sans marquer la journée comme modifiée).
  useEffect(() => {
    if (!depot || ancienne || draft.kmManuel || !kmVide || etat === "calcul") return;
    const d = draft.depart ?? plusCourt; if (!d) return;
    const r = draft.retour ?? d;
    if (dist[d] === null || dist[r] === null) return;
    preselect({ depart: d, retour: r, kmAller: String(kmEntier(dist[d])), kmRetour: String(kmEntier(dist[r])) });
  }, [depot, ancienne, draft.kmManuel, kmVide, etat, draft.depart, draft.retour, plusCourt, dist.chef, dist.domicile]);

  const choisirDepart = (o: Origine) => {
    const r = draft.retourManuel ? retour : o;
    patch({ depart: o, retour: r, kmManuel: false, kmAller: kmTxt(o, draft.kmAller), kmRetour: kmTxt(r, draft.kmRetour) });
  };
  const choisirRetour = (o: Origine) => patch({ retour: o, retourManuel: o !== depart, kmManuel: false, kmRetour: kmTxt(o, draft.kmRetour) });
  const recalculer = () => patch({ kmManuel: false, kmAller: kmTxt(depart, draft.kmAller), kmRetour: kmTxt(retour, draft.kmRetour) });
  const passerAuCalcul = () => patch({ trajetsPA: "", trajetsDom: "", kmSource: undefined, kmCalcule: undefined, depart, retour, kmManuel: false,
    kmAller: kmTxt(depart, ""), kmRetour: kmTxt(retour, "") });

  if (!depot) return null;
  if (ancienne) return (
    <div className="space-y-2 rounded-xl border border-dashed p-3">
      <p className="text-xs text-muted-foreground">Journée saisie avec l'ancienne méthode (trajets de la charte). Ses km sont conservés.</p>
      <div className="grid grid-cols-2 gap-2">
        <NumField id="tpa" label="Trajets port d'attache" value={draft.trajetsPA} onChange={(v) => patch({ trajetsPA: v })} />
        <NumField id="tdom" label="Trajets domicile" value={draft.trajetsDom} onChange={(v) => patch({ trajetsDom: v })} />
      </div>
      <Button type="button" variant="outline" size="sm" className="w-full" onClick={passerAuCalcul}>Utiliser le calcul automatique pour cette journée</Button>
    </div>
  );
  const champsKm = (
    <div className="space-y-1">
      <div className="grid grid-cols-2 gap-2">
        <NumField id="kmall" label={`Aller · ${ORIGINE_LABEL[depart]} → dépôt`} value={draft.kmAller} onChange={(v) => patch({ kmAller: v, kmManuel: true })} suffix="km" entier />
        <NumField id="kmret" label={`Retour · dépôt → ${ORIGINE_LABEL[retour]}`} value={draft.kmRetour} onChange={(v) => patch({ kmRetour: v, kmManuel: true })} suffix="km" entier />
      </div>
      <p className="text-xs text-muted-foreground">Chaque trajet est arrondi au km entier supérieur.</p>
      {draft.kmManuel && (
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">Km modifiés à la main.
          {(dist[depart] !== null || dist[retour] !== null) && <button type="button" className="font-medium text-primary underline underline-offset-2" onClick={recalculer}>Remettre les km calculés</button>}
        </p>
      )}
    </div>
  );
  if (!origines.chef && !origines.domicile) return (
    <div className="space-y-2">
      <p className="rounded-lg border border-dashed p-2 text-xs text-muted-foreground">
        Ajoute l'adresse de ton domicile et de ton bureau chef dans{" "}
        <button type="button" className="font-medium text-primary underline underline-offset-2" onClick={onParametres}>Paramètres</button>{" "}
        pour calculer les km automatiquement. En attendant, entre les km à la main.
      </p>
      {champsKm}
    </div>
  );
  const Seg = ({ valeur, actif, onClick, label }: { valeur: Origine; actif: boolean; onClick: (o: Origine) => void; label: string }) => (
    <button type="button" aria-pressed={actif} disabled={!origines[valeur]} onClick={() => onClick(valeur)}
      className={cn("min-h-10 flex-1 rounded-lg border px-2 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40",
        actif ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>
      {label}{plusCourt === valeur && dist.chef !== null && dist.domicile !== null ? " ★" : ""}
    </button>
  );
  return (
    <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div role="group" aria-label="Départ" className="grid gap-1">
          <span className="text-xs font-medium">Départ de</span>
          <div className="flex gap-1">{(["chef", "domicile"] as Origine[]).map((o) => <Seg key={o} valeur={o} actif={depart === o} onClick={choisirDepart} label={ORIGINE_LABEL[o]} />)}</div>
        </div>
        <div role="group" aria-label="Retour" className="grid gap-1">
          <span className="text-xs font-medium">Retour vers {draft.retourManuel ? <span className="text-muted-foreground">(modifié)</span> : <span className="text-muted-foreground">(comme le départ)</span>}</span>
          <div className="flex gap-1">{(["chef", "domicile"] as Origine[]).map((o) => <Seg key={o} valeur={o} actif={retour === o} onClick={choisirRetour} label={ORIGINE_LABEL[o]} />)}</div>
        </div>
      </div>

      <ul className="grid gap-1 text-xs" aria-live="polite">
        {(["chef", "domicile"] as Origine[]).filter((o) => origines[o]).map((o) => (
          <li key={o} className={cn("flex items-center justify-between gap-2 rounded-md px-2 py-1", plusCourt === o && dist.chef !== null && dist.domicile !== null && "bg-[#9dd099]/40")}>
            <span>Aller-retour {o === "chef" ? "bureau chef" : "domicile"} ↔ {depot.bureau}</span>
            <span className="flex items-center gap-2 tabular-nums">
              <b>{ar(o) !== null ? kmFmt(ar(o)!) : etat === "calcul" ? "calcul…" : "—"}</b>
              <a className="text-primary underline underline-offset-2" href={lienGoogleMaps(origines[o], dest)} target="_blank" rel="noreferrer">Carte</a>
            </span>
          </li>
        ))}
      </ul>
      {plusCourt && dist.chef !== null && dist.domicile !== null && dist.chef !== dist.domicile && (
        <p className="text-xs"><b>Suggestion :</b> partir du {plusCourt === "chef" ? "bureau chef" : "domicile"}, plus court de {kmFmt(Math.abs(ar("chef")! - ar("domicile")!))}.</p>
      )}
      {etat === "erreur" && <p role="alert" className="text-xs text-destructive">Une adresse n'a pas été trouvée ou le service de cartes ne répond pas. Vérifie les adresses dans Paramètres, ou utilise la charte.</p>}

      {champsKm}
    </div>
  );
}

const HEAT = [
  "bg-card text-foreground",
  "bg-[#e5eff9] text-[#111111]",
  "bg-[#9bc2e8] text-[#111111]",
  "bg-[#3685d1] text-[#111111]",
  "bg-[#004990] text-white",
];

export function HomePage({ uid }: { uid: string }) {
  // Données d'avant la synchronisation (ce navigateur) : servent seulement à l'offre d'envoi unique.
  const legacy = useRef(readStore());
  const [migrationFaite, setMigrationFaite] = useState(() => { try { return window.localStorage.getItem(MIGRE_KEY) === "1" } catch { return true } });
  const [payload, setPayload] = useState<Payload>(VIDE);
  const payloadRef = useRef<Payload>(VIDE);
  const [loadState, setLoadState] = useState<LoadState>("ok");
  const [saveError, setSaveError] = useState(false);
  const [pret, setPret] = useState(false);
  const [docExiste, setDocExiste] = useState(false);
  const [sync, setSync] = useState<"ok" | "enregistrement" | "horsligne">("ok");
  const [enLigne, setEnLigne] = useState(() => navigator.onLine);
  const docRef = useMemo(() => doc(db, "utilisateurs", uid), [uid]);
  const todayIso = iso(new Date());
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [selected, setSelected] = useState(todayIso);
  const [copieOpen, setCopieOpen] = useState(false);
  /** Choix demandé quand on enregistre ou efface une journée qui fait partie d'une série. */
  const [choix, setChoix] = useState<null | "enregistrer" | "effacer">(null);
  const [draft, setDraft] = useState<Draft>(() => toDraft(undefined));
  const [dirty, setDirty] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ratesOpen, setRatesOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [config, setConfig] = useState<ConfigurationGlobale>(() => lireConfiguration());
  const admin = auth.currentUser?.email?.toLowerCase() === 'surfr1982@gmail.com' && auth.currentUser?.emailVerified === true;
  useEffect(() => suivreConfiguration(setConfig, () => toast.error('Configuration générale indisponible')), []);
  void config;
  const [comptesOpen, setComptesOpen] = useState(false);
  // Les comptes de dépenses ne s'ouvrent plus automatiquement : on retire l'ancien #comptes de l'adresse.
  useEffect(() => { if (window.location.hash === "#comptes") history.replaceState(null, "", window.location.pathname + window.location.search) }, []);
  const [aImprimer, setAImprimer] = useState<Compte | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const { entries, settings, comptes } = payload;
  const compteParDate = useMemo(() => {
    const m = new Map<string, Compte>(); for (const c of comptes) for (const d of c.dates) m.set(d, c); return m;
  }, [comptes]);

  // Impression d'un rapport de compte de dépenses
  useEffect(() => {
    if (!aImprimer) return;
    const fin = () => setAImprimer(null);
    window.addEventListener("afterprint", fin);
    const t = window.setTimeout(() => window.print(), 50);
    return () => { window.clearTimeout(t); window.removeEventListener("afterprint", fin) };
  }, [aImprimer]);

  // Firestore = source de vérité, en temps réel (autres appareils compris).
  useEffect(() => {
    return onSnapshot(docRef, { includeMetadataChanges: true }, (snap) => {
      setSync(snap.metadata.hasPendingWrites ? "enregistrement" : snap.metadata.fromCache && !navigator.onLine ? "horsligne" : "ok");
      if (!snap.exists()) { setDocExiste(false); setLoadState("ok"); setPret(true); return }
      setDocExiste(true);
      const brut = snap.data()?.donnees;
      const p = typeof brut === "string" ? parsePayload(brut) : null;
      if (!p) { setLoadState("invalid"); setPret(true); return }
      payloadRef.current = p; setPayload(p); setLoadState("ok"); setPret(true);
    }, () => { setSaveError(true); setPret(true) });
  }, [docRef]);
  useEffect(() => {
    const on = () => setEnLigne(true); const off = () => setEnLigne(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off) };
  }, []);

  // Rafraîchir le formulaire si les données changent ailleurs (sans écraser une saisie en cours)
  const savedSel = entries[selected];
  useEffect(() => { if (!dirty) setDraft(toDraft(savedSel)) }, [savedSel, dirty]);

  const write = useCallback((mutate: (p: Payload) => Payload): boolean => {
    if (!pret) { toast.error("Tes données ne sont pas encore chargées."); return false }
    if (loadState === "invalid") { setSaveError(true); return false }
    const next = mutate(payloadRef.current);
    payloadRef.current = next; setPayload(next);
    // Hors ligne, l'écriture est gardée en cache puis envoyée au retour du réseau.
    setDoc(docRef, { donnees: JSON.stringify(next), misAJour: serverTimestamp() })
      .then(() => setSaveError(false), () => setSaveError(true));
    return true;
  }, [pret, loadState, docRef]);

  const aMigrer = !migrationFaite && (Object.keys(legacy.current.payload.entries).length > 0 || legacy.current.payload.comptes.length > 0);
  const marquerMigre = () => { try { window.localStorage.setItem(MIGRE_KEY, "1") } catch { /* ignore */ } setMigrationFaite(true) };
  const migrer = () => {
    const L = legacy.current.payload;
    const ok = write((p) => {
      const pris = new Set(p.comptes.flatMap((c) => c.dates)); const ids = new Set(p.comptes.map((c) => c.id));
      const ajout = L.comptes.filter((c) => !ids.has(c.id) && !c.dates.some((d) => pris.has(d)));
      return { ...p, entries: { ...L.entries, ...p.entries }, comptes: [...p.comptes, ...ajout], settings: docExiste ? p.settings : L.settings };
    });
    if (ok) { marquerMigre(); toast.success("Saisies envoyées vers le nuage", { description: "Les journées déjà synchronisées ont été conservées." }) }
  };

  // Résumé pour la page d'accueil de cet appareil
  useEffect(() => {
    if (!pret) return;
    let dernier = "";
    for (const c of payload.comptes) if (c.statut === "paye") for (const d of c.dates) if (d > dernier) dernier = d;
    try { window.localStorage.setItem(RESUME_KEY, JSON.stringify({ jours: Object.keys(payload.entries).length, attente: payload.comptes.filter((c) => c.statut !== "paye").length, payeJusqua: dernier })) } catch { /* ignore */ }
  }, [payload, pret]);

  const selectDay = (d: string) => {
    if (dirty && !window.confirm("Les modifications de cette journée ne sont pas enregistrées. Continuer quand même ?")) return;
    setSelected(d); setDraft(toDraft(entries[d])); setDirty(false); setChoix(null);
    if (window.matchMedia("(max-width: 1023px)").matches) editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const changeYear = (y: number) => {
    if (dirty && !window.confirm("Les modifications de cette journée ne sont pas enregistrées. Continuer quand même ?")) return;
    const k = iso(new Date(y, selDate.getMonth(), Math.min(selDate.getDate(), new Date(y, selDate.getMonth() + 1, 0).getDate())));
    setYear(y); setSelected(k); setDraft(toDraft(entries[k])); setDirty(false); setChoix(null);
  };
  const allerAujourdhui = () => {
    if (dirty && !window.confirm("Les modifications de cette journée ne sont pas enregistrées. Continuer quand même ?")) return;
    setYear(new Date().getFullYear()); setSelected(todayIso); setDraft(toDraft(entries[todayIso])); setDirty(false); setChoix(null);
  };
  const patch = (p: Partial<Draft>) => { setDraft((d) => ({ ...d, ...p })); setDirty(true) };

  /* Séries (journées copiées) */
  const serieSel = entries[selected]?.serie;
  const serieDates = useMemo(() => (serieSel ? Object.keys(entries).filter((k) => entries[k].serie === serieSel).sort() : []), [entries, serieSel]);
  const enSerie = serieDates.length > 1;
  const datesDeSerie = (p: Payload, sid: string) => Object.keys(p.entries).filter((k) => p.entries[k].serie === sid);

  /** Enregistre seulement la journée choisie (elle sort de sa série). */
  const saveOne = () => {
    const e = sansSerie(fromDraft(draft));
    const ok = write((p) => {
      const nextEntries = { ...p.entries };
      if (isEmpty(e)) delete nextEntries[selected]; else nextEntries[selected] = enSerie ? e : { ...e, ...(serieSel ? { serie: serieSel } : {}) };
      return { ...p, entries: nextEntries };
    });
    if (ok) { setDirty(false); setChoix(null); toast.success("Enregistré", { description: enSerie ? `${longDate(fromIso(selected))} · retirée de la série` : longDate(fromIso(selected)) }) }
  };
  /** Applique la saisie à toutes les journées de la série. */
  const saveAll = () => {
    if (!serieSel) return;
    const e = sansSerie(fromDraft(draft)); let n = 0;
    const ok = write((p) => {
      const nextEntries = { ...p.entries };
      for (const k of datesDeSerie(p, serieSel)) { n++; if (isEmpty(e)) delete nextEntries[k]; else nextEntries[k] = { ...e, serie: serieSel } }
      return { ...p, entries: nextEntries };
    });
    if (ok) { setDirty(false); setChoix(null); toast.success(`${n} journées modifiées`, { description: "Toute la série a été mise à jour." }) }
  };
  const save = () => { if (enSerie) setChoix("enregistrer"); else saveOne() };
  const clearOne = () => {
    const ok = write((p) => { const n = { ...p.entries }; delete n[selected]; return { ...p, entries: n } });
    if (ok) { setDraft(toDraft(undefined)); setDirty(false); setChoix(null); toast.success("Journée effacée") }
  };
  const clearAll = () => {
    if (!serieSel) return; let n = 0;
    const ok = write((p) => { const x = { ...p.entries }; for (const k of datesDeSerie(p, serieSel)) { delete x[k]; n++ } return { ...p, entries: x } });
    if (ok) { setDraft(toDraft(undefined)); setDirty(false); setChoix(null); toast.success(`${n} journées effacées`, { description: "Toute la série a été effacée." }) }
  };
  const clearDay = () => { if (enSerie) setChoix("effacer"); else clearOne() };
  /** Copie la saisie en cours sur la journée choisie et sur d'autres dates (même série). */
  const copier = (dates: string[], remplacer: boolean) => {
    const base = sansSerie(fromDraft(draft));
    if (isEmpty(base)) return;
    const sid = !dirty && serieSel ? serieSel : crypto.randomUUID();
    let copiees = 0, ignorees = 0;
    const ok = write((p) => {
      const n = { ...p.entries, [selected]: { ...base, serie: sid } };
      for (const k of dates) {
        if (k === selected) continue;
        if (p.entries[k] && !remplacer) { ignorees++; continue }
        n[k] = { ...base, serie: sid }; copiees++;
      }
      return { ...p, entries: n };
    });
    if (ok) {
      setDirty(false); setCopieOpen(false); setChoix(null);
      toast.success(`Copiée sur ${copiees} journée${copiees > 1 ? "s" : ""}`, { description: ignorees ? `${ignorees} journée(s) déjà saisie(s) conservée(s).` : "Les journées copiées forment une série." });
    }
  };

  /* Agrégats */
  const daily = useMemo(() => {
    const m = new Map<string, Calc>();
    for (const [k, e] of Object.entries(entries)) m.set(k, calc(e, settings, k));
    return m;
  }, [entries, settings]);
  const selDate = fromIso(selected);
  const draftCalc = calc(fromDraft(draft), settings, selected);
  const tauxJour = tauxPour(selected, settings);
  const sumRange = (from: Date, to: Date) => {
    let acc = ZERO; for (const [k, c] of daily) { const d = fromIso(k); if (d >= from && d <= to) acc = add(acc, c) } return acc;
  };
  const weekStart = new Date(selDate); weekStart.setDate(selDate.getDate() - selDate.getDay());
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 6);
  const sameDay = (c: Calc) => c; // jour = brouillon courant
  const dayTotals = sameDay(draftCalc);
  const delta = (c: Calc) => add(c, { km: draftCalc.km - (daily.get(selected)?.km ?? 0), montantKm: draftCalc.montantKm - (daily.get(selected)?.montantKm ?? 0), subsistance: draftCalc.subsistance - (daily.get(selected)?.subsistance ?? 0), longue: draftCalc.longue - (daily.get(selected)?.longue ?? 0), total: draftCalc.total - (daily.get(selected)?.total ?? 0) });
  const weekTotals = delta(sumRange(weekStart, weekEnd));
  const monthTotals = delta(sumRange(new Date(selDate.getFullYear(), selDate.getMonth(), 1), new Date(selDate.getFullYear(), selDate.getMonth() + 1, 0)));
  const yearTotalsSel = delta(sumRange(new Date(selDate.getFullYear(), 0, 1), new Date(selDate.getFullYear(), 11, 31)));

  const months = useMemo(() => MOIS.map((nom, i) => {
    let acc = ZERO; let jours = 0;
    for (const [k, c] of daily) { const d = fromIso(k); if (d.getFullYear() === year && d.getMonth() === i) { acc = add(acc, c); jours++ } }
    return { nom, i, jours, ...acc };
  }), [daily, year]);
  const yearTotals = months.reduce((a, m) => add(a, m), ZERO);
  const suivi = useMemo(() => {
    let paye = 0, attente = 0, libre = 0, nLibre = 0; let dernierPaye = "";
    for (const [k, c] of daily) {
      if (!k.startsWith(String(year))) continue;
      const cp = compteParDate.get(k);
      if (cp?.statut === "paye") { paye += c.total; if (k > dernierPaye) dernierPaye = k }
      else if (cp) attente += c.total; else { libre += c.total; nLibre++ }
    }
    return { paye, attente, libre, nLibre, dernierPaye };
  }, [daily, compteParDate, year]);
  const yearDays = months.reduce((a, m) => a + m.jours, 0);

  const yearMax = useMemo(() => {
    let mx = 0; for (const [k, c] of daily) if (k.startsWith(String(year))) mx = Math.max(mx, c.total); return mx;
  }, [daily, year]);
  const bucket = (t: number) => (t <= 0 ? 0 : yearMax <= 0 ? 1 : Math.min(4, Math.ceil((t / yearMax) * 4)));

  actualiserDepots(selected);
  const selDepot = depotByCode.get(draft.depot);
  const depotsJour = depotsSorted;
  const statutsJour = statutsPour(selected);
  const holiday = ferie(selected);
  const weekend = selDate.getDay() === 0 || selDate.getDay() === 6;
  const kmPct = Math.min(100, (yearTotals.km / SEUIL_KM_ANNUEL) * 100);

  return (
    <div className="mx-auto grid w-full max-w-[1500px] gap-6 px-4 py-5 lg:grid-cols-[minmax(0,1fr)_420px]">
      {/* ===== Colonne principale : année ===== */}
      <section aria-labelledby="annee-titre" className="min-w-0 space-y-5">
        {!pret && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-[#9bc2e8] bg-[#e5eff9] p-3 text-sm text-[#111111]">
            <LoaderCircle className="size-4 shrink-0 animate-spin text-[#004990]" aria-hidden="true" />Chargement de tes données…
          </div>
        )}
        {(loadState !== "ok" || saveError) && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#ca261a] bg-[#f9e9e8] p-3 text-sm text-[#111111]">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#ca261a]" aria-hidden="true" />
            <p>{loadState === "invalid" ? "Les données du nuage n'ont pas pu être lues. Elles ne seront pas écrasées."
              : "La synchronisation a échoué. Vérifie ta connexion, puis recharge la page."}</p>
          </div>
        )}
        {pret && aMigrer && loadState === "ok" && (
          <div role="region" aria-label="Saisies de ce navigateur" className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-[#004990] bg-[#e5eff9] p-3 text-sm text-[#111111]">
            <Upload className="size-4 shrink-0 text-[#004990]" aria-hidden="true" />
            <p className="flex-1">Ce navigateur contient {Object.keys(legacy.current.payload.entries).length} journée(s) et {legacy.current.payload.comptes.length} compte(s) saisis avant la synchronisation. Les envoyer dans le nuage ?</p>
            <Button size="sm" onClick={migrer}><Upload aria-hidden="true" />Envoyer vers le nuage</Button>
            <Button size="sm" variant="ghost" onClick={marquerMigre}>Ignorer</Button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label="Année précédente" onClick={() => changeYear(year - 1)}><ChevronLeft /></Button>
            <h1 id="annee-titre" className="text-2xl font-semibold tabular-nums tracking-tight">{year}</h1>
            <Button variant="ghost" size="icon" aria-label="Année suivante" onClick={() => changeYear(year + 1)}><ChevronRight /></Button>
            <Button variant="outline" size="sm" className="ml-1 border-[#f5b400] bg-[#ffe680] text-[#111111] hover:bg-[#ffd84d]" onClick={allerAujourdhui}><CalendarCheck aria-hidden="true" />Aujourd'hui</Button>
          </div>
          <div className="text-sm"><span className="font-semibold tabular-nums">{money(yearTotals.total)}</span> <span className="text-muted-foreground">· {kmFmt(yearTotals.km)} · {yearDays} jour{yearDays > 1 ? "s" : ""} saisis</span></div>
          <div className="ml-auto flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" aria-live="polite">
                  {!enLigne || sync === "horsligne" ? <CloudOff aria-hidden="true" /> : sync === "enregistrement" ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Cloud aria-hidden="true" />}
                  {!enLigne || sync === "horsligne" ? "Hors ligne" : sync === "enregistrement" ? "Enregistrement…" : "Synchronisé"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 space-y-2 text-sm">
                <p>Tes données sont enregistrées dans ton compte et se synchronisent sur tous les appareils où tu te connectes avec le même compte Google. Personne d'autre n'y a accès.</p>
                <p className="text-muted-foreground">Hors ligne, tes modifications sont gardées sur l'appareil et envoyées automatiquement au retour du réseau.</p>
              </PopoverContent>
            </Popover>
            <Button size="sm" onClick={() => setComptesOpen(true)}><Receipt aria-hidden="true" />Comptes de dépenses</Button>
            <Button variant="outline" size="sm" onClick={() => setRatesOpen(true)}><BadgeDollarSign aria-hidden="true" />Montants alloués</Button>
            <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)}><Settings2 aria-hidden="true" />Paramètres</Button>
          </div>
        </div>

        {/* Calendrier annuel */}
        <figure aria-labelledby="cal-cap" className="rounded-2xl border bg-card p-4">
          <figcaption id="cal-cap" className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">Calendrier des frais</span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground" aria-label="Légende : intensité du montant quotidien">
              0 $
              {HEAT.map((h, i) => <span key={i} className={cn("size-3.5 rounded-[4px] border", h)} aria-hidden="true" />)}
              {money(yearMax)}
              <span className="ml-3 inline-flex items-center gap-1"><span className="size-3.5 rounded-[4px] border bg-[#9dd099]" aria-hidden="true" />Payé</span>
              <span className="ml-2 inline-flex items-center gap-1"><span className="size-3.5 rounded-[4px] border-2 border-dashed border-[#004990]" aria-hidden="true" />En attente</span>
              <span className="ml-2 inline-flex items-center gap-1"><span className="size-0 border-l-[6px] border-t-[6px] border-l-transparent border-t-[#ca261a]" aria-hidden="true" />Férié</span>
              <span className="ml-2 inline-flex items-center gap-1"><span className="size-3.5 rounded-[4px] border-2 border-[#b07d00] bg-[#ffd84d]" aria-hidden="true" />Aujourd'hui</span>
              <span className="ml-2 inline-flex items-center gap-1"><span className="relative size-3.5 rounded-[4px] border bg-card" aria-hidden="true"><span className="absolute bottom-0.5 left-1/2 h-0.5 w-2 -translate-x-1/2 rounded-full bg-foreground" /></span>Série copiée</span>
            </span>
          </figcaption>
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {MOIS.map((nom, mi) => {
              const first = new Date(year, mi, 1); const days = new Date(year, mi + 1, 0).getDate();
              const m = months[mi];
              return (
                <div key={nom}>
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <h2 className="text-sm font-semibold">{nom}</h2>
                    <span className="text-xs tabular-nums text-muted-foreground">{m.total ? money(m.total) : "—"}</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1" role="group" aria-label={`${nom} ${year}`}>
                    {JOURS_COURTS.map((j, i) => <span key={i} className="text-center text-[10px] font-medium text-muted-foreground" aria-hidden="true">{j}</span>)}
                    {Array.from({ length: first.getDay() }, (_, i) => <span key={`b${i}`} aria-hidden="true" />)}
                    {Array.from({ length: days }, (_, di) => {
                      const d = new Date(year, mi, di + 1); const k = iso(d); const c = daily.get(k); const b = bucket(c?.total ?? 0);
                      const fer = ferie(k); const we = d.getDay() === 0 || d.getDay() === 6; const isSel = k === selected;
                      const cp = compteParDate.get(k); const paye = cp?.statut === "paye"; const auj = k === todayIso;
                      const serie = entries[k]?.serie;
                      return (
                        <button key={k} type="button" onClick={() => selectDay(k)} aria-pressed={isSel}
                          aria-label={`${auj ? "Aujourd'hui, " : ""}${longDate(d)}${fer ? `, férié : ${fer.nom}${fer.reporte ? " (reporté)" : ""}` : ""}${c ? `, ${money(c.total)}, ${kmFmt(c.km)}` : ", aucune saisie"}${cp ? (paye ? `, payé (${cp.nom})` : `, en attente de paiement (${cp.nom})`) : ""}${serie ? ", série copiée" : ""}`}
                          className={cn("relative aspect-square rounded-md border text-[11px] tabular-nums transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                            paye ? "bg-[#9dd099] text-[#111111]" : cn(HEAT[b], b === 0 && we && "bg-muted"), cp && !paye && "border-2 border-dashed border-[#004990]", c && "font-bold underline decoration-2 underline-offset-2",
                            isSel && "ring-2 ring-[#ca261a] ring-offset-1 ring-offset-card",
                            auj && "border-2 border-solid border-[#b07d00] bg-[#ffd84d] text-[#111111] font-extrabold")}
                          aria-current={auj ? "date" : undefined}>
                          {di + 1}
                          {serie && <span className="absolute bottom-0.5 left-1/2 h-0.5 w-2 -translate-x-1/2 rounded-full bg-current" aria-hidden="true" />}
                          {fer && <span className="absolute right-0 top-0 size-0 rounded-tr-md border-l-[7px] border-t-[7px] border-l-transparent border-t-[#ca261a]" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </figure>

        {/* Sommaire annuel (équivalent tabulaire du calendrier) */}
        <section aria-labelledby="sommaire-titre" className="rounded-2xl border bg-card">
          <h2 id="sommaire-titre" className="px-4 pt-4 text-sm font-semibold">Sommaire annuel {year}</h2>
          <div className="overflow-x-auto p-2">
            <Table>
              <caption className="sr-only">Totaux mensuels de l'année {year}</caption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Mois</TableHead><TableHead scope="col" className="text-right">Jours</TableHead>
                  <TableHead scope="col" className="text-right">Km</TableHead><TableHead scope="col" className="text-right">Kilométrage</TableHead>
                  <TableHead scope="col" className="text-right">Subsistance</TableHead><TableHead scope="col" className="text-right">Longue durée / autres</TableHead>
                  <TableHead scope="col" className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {months.map((m) => (
                  <TableRow key={m.nom}>
                    <TableHead scope="row" className="font-medium">
                      <button type="button" className="rounded hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => selectDay(iso(new Date(year, m.i, 1)))}>{m.nom}</button>
                    </TableHead>
                    <TableCell className="text-right tabular-nums">{m.jours || "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{m.km ? m.km.toLocaleString("fr-CA") : "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{m.montantKm ? money(m.montantKm) : "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{m.subsistance ? money(m.subsistance) : "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{m.longue ? money(m.longue) : "—"}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{m.total ? money(m.total) : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableHead scope="row">Total</TableHead>
                  <TableCell className="text-right tabular-nums">{yearDays}</TableCell>
                  <TableCell className="text-right tabular-nums">{yearTotals.km.toLocaleString("fr-CA")}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(yearTotals.montantKm)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(yearTotals.subsistance)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(yearTotals.longue)}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{money(yearTotals.total)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
          <div className="border-t px-4 py-3">
            <div className="mb-1 flex justify-between text-xs"><span className="font-medium">Kilométrage personnel cumulé</span><span className="tabular-nums">{yearTotals.km.toLocaleString("fr-CA")} / {SEUIL_KM_ANNUEL.toLocaleString("fr-CA")} km</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Kilométrage cumulé par rapport au seuil" aria-valuemin={0} aria-valuemax={SEUIL_KM_ANNUEL} aria-valuenow={Math.round(yearTotals.km)}>
              <div className={cn("h-full rounded-full", yearTotals.km >= SEUIL_KM_ANNUEL ? "bg-[#ca261a]" : "bg-primary")} style={{ width: `${kmPct}%` }} />
            </div>
          </div>
        </section>
      </section>

      {/* ===== Colonne : journée + totaux ===== */}
      <aside aria-label="Journée sélectionnée et totaux" className="space-y-5 lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto lg:pb-4">
        <div className="grid grid-cols-2 gap-2" aria-label="Totaux">
          {([["Jour", selDate.toLocaleDateString("fr-CA", { day: "numeric", month: "short" }), dayTotals],
            ["Semaine", `${weekStart.toLocaleDateString("fr-CA", { day: "numeric", month: "short" })} – ${weekEnd.toLocaleDateString("fr-CA", { day: "numeric", month: "short" })}`, weekTotals],
            ["Mois", MOIS[selDate.getMonth()], monthTotals],
            ["Année", String(selDate.getFullYear()), yearTotalsSel]] as const).map(([t, sub, c], i) => (
            <div key={t} className={cn("rounded-2xl border p-3", i === 3 ? "border-[#004990] bg-[#004990] text-white" : "bg-card")}>
              <p className="text-xs font-semibold uppercase tracking-wide">{t} <span className={cn("font-normal normal-case", i === 3 ? "text-white/85" : "text-muted-foreground")}>· {sub}</span></p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{money(c.total)}</p>
              <p className={cn("text-xs tabular-nums", i === 3 ? "text-white/85" : "text-muted-foreground")}>{kmFmt(c.km)}</p>
            </div>
          ))}
        </div>

        <div ref={editorRef} id="travail" tabIndex={-1} className="scroll-mt-20 rounded-2xl border bg-card focus:outline-none">
          <div className="flex items-start justify-between gap-2 border-b p-4">
            <div>
              <h2 className="text-base font-semibold first-letter:uppercase">{longDate(selDate)}</h2>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {selected === todayIso && <Badge className="border border-[#b07d00] bg-[#ffd84d] text-[#111111]">Aujourd'hui</Badge>}
                {enSerie && <Badge variant="outline" className="gap-1 text-foreground"><Layers aria-hidden="true" />Série · {serieDates.length} journées</Badge>}
                {holiday && <Badge className="bg-[#ca261a] text-white">Férié · {holiday.nom}{holiday.reporte ? ` (reporté du ${fromIso(holiday.dateOrigine).toLocaleDateString("fr-CA", { day: "numeric", month: "long" })})` : ""}</Badge>}
                {weekend && <Badge variant="secondary">Fin de semaine</Badge>}
                {compteParDate.get(selected) && (compteParDate.get(selected)!.statut === "paye"
                  ? <Badge className="bg-[#9dd099] text-[#111111]">Payé · {compteParDate.get(selected)!.nom}</Badge>
                  : <Badge variant="outline" className="border-dashed border-[#004990] text-foreground">En attente · {compteParDate.get(selected)!.nom}</Badge>)}
                {dirty && <Badge variant="outline" className="border-[#b07d00] text-foreground">Non enregistré</Badge>}
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Total du jour</p>
              <p className="text-xl font-semibold tabular-nums text-primary">{money(draftCalc.total)}</p>
            </div>
          </div>

          <form className="space-y-5 p-4" onSubmit={(ev) => { ev.preventDefault(); save() }}>
            <fieldset className="grid grid-cols-2 gap-3">
              <legend className="sr-only">Affectation</legend>
              <div className="col-span-2 grid gap-1">
                <Label htmlFor="depot" className="text-xs font-medium">Dépôt</Label>
                <Select value={draft.depot || "__none"} onValueChange={(v) => patch({ depot: v === "__none" ? "" : v, ...(v !== draft.depot ? { kmAller: "", kmRetour: "", kmManuel: false, depart: undefined, retour: undefined, retourManuel: false } : {}) })}>
                  <SelectTrigger id="depot" className="h-9 w-full"><SelectValue placeholder="Choisir un dépôt" /></SelectTrigger>
                  <SelectContent className="max-h-80">
                    <SelectItem value="__none">Aucun</SelectItem>
                    {depotsJour.map((d) => <SelectItem key={d.code} value={d.code}>{d.code} · {d.bureau}</SelectItem>)}
                  </SelectContent>
                </Select>
                {selDepot && <p className="text-xs text-muted-foreground">{adresseDepot(selDepot)}</p>}
              </div>
              <div className="col-span-2 grid gap-1">
                <Label htmlFor="statut" className="text-xs font-medium">Statut</Label>
                <Select value={draft.statut || "__none"} onValueChange={(v) => patch({ statut: v === "__none" ? "" : v })}>
                  <SelectTrigger id="statut" className="h-9 w-full"><SelectValue placeholder="Choisir un statut" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Aucun</SelectItem>
                    {statutsJour.map((s) => <SelectItem key={s.code} value={s.code}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Kilométrage <span className="font-normal text-muted-foreground">· {money(draftCalc.montantKm)}</span></legend>
              <TrajetBloc draft={draft} settings={settings} depot={selDepot} patch={patch}
                preselect={(p) => setDraft((d) => ({ ...d, ...p }))} onParametres={() => setSettingsOpen(true)} />
              <div className="grid grid-cols-2 gap-2">
                <NumField id="kma" label="Km autre (déplacements en plus)" value={draft.kmAutre} onChange={(v) => patch({ kmAutre: v })} suffix="km" entier />
                <div className="flex flex-col justify-end rounded-lg bg-muted/50 px-3 py-1.5">
                  <span className="text-xs text-muted-foreground">Total du jour</span>
                  <span className="font-semibold tabular-nums">{kmFmt(draftCalc.km)}</span>
                </div>
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Frais de subsistance <span className="font-normal text-muted-foreground">· {money(draftCalc.subsistance)}</span></legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                <Chip pressed={draft.dejeuner} onClick={() => patch({ dejeuner: !draft.dejeuner })} sub={money(tauxJour.dejeuner)}>Déjeuner</Chip>
                <Chip pressed={draft.diner} onClick={() => patch({ diner: !draft.diner })} sub={money(tauxJour.diner)}>Dîner</Chip>
                <Chip pressed={draft.souper} onClick={() => patch({ souper: !draft.souper })} sub={money(tauxJour.souper)}>Souper</Chip>
                <Chip pressed={draft.fauxFrais} onClick={() => patch({ fauxFrais: !draft.fauxFrais })} sub={money(tauxJour.fauxFrais)}>Faux frais</Chip>
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Longue durée / autres <span className="font-normal text-muted-foreground">· {money(draftCalc.longue)}</span></legend>
              <div className="grid grid-cols-3 gap-2">
                <NumField id="loc" label="Location auto" value={draft.location} onChange={(v) => patch({ location: v })} suffix="$" step="0.01" />
                <NumField id="ess" label="Essence" value={draft.essence} onChange={(v) => patch({ essence: v })} suffix="$" step="0.01" />
                <NumField id="hot" label="Hôtel" value={draft.hotel} onChange={(v) => patch({ hotel: v })} suffix="$" step="0.01" />
                <NumField id="hp" label="Héberg. parenté" value={draft.hebParente} onChange={(v) => patch({ hebParente: v })} suffix="nuit" />
                <NumField id="ffp" label="Faux frais parenté" value={draft.ffParente} onChange={(v) => patch({ ffParente: v })} suffix="nb" />
                <NumField id="aut" label="Autres" value={draft.autres} onChange={(v) => patch({ autres: v })} suffix="$" step="0.01" />
              </div>
            </fieldset>

            <div className="grid gap-1">
              <Label htmlFor="rem" className="text-xs font-medium">Remarques</Label>
              <Textarea id="rem" rows={2} value={draft.remarques} onChange={(ev) => patch({ remarques: ev.target.value })} />
            </div>

            {choix ? (
              <div role="group" aria-labelledby="choix-titre" className="space-y-2 rounded-xl border-2 border-[#004990] bg-[#e5eff9] p-3 text-[#111111]">
                <p id="choix-titre" className="text-sm font-semibold">
                  {choix === "enregistrer" ? "Cette journée fait partie d'une série copiée. Que veux-tu modifier ?" : "Cette journée fait partie d'une série copiée. Que veux-tu effacer ?"}
                </p>
                <p className="text-xs">Série de {serieDates.length} journées : {periodeDe(serieDates)}.{serieDates.some((d) => compteParDate.get(d)?.statut === "paye") ? " Attention : certaines sont déjà payées." : ""}</p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  <Button type="button" variant="outline" className="bg-white" onClick={choix === "enregistrer" ? saveOne : clearOne}>
                    {choix === "enregistrer" ? <Save aria-hidden="true" /> : <Trash2 aria-hidden="true" />}Seulement cette journée
                  </Button>
                  <Button type="button" onClick={choix === "enregistrer" ? saveAll : clearAll}>
                    <Layers aria-hidden="true" />{choix === "enregistrer" ? "Modifier" : "Effacer"} les {serieDates.length} journées de la série
                  </Button>
                </div>
                <Button type="button" variant="ghost" size="sm" className="w-full" onClick={() => setChoix(null)}>Annuler</Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Button type="submit" className="flex-1"><Save aria-hidden="true" />Enregistrer la journée</Button>
                  <Button type="button" variant="outline" onClick={clearDay} disabled={!entries[selected] && !dirty} aria-label="Effacer la journée"><Trash2 aria-hidden="true" />Effacer</Button>
                </div>
                <Button type="button" variant="outline" className="w-full" disabled={isEmpty(fromDraft(draft))} onClick={() => setCopieOpen(true)}>
                  <Copy aria-hidden="true" />Copier sur d'autres dates
                </Button>
              </div>
            )}
          </form>
        </div>
        <section aria-labelledby="suivi-titre" className="rounded-2xl border bg-card p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 id="suivi-titre" className="text-sm font-semibold">Remboursements {year}</h2>
            <Button variant="ghost" size="sm" onClick={() => setComptesOpen(true)}><Receipt aria-hidden="true" />Gérer</Button>
          </div>
          <dl className="grid gap-1 text-sm">
            <div className="flex items-center justify-between gap-2 rounded-lg bg-[#9dd099] px-2 py-1.5 text-[#111111]"><dt>Payé</dt><dd className="font-semibold tabular-nums">{money(suivi.paye)}</dd></div>
            <div className="flex items-center justify-between gap-2 rounded-lg border-2 border-dashed border-[#004990] px-2 py-1"><dt>En attente de paiement</dt><dd className="font-semibold tabular-nums">{money(suivi.attente)}</dd></div>
            <div className="flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5"><dt>Pas encore réclamé <span className="text-muted-foreground">· {suivi.nLibre} j</span></dt><dd className="font-semibold tabular-nums">{money(suivi.libre)}</dd></div>
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">{suivi.dernierPaye ? `Payé jusqu'au ${fromIso(suivi.dernierPaye).toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" })}` : "Aucune journée payée cette année"}</p>
        </section>
        <section aria-labelledby="taux-titre" className="rounded-2xl border bg-card p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 id="taux-titre" className="text-sm font-semibold">Montants alloués <span className="font-normal text-muted-foreground">· en vigueur le {selDate.toLocaleDateString("fr-CA", { day: "numeric", month: "short", year: "numeric" })}</span></h2>
            <Button variant="ghost" size="sm" onClick={() => setRatesOpen(true)}><Pencil aria-hidden="true" />Modifier</Button>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            {TAUX_LABELS.map(([k, l]) => (
              <div key={k} className="flex justify-between gap-2 border-b border-dashed py-1 last:border-0">
                <dt className="text-muted-foreground">{l}</dt>
                <dd className="font-medium tabular-nums">{k === "km" ? `${tauxJour.km.toLocaleString("fr-CA", { minimumFractionDigits: 2 })} $/km` : money(tauxJour[k])}</dd>
              </div>
            ))}
          </dl>
        </section>
      </aside>

      <CopieSheet open={copieOpen} onOpenChange={setCopieOpen} source={selected} entries={entries} total={draftCalc.total} onConfirm={copier} />
      <ComptesSheet open={comptesOpen} onOpenChange={setComptesOpen} comptes={comptes} entries={entries} settings={settings} daily={daily} year={year}
        onSave={(c) => write((p) => ({ ...p, comptes: p.comptes.some((x) => x.id === c.id) ? p.comptes.map((x) => (x.id === c.id ? c : x)) : [...p.comptes, c] }))}
        onDelete={(id) => write((p) => ({ ...p, comptes: p.comptes.filter((x) => x.id !== id) }))}
        onPrint={(c) => setAImprimer(c)} />
      {aImprimer && createPortal(<RapportImpression compte={aImprimer} entries={entries} settings={settings} daily={daily} />, document.body)}
      <RatesSheet open={ratesOpen} onOpenChange={setRatesOpen} periodes={config.versions.map(v => ({debut:v.debut,taux:v.taux}))}
        onSave={() => { toast.error('Seul l’administrateur peut modifier les montants officiels.'); }} />
      {admin && <AdminGeneral open={adminOpen} onOpenChange={setAdminOpen} config={config} />}
      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} settings={settings}
        admin={admin} onAdmin={() => { setSettingsOpen(false); setAdminOpen(true); }}
        onSave={(s) => { if (write((p) => ({ ...p, settings: s }))) { toast.success("Paramètres enregistrés"); setSettingsOpen(false) } }} />
    </div>
  );
}

/* ---------- Copier une dépense sur plusieurs dates ---------- */
const JOURS_SEMAINE: [number, string, string][] = [[1, "L", "Lundi"], [2, "M", "Mardi"], [3, "M", "Mercredi"], [4, "J", "Jeudi"], [5, "V", "Vendredi"], [6, "S", "Samedi"], [0, "D", "Dimanche"]];
function CopieSheet({ open, onOpenChange, source, entries, total, onConfirm }: {
  open: boolean; onOpenChange: (o: boolean) => void; source: string; entries: Record<string, Entry>; total: number;
  onConfirm: (dates: string[], remplacer: boolean) => void;
}) {
  const [du, setDu] = useState(""); const [au, setAu] = useState("");
  const [jours, setJours] = useState<number[]>([1, 2, 3, 4, 5]);
  const [sansFeries, setSansFeries] = useState(true);
  const [remplacer, setRemplacer] = useState(false);
  const [exclues, setExclues] = useState<Set<string>>(new Set());
  const [extra, setExtra] = useState<string[]>([]); const [uneDate, setUneDate] = useState("");
  useEffect(() => {
    if (!open) return;
    const s = fromIso(source); const lendemain = new Date(s); lendemain.setDate(s.getDate() + 1);
    const fin = new Date(s.getFullYear(), s.getMonth() + 1, 0);
    setDu(iso(lendemain)); setAu(iso(fin < lendemain ? lendemain : fin));
    const j = s.getDay(); setJours(j >= 1 && j <= 5 ? [1, 2, 3, 4, 5] : [j]);
    setSansFeries(true); setRemplacer(false); setExclues(new Set()); setExtra([]); setUneDate("");
  }, [open, source]);

  const trop = !!du && !!au && (fromIso(au).getTime() - fromIso(du).getTime()) / 86400000 > 366;
  const candidates = useMemo(() => {
    const set = new Set<string>();
    if (du && au && du <= au && !trop) for (let d = fromIso(du); d <= fromIso(au); d.setDate(d.getDate() + 1)) {
      const k = iso(d); if (!jours.includes(d.getDay())) continue; if (sansFeries && ferie(k)) continue; set.add(k);
    }
    for (const k of extra) set.add(k);
    set.delete(source);
    return [...set].sort();
  }, [du, au, jours, sansFeries, extra, source, trop]);
  const choisies = candidates.filter((k) => !exclues.has(k));
  const dejaSaisies = choisies.filter((k) => entries[k]);
  const nbCopie = remplacer ? choisies.length : choisies.length - dejaSaisies.length;
  const basculer = (k: string) => setExclues((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Copier sur d'autres dates</SheetTitle>
          <SheetDescription>La saisie du {courte(source)} ({money(total)}) sera copiée telle quelle. Les journées copiées forment une série : plus tard, tu pourras modifier une seule journée ou toute la série.</SheetDescription>
        </SheetHeader>
        <form className="space-y-5 px-4 pb-6" onSubmit={(ev) => { ev.preventDefault(); if (nbCopie > 0) onConfirm(choisies, remplacer) }}>
          <fieldset className="space-y-3 rounded-xl border p-3">
            <legend className="px-1 text-sm font-semibold">Période</legend>
            <div className="flex flex-wrap items-end gap-2">
              <div className="grid gap-1"><Label htmlFor="cp-du" className="text-xs">Du</Label><Input id="cp-du" type="date" className="h-9" value={du} onChange={(e) => setDu(e.target.value)} /></div>
              <div className="grid gap-1"><Label htmlFor="cp-au" className="text-xs">Au</Label><Input id="cp-au" type="date" className="h-9" value={au} onChange={(e) => setAu(e.target.value)} /></div>
            </div>
            {trop && <p role="alert" className="text-xs font-medium text-destructive">La période ne peut pas dépasser un an.</p>}
            <div role="group" aria-label="Jours de la semaine" className="flex flex-wrap gap-1.5">
              {JOURS_SEMAINE.map(([j, court, long]) => {
                const on = jours.includes(j);
                return (
                  <button key={j} type="button" aria-pressed={on} aria-label={long} title={long}
                    onClick={() => setJours((l) => (on ? l.filter((x) => x !== j) : [...l, j]))}
                    className={cn("size-9 rounded-full border text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>{court}</button>
                );
              })}
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[#004990]" checked={sansFeries} onChange={(e) => setSansFeries(e.target.checked)} />Sauter les jours fériés</label>
          </fieldset>

          <fieldset className="space-y-2 rounded-xl border p-3">
            <legend className="px-1 text-sm font-semibold">Ajouter une date précise</legend>
            <div className="flex flex-wrap items-end gap-2">
              <div className="grid gap-1"><Label htmlFor="cp-date" className="text-xs">Date</Label><Input id="cp-date" type="date" className="h-9" value={uneDate} onChange={(e) => setUneDate(e.target.value)} /></div>
              <Button type="button" variant="outline" disabled={!uneDate || uneDate === source} onClick={() => { setExtra((l) => (l.includes(uneDate) ? l : [...l, uneDate])); setExclues((s) => { const n = new Set(s); n.delete(uneDate); return n }); setUneDate("") }}><Plus aria-hidden="true" />Ajouter</Button>
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Dates choisies <span className="font-normal text-muted-foreground">· {choisies.length} sur {candidates.length} (clique une date pour la retirer)</span></legend>
            {candidates.length === 0 ? <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Aucune date dans cette période.</p> : (
              <ul className="flex max-h-64 flex-wrap gap-1.5 overflow-y-auto rounded-xl border p-2">
                {candidates.map((k) => { const on = !exclues.has(k); const deja = !!entries[k]; return (
                  <li key={k}>
                    <button type="button" aria-pressed={on} onClick={() => basculer(k)}
                      className={cn("rounded-lg border px-2 py-1 text-xs tabular-nums first-letter:uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        on ? "border-[#004990] bg-[#e5eff9] text-[#111111]" : "bg-card text-muted-foreground line-through", deja && on && "border-dashed border-[#b07d00]")}>
                      {courte(k)}{deja ? " · déjà saisie" : ""}
                    </button>
                  </li>
                ) })}
              </ul>
            )}
            {dejaSaisies.length > 0 && (
              <label className="flex items-start gap-2 rounded-xl border border-[#b07d00] bg-[#fff6d6] p-2 text-sm text-[#111111]">
                <input type="checkbox" className="mt-0.5 size-4 accent-[#004990]" checked={remplacer} onChange={(e) => setRemplacer(e.target.checked)} />
                <span>Remplacer les {dejaSaisies.length} journée(s) déjà saisie(s). Sinon, elles sont conservées telles quelles.</span>
              </label>
            )}
          </fieldset>

          <Button type="submit" className="w-full" disabled={nbCopie <= 0}><Copy aria-hidden="true" />Copier sur {nbCopie} journée{nbCopie > 1 ? "s" : ""}</Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- Paramètres ---------- */
const TAUX_LABELS: [keyof Taux, string][] = [
  ["km", "Taux au km"], ["dejeuner", "Déjeuner"], ["diner", "Dîner"], ["souper", "Souper"],
  ["fauxFrais", "Faux frais"], ["hebergementParente", "Hébergement parenté"], ["fauxFraisParente", "Faux frais parenté"],
];
function SettingsSheet({ open, onOpenChange, settings, onSave, admin, onAdmin }: { open: boolean; onOpenChange: (o: boolean) => void; settings: Settings; onSave: (s: Settings) => void; admin: boolean; onAdmin: () => void }) {
  const [s, setS] = useState(settings);
  const [newDepot, setNewDepot] = useState("");
  useEffect(() => { if (open) setS(settings) }, [open, settings]);
  const charteRows = Object.entries(s.charte).sort((a, b) => a[0].localeCompare(b[0], "fr", { numeric: true }));
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Paramètres</SheetTitle>
          <SheetDescription className="sr-only">Profil et charte du domicile</SheetDescription>
        </SheetHeader>
        <form className="space-y-6 px-4 pb-6" onSubmit={(ev) => { ev.preventDefault(); onSave(s) }}>
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold">Profil</legend>
            <div className="grid gap-1"><Label htmlFor="nom" className="text-xs">Nom</Label><Input id="nom" value={s.nom} onChange={(e) => setS({ ...s, nom: e.target.value })} /></div>
            <div className="grid gap-1">
              <Label htmlFor="region" className="text-xs">Région (port d'attache)</Label>
              <Select value={s.region} onValueChange={(v) => setS({ ...s, region: v as Settings["region"] })}>
                <SelectTrigger id="region" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Montréal">Montréal · 555 McArthur</SelectItem>
                  <SelectItem value="Québec">Québec · 6700 Pierre-Bertrand</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </fieldset>
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold">Adresses pour le calcul des km</legend>
            <div className="grid gap-1">
              <Label htmlFor="adr-dom" className="text-xs">Adresse du domicile</Label>
              <Input id="adr-dom" autoComplete="street-address" placeholder="No, rue, ville, code postal" value={s.domicile} onChange={(e) => setS({ ...s, domicile: e.target.value })} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="adr-chef" className="text-xs">Adresse du bureau chef</Label>
              <Input id="adr-chef" placeholder="No, rue, ville, code postal" value={s.bureauChef} onChange={(e) => setS({ ...s, bureauChef: e.target.value })} />
            </div>
            <p className="text-xs text-muted-foreground">Les distances sont calculées avec OpenStreetMap (itinéraire routier le plus court). Ton adresse reste dans ton compte : seul toi y as accès.</p>
          </fieldset>
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold">Km du domicile par dépôt <span className="font-normal text-muted-foreground">(anciennes journées seulement)</span></legend>
            <ul className="divide-y rounded-xl border">
              {charteRows.length === 0 && <li className="p-3 text-sm text-muted-foreground">Aucun dépôt</li>}
              {charteRows.map(([code, km]) => (
                <li key={code} className="flex items-center gap-2 p-2">
                  <span className="flex-1 text-sm"><span className="font-medium tabular-nums">{code}</span> <span className="text-muted-foreground">· {depotByCode.get(code)?.bureau ?? ""}</span></span>
                  <Input aria-label={`Km domicile vers ${depotByCode.get(code)?.bureau ?? code}`} type="number" min={0} className="h-8 w-24 tabular-nums" value={String(km)}
                    onChange={(e) => { const n = parseFloat(e.target.value); setS({ ...s, charte: { ...s.charte, [code]: Number.isFinite(n) ? n : 0 } }) }} />
                  <Button type="button" variant="ghost" size="icon" aria-label={`Retirer ${depotByCode.get(code)?.bureau ?? code}`}
                    onClick={() => { const c = { ...s.charte }; delete c[code]; setS({ ...s, charte: c }) }}><X /></Button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <Select value={newDepot} onValueChange={setNewDepot}>
                <SelectTrigger className="flex-1" aria-label="Dépôt à ajouter"><SelectValue placeholder="Ajouter un dépôt" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {depotsSorted.filter((d) => !(d.code in s.charte)).map((d) => <SelectItem key={d.code} value={d.code}>{d.code} · {d.bureau}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" disabled={!newDepot} onClick={() => { setS({ ...s, charte: { ...s.charte, [newDepot]: 0 } }); setNewDepot("") }}><Plus aria-hidden="true" />Ajouter</Button>
            </div>
          </fieldset>
          <Button type="submit" className="w-full">Enregistrer les paramètres</Button>
          {admin && <Button type="button" variant="outline" className="w-full" onClick={onAdmin}>Administration générale (privé)</Button>}
        </form>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- Montants alloués (périodes datées) ---------- */
function RatesSheet({ open, onOpenChange, periodes, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; periodes: PeriodeTaux[]; onSave: (p: PeriodeTaux[]) => void }) {
  const [list, setList] = useState(periodes);
  useEffect(() => { if (open) setList(periodes) }, [open, periodes]);
  const dates = list.map((p) => p.debut);
  const doublon = dates.some((d, i) => dates.indexOf(d) !== i);
  const invalide = dates.some((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d));
  const upd = (i: number, p: Partial<PeriodeTaux>) => setList((l) => l.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Montants alloués</SheetTitle>
          <SheetDescription>Chaque journée utilise les montants de la période en vigueur à sa date.</SheetDescription>
        </SheetHeader>
        <form className="space-y-4 px-4 pb-6" onSubmit={(ev) => { ev.preventDefault(); if (!doublon && !invalide) onSave([...list].sort((a, b) => a.debut.localeCompare(b.debut))) }}>
          {list.map((p, i) => (
            <fieldset key={i} className="space-y-3 rounded-xl border p-3">
              <legend className="px-1 text-sm font-semibold">Période {i + 1}</legend>
              <div className="flex items-end gap-2">
                <div className="grid flex-1 gap-1">
                  <Label htmlFor={`deb-${i}`} className="text-xs">En vigueur à partir du</Label>
                  <Input disabled id={`deb-${i}`} type="date" value={p.debut} onChange={(e) => upd(i, { debut: e.target.value })} className="h-9" />
                </div>
                {false && list.length > 1 && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setList((l) => l.filter((_, j) => j !== i))}><Trash2 aria-hidden="true" />Retirer</Button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {TAUX_LABELS.map(([k, l]) => (
                  <NumField key={k} id={`t-${i}-${k}`} label={l} step="0.01" suffix={k === "km" ? "$/km" : "$"} value={String(p.taux[k])}
                    onChange={(v) => { const n = parseFloat(v.replace(",", ".")); upd(i, { taux: { ...p.taux, [k]: Number.isFinite(n) && n >= 0 ? n : 0 } }) }} />
                ))}
              </div>
            </fieldset>
          ))}
          {(doublon || invalide) && <p role="alert" className="text-sm font-medium text-destructive">{doublon ? "Deux périodes ont la même date de début." : "Chaque période doit avoir une date de début."}</p>}
          <Button type="button" variant="outline" className="w-full" disabled
            onClick={() => setList((l) => { const last = [...l].sort((a, b) => a.debut.localeCompare(b.debut)).at(-1); return [...l, { debut: iso(new Date()), taux: { ...(last?.taux ?? TAUX_DEFAUT) } }] })}>
            <Plus aria-hidden="true" />Nouvelle période de taux
          </Button>
          <p className="text-sm text-muted-foreground">Montants officiels en lecture seule. Seul l’administrateur peut les modifier dans Paramètres.</p>
        </form>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- Comptes de dépenses ---------- */
const courte = (k: string) => fromIso(k).toLocaleDateString("fr-CA", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
function totalDe(dates: string[], daily: Map<string, Calc>) { return dates.reduce((a, d) => add(a, daily.get(d) ?? ZERO), ZERO) }
function periodeDe(dates: string[]) {
  if (!dates.length) return "Aucune journée";
  const f = (k: string) => fromIso(k).toLocaleDateString("fr-CA", { day: "numeric", month: "short", year: "numeric" });
  return dates.length === 1 ? f(dates[0]) : `${f(dates[0])} au ${f(dates[dates.length - 1])}`;
}

/* ---------- Détail par journée (pour recopier dans le système de Postes Canada) ---------- */
interface TrajetDetail { type: string; de: string; deAdr: string; a: string; aAdr: string; calcul: string; km: number }
interface Detail { depot: string; depotAdresse: string; statut: string; trajets: TrajetDetail[]; repas: { nom: string; montant: number }[]; autres: { nom: string; valeur: string }[]; remarques: string; calc: Calc }
function detailJour(date: string, e: Entry, s: Settings): Detail {
  const t = tauxPour(date, s); const dep = depotsPour(date).find(d => d.code === e.depot);
  const depLib = dep ? `${dep.code} · ${dep.bureau}` : e.depot || "—";
  const depAdr = dep ? adresseDepot(dep) : "";
  const origAdr = (o: Origine) => (o === "chef" ? s.bureauChef : s.domicile).trim();
  const trajets: TrajetDetail[] = [];
  if (trajetSaisi(e)) {
    const dpt: Origine = e.depart ?? "chef"; const ret: Origine = e.retour ?? dpt;
    if (e.kmAller > 0) trajets.push({ type: "Aller", de: ORIGINE_LABEL[dpt], deAdr: origAdr(dpt), a: depLib, aAdr: depAdr, calcul: "", km: kmEntier(e.kmAller) });
    if (e.kmRetour > 0) trajets.push({ type: "Retour", de: depLib, deAdr: depAdr, a: ORIGINE_LABEL[ret], aAdr: origAdr(ret), calcul: "", km: kmEntier(e.kmRetour) });
  } else if (e.kmSource === "calcule" && e.kmCalcule) {
    trajets.push({ type: "Aller-retour", de: "Départ", deAdr: "", a: depLib, aAdr: depAdr, calcul: "", km: kmEntier(e.kmCalcule) });
  } else {
    if (e.trajetsPA) { const k = kmEntier(chartKm(dep, s.region)); trajets.push({ type: "Port d'attache", de: `Port d'attache ${s.region}`, deAdr: origAdr("chef"), a: depLib, aAdr: depAdr, calcul: `${e.trajetsPA} × ${k} km = `, km: k * e.trajetsPA }) }
    if (e.trajetsDom) { const k = kmEntier(s.charte[e.depot]); trajets.push({ type: "Domicile", de: "Domicile", deAdr: origAdr("domicile"), a: depLib, aAdr: depAdr, calcul: `${e.trajetsDom} × ${k} km = `, km: k * e.trajetsDom }) }
  }
  if (e.kmAutre) trajets.push({ type: "Autre", de: "—", deAdr: "", a: "—", aAdr: "", calcul: "", km: kmEntier(e.kmAutre) });
  const repas = ([["Déjeuner", e.dejeuner, t.dejeuner], ["Dîner", e.diner, t.diner], ["Souper", e.souper, t.souper], ["Faux frais", e.fauxFrais, t.fauxFrais]] as const)
    .filter(([, on]) => on).map(([nom, , montant]) => ({ nom, montant }));
  const autres: { nom: string; valeur: string }[] = [];
  if (e.location) autres.push({ nom: "Location auto", valeur: money(e.location) });
  if (e.essence) autres.push({ nom: "Essence", valeur: money(e.essence) });
  if (e.hotel) autres.push({ nom: "Hôtel", valeur: money(e.hotel) });
  if (e.hebParente) autres.push({ nom: "Hébergement parenté", valeur: `${e.hebParente} nuit${e.hebParente > 1 ? "s" : ""} × ${money(t.hebergementParente)} = ${money(e.hebParente * t.hebergementParente)}` });
  if (e.ffParente) autres.push({ nom: "Faux frais parenté", valeur: `${e.ffParente} × ${money(t.fauxFraisParente)} = ${money(e.ffParente * t.fauxFraisParente)}` });
  if (e.autres) autres.push({ nom: "Autres", valeur: money(e.autres) });
  return { depot: depLib, depotAdresse: depAdr, statut: statutsPour(date).find((x) => x.code === e.statut)?.label ?? e.statut, trajets, repas, autres, remarques: e.remarques.trim(), calc: calc(e, s, date) };
}
const lieu = (nom: string, adr: string) => (adr ? `${nom} — ${adr}` : nom);
function texteJour(date: string, d: Detail): string {
  const l: string[] = [`${longDate(fromIso(date))} — Total ${money(d.calc.total)}`];
  l.push(`Dépôt : ${d.depot}${d.depotAdresse ? ` (${d.depotAdresse})` : ""}`);
  if (d.statut) l.push(`Statut : ${d.statut}`);
  for (const t of d.trajets) l.push(t.type === "Autre" ? `Autre trajet : ${t.km.toLocaleString("fr-CA")} km` : `Trajet ${t.type} : de ${lieu(t.de, t.deAdr)} → à ${lieu(t.a, t.aAdr)} · ${t.calcul}${t.km.toLocaleString("fr-CA")} km`);
  if (d.trajets.length) l.push(`Kilométrage : ${kmFmt(d.calc.km)} = ${money(d.calc.montantKm)}`);
  l.push(`Per diem : ${d.repas.length ? d.repas.map((r) => `${r.nom} ${money(r.montant)}`).join(", ") : "aucun"}`);
  for (const a of d.autres) l.push(`${a.nom} : ${a.valeur}`);
  if (d.remarques) l.push(`Remarques : ${d.remarques}`);
  return l.join("\n");
}
async function copierTexte(txt: string, quoi: string) {
  try { await navigator.clipboard.writeText(txt); toast.success(`${quoi} copié${quoi.startsWith("Adresse") ? "e" : ""}`, { description: "Prêt à coller." }) }
  catch { toast.error("Copie impossible", { description: "Le navigateur a refusé l'accès au presse-papiers." }) }
}
function AdresseLigne({ libelle, nom, adresse, couleur, quand }: { libelle: string; nom: string; adresse: string; couleur: string; quand: string }) {
  return (
    <div className="flex items-start gap-1.5">
      <MapPin className={cn("mt-1 size-3.5 shrink-0", couleur)} aria-hidden="true" />
      <p className="min-w-0 flex-1 py-0.5"><span className="font-medium">{libelle} :</span> {lieu(nom, adresse)}</p>
      {adresse && (
        <Button type="button" variant="ghost" size="sm" className="h-7 shrink-0 px-2 text-xs" onClick={() => copierTexte(adresse, `Adresse de ${libelle.toLowerCase()}`)}
          aria-label={`Copier l'adresse de ${libelle.toLowerCase()} du ${quand}`}><ClipboardCopy aria-hidden="true" />Copier</Button>
      )}
    </div>
  );
}
function DetailJourCard({ date, detail }: { date: string; detail: Detail }) {
  const d = detail; const quand = courte(date);
  return (
    <article aria-labelledby={`dj-${date}`} className="rounded-xl border bg-card p-3">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-2">
        <div>
          <h3 id={`dj-${date}`} className="text-sm font-semibold first-letter:uppercase">{longDate(fromIso(date))}</h3>
          <p className="text-xs text-muted-foreground">{d.depot}{d.statut ? ` · ${d.statut}` : ""}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold tabular-nums text-primary">{money(d.calc.total)}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => copierTexte(texteJour(date, d), "Détail de la journée")} aria-label={`Copier le détail du ${quand}`}><ClipboardCopy aria-hidden="true" />Copier</Button>
        </div>
      </div>
      <dl className="mt-2 grid gap-3 text-sm">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Trajets · {kmFmt(d.calc.km)} · {money(d.calc.montantKm)}</dt>
          {d.trajets.length === 0 ? <dd className="text-muted-foreground">Aucun trajet</dd> : d.trajets.map((t, i) => (
            <dd key={i} className="mt-1 rounded-lg bg-muted/60 p-2">
              <p className="text-xs font-medium">{t.type === "Autre" ? "Autre trajet" : t.type} · {t.calcul}<span className="tabular-nums">{t.km.toLocaleString("fr-CA")} km</span></p>
              {t.type !== "Autre" && <>
                <AdresseLigne libelle="Départ" nom={t.de} adresse={t.deAdr} couleur="text-[#2e7d32]" quand={quand} />
                <AdresseLigne libelle="Arrivée" nom={t.a} adresse={t.aAdr} couleur="text-[#ca261a]" quand={quand} />
              </>}
            </dd>
          ))}
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Per diem · {money(d.calc.subsistance)}</dt>
          <dd className="mt-1 flex flex-wrap gap-1.5">
            {d.repas.length === 0 ? <span className="text-muted-foreground">Aucun</span> : d.repas.map((r) => (
              <Badge key={r.nom} variant="outline" className="text-foreground">✓ {r.nom} · <span className="tabular-nums">{money(r.montant)}</span></Badge>
            ))}
          </dd>
        </div>
        {d.autres.length > 0 && (
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Longue durée / autres · {money(d.calc.longue)}</dt>
            {d.autres.map((a) => <dd key={a.nom} className="flex justify-between gap-2"><span>{a.nom}</span><span className="tabular-nums">{a.valeur}</span></dd>)}
          </div>
        )}
        {d.remarques && (
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Remarques</dt>
            <dd className="whitespace-pre-wrap">{d.remarques}</dd>
          </div>
        )}
      </dl>
    </article>
  );
}

function ComptesSheet({ open, onOpenChange, comptes, entries, settings, daily, year, onSave, onDelete, onPrint }: {
  open: boolean; onOpenChange: (o: boolean) => void; comptes: Compte[]; entries: Record<string, Entry>; settings: Settings; daily: Map<string, Calc>; year: number;
  onSave: (c: Compte) => boolean; onDelete: (id: string) => boolean; onPrint: (c: Compte) => void;
}) {
  const [edit, setEdit] = useState<Compte | null>(null);
  const [vue, setVue] = useState<"detail" | "resume">("detail");
  const [du, setDu] = useState(""); const [au, setAu] = useState(""); const [uneDate, setUneDate] = useState("");
  useEffect(() => { if (!open) setEdit(null) }, [open]);

  const prises = useMemo(() => {
    const m = new Map<string, string>(); for (const c of comptes) if (c.id !== edit?.id) for (const d of c.dates) m.set(d, c.nom); return m;
  }, [comptes, edit?.id]);
  const libres = useMemo(() => Object.keys(entries).filter((k) => !prises.has(k)).sort(), [entries, prises]);

  const nouveau = () => {
    const premier = libres.find((k) => k.startsWith(String(year))) ?? libres[0] ?? `${year}-01-01`;
    const today = iso(new Date());
    setDu(premier); setAu(today > premier ? today : premier); setUneDate("");
    setEdit({ id: crypto.randomUUID(), nom: `Compte ${comptes.length + 1}`, dates: [], statut: "attente", creeLe: today, payeLe: "" });
  };
  const ouvrir = (c: Compte) => { setDu(c.dates[0] ?? ""); setAu(c.dates.at(-1) ?? ""); setUneDate(""); setEdit({ ...c }) };

  const ajouter = (liste: string[]) => {
    if (!edit) return;
    const set = new Set(edit.dates); let ajout = 0, deja = 0, vides = 0;
    for (const k of liste) {
      if (set.has(k)) continue;
      if (!entries[k]) { vides++; continue }
      if (prises.has(k)) { deja++; continue }
      set.add(k); ajout++;
    }
    setEdit({ ...edit, dates: [...set].sort() });
    const notes = [deja && `${deja} déjà dans un autre compte`, liste.length === 1 && vides && "aucune saisie ce jour-là"].filter(Boolean).join(" · ");
    if (ajout) toast.success(`${ajout} journée${ajout > 1 ? "s" : ""} ajoutée${ajout > 1 ? "s" : ""}`, notes ? { description: notes } : undefined);
    else toast.info("Aucune journée ajoutée", { description: notes || "Aucune journée saisie dans cette période." });
  };
  const ajouterPeriode = () => {
    if (!du || !au || du > au) return;
    const l: string[] = []; for (let d = fromIso(du); d <= fromIso(au); d.setDate(d.getDate() + 1)) l.push(iso(d));
    ajouter(l);
  };

  const enregistrer = (c: Compte, msg: string) => { if (onSave(c)) { toast.success(msg); setEdit(c); return true } return false };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{edit ? (comptes.some((c) => c.id === edit.id) ? edit.nom : "Nouveau compte de dépenses") : "Comptes de dépenses"}</SheetTitle>
          <SheetDescription>{edit ? "Ajoutez une période et/ou des dates précises. Approuvez lorsque le compte est payé : ses journées deviennent vertes." : "Regroupez vos journées en comptes, suivez ceux qui sont payés et imprimez le rapport."}</SheetDescription>
        </SheetHeader>

        {!edit ? (
          <div className="space-y-4 px-4 pb-6">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="w-full sm:flex-1" onClick={nouveau}><Plus aria-hidden="true" />Nouveau compte de dépenses</Button>
              <Button variant="outline" className="w-full sm:w-auto" onClick={() => onOpenChange(false)}><X aria-hidden="true" />Fermer</Button>
            </div>
            {comptes.length === 0 ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Aucun compte pour l'instant.</p> : (
              <ul className="space-y-2">
                {[...comptes].sort((a, b) => (b.dates[0] ?? "").localeCompare(a.dates[0] ?? "")).map((c) => {
                  const t = totalDe(c.dates, daily); const paye = c.statut === "paye";
                  return (
                    <li key={c.id} className={cn("rounded-xl border p-3", paye ? "border-[#9dd099] bg-[#9dd099]/25" : "border-2 border-dashed border-[#004990]")}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{c.nom}</p>
                          <p className="text-xs text-muted-foreground">{periodeDe(c.dates)} · {c.dates.length} jour{c.dates.length > 1 ? "s" : ""}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold tabular-nums">{money(t.total)}</p>
                          {paye ? <Badge className="bg-[#9dd099] text-[#111111]">Payé{c.payeLe ? ` le ${fromIso(c.payeLe).toLocaleDateString("fr-CA", { day: "numeric", month: "short", year: "numeric" })}` : ""}</Badge>
                            : <Badge variant="outline" className="border-[#004990] text-foreground">En attente</Badge>}
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => ouvrir(c)}><Pencil aria-hidden="true" />Ouvrir</Button>
                        {!paye && <Button size="sm" className="bg-[#9dd099] text-[#111111] hover:bg-[#8cc488]" onClick={() => onSave({ ...c, statut: "paye", payeLe: iso(new Date()) }) && toast.success(`${c.nom} marqué payé`)}><CircleCheck aria-hidden="true" />Approuver · payé</Button>}
                        <Button size="sm" variant="outline" onClick={() => onPrint(c)}><Printer aria-hidden="true" />Imprimer</Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : (() => {
          const t = totalDe(edit.dates, daily); const existe = comptes.some((c) => c.id === edit.id); const paye = edit.statut === "paye";
          return (
            <div className="space-y-5 px-4 pb-6">
              <div className="grid gap-1">
                <Label htmlFor="cpt-nom" className="text-xs">Nom ou numéro du compte</Label>
                <Input id="cpt-nom" value={edit.nom} onChange={(e) => setEdit({ ...edit, nom: e.target.value })} />
              </div>

              <fieldset className="space-y-2 rounded-xl border p-3">
                <legend className="px-1 text-sm font-semibold">Ajouter une période</legend>
                <div className="flex flex-wrap items-end gap-2">
                  <div className="grid gap-1"><Label htmlFor="cpt-du" className="text-xs">Du</Label><Input id="cpt-du" type="date" className="h-9" value={du} onChange={(e) => setDu(e.target.value)} /></div>
                  <div className="grid gap-1"><Label htmlFor="cpt-au" className="text-xs">Au</Label><Input id="cpt-au" type="date" className="h-9" value={au} onChange={(e) => setAu(e.target.value)} /></div>
                  <Button type="button" variant="outline" disabled={!du || !au || du > au} onClick={ajouterPeriode}><Plus aria-hidden="true" />Ajouter la période</Button>
                </div>
                <p className="text-xs text-muted-foreground">Seules les journées saisies, et pas déjà dans un autre compte, sont ajoutées.</p>
              </fieldset>
              <fieldset className="space-y-2 rounded-xl border p-3">
                <legend className="px-1 text-sm font-semibold">Ajouter une date précise</legend>
                <div className="flex flex-wrap items-end gap-2">
                  <div className="grid gap-1"><Label htmlFor="cpt-date" className="text-xs">Date</Label><Input id="cpt-date" type="date" className="h-9" value={uneDate} onChange={(e) => setUneDate(e.target.value)} /></div>
                  <Button type="button" variant="outline" disabled={!uneDate} onClick={() => ajouter([uneDate])}><Plus aria-hidden="true" />Ajouter la date</Button>
                </div>
              </fieldset>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div role="group" aria-label="Affichage des journées" className="inline-flex rounded-lg bg-muted p-1">
                  {([["detail", "Détail par journée"], ["resume", "Résumé"]] as const).map(([v, l]) => (
                    <button key={v} type="button" aria-pressed={vue === v} onClick={() => setVue(v)}
                      className={cn("min-h-8 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", vue === v ? "bg-card shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l}</button>
                  ))}
                </div>
                <Button type="button" variant="outline" size="sm" disabled={!edit.dates.length}
                  onClick={() => copierTexte(edit.dates.filter((d) => entries[d]).map((d) => texteJour(d, detailJour(d, entries[d], settings))).join("\n\n"), "Détail de toutes les journées")}>
                  <ClipboardCopy aria-hidden="true" />Copier tout
                </Button>
              </div>
              {vue === "detail" ? (
                <div className="space-y-2">
                  {edit.dates.length === 0 ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Ajoutez des dates : le détail de chaque journée s'affichera ici.</p>
                    : edit.dates.map((d) => entries[d] ? <DetailJourCard key={d} date={d} detail={detailJour(d, entries[d], settings)} /> : null)}
                </div>
              ) : (
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <caption className="sr-only">Journées du compte {edit.nom}</caption>
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col">Date</TableHead><TableHead scope="col">Dépôt</TableHead>
                      <TableHead scope="col" className="text-right">Km</TableHead><TableHead scope="col" className="text-right">Total</TableHead>
                      <TableHead scope="col"><span className="sr-only">Retirer</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {edit.dates.length === 0 && <TableRow><TableCell colSpan={5} className="py-6 text-center text-muted-foreground">Aucune journée dans ce compte.</TableCell></TableRow>}
                    {edit.dates.map((d) => { const c = daily.get(d) ?? ZERO; return (
                      <TableRow key={d}>
                        <TableHead scope="row" className="font-medium first-letter:uppercase">{courte(d)}</TableHead>
                        <TableCell>{(() => { const dep = depotByCode.get(entries[d]?.depot ?? ""); return dep
                          ? <><span className="font-medium">{dep.code} · {dep.bureau}</span><span className="block text-xs text-muted-foreground">{adresseDepot(dep)}</span></>
                          : entries[d]?.depot || "—" })()}</TableCell>
                        <TableCell className="text-right tabular-nums">{c.km.toLocaleString("fr-CA")}</TableCell>
                        <TableCell className="text-right tabular-nums">{money(c.total)}</TableCell>
                        <TableCell className="w-10"><Button variant="ghost" size="icon" aria-label={`Retirer le ${courte(d)}`} onClick={() => setEdit({ ...edit, dates: edit.dates.filter((x) => x !== d) })}><X /></Button></TableCell>
                      </TableRow>
                    ) })}
                  </TableBody>
                </Table>
              </div>
              )}

              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {([["Kilométrage", `${money(t.montantKm)}`, kmFmt(t.km)], ["Subsistance", money(t.subsistance), ""], ["Longue durée / autres", money(t.longue), ""], ["Total", money(t.total), `${edit.dates.length} jour${edit.dates.length > 1 ? "s" : ""}`]] as const).map(([l, v, sub], i) => (
                  <div key={l} className={cn("rounded-xl border p-2", i === 3 && "border-[#004990] bg-[#004990] text-white")}>
                    <dt className="text-xs">{l}</dt><dd className="text-lg font-semibold tabular-nums">{v}</dd>{sub && <dd className={cn("text-xs tabular-nums", i === 3 ? "text-white/85" : "text-muted-foreground")}>{sub}</dd>}
                  </div>
                ))}
              </dl>

              <fieldset className={cn("space-y-2 rounded-xl p-3", paye ? "bg-[#9dd099]/30 border border-[#9dd099]" : "border")}>
                <legend className="px-1 text-sm font-semibold">Paiement</legend>
                {paye ? (
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="grid gap-1"><Label htmlFor="cpt-paye" className="text-xs">Payé le</Label><Input id="cpt-paye" type="date" className="h-9" value={edit.payeLe} onChange={(e) => setEdit({ ...edit, payeLe: e.target.value })} /></div>
                    <Button type="button" variant="outline" onClick={() => enregistrer({ ...edit, statut: "attente", payeLe: "" }, "Paiement annulé")}><Undo2 aria-hidden="true" />Annuler le paiement</Button>
                  </div>
                ) : <p className="text-sm text-muted-foreground">En attente. Approuvez une fois le remboursement reçu : les journées deviendront vertes au calendrier.</p>}
              </fieldset>

              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" disabled={!edit.nom.trim()} onClick={() => enregistrer(edit, "Compte enregistré")}><Save aria-hidden="true" />Enregistrer</Button>
                {!paye && <Button type="button" disabled={!edit.dates.length || !edit.nom.trim()} className="bg-[#9dd099] text-[#111111] hover:bg-[#8cc488]"
                  onClick={() => enregistrer({ ...edit, statut: "paye", payeLe: iso(new Date()) }, "Compte approuvé : journées marquées payées")}><CircleCheck aria-hidden="true" />Approuver · payé</Button>}
                <Button type="button" variant="outline" disabled={!edit.dates.length} onClick={() => { if (enregistrer(edit, "Compte enregistré")) onPrint(edit) }}><Printer aria-hidden="true" />Imprimer</Button>
                <Button type="button" variant="ghost" onClick={() => setEdit(null)}>Retour à la liste</Button>
                {existe && <Button type="button" variant="ghost" className="ml-auto text-destructive" onClick={() => { if (window.confirm(`Supprimer « ${edit.nom} » ? Les journées redeviendront non réclamées (les saisies sont conservées).`) && onDelete(edit.id)) { toast.success("Compte supprimé"); setEdit(null) } }}><Trash2 aria-hidden="true" />Supprimer</Button>}
              </div>
            </div>
          );
        })()}
      </SheetContent>
    </Sheet>
  );
}

/* ---------- Rapport imprimable ---------- */
function RapportImpression({ compte, entries, settings, daily }: { compte: Compte; entries: Record<string, Entry>; settings: Settings; daily: Map<string, Calc> }) {
  const t = totalDe(compte.dates, daily);
  const statutLabel = (c: string, date: string) => statutsPour(date).find((s) => s.code === c)?.label ?? c;
  return (
    <div id="rapport-impression" lang="fr-CA">
      <div className="rpt-head">
        <div><p className="rpt-brand">Postes Canada</p><h1>Déclaration des frais encourus</h1></div>
        <div className="rpt-meta">
          <p><b>{compte.nom}</b></p>
          <p>{settings.nom} · Port d'attache : {settings.region}</p>
          {settings.bureauChef && <p>Bureau chef : {settings.bureauChef}</p>}
          <p>Période : {periodeDe(compte.dates)}</p>
          <p>Statut : {compte.statut === "paye" ? `Payé${compte.payeLe ? ` le ${fromIso(compte.payeLe).toLocaleDateString("fr-CA")}` : ""}` : "En attente de paiement"}</p>
        </div>
      </div>
      <table>
        <thead>
          <tr><th>Date</th><th>Dépôt</th><th>Statut</th><th>Km</th><th>Kilométrage</th><th>Repas / faux frais</th><th>Longue durée / autres</th><th>Total</th><th>Remarques</th></tr>
        </thead>
        <tbody>
          {compte.dates.map((d) => { const e = entries[d]; const c = daily.get(d) ?? ZERO; const dep = e ? depotsPour(d).find(x => x.code === e.depot) : undefined;
            const repas = e ? [e.dejeuner && "Déj.", e.diner && "Dîn.", e.souper && "Soup.", e.fauxFrais && "FF"].filter(Boolean).join(", ") : "";
            return (
              <tr key={d}>
                <td>{courte(d)}</td><td>{e?.depot ? <>{e.depot}{dep ? ` ${dep.bureau}` : ""}{dep && <small><br />{adresseDepot(dep)}</small>}{e.depart && trajetSaisi(e) && <small><br />Aller {ORIGINE_LABEL[e.depart]} → dépôt : {kmFmt(e.kmAller)} · Retour dépôt → {ORIGINE_LABEL[e.retour ?? e.depart]} : {kmFmt(e.kmRetour)}</small>}</> : "—"}</td><td>{e?.statut ? statutLabel(e.statut, d) : "—"}</td>
                <td className="n">{c.km.toLocaleString("fr-CA")}</td><td className="n">{money(c.montantKm)}</td>
                <td className="n">{money(c.subsistance)}{repas ? <small> ({repas})</small> : null}</td><td className="n">{money(c.longue)}</td>
                <td className="n"><b>{money(c.total)}</b></td><td>{e?.remarques ?? ""}</td>
              </tr>
            ) })}
        </tbody>
        <tfoot>
          <tr><th colSpan={3}>Total · {compte.dates.length} jour{compte.dates.length > 1 ? "s" : ""}</th><td className="n">{t.km.toLocaleString("fr-CA")}</td><td className="n">{money(t.montantKm)}</td><td className="n">{money(t.subsistance)}</td><td className="n">{money(t.longue)}</td><td className="n"><b>{money(t.total)}</b></td><td /></tr>
        </tfoot>
      </table>
      <section className="rpt-detail">
        <h2>Détail par journée</h2>
        {compte.dates.map((d) => { const e = entries[d]; if (!e) return null; const x = detailJour(d, e, settings); return (
          <div key={d} className="rpt-jour">
            <p className="rpt-jour-t"><b>{courte(d)}</b> · {x.depot}{x.statut ? ` · ${x.statut}` : ""} <span className="n">Total {money(x.calc.total)}</span></p>
            {x.trajets.map((t, i) => <p key={i}>{t.type === "Autre" ? `Autre trajet : ${t.km.toLocaleString("fr-CA")} km` : <>Trajet {t.type} : <b>De</b> {lieu(t.de, t.deAdr)} <b>→ À</b> {lieu(t.a, t.aAdr)} · {t.calcul}{t.km.toLocaleString("fr-CA")} km</>}</p>)}
            <p>Per diem : {x.repas.length ? x.repas.map((r) => `${r.nom} ${money(r.montant)}`).join(" · ") : "aucun"}</p>
            {x.autres.length > 0 && <p>{x.autres.map((a) => `${a.nom} : ${a.valeur}`).join(" · ")}</p>}
            {x.remarques && <p>Remarques : {x.remarques}</p>}
          </div>
        ) })}
      </section>
      <div className="rpt-sign"><p>Signature de l'employé</p><p>Signature du gestionnaire</p></div>
      <p className="rpt-foot">Imprimé le {new Date().toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" })}</p>
    </div>
  );
}
