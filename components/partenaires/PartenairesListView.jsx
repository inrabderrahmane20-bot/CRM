'use client';

import React, { useState, useMemo } from 'react';
import { Edit2, Trash2, Users, Eye } from 'lucide-react';
import { PTN_CATEGORIES, PTN_VILLES, PTN_PRIORITES, PTN_STATUTS, PTN_RESPONSABLES } from '@/lib/partenaires';
import { Card, Toolbar, SearchInput, FilterSelect, AddButton, Empty, Spinner, Th, Td, PrioriteBadge, StatutBadge, SanteBadge, ConfirmDelete, api, fmtDate, toInputDate, W } from '@/lib/partenaires-ux';
import PartnerModal from '@/components/partenaires/PartnerModal';
import PartenaireDetail from '@/components/partenaires/PartenaireDetail';

const BLANK_PARTNER = {
  nom_commercial: '', categorie: '', sous_categorie: '', ville: '', adresse: '', priorite: '',
  statut: 'En discussion', commission_standard: '', contrat_signe: false, date_signature: '',
  date_expiration: '', responsable_emc: '', dernier_contact: '', prochaine_relance: '',
  site_web: '', instagram: '', google_maps: '', tags: '', notes: '',
};

function PartenairesListView({ partners, loadingPartners, reloadPartners }) {
  const [search, setSearch] = useState('');
  const [fCat, setFCat] = useState(''); const [fVille, setFVille] = useState('');
  const [fPrio, setFPrio] = useState(''); const [fStatut, setFStatut] = useState(''); const [fResp, setFResp] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK_PARTNER);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [detailId, setDetailId] = useState(null);

  const filtered = useMemo(() => {
    return partners.filter((p) => {
      if (fCat && p.categorie !== fCat) return false;
      if (fVille && p.ville !== fVille) return false;
      if (fPrio && p.priorite !== fPrio) return false;
      if (fStatut && p.statut !== fStatut) return false;
      if (fResp && p.responsable_emc !== fResp) return false;
      if (search.trim() && !`${p.nom_commercial} ${p.id}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [partners, search, fCat, fVille, fPrio, fStatut, fResp]);

  const openAdd = () => { setEditing(null); setForm(BLANK_PARTNER); setModal(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({
      ...BLANK_PARTNER, ...p,
      commission_standard: p.commission_standard ?? '',
      contrat_signe: !!p.contrat_signe,
      date_signature: toInputDate(p.date_signature), date_expiration: toInputDate(p.date_expiration),
      dernier_contact: toInputDate(p.dernier_contact), prochaine_relance: toInputDate(p.prochaine_relance),
      tags: Array.isArray(p.tags) ? p.tags.join(', ') : (p.tags || ''),
    });
    setModal(true);
  };

  const save = async () => {
    if (!form.nom_commercial?.trim()) return;
    setSaving(true);
    try {
      const payload = { ...form, tags: form.tags };
      if (editing) await api.patch(`/api/crm/partenaires/${editing.id}`, payload);
      else await api.post('/api/crm/partenaires', payload);
      setModal(false); await reloadPartners();
    } catch { /* silent */ } finally { setSaving(false); }
  };
  const del = async (id) => {
    setDeleting(true);
    try { await api.del(`/api/crm/partenaires/${id}`); setConfirmDel(null); await reloadPartners(); }
    catch { /* silent */ } finally { setDeleting(false); }
  };

  if (detailId) return <PartenaireDetail id={detailId} onBack={() => setDetailId(null)} onEdit={(p) => { setDetailId(null); openEdit(p); }} />;

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un partenaire…" />
        <FilterSelect value={fCat} onChange={setFCat} label="Catégorie"><option value="">Catégorie</option>{PTN_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</FilterSelect>
        <FilterSelect value={fVille} onChange={setFVille} label="Ville"><option value="">Ville</option>{PTN_VILLES.map((v) => <option key={v.code} value={v.name}>{v.name}</option>)}</FilterSelect>
        <FilterSelect value={fPrio} onChange={setFPrio} label="Priorité"><option value="">Priorité</option>{PTN_PRIORITES.map((p) => <option key={p.value} value={p.value}>{p.value}</option>)}</FilterSelect>
        <FilterSelect value={fStatut} onChange={setFStatut} label="Statut"><option value="">Statut</option>{PTN_STATUTS.map((s) => <option key={s} value={s}>{s}</option>)}</FilterSelect>
        <FilterSelect value={fResp} onChange={setFResp} label="Responsable"><option value="">Responsable</option>{PTN_RESPONSABLES.map((r) => <option key={r} value={r}>{r}</option>)}</FilterSelect>
        <AddButton onClick={openAdd} label="Nouveau partenaire" />
      </Toolbar>

      <div className="flex-1 overflow-auto p-4">
        {loadingPartners ? <Spinner /> : filtered.length === 0 ? (
          <Empty icon={Users} text={search || fCat || fStatut ? 'Aucun résultat' : 'Aucun partenaire'} onAdd={!(search || fCat || fStatut) ? openAdd : undefined} />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead><tr className="border-b" style={{ borderColor: W.border, background: W.bgSoft }}>
                  <Th>ID</Th><Th>Nom commercial</Th><Th>Catégorie</Th><Th>Ville</Th><Th>Priorité</Th>
                  <Th>Statut</Th><Th>Comm. %</Th><Th>Responsable</Th><Th>Prochaine relance</Th><Th>Santé</Th><Th></Th>
                </tr></thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className="border-b hover:bg-[#FAFAFA] cursor-pointer" style={{ borderColor: W.border }} onClick={() => setDetailId(p.id)}>
                      <Td className="font-mono text-[11px]" >{p.id}</Td>
                      <Td className="font-bold">{p.nom_commercial}</Td>
                      <Td>{p.categorie || '—'}</Td>
                      <Td>{p.ville || '—'}</Td>
                      <Td><PrioriteBadge priorite={p.priorite} /></Td>
                      <Td><StatutBadge statut={p.statut} /></Td>
                      <Td>{p.commission_standard != null && p.commission_standard !== '' ? `${Number(p.commission_standard)} %` : '—'}</Td>
                      <Td>{p.responsable_emc || '—'}</Td>
                      <Td>{fmtDate(p.prochaine_relance)}</Td>
                      <Td><SanteBadge sante={p.sante_compte} /></Td>
                      <Td>
                        <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button type="button" onClick={() => setDetailId(p.id)} className="p-1.5 rounded-lg" style={{ background: W.blueLt, color: W.blue }} title="Détail"><Eye size={13} /></button>
                          <button type="button" onClick={() => openEdit(p)} className="p-1.5 rounded-lg" style={{ background: W.blueLt, color: W.blue }} title="Modifier"><Edit2 size={13} /></button>
                          <button type="button" onClick={() => setConfirmDel(p)} className="p-1.5 rounded-lg" style={{ background: W.redLt, color: W.red }} title="Supprimer"><Trash2 size={13} /></button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <PartnerModal open={modal} editing={editing} form={form} setForm={setForm} onClose={() => setModal(false)} onSave={save} saving={saving} />
      <ConfirmDelete item={confirmDel} label={confirmDel?.nom_commercial} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

export { PartenairesListView };
export default PartenairesListView;
