'use client';

import { useState, useEffect } from 'react';
import { X, Loader2, AlertCircle } from 'lucide-react';
import { T } from '@/lib/design-tokens';
import { SOURCE } from '@/lib/design-tokens';

export function ContactModal({ open, onClose, onSave }) {
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', source: 'manual', is_vip: false, notes: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    setForm({ full_name: '', email: '', phone: '', source: 'manual', is_vip: false, notes: '' });
    setErr('');
  }, [open]);

  if (!open) return null;
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim() && !form.email.trim()) { setErr('Nom ou email requis.'); return; }
    setSaving(true); setErr('');
    try { await onSave(form); onClose(); }
    catch (e2) { setErr(e2.message || 'Erreur'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden" style={{ border: `1px solid ${T.border}` }}>
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: T.border }}>
          <div>
            <h3 className="text-base font-black" style={{ color: T.text }}>Nouveau contact</h3>
            <p className="text-xs mt-0.5" style={{ color: T.muted }}>Ajoutez un contact à votre CRM</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#F5F5F5] transition-colors"><X size={18} style={{ color: T.muted }} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {err && <div className="flex items-center gap-2 p-3 rounded-xl text-sm" style={{ background: '#FEF2F2', color: T.red }}><AlertCircle size={15} />{err}</div>}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Nom complet</label>
            <input value={form.full_name} onChange={e => set('full_name', e.target.value)} placeholder="Sophie Dubois" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="sophie@example.com" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Téléphone</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+212 6XX XXX XXX" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Source</label>
              <select value={form.source} onChange={e => set('source', e.target.value)} className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none bg-[#FFFFFF]" style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
                <option value="manual">Manuel</option>
                <option value="booking">Réservation</option>
                <option value="partner">Partenaire</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Statut VIP</label>
              <label className="flex items-center gap-2.5 h-[42px] px-4 rounded-xl cursor-pointer" style={{ border: `1.5px solid ${T.border}` }}>
                <input type="checkbox" checked={form.is_vip} onChange={e => set('is_vip', e.target.checked)} className="w-4 h-4 rounded" />
                <span className="text-sm font-bold" style={{ color: T.text }}>Client VIP</span>
              </label>
            </div>
          </div>
        </form>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t" style={{ borderColor: T.border, background: T.bg }}>
          <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-[#F5F5F5] transition-colors" style={{ color: T.muted }}>Annuler</button>
          <button type="button" onClick={handleSubmit} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all disabled:opacity-60 shadow-sm" style={{ background: T.deepBlack, color: '#fff' }}>
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Sauvegarde…' : 'Créer le contact'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ContactModal;
