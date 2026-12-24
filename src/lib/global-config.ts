import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { DEPOTS, STATUTS, TAUX_2026, TAUX_DEFAUT, type Depot, type Taux } from '@/data/reference';

export type StatutGlobal = { code: string; label: string };
export type VersionGlobale = { debut: string; depots: Depot[]; statuts: StatutGlobal[]; taux: Taux };
export type ConfigurationGlobale = { versions: VersionGlobale[] };
const debutInitial = '2000-01-01';
const defaults: ConfigurationGlobale = { versions: [
  { debut: debutInitial, depots: DEPOTS, statuts: [...STATUTS], taux: TAUX_2026 },
  { debut: '2027-01-01', depots: DEPOTS, statuts: [...STATUTS], taux: TAUX_DEFAUT },
] };
export const globalRef = doc(db, 'configuration', 'generale');
let active: ConfigurationGlobale = defaults;
export function lireConfiguration(): ConfigurationGlobale { return active; }
export function definirConfiguration(v: ConfigurationGlobale) { active = v; }
export function versionPour(date: string, config: ConfigurationGlobale = active): VersionGlobale {
  const ordered = [...config.versions].sort((a,b) => a.debut.localeCompare(b.debut));
  return ordered.filter(v => v.debut <= date).at(-1) ?? ordered[0] ?? defaults.versions[0];
}
export function depotsPour(date: string): Depot[] { return versionPour(date).depots; }
export function statutsPour(date: string): StatutGlobal[] { return versionPour(date).statuts; }
export function tauxGlobalPour(date: string): Taux { return versionPour(date).taux; }
export function suivreConfiguration(onChange: (c: ConfigurationGlobale) => void, onError: (e: Error) => void) {
  return onSnapshot(globalRef, snap => {
    const value = snap.data();
    if (!value) { definirConfiguration(defaults); onChange(defaults); return; }
    if (!Array.isArray(value.versions) || !value.versions.length) { onError(new Error('Configuration générale invalide')); return; }
    const versions = value.versions as VersionGlobale[];
    if (!versions.every(v => /^\d{4}-\d{2}-\d{2}$/.test(v.debut) && Array.isArray(v.depots) && Array.isArray(v.statuts) && v.taux)) {
      onError(new Error('Configuration générale invalide')); return;
    }
    const c = { versions }; definirConfiguration(c); onChange(c);
  }, onError);
}
export function enregistrerConfiguration(c: ConfigurationGlobale) {
  return setDoc(globalRef, { versions: c.versions, misAJour: serverTimestamp() });
}
