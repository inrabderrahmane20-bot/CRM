'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users, Mail, Phone, Calendar, Building2, Package,
  Plus, Search, Edit2, Trash2, X, Loader2, Save,
} from 'lucide-react';
import { WCard } from '@/components/ui';
import { T, W } from '@/lib/design-tokens';

const DEMO_FOURNISSEURS = [
  { id: 'df1', name: 'Imprimerie Atlas',     contact_name: 'Rachid Naciri',  email: 'contact@imp-atlas.ma',   phone: '+212 522 334 455', city: 'Casablanca', category: 'Impression',   status: 'active' },
  { id: 'df2', name: 'MediaPrint Maroc',     contact_name: 'Sofia Bennani',  email: 'hello@mediaprint.ma',    phone: '+212 537 998 100', city: 'Rabat',      category: 'Grand Format', status: 'active' },
  { id: 'df3', name: 'Studio Lumière',       contact_name: 'Anas Cherkaoui', email: 'studio@lumiere.ma',      phone: '+212 524 778 221', city: 'Marrakech',  category: 'Production',   status: 'active' },
  { id: 'df4', name: 'Signaux & Enseignes',  contact_name: 'Hind Lahlou',    email: 'devis@signaux.ma',       phone: '+212 539 112 334', city: 'Tanger',     category: 'Signalétique', status: 'inactive' },
  { id: 'df5', name: 'PubDigital Agency',    contact_name: 'Younes Kabbaj',  email: 'ads@pubdigital.ma',      phone: '+212 522 665 887', city: 'Casablanca', category: 'Digital',      status: 'active' },
  { id: 'df6', name: 'Goodies Pro',          contact_name: 'Salwa Tahiri',   email: 'order@goodiespro.ma',    phone: '+212 528 443 776', city: 'Agadir',     category: 'Objets Pub',   status: 'active' },
];

function FournisseursView() {
  const [list, setList]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]     = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm]       = useState({});
  const [saving, setSaving]   = useState(false);
  const [search, setSearch]   = useState('');
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting, setDeleting]     = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/crm/fournisseurs');
      if (!r.ok) { setList(DEMO_FOURNISSEURS); return; }
      const d = await r.json();
      const l = (d.fournisseurs || []);
      setList(l.length ? l : DEMO_FOURNISSEURS);
    } catch { setList(DEMO_FOURNISSEURS); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(f => `${f.name}${f.email}${f.phone}${f.city}${f.category}`.toLowerCase().includes(q));
  }, [list, search]);

  const blank = { name: '', contact_name: '', email: '', phone: '', city: '', category: '', address: '', notes: '', status: 'active' };

  const openAdd = () => { setEditing(null); setForm(blank); setModal(true); };
  const openEdit = (f) => { setEditing(f); setForm({ name: f.name, contact_name: f.contact_name || '', email: f.email || '', phone: f.phone || '', city: f.city || '', category: f.category || '', address: f.address || '', notes: f.notes || '', status: f.status || 'active' }); setModal(true); };

  const handleSave = async () => {
    if (!form.name?.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        const r = await fetch(`/api/crm/fournisseurs/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
        const d = await r.json();
        setList(p => p.map(x => x.id === editing.id ? d.fournisseur : x));
      } else {
        const r = await fetch('/api/crm/fournisseurs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
        const d = await r.json();
        if (d.fournisseur) setList(p => [d.fournisseur, ...p]);
      }
      setModal(false);
    } catch { /* silent */ } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    setDeleting(true);
    try { await fetch(`/api/crm/fournisseurs/${id}`, { method: 'DELETE' }); setList(p => p.filter(x => x.id !== id)); setConfirmDel(null); }
    catch { /* silent */ } finally { setDeleting(false); }
  };

  const CATS = ['Activités', 'Transport', 'Restauration', 'Hébergement', 'Événementiel', 'Logistique', 'Autre'];

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-5 py-3 bg-[#FFFFFF] border-b shrink-0" style={{ borderColor: W.border }}>
        <div className="relative flex-1 max-w-xs">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: W.muted }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un fournisseur…"
            className="w-full pl-8 pr-3 py-2 rounded-xl text-xs outline-none"
            style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
        </div>
        <button type="button" onClick={openAdd}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black ml-auto"
          style={{ background: T.deepBlack, color: '#fff' }}>
          <Plus size={13} /> Nouveau fournisseur
        </button>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto p-4">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 size={22} className="animate-spin" style={{ color: W.border }} /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <Package size={32} className="mx-auto mb-2" style={{ color: W.border }} />
            <p className="text-sm" style={{ color: W.muted }}>{search ? 'Aucun résultat' : 'Aucun fournisseur'}</p>
            {!search && <button type="button" onClick={openAdd} className="mt-3 text-xs text-[#3B82F6] underline">Ajouter le premier</button>}
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map(f => (
              <WCard key={f.id} className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold truncate" style={{ color: W.text }}>{f.name}</p>
                    {f.category && <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: W.blueLt, color: W.blue }}>{f.category}</span>}
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full shrink-0 font-bold"
                    style={{ background: f.status === 'active' ? W.greenLt : W.redLt, color: f.status === 'active' ? W.green : W.red }}>
                    {f.status === 'active' ? 'Actif' : 'Inactif'}
                  </span>
                </div>
                <div className="space-y-1 text-[11px]" style={{ color: W.muted }}>
                  {f.contact_name && <p><Users size={10} className="inline mr-1" />{f.contact_name}</p>}
                  {f.email && <p><Mail size={10} className="inline mr-1" />{f.email}</p>}
                  {f.phone && <p><Phone size={10} className="inline mr-1" />{f.phone}</p>}
                  {f.city && <p><Building2 size={10} className="inline mr-1" />{f.city}</p>}
                </div>
                <div className="flex gap-2 mt-3 pt-3 border-t" style={{ borderColor: W.border }}>
                  <button type="button" onClick={() => openEdit(f)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold"
                    style={{ background: W.blueLt, color: W.blue }}>
                    <Edit2 size={10} /> Modifier
                  </button>
                  <button type="button" onClick={() => setConfirmDel(f)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold"
                    style={{ background: W.redLt, color: W.red }}>
                    <Trash2 size={10} /> Supprimer
                  </button>
                </div>
              </WCard>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setModal(false)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden" style={{ border: `1px solid ${W.border}` }}>
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: W.border }}>
              <h3 className="text-sm font-bold" style={{ color: W.text }}>{editing ? 'Modifier le fournisseur' : 'Nouveau fournisseur'}</h3>
              <button type="button" onClick={() => setModal(false)} className="p-1 rounded-lg hover:bg-[#F5F5F5]"><X size={16} style={{ color: W.muted }} /></button>
            </div>
            <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto">
              {[
                { key: 'name',         label: 'Nom *',              type: 'text' },
                { key: 'contact_name', label: 'Nom du contact',      type: 'text' },
                { key: 'email',        label: 'Email',               type: 'email' },
                { key: 'phone',        label: 'Téléphone',           type: 'tel' },
                { key: 'city',         label: 'Ville',               type: 'text' },
                { key: 'address',      label: 'Adresse',             type: 'text' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{f.label}</label>
                  <input type={f.type} value={form[f.key] || ''} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none"
                    style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
                </div>
              ))}
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>Catégorie</label>
                <select value={form.category || ''} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none bg-[#FFFFFF]"
                  style={{ border: `1.5px solid ${W.border}`, color: W.text }}>
                  <option value="">— Aucune —</option>
                  {CATS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>Statut</label>
                <select value={form.status || 'active'} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none bg-[#FFFFFF]"
                  style={{ border: `1.5px solid ${W.border}`, color: W.text }}>
                  <option value="active">Actif</option>
                  <option value="inactive">Inactif</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>Notes</label>
                <textarea rows={2} value={form.notes || ''} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none resize-none"
                  style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 border-t" style={{ borderColor: W.border, background: W.bg }}>
              <button type="button" onClick={() => setModal(false)} className="px-4 py-2 rounded-xl text-sm font-bold" style={{ color: W.muted }}>Annuler</button>
              <button type="button" onClick={handleSave} disabled={saving || !form.name?.trim()}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-black disabled:opacity-60"
                style={{ background: T.deepBlack, color: '#fff' }}>
                {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                {editing ? 'Modifier' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete */}
      {confirmDel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setConfirmDel(null)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl p-6 w-full max-w-sm mx-4" style={{ border: `1px solid ${W.border}` }}>
            <h3 className="text-sm font-bold mb-2" style={{ color: W.text }}>Supprimer {confirmDel.name} ?</h3>
            <p className="text-xs mb-4" style={{ color: W.muted }}>Cette action est irréversible.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDel(null)} className="px-4 py-2 rounded-xl text-sm font-bold" style={{ color: W.muted }}>Annuler</button>
              <button type="button" onClick={() => handleDelete(confirmDel.id)} disabled={deleting}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-black disabled:opacity-60"
                style={{ background: W.red, color: '#fff' }}>
                {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />} Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { FournisseursView };
export default FournisseursView;
