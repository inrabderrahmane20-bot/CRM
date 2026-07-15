'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Package, Edit2, Trash2, Filter } from 'lucide-react';
import { PTN_CATEGORIES, PTN_ATTRIBUT_SCHEMAS } from '@/lib/partenaires';
import { Card, Toolbar, SearchInput, AddButton, Empty, Spinner, Field, TextInput, Select, Checkbox, Modal, SaveBtn, CancelBtn, ConfirmDelete, Th, Td, api, fmtMAD, fmtPct, inputCls, inputStyle, W } from '@/lib/partenaires-ux';

function TypeTab({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick}
      className="px-3 py-2 text-xs font-bold whitespace-nowrap border-b-2 -mb-px transition-colors"
      style={{ borderColor: active ? W.dark : 'transparent', color: active ? W.text : W.muted }}>
      {children}
    </button>
  );
}

function CatalogueView({ partners }) {
  const [list, setList] = useState([]); const [loading, setLoading] = useState(true);
  const [type, setType] = useState(''); const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ partenaire_id: '', type_service: '', designation: '', prix_public: '', prix_emc: '', conditions: '', attributs: {} });
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null); const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { const url = type ? `/api/crm/partenaires/catalogue?type_service=${encodeURIComponent(type)}` : '/api/crm/partenaires/catalogue'; const d = await api.get(url); setList(d.catalogue || []); }
    catch { /* silent */ } finally { setLoading(false); }
  }, [type]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => list.filter((c) => !search.trim() || `${c.designation} ${c.partenaire_nom}`.toLowerCase().includes(search.toLowerCase())), [list, search]);

  const openAdd = () => { setEditing(null); setForm({ partenaire_id: '', type_service: type || '', designation: '', prix_public: '', prix_emc: '', conditions: '', attributs: {} }); setModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...c, prix_public: c.prix_public ?? '', prix_emc: c.prix_emc ?? '', attributs: c.attributs || {} }); setModal(true); };
  const save = async () => {
    if (!form.partenaire_id || !form.type_service || !form.designation?.trim()) return;
    setSaving(true);
    try {
      if (editing) await api.patch(`/api/crm/partenaires/catalogue/${editing.id}`, form);
      else await api.post('/api/crm/partenaires/catalogue', form);
      setModal(false); await load();
    } catch { /* silent */ } finally { setSaving(false); }
  };
  const del = async (id) => { setDeleting(true); try { await api.del(`/api/crm/partenaires/catalogue/${id}`); setConfirmDel(null); await load(); } catch {/* */} finally { setDeleting(false); } };
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const setAttr = (k, v) => setForm((p) => ({ ...p, attributs: { ...p.attributs, [k]: v } }));
  const schema = PTN_ATTRIBUT_SCHEMAS[form.type_service] || [];

  const liveComm = useMemo(() => {
    const pub = parseFloat(form.prix_public), emc = parseFloat(form.prix_emc);
    if (!Number.isFinite(pub) || pub === 0 || !Number.isFinite(emc)) return null;
    return Math.round((1 - emc / pub) * 100 * 100) / 100;
  }, [form.prix_public, form.prix_emc]);

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <div className="flex items-center gap-1.5 px-5 pt-3 overflow-x-auto border-b bg-[#fff]" style={{ borderColor: W.border }}>
        <TypeTab active={type === ''} onClick={() => setType('')}>Tous</TypeTab>
        {PTN_CATEGORIES.map((t) => <TypeTab key={t} active={type === t} onClick={() => setType(t)}>{t}</TypeTab>)}
      </div>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher une offre…" />
        <AddButton onClick={openAdd} label="Nouvelle offre" />
      </Toolbar>
      <div className="flex-1 overflow-auto p-4">
        {loading ? <Spinner /> : filtered.length === 0 ? <Empty icon={Package} text="Aucune offre" onAdd={openAdd} /> : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead><tr className="border-b" style={{ borderColor: W.border, background: W.bgSoft }}>
                  <Th>Type</Th><Th>Partenaire</Th><Th>Désignation</Th><Th>Prix public</Th><Th>Prix EMC</Th><Th>Commission</Th><Th></Th>
                </tr></thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.id} className="border-b hover:bg-[#FAFAFA]" style={{ borderColor: W.border }}>
                      <Td><span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: W.tealLt, color: W.teal }}>{c.type_service}</span></Td>
                      <Td>{c.partenaire_nom || '—'}</Td>
                      <Td className="font-semibold">{c.designation}</Td>
                      <Td>{fmtMAD(c.prix_public)}</Td>
                      <Td>{fmtMAD(c.prix_emc)}</Td>
                      <Td><span className="font-bold" style={{ color: c.commission != null ? W.green : W.mutedLt }}>{fmtPct(c.commission)}</span></Td>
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

      <Modal open={modal} onClose={() => setModal(false)} wide title={editing ? 'Modifier l\u2019offre' : 'Nouvelle offre'}
        footer={<><CancelBtn onClick={() => setModal(false)} /><SaveBtn onClick={save} saving={saving} disabled={!form.partenaire_id || !form.type_service || !form.designation?.trim()} label={editing ? 'Modifier' : 'Créer'} /></>}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Partenaire *"><Select value={form.partenaire_id} onChange={(v) => set('partenaire_id', v)} options={partners.map((p) => ({ value: p.id, label: p.nom_commercial }))} /></Field>
          <Field label="Type de service *"><Select value={form.type_service} onChange={(v) => setForm((p) => ({ ...p, type_service: v, attributs: {} }))} options={[...PTN_CATEGORIES]} /></Field>
          <div className="md:col-span-2"><Field label="Désignation *"><TextInput value={form.designation} onChange={(v) => set('designation', v)} /></Field></div>
          <Field label="Prix public (MAD)"><TextInput type="number" value={form.prix_public} onChange={(v) => set('prix_public', v)} /></Field>
          <Field label="Prix EMC (MAD)"><TextInput type="number" value={form.prix_emc} onChange={(v) => set('prix_emc', v)} /></Field>
        </div>
        <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl" style={{ background: W.bgSoft, color: W.textSoft }}>
          <Filter size={12} /> Commission calculée : <span className="font-black" style={{ color: liveComm != null ? W.green : W.mutedLt }}>{fmtPct(liveComm)}</span>
          <span style={{ color: W.mutedLt }}>= 1 − (prix EMC / prix public)</span>
        </div>
        {schema.length > 0 && (
          <div className="pt-1">
            <p className="text-[10px] font-black uppercase tracking-wider mb-2" style={{ color: W.muted }}>Attributs · {form.type_service}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {schema.map((f) => (
                <div key={f.key}>
                  {f.type === 'bool' ? (
                    <div className="pt-5"><Checkbox checked={form.attributs?.[f.key]} onChange={(v) => setAttr(f.key, v)} label={f.label} /></div>
                  ) : (
                    <Field label={f.label}><TextInput type={f.type === 'number' ? 'number' : 'text'} value={form.attributs?.[f.key] ?? ''} onChange={(v) => setAttr(f.key, v)} /></Field>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        <Field label="Conditions"><textarea rows={2} value={form.conditions || ''} onChange={(e) => set('conditions', e.target.value)} className={`${inputCls} resize-none`} style={inputStyle} /></Field>
      </Modal>
      <ConfirmDelete item={confirmDel} label={confirmDel?.designation} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

export { CatalogueView };
export default CatalogueView;
