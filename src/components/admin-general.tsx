import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TAUX_DEFAUT, type Depot, type Taux } from '@/data/reference';
import { publierCategorie, versionPour, type ConfigurationGlobale, type StatutGlobal } from '@/lib/global-config';

const keys: { key: keyof Taux; label: string }[] = [
  { key: 'km', label: 'Kilométrage ($/km)' }, { key: 'dejeuner', label: 'Déjeuner' },
  { key: 'diner', label: 'Dîner' }, { key: 'souper', label: 'Souper' },
  { key: 'fauxFrais', label: 'Faux frais' }, { key: 'hebergementParente', label: 'Hébergement parenté' },
  { key: 'fauxFraisParente', label: 'Faux frais parenté' },
];
const isoToday = () => new Date().toLocaleDateString('en-CA');
export function AdminGeneral({ open, onOpenChange, config }: { open: boolean; onOpenChange: (o: boolean) => void; config: ConfigurationGlobale }) {
  const [dateTaux, setDateTaux] = useState(isoToday);
  const [dateDepots, setDateDepots] = useState(isoToday);
  const [dateStatuts, setDateStatuts] = useState(isoToday);
  const [depots, setDepots] = useState<Depot[]>([]);
  const [statuts, setStatuts] = useState<StatutGlobal[]>([]);
  const [taux, setTaux] = useState<Taux>(TAUX_DEFAUT);
  const [saving, setSaving] = useState(false);
  const [codeDepot, setCodeDepot] = useState('');
  const [codeStatut, setCodeStatut] = useState('');
  useEffect(() => { if (open) { const d = isoToday(); setDateTaux(d); setDateDepots(d); setDateStatuts(d); } }, [open]);
  useEffect(() => { if (open) setTaux({...versionPour(dateTaux, config).taux}); }, [dateTaux, config, open]);
  useEffect(() => { if (open) setDepots(versionPour(dateDepots, config).depots.map(d => ({...d}))); }, [dateDepots, config, open]);
  useEffect(() => { if (open) setStatuts(versionPour(dateStatuts, config).statuts.map(s => ({...s}))); }, [dateStatuts, config, open]);
  const updateDepot = (i: number, field: keyof Depot, value: string) => setDepots(list => list.map((d,j) => j === i ? { ...d, [field]: field === 'kmMtl' || field === 'kmQc' ? (value.trim() === '' ? null : Number(value)) : value } : d));
  const updateStatut = (i: number, value: string) => setStatuts(list => list.map((s,j) => i === j ? {...s, label: value} : s));
  const save = async (categorie: 'taux' | 'depots' | 'statuts') => {
    const date = categorie === 'taux' ? dateTaux : categorie === 'depots' ? dateDepots : dateStatuts;
    const noms = { taux: 'montants', depots: 'dépôts', statuts: 'statuts' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(date + 'T12:00:00').getTime())) { toast.error('Date invalide'); return; }
    if (categorie === 'depots' && (depots.some(d => !d.code.trim() || !d.bureau.trim() || !d.adresse.trim() || (d.kmMtl !== null && (!Number.isFinite(d.kmMtl) || d.kmMtl < 0)) || (d.kmQc !== null && (!Number.isFinite(d.kmQc) || d.kmQc < 0))) || new Set(depots.map(d => d.code)).size !== depots.length)) { toast.error('Vérifie les dépôts et les codes uniques'); return; }
    if (categorie === 'statuts' && (statuts.some(s => !s.code.trim() || !s.label.trim()) || new Set(statuts.map(s => s.code)).size !== statuts.length)) { toast.error('Vérifie les statuts'); return; }
    if (categorie === 'taux' && Object.values(taux).some(n => !Number.isFinite(n) || n < 0)) { toast.error('Montants invalides'); return; }
    if (!window.confirm(`Publier uniquement les ${noms[categorie]} à partir du ${date} ? Les autres catégories ne seront pas modifiées.`)) return;
    setSaving(true);
    try {
      if (categorie === 'taux') await publierCategorie('taux', date, taux);
      else if (categorie === 'depots') await publierCategorie('depots', date, depots);
      else await publierCategorie('statuts', date, statuts);
      toast.success(`${noms[categorie][0].toUpperCase() + noms[categorie].slice(1)} publiés`);
      onOpenChange(false);
    } catch { toast.error('Publication refusée. Vérifie les règles Firebase et ta connexion.'); }
    finally { setSaving(false); }
  };
  return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent className="w-full overflow-y-auto sm:max-w-2xl"><SheetHeader><SheetTitle>Administration générale</SheetTitle><SheetDescription>Modifications communes à tous les utilisateurs. Les anciennes périodes restent disponibles pour les rapports.</SheetDescription></SheetHeader>
    <div className="space-y-5 px-4 pb-8">
      <section className="space-y-2"><h3 className="font-semibold">Montants alloués</h3>
        <div className="grid gap-1"><Label htmlFor="date-taux">En vigueur à partir du</Label><Input id="date-taux" type="date" value={dateTaux} onChange={e => setDateTaux(e.target.value)}/></div><div className="grid grid-cols-2 gap-2">{keys.map(({key,label}) => <div key={key} className="grid gap-1"><Label htmlFor={'admin-'+key}>{label}</Label><Input id={'admin-'+key} type="number" min="0" step="0.01" value={taux[key]} onChange={e => setTaux(t => ({...t,[key]: Number(e.target.value)}))}/></div>)}</div><Button type="button" className="w-full" disabled={saving} onClick={() => void save('taux')}>Publier uniquement les montants</Button></section>
      <section className="space-y-2"><h3 className="font-semibold">Dépôts</h3>
        <div className="grid gap-1"><Label htmlFor="date-depots">En vigueur à partir du</Label><Input id="date-depots" type="date" value={dateDepots} onChange={e => setDateDepots(e.target.value)}/></div><p className="text-xs text-muted-foreground">Retirer un dépôt le masque pour les nouvelles journées à partir de cette date.</p>
        <div className="max-h-96 space-y-3 overflow-y-auto">{depots.map((d,i) => <div key={d.code+'-'+i} className="space-y-2 rounded-xl border p-3"><div className="flex items-center justify-between gap-2"><strong>{d.code}</strong><Button type="button" variant="outline" size="sm" onClick={() => setDepots(list => list.filter((_,j) => j !== i))}>Désactiver</Button></div><div className="grid grid-cols-2 gap-2"><Input aria-label={'Code '+d.code} value={d.code} onChange={e => updateDepot(i,'code',e.target.value)}/><Input aria-label={'Bureau '+d.code} value={d.bureau} onChange={e => updateDepot(i,'bureau',e.target.value)}/><Input aria-label={'Région '+d.code} value={d.region} onChange={e => updateDepot(i,'region',e.target.value)}/><Input aria-label={'Codes alternatifs '+d.code} value={d.alt} onChange={e => updateDepot(i,'alt',e.target.value)}/><Input aria-label={'Km Montréal '+d.code} type="number" min="0" value={d.kmMtl ?? ''} onChange={e => updateDepot(i,'kmMtl',e.target.value)}/><Input aria-label={'Km Québec '+d.code} type="number" min="0" value={d.kmQc ?? ''} onChange={e => updateDepot(i,'kmQc',e.target.value)}/></div><Input aria-label={'Adresse '+d.code} value={d.adresse} onChange={e => updateDepot(i,'adresse',e.target.value)}/></div>)}</div>
        <div className="flex gap-2"><Input aria-label="Nouveau code de dépôt" placeholder="Code, ex. B999" value={codeDepot} onChange={e => setCodeDepot(e.target.value)}/><Button type="button" variant="outline" disabled={!codeDepot.trim() || depots.some(d => d.code === codeDepot.trim())} onClick={() => {setDepots(l => [...l,{code:codeDepot.trim(),alt:'',region:'Montréal',bureau:'Nouveau dépôt',adresse:'Adresse à compléter',kmMtl:null,kmQc:null}]);setCodeDepot('');}}>Ajouter</Button></div>
        <Button type="button" className="w-full" disabled={saving} onClick={() => void save('depots')}>Publier uniquement les dépôts</Button>
      </section>
      <section className="space-y-2"><h3 className="font-semibold">Statuts</h3><div className="grid gap-1"><Label htmlFor="date-statuts">En vigueur à partir du</Label><Input id="date-statuts" type="date" value={dateStatuts} onChange={e => setDateStatuts(e.target.value)}/></div>{statuts.map((s,i) => <div key={s.code+'-'+i} className="flex gap-2"><Input aria-label={'Code statut '+s.code} className="w-24" value={s.code} onChange={e => setStatuts(l => l.map((x,j) => j === i ? {...x,code:e.target.value} : x))}/><Input aria-label={'Libellé '+s.code} value={s.label} onChange={e => updateStatut(i,e.target.value)}/><Button type="button" variant="outline" onClick={() => setStatuts(l => l.filter((_,j) => j !== i))}>Retirer</Button></div>)}<div className="flex gap-2"><Input aria-label="Nouveau code de statut" placeholder="Code" value={codeStatut} onChange={e => setCodeStatut(e.target.value)}/><Button type="button" variant="outline" disabled={!codeStatut.trim() || statuts.some(s => s.code === codeStatut.trim())} onClick={() => {setStatuts(l => [...l,{code:codeStatut.trim(),label:'Nouveau statut'}]);setCodeStatut('');}}>Ajouter</Button></div><Button type="button" className="w-full" disabled={saving} onClick={() => void save('statuts')}>Publier uniquement les statuts</Button></section>

    </div></SheetContent></Sheet>;
}
