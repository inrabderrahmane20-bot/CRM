'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Activity, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import { PTN_RESPONSABLES, PTN_TYPE_INTERACTIONS } from '@/lib/partenaires';
import { Card, Toolbar, FilterSelect, AddButton, Empty, Spinner, Field, TextInput, Select, Modal, SaveBtn, CancelBtn, ConfirmDelete, api, fmtDate, toInputDate, inputCls, inputStyle, W } from '@/lib/partenaires-ux';

function SuiviView({ partners }) {
  const [list, setList] = useState([]); const [loading, setLoading] = useState(true);
  const [fPartner, setFPartner] = useState(''); const [fResp, setFResp] = useState('');
  const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ date_action: toInputDate(new Date()), partenaire_id: '', type_interaction: '', compte_rendu: '', responsable_emc: '', date_relance: '' });
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null); const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (fPartner) qs.set('partenaire_id', fPartner); if (fResp) qs.set('responsable', fResp);
    try { const d = await api.get(`/api/crm/partenaires/suivi?${qs}`); setList(d.suivi || []); } catch {/* */} finally { setLoading(false); }
  }, [fPartner, fResp]);
  useEffect(() => { load(); }, [load]);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const isOverdue = (d) => { if (!d) return false; const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime() < today.getTime(); };

  const openAdd = () => { setEditing(null); setForm({ date_action: toInputDate(new Date()), partenaire_id: '', type_interaction: '', compte_rendu: '', responsable_emc: '', date_relance: '' }); setModal(true); };
  const openEdit = (s) => { setEditing(s); setForm({ ...s, date_action: toInputDate(s.date_action), date_relance: toInputDate(s.date_relance) }); setModal(true); };
  const save = async () => {
    if (!form.partenaire_id) return;
    setSaving(true);
    try {
      if (editing) await api.patch(`/api/crm/partenaires/suivi/${editing.id}`, form);
      else await api.post('/api/crm/partenaires/suivi', form);
      setModal(false); await load();
    } catch {/* */} finally { setSaving(false); }
  };
  const del = async (id) => { setDeleting(true); try { await api.del(`/api/crm/partenaires/suivi/${id}`); setConfirmDel(null); await load(); } catch {/* */} finally { setDeleting(false); } };
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <Toolbar>
        <FilterSelect value={fPartner} onChange={setFPartner} label="Partenaire"><option value="">Tous les partenaires</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.nom_commercial}</option>)}</FilterSelect>
        <FilterSelect value={fResp} onChange={setFResp} label="Responsable"><option value="">Tous responsables</option>{PTN_RESPONSABLES.map((r) => <option key={r} value={r}>{r}</option>)}</FilterSelect>
        <AddButton onClick={openAdd} label="Nouvelle interaction" />
      </Toolbar>
      <div className="flex-1 overflow-auto p-4">
        {loading ? <Spinner /> : list.length === 0 ? <Empty icon={Activity} text="Aucune interaction" onAdd={openAdd} /> : (
          <div className="space-y-2 max-w-3xl">
            {list.map((s) => (
              <Card key={s.id} className="p-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold" style={{ color: W.text }}>{fmtDate(s.date_action)}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: W.blueLt, color: W.textSoft }}>{s.type_interaction || '—'}</span>
                  <span className="text-xs font-semibold" style={{ color: W.blue }}>{s.partenaire_nom}</span>
                  {s.responsable_emc && <span className="text-[11px]" style={{ color: W.muted }}>· {s.responsable_emc}</span>}
                  {s.date_relance && (
                    <span className="ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
                      style={{ background: isOverdue(s.date_relance) ? W.redLt : W.greenLt, color: isOverdue(s.date_relance) ? W.red : W.green }}>
                      {isOverdue(s.date_relance) && <AlertTriangle size={10} />} Relance {fmtDate(s.date_relance)}
                    </span>
                  )}
                </div>
                {s.compte_rendu && <p className="text-[13px] mt-2" style={{ color: W.textSoft }}>{s.compte_rendu}</p>}
                <div className="flex gap-2 mt-3 pt-2 border-t" style={{ borderColor: W.border }}>
                  <button type="button" onClick={() => openEdit(s)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold" style={{ background: W.blueLt, color: W.blue }}><Edit2 size={10} /> Modifier</button>
                  <button type="button" onClick={() => setConfirmDel(s)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold" style={{ background: W.redLt, color: W.red }}><Trash2 size={10} /> Supprimer</button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Modifier l\u2019interaction' : 'Nouvelle interaction'}
        footer={<><CancelBtn onClick={() => setModal(false)} /><SaveBtn onClick={save} saving={saving} disabled={!form.partenaire_id} label={editing ? 'Modifier' : 'Créer'} /></>}>
        <Field label="Partenaire *"><Select value={form.partenaire_id} onChange={(v) => set('partenaire_id', v)} options={partners.map((p) => ({ value: p.id, label: p.nom_commercial }))} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date action"><TextInput type="date" value={form.date_action} onChange={(v) => set('date_action', v)} /></Field>
          <Field label="Type d'interaction"><Select value={form.type_interaction} onChange={(v) => set('type_interaction', v)} options={[...PTN_TYPE_INTERACTIONS]} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Responsable EMC"><Select value={form.responsable_emc} onChange={(v) => set('responsable_emc', v)} options={[...PTN_RESPONSABLES]} /></Field>
          <Field label="Date de relance"><TextInput type="date" value={form.date_relance} onChange={(v) => set('date_relance', v)} /></Field>
        </div>
        <Field label="Compte rendu"><textarea rows={3} value={form.compte_rendu || ''} onChange={(e) => set('compte_rendu', e.target.value)} className={`${inputCls} resize-none`} style={inputStyle} /></Field>
      </Modal>
      <ConfirmDelete item={confirmDel} label="cette interaction" onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

export { SuiviView };
export default SuiviView;
