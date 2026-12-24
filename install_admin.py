from pathlib import Path
p=Path('src/pages/home.tsx')
s=p.read_text(encoding='utf-8')
def change(a,b,n=1):
 global s
 count=s.count(a)
 if count<n: raise RuntimeError(f'Motif absent ({count}): {a[:90]}')
 s=s.replace(a,b,n)
change('import { db } from "@/lib/firebase";', '''import { db, auth } from "@/lib/firebase";
import { AdminGeneral } from "@/components/admin-general";
import { lireConfiguration, suivreConfiguration, depotsPour, statutsPour, tauxGlobalPour, type ConfigurationGlobale } from "@/lib/global-config";''')
change('function tauxPour(date: string, s: Settings): Taux {\n  let t = s.tauxPeriodes[0]?.taux ?? TAUX_DEFAUT;\n  for (const p of s.tauxPeriodes) if (p.debut <= date) t = p.taux;\n  return t;\n}', '''function tauxPour(date: string, _s: Settings): Taux {
  void _s;
  return tauxGlobalPour(date);
}''')
change('const depotByCode = new Map(DEPOTS.map((d) => [d.code, d]));\nconst depotsSorted = [...DEPOTS].sort((a, b) => a.code.localeCompare(b.code, "fr", { numeric: true }));', '''let depotByCode = new Map(DEPOTS.map((d) => [d.code, d]));
let depotsSorted = [...DEPOTS].sort((a, b) => a.code.localeCompare(b.code, "fr", { numeric: true }));
function actualiserDepots(date: string) {
  const l = depotsPour(date);
  depotByCode = new Map(l.map(d => [d.code, d]));
  depotsSorted = [...l].sort((a,b) => a.code.localeCompare(b.code, 'fr', {numeric:true}));
}''')
change('function kmCharte(e: Entry, s: Settings) { return kmEntier(chartKm(depotByCode.get(e.depot), s.region)) * e.trajetsPA + kmEntier(s.charte[e.depot]) * e.trajetsDom }', 'function kmCharte(e: Entry, s: Settings, date: string) { return kmEntier(chartKm(depotsPour(date).find(d => d.code === e.depot), s.region)) * e.trajetsPA + kmEntier(s.charte[e.depot]) * e.trajetsDom }')
change('function kmTrajet(e: Entry, s: Settings) { return trajetSaisi(e) ? kmEntier(e.kmAller) + kmEntier(e.kmRetour) : e.kmSource === "calcule" ? kmEntier(e.kmCalcule) : kmCharte(e, s) }', 'function kmTrajet(e: Entry, s: Settings, date: string) { return trajetSaisi(e) ? kmEntier(e.kmAller) + kmEntier(e.kmRetour) : e.kmSource === "calcule" ? kmEntier(e.kmCalcule) : kmCharte(e, s, date) }')
change('const km = kmTrajet(e, s) + kmEntier(e.kmAutre);','const km = kmTrajet(e, s, date) + kmEntier(e.kmAutre);')
change('  const [ratesOpen, setRatesOpen] = useState(false);', '''  const [ratesOpen, setRatesOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [config, setConfig] = useState<ConfigurationGlobale>(() => lireConfiguration());
  const admin = auth.currentUser?.email?.toLowerCase() === 'surfr1982@gmail.com' && auth.currentUser?.emailVerified === true;
  useEffect(() => suivreConfiguration(setConfig, () => toast.error('Configuration générale indisponible')), []);
  void config;''')
change('  const selDepot = depotByCode.get(draft.depot);', '''  actualiserDepots(selected);
  const selDepot = depotByCode.get(draft.depot);
  const depotsJour = depotsSorted;
  const statutsJour = statutsPour(selected);''')
change('{depotsSorted.map((d) => <SelectItem', '{depotsJour.map((d) => <SelectItem')
change('{STATUTS.map((s) => <SelectItem', '{statutsJour.map((s) => <SelectItem')
change('<Button variant="outline" size="sm" onClick={() => setRatesOpen(true)}><BadgeDollarSign aria-hidden="true" />Montants alloués</Button>', '<Button variant="outline" size="sm" onClick={() => setRatesOpen(true)}><BadgeDollarSign aria-hidden="true" />Montants alloués</Button>')
change('      <RatesSheet open={ratesOpen} onOpenChange={setRatesOpen} periodes={settings.tauxPeriodes}\n        onSave={(tp) => { if (write((p) => ({ ...p, settings: { ...p.settings, tauxPeriodes: tp } }))) { toast.success("Montants enregistrés"); setRatesOpen(false) } }} />', '''      <RatesSheet open={ratesOpen} onOpenChange={setRatesOpen} periodes={config.versions.map(v => ({debut:v.debut,taux:v.taux}))}
        onSave={() => { toast.error('Seul l’administrateur peut modifier les montants officiels.'); }} />
      {admin && <AdminGeneral open={adminOpen} onOpenChange={setAdminOpen} config={config} />}''')
change('      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} settings={settings}', '''      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} settings={settings}
        admin={admin} onAdmin={() => { setSettingsOpen(false); setAdminOpen(true); }}''')
change('function SettingsSheet({ open, onOpenChange, settings, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; settings: Settings; onSave: (s: Settings) => void }) {', '''function SettingsSheet({ open, onOpenChange, settings, onSave, admin, onAdmin }: { open: boolean; onOpenChange: (o: boolean) => void; settings: Settings; onSave: (s: Settings) => void; admin: boolean; onAdmin: () => void }) {''')
change('          <Button type="submit" className="w-full">Enregistrer les paramètres</Button>', '''          <Button type="submit" className="w-full">Enregistrer les paramètres</Button>
          {admin && <Button type="button" variant="outline" className="w-full" onClick={onAdmin}>Administration générale (privé)</Button>}''')
change('  const t = tauxPour(date, s); const dep = depotByCode.get(e.depot);', '  const t = tauxPour(date, s); const dep = depotsPour(date).find(d => d.code === e.depot);')
change('statut: STATUTS.find((x) => x.code === e.statut)?.label ?? e.statut', 'statut: statutsPour(date).find((x) => x.code === e.statut)?.label ?? e.statut')
change('  const statutLabel = (c: string) => STATUTS.find((s) => s.code === c)?.label ?? c;', '  const statutLabel = (c: string, date: string) => statutsPour(date).find((s) => s.code === c)?.label ?? c;')
change('statutLabel(e.statut)', 'statutLabel(e.statut, d)')
change('const dep = e ? depotByCode.get(e.depot) : undefined;', 'const dep = e ? depotsPour(d).find(x => x.code === e.depot) : undefined;')
# Disallow personal rate changes: display read-only in RatesSheet
change('          <Button type="button" variant="outline" className="w-full"\n            onClick={() => setList', '          <Button type="button" variant="outline" className="w-full" disabled\n            onClick={() => setList')
change('<Button type="submit" className="w-full" disabled={doublon || invalide}>Enregistrer les montants</Button>', '<p className="text-sm text-muted-foreground">Montants officiels en lecture seule. Seul l’administrateur peut les modifier dans Paramètres.</p>')
# remove editing controls in rate editor (read only)
change('<Input id={`deb-${i}`} type="date"', '<Input disabled id={`deb-${i}`} type="date"')

# The old rate editor is view-only; users cannot save global amounts.
# Hide remove button entirely.
change('{list.length > 1 && (', '{false && list.length > 1 && (')
p.write_text(s,encoding='utf-8')
print('Modifié:',p)
