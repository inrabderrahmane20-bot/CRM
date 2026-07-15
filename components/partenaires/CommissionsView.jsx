'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { CreditCard, Edit2, Trash2 } from 'lucide-react';
import { PTN_STATUTS_PAIEMENT } from '@/lib/partenaires';
import { Card, Toolbar, FilterSelect, AddButton, Empty, Spinner, Field, TextInput, Select, Modal, SaveBtn, CancelBtn, ConfirmDelete, Th, Td, Kpi, PaiementBadge, api, fmtMAD, fmtPct, fmtDate, toInputDate, inputStyle, W } from '@/lib/partenaires-ux';

function CommissionsView({ partners }) {
  const [list, setList] = useState([]); const [loading, setLoading] = useState(true);
  const [fPartner, setFPartner] = useState(''); const [fStatut, setFStatut] = useState('');
  const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ date: toInputDate(new Date()), partenaire_id: '', service: '', prix_achat: '', prix_vente: '', statut_paiement: 'Dû' });
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null); const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (fPartner) qs.set('partenaire_id', fPartner);
    if (fStatut) qs.set('statut_paiement', fStatut);
    if (from) qs.set('from', from); if (to) qs.set('to', to);
    try { const d = await api.get(`/api/crm/partenaires/commissions?${qs}`); setList(d.commissions || []); } catch {/* */} finally { setLoading(false); }
  }, [fPartner, fStatut, from, to]);
  useEffect(() => { load(); }, [load]);

  const totals = useMemo(() => list.reduce((a, c) => ({ ca: a.ca + Number(c.prix_vente || 0), marge: a.marge + Number(c.marge || 0) }), { ca: 0, marge: 0 }), [list]);

  const openAdd = () => { setEditing(null); setForm({ date: toInputDate(new Date()), partenaire_id: '', service: '', prix_achat: '', prix_vente: '', statut_paiement: 'Dû' }); setModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...c, date: toInputDate(c.date), prix_achat: c.prix_achat ?? '', prix_vente: c.prix_vente ?? '' }); setModal(true); };
  const save = async () => {
    if (!form.partenaire_id) return;
    setSaving(true);
    try {
      if (editing) await api.patch(`/api/crm/partenaires/commissions/${editing.id}`, form);
      else await api.post('/api/crm/partenaires/commissions', form);
      setModal(false); await load();
    } catch {/* */} finally { setSaving(false); }
  };
  const del = async (id) => { setDeleting(true); try { await api.del(`/api/crm/partenaires/commissions/${id}`); setConfirmDel(null); await load(); } catch {/* */} finally { setDeleting(false); } };
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <Toolbar>
        <FilterSelect value={fPartner} onChange={setFPartner} label="Partenaire"><option value="">Tous les partenaires</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.nom_commercial}</option>)}</FilterSelect>
        <FilterSelect value={fStatut} onChange={setFStatut} label="Paiement"><option value="">Tout statut</option>{PTN_STATUTS_PAIEMENT.map((s) => <option key={s} value={s}>{s}</option>)}</FilterSelect>
        <label className="text-[11px]" style={{ color: W.muted }}>Du</label>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="px-2 py-1.5 rounded-lg text-xs outline-none" style={inputStyle} />
        <label className="text-[11px]" style={{ color: W.muted }}>au</label>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-2 py-1.5 rounded-lg text-xs outline-none" style={inputStyle} />
        <AddButton onClick={openAdd} label="Nouvelle commission" />
      </Toolbar>

      <div className="flex gap-3 px-5 py-3 border-b" style={{ borderColor: W.border, background: W.bgSoft }}>
        <Kpi label="CA (sélection)" value={fmtMAD(totals.ca)} />
        <Kpi label="Marge (sélection)" value={fmtMAD(totals.marge)} color={W.green} />
        <Kpi label="Taux marge moyen" value={totals.ca ? fmtPct((totals.marge / totals.ca) * 100) : '—'} />
      </div>

      <div className="flex-1 overflow-auto p-4">
        {loading ? <Spinner /> : list.length === 0 ? <Empty icon={CreditCard} text="Aucune commission" onAdd={openAdd} /> : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead><tr className="border-b" style={{ borderColor: W.border, background: W.bgSoft }}>
                  <Th>Date</Th><Th>Partenaire</Th><Th>Service</Th><Th>Prix achat</Th><Th>Prix vente</Th><Th>Marge</Th><Th>% Marge</Th><Th>Paiement</Th><Th></Th>
                </tr></thead>
                <tbody>
                  {list.map((c) => (
                    <tr key={c.id} className="border-b hover:bg-[#FAFAFA]" style={{ borderColor: W.border }}>
                      <Td>{fmtDate(c.date)}</Td>
                      <Td>{c.partenaire_nom || '—'}</Td>
                      <Td className="font-semibold">{c.service || '—'}</Td>
                      <Td>{fmtMAD(c.prix_achat)}</Td>
                      <Td>{fmtMAD(c.prix_vente)}</Td>
                      <Td><span className="font-bold" style={{ color: W.green }}>{fmtMAD(c.marge)}</span></Td>
                      <Td>{fmtPct(c.pourcentage_marge)}</Td>
                      <Td><PaiementBadge statut={c.statut_paiement} /></Td>
                      <Td>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => openEdit(c)} className="p-1.5 rounded-lg" style={{ background: W.blueLt, color: W.blue }}><Edit2 size={13} /></button>
                          <button type="button" onClick={() => setConfirmDel(c)} className="p-1.5 rounded-lg" style={{ background: W.redLt, color: W.red }}><Trash2 size={13} /></button>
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

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Modifier la commission' : 'Nouvelle commission'}
        footer={<><CancelBtn onClick={() => setModal(false)} /><SaveBtn onClick={save} saving={saving} disabled={!form.partenaire_id} label={editing ? 'Modifier' : 'Créer'} /></>}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date"><TextInput type="date" value={form.date} onChange={(v) => set('date', v)} /></Field>
          <Field label="Statut paiement"><Select value={form.statut_paiement} onChange={(v) => set('statut_paiement', v)} options={[...PTN_STATUTS_PAIEMENT]} placeholder="—" /></Field>
        </div>
        <Field label="Partenaire *"><Select value={form.partenaire_id} onChange={(v) => set('partenaire_id', v)} options={partners.map((p) => ({ value: p.id, label: p.nom_commercial }))} /></Field>
        <Field label="Service"><TextInput value={form.service} onChange={(v) => set('service', v)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prix achat (MAD)"><TextInput type="number" value={form.prix_achat} onChange={(v) => set('prix_achat', v)} /></Field>
          <Field label="Prix vente (MAD)"><TextInput type="number" value={form.prix_vente} onChange={(v) => set('prix_vente', v)} /></Field>
        </div>
        <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl" style={{ background: W.bgSoft, color: W.textSoft }}>
          Marge = <span className="font-black" style={{ color: W.green }}>{fmtMAD((parseFloat(form.prix_vente) || 0) - (parseFloat(form.prix_achat) || 0))}</span>
        </div>
      </Modal>
      <ConfirmDelete item={confirmDel} label={confirmDel?.service || 'cette commission'} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

export { CommissionsView };
export default CommissionsView;
