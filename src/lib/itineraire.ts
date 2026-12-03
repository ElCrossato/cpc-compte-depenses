// Calcul de distances routières avec OpenStreetMap (gratuit, sans clé) :
// - Nominatim pour trouver les coordonnées d'une adresse ;
// - OSRM pour l'itinéraire routier (on garde le plus court parmi les itinéraires proposés).
// Chaque résultat est gardé sur l'appareil : une même adresse n'est cherchée qu'une seule fois.
import type { Depot } from "@/data/reference";

type Coord = { lat: number; lon: number };
const GEO_KEY = "cpc:geo";
const KM_KEY = "cpc:km";

function lire<T>(cle: string): Record<string, T> {
  try { return JSON.parse(window.localStorage.getItem(cle) || "{}") as Record<string, T> } catch { return {} }
}
function ecrire<T>(cle: string, v: Record<string, T>) { try { window.localStorage.setItem(cle, JSON.stringify(v)) } catch { /* plein ou bloqué */ } }

const norm = (a: string) => a.trim().replace(/\s+/g, " ").toLowerCase();

const ABREV: [RegExp, string][] = [
  [/\bblvd\.?\b/gi, "boulevard"], [/\bboul\.?\b/gi, "boulevard"], [/\bavnue\b/gi, "avenue"], [/\bav\.?(?=\s)/gi, "avenue"],
  [/\bch\.?(?=\s)/gi, "chemin"], [/\bmtée\b/gi, "montée"], [/\bBoucherv\.\b/g, "Boucherville"], [/\bGatnieau\b/g, "Gatineau"],
];
const CP = /\b([A-Z]\d[A-Z])\s?(\d[A-Z]\d)\b/i;

/** « PDF Alma 160 av Saint-Joseph S, Alma G8B3E8 » → « 160 av Saint-Joseph S, Alma G8B 3E8 » */
export function adresseDepot(d: Depot): string {
  let a = d.adresse.replace(/^PDF\s+/i, "");
  if (a.toLowerCase().startsWith(d.bureau.toLowerCase() + " ")) a = a.slice(d.bureau.length + 1);
  return a.replace(CP, (_, x: string, y: string) => `${x.toUpperCase()} ${y.toUpperCase()}`).trim();
}
export const codePostal = (a: string) => a.match(CP)?.slice(1, 3).join(" ").toUpperCase() ?? "";

// Nominatim demande au plus 1 requête par seconde.
let file: Promise<unknown> = Promise.resolve();
function enFile<T>(f: () => Promise<T>): Promise<T> {
  const p = file.then(f, f); file = p.then(() => new Promise((r) => setTimeout(r, 1100)), () => new Promise((r) => setTimeout(r, 1100))); return p;
}
async function chercher(params: Record<string, string>): Promise<Coord | null> {
  const u = new URL("https://nominatim.openstreetmap.org/search");
  for (const [k, v] of Object.entries({ format: "jsonv2", limit: "1", countrycodes: "ca", "accept-language": "fr", ...params })) u.searchParams.set(k, v);
  const r = await enFile(() => fetch(u.toString()));
  if (!r.ok) throw new Error(`geocodage ${r.status}`);
  const j = (await r.json()) as { lat: string; lon: string }[];
  return j[0] ? { lat: parseFloat(j[0].lat), lon: parseFloat(j[0].lon) } : null;
}

export async function geocoder(adresse: string): Promise<Coord> {
  const cle = norm(adresse); const cache = lire<Coord>(GEO_KEY);
  if (cache[cle]) return cache[cle];
  let txt = adresse; for (const [re, s] of ABREV) txt = txt.replace(re, s);
  const cp = codePostal(txt); const sansCp = txt.replace(CP, "").replace(/[\s,]+$/, "").trim();
  const essais: Record<string, string>[] = [
    { q: `${sansCp}, Québec, Canada` },
    ...(cp ? [{ postalcode: cp }] : []),
    { q: `${sansCp.split(",").slice(1).join(",").trim() || sansCp}, Québec, Canada` }, // ville seulement
  ];
  for (const e of essais) {
    const c = await chercher(e);
    if (c) { cache[cle] = c; ecrire(GEO_KEY, cache); return c }
  }
  throw new Error("adresse introuvable");
}

/** Distance routière la plus courte (km, aller simple) entre deux adresses, arrondie au km supérieur. */
export async function distanceKm(de: string, vers: string): Promise<number> {
  const cle = `${norm(de)}→${norm(vers)}`; const cache = lire<number>(KM_KEY);
  if (typeof cache[cle] === "number") return Math.ceil(cache[cle]);
  const a = await geocoder(de); const b = await geocoder(vers);
  const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=false&alternatives=3`);
  if (!r.ok) throw new Error(`itineraire ${r.status}`);
  const j = (await r.json()) as { code: string; routes?: { distance: number }[] };
  if (j.code !== "Ok" || !j.routes?.length) throw new Error("aucun itinéraire");
  const km = Math.ceil(Math.min(...j.routes.map((x) => x.distance)) / 1000);
  cache[cle] = km; ecrire(KM_KEY, cache); return km;
}

export const lienGoogleMaps = (de: string, vers: string) =>
  `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(de)}&destination=${encodeURIComponent(vers)}&travelmode=driving`;
