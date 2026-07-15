'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Star, Phone, Mail, Globe, MessageSquare, Edit2, Trash2 } from 'lucide-react';
import { Card, Toolbar, SearchInput, FilterSelect, AddButton, Empty, Spinner, Field, TextInput, Select, Checkbox, Modal, SaveBtn, CancelBtn, ConfirmDelete, api, inputCls, inputStyle, W } from '@/lib/partenaires-ux';

const BLANK_CONTACT = { partenaire_id: '', nom: '', fonction: '', telephone: '', whatsapp: false, email: '', langues: '', contact_principal: false, notes: '' };

function ContactsView({ partners }) {
  const [list, setList] = useState([]); const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(''); const [fPartner, setFPartner] = useState('');
  const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK_CONTACT); const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null); const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { const d = await api.get('/api/crm/partenaires/contacts'); setList(d.contacts || []); } catch { /* silent */ } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => list.filter((c) => {
    if (fPartner && c.partenaire_id !== fPartner) return false;
    if (search.trim() && !`${c.nom} ${c.email} ${c.partenaire_nom}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [list, search, fPartner]);

  const openAdd = () => { setEditing(null); setForm(BLANK_CONTACT); setModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...BLANK_CONTACT, ...c, whatsapp: !!c.whatsapp, contact_principal: !!c.contact_principal }); setModal(true); };
  const save = async () => {
    if (!form.partenaire_id || !form.nom?.trim()) return;
    setSaving(true);
    try {
      if (editing) await api.patch(`/api/crm/partenaires/contacts/${editing.id}`, form);
      else await api.post('/api/crm/partenaires/contacts', form);
      setModal(false); await load();
    } catch { /* silent */ } finally { setSaving(false); }
  };
  const del = async (id) => { setDeleting(true); try { await api.del(`/api/crm/partenaires/contacts/${id}`); setConfirmDel(null); await load(); } catch {/* */} finally { setDeleting(false); } };
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un contact…" />
        <FilterSelect value={fPartner} onChange={setFPartner} label="Partenaire"><option value="">Tous les partenaires</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.nom_commercial}</option>)}</FilterSelect>
        <AddButton onClick={openAdd} label="Nouveau contact" />
      </Toolbar>
      <div className="flex-1 overflow-auto p-4">
        {loading ? <Spinner /> : filtered.length === 0 ? <Empty icon={Phone} text="Aucun contact" onAdd={openAdd} /> : (
          <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((c) => (
              <Card key={c.id} className="p-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold truncate flex items-center gap-1.5" style={{ color: W.text }}>
                      {c.contact_principal && <Star size={13} style={{ color: '#F59E0B' }} fill="#F59E0B" />}{c.nom}
                    </p>
                    {c.fonction && <p className="text-[11px]" style={{ color: W.muted }}>{c.fonction}</p>}
                  </div>
                  <span className="font-mono text-[10px] shrink-0" style={{ color: W.mutedLt }}>{c.id}</span>
                </div>
                <p className="text-[11px] mb-2" style={{ color: W.blue }}>{c.partenaire_nom}</p>
                <div className="space-y-1 text-[11px]" style={{ color: W.muted }}>
                  {c.telephone && <p className="flex items-center gap-1.5"><Phone size={10} />{c.telephone}{c.whatsapp ? <MessageSquare size={10} style={{ color: W.green }} /> : null}</p>}
                  {c.email && <p className="flex items-center gap-1.5"><Mail size={10} />{c.email}</p>}
                  {c.langues && <p className="flex items-center gap-1.5"><Globe size={10} />{c.langues}</p>}
                </div>
                <div className="flex gap-2 mt-3 pt-3 border-t" style={{ borderColor: W.border }}>
                  <button type="button" onClick={() => openEdit(c)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold" style={{ background: W.blueLt, color: W.blue }}><Edit2 size={10} /> Modifier</button>
                  <button type="button" onClick={() => setConfirmDel(c)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold" style={{ background: W.redLt, color: W.red }}><Trash2 size={10} /> Supprimer</button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? `Modifier ${editing.id}` : 'Nouveau contact'}
        footer={<><CancelBtn onClick={() => setModal(false)} /><SaveBtn onClick={save} saving={saving} disabled={!form.partenaire_id || !form.nom?.trim()} label={editing ? 'Modifier' : 'Créer'} /></>}>
        <Field label="Partenaire *"><Select value={form.partenaire_id} onChange={(v) => set('partenaire_id', v)} options={partners.map((p) => ({ value: p.id, label: p.nom_commercial }))} /></Field>
        <Field label="Nom *"><TextInput value={form.nom} onChange={(v) => set('nom', v)} /></Field>
        <Field label="Fonction"><TextInput value={form.fonction} onChange={(v) => set('fonction', v)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Téléphone"><TextInput value={form.telephone} onChange={(v) => set('telephone', v)} /></Field>
          <Field label="Email"><TextInput type="email" value={form.email} onChange={(v) => set('email', v)} /></Field>
        </div>
        <Field label="Langues"><TextInput value={form.langues} onChange={(v) => set('langues', v)} placeholder="FR, EN, AR…" /></Field>
        <div className="flex gap-6 pt-1">
          <Checkbox checked={form.whatsapp} onChange={(v) => set('whatsapp', v)} label="WhatsApp" />
          <Checkbox checked={form.contact_principal} onChange={(v) => set('contact_principal', v)} label="Contact principal" />
        </div>
        <Field label="Notes"><textarea rows={2} value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} className={`${inputCls} resize-none`} style={inputStyle} /></Field>
      </Modal>
      <ConfirmDelete item={confirmDel} label={confirmDel?.nom} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

export { ContactsView };
export default ContactsView;
