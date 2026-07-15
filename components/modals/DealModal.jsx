'use client';

import { useState, useEffect } from 'react';
import { X, Loader2, AlertCircle, Search } from 'lucide-react';
import { T } from '@/lib/design-tokens';

export function DealModal({ open, deal, stages, contacts, activities, onClose, onSave }) {
  const blank = { title: '', contact_id: '', stage_id: stages[0]?.id ?? 1, value: '', activity_id: '', priority: 'medium', notes: '' };
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [activitySearch, setActivitySearch] = useState('');

  useEffect(() => {
    if (!open) return;
    setErr('');
    setContactSearch('');
    setActivitySearch('');
    setForm(deal ? { title: deal.title || '', contact_id: deal.contact_id || '', stage_id: deal.stage_id || stages[0]?.id || 1, value: deal.value ?? '', activity_id: deal.activity_id || '', priority: deal.priority || 'medium', notes: deal.notes || '' } : { ...blank, stage_id: stages[0]?.id ?? 1 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deal]);

  if (!open) return null;
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const filteredContacts = (contacts || []).filter(Boolean).filter(c => {
    if (!contactSearch.trim()) return true;
    const q = contactSearch.toLowerCase();
    return (c.full_name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q);
  });

  const filteredActivities = (activities || []).filter(a => {
    if (!activitySearch.trim()) return true;
    const q = activitySearch.toLowerCase();
    return (a.title_fr || a.title_en || '').toLowerCase().includes(q);
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setErr('Le titre est requis.'); return; }
    setSaving(true); setErr('');
    try {
      await onSave({ ...form, stage_id: Number(form.stage_id), contact_id: form.contact_id ? Number(form.contact_id) : null, value: form.value !== '' ? Number(form.value) : null });
      onClose();
    } catch (e2) { setErr(e2.message || 'Erreur'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden"
        style={{ border: `1px solid ${T.border}` }}>
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: T.border }}>
          <div>
            <h3 className="text-base font-black" style={{ color: T.text }}>{deal ? 'Modifier la demande' : 'Nouvelle demande'}</h3>
            <p className="text-xs mt-0.5" style={{ color: T.muted }}>Renseignez les informations de la demande</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#F5F5F5] transition-colors"><X size={18} style={{ color: T.muted }} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[65vh] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
          {err && <div className="flex items-center gap-2 p-3 rounded-xl text-sm" style={{ background: '#FEF2F2', color: T.red }}><AlertCircle size={15} />{err}</div>}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Titre *</label>
            <input value={form.title} onChange={e => set('title', e.target.value)} placeholder="Ex: Réservation villa — Dupont" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none transition-all" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Étape</label>
              <select value={form.stage_id} onChange={e => set('stage_id', e.target.value)} className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none bg-[#FFFFFF]" style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
                {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Priorité</label>
              <select value={form.priority} onChange={e => set('priority', e.target.value)} className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none bg-[#FFFFFF]" style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
                <option value="low">Faible</option>
                <option value="medium">Moyen</option>
                <option value="high">Élevé</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Contact</label>
              <div className="relative">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FFFFFF]" style={{ border: `1.5px solid ${contactSearch ? T.deepBlack : T.border}` }}>
                  <Search size={13} style={{ color: T.muted, flexShrink: 0 }} />
                  <input
                    value={contactSearch}
                    onChange={e => { setContactSearch(e.target.value); if (!e.target.value) set('contact_id', ''); }}
                    onFocus={() => { if (form.contact_id) setContactSearch(''); }}
                    placeholder={form.contact_id ? ((contacts || []).find(c => String(c.id) === String(form.contact_id))?.full_name || '…') : 'Rechercher un client…'}
                    className="flex-1 text-xs font-medium outline-none bg-transparent min-w-0"
                    style={{ color: T.text }}
                  />
                  {form.contact_id && !contactSearch && (
                    <button type="button" onClick={() => { set('contact_id', ''); setContactSearch(''); }}
                      className="text-[#A3A3A3] hover:text-[#525252] shrink-0"><X size={12} /></button>
                  )}
                </div>
                {contactSearch.trim() && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-[#FFFFFF] rounded-xl shadow-xl overflow-hidden" style={{ border: `1px solid ${T.border}`, zIndex: 60, maxHeight: 180 }}>
                    <div className="overflow-y-auto" style={{ maxHeight: 180, scrollbarWidth: 'thin' }}>
                      <button type="button" onClick={() => { set('contact_id', ''); setContactSearch(''); }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAFAFA] transition-colors"
                        style={{ color: T.muted }}>— Aucun —</button>
                      {filteredContacts.length === 0
                        ? <div className="px-3 py-2 text-xs text-center" style={{ color: T.muted }}>Aucun résultat</div>
                        : filteredContacts.slice(0, 8).map(c => (
                          <button key={c.id} type="button"
                            onClick={() => { set('contact_id', c.id); setContactSearch(c.full_name || c.email || `#${c.id}`); }}
                            className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAFAFA] transition-colors"
                            style={{ color: T.text, fontWeight: String(c.id) === String(form.contact_id) ? 700 : 500 }}>
                            {c.full_name || c.email || `#${c.id}`}
                          </button>
                        ))
                      }
                    </div>
                  </div>
                )}
              </div>
              {form.contact_id && !contactSearch && (() => {
                const c = (contacts || []).find(x => String(x.id) === String(form.contact_id));
                return c ? <p className="text-[11px] px-1" style={{ color: T.green }}>✓ {c.full_name || c.email}</p> : null;
              })()}
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Valeur (MAD)</label>
              <input type="number" min="0" value={form.value} onChange={e => set('value', e.target.value)} placeholder="0" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Activité liée</label>
            <div className="relative">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FFFFFF]" style={{ border: `1.5px solid ${activitySearch ? T.deepBlack : T.border}` }}>
                <Search size={13} style={{ color: T.muted, flexShrink: 0 }} />
                <input
                  value={activitySearch}
                  onChange={e => { setActivitySearch(e.target.value); if (!e.target.value) set('activity_id', ''); }}
                  onFocus={() => { if (form.activity_id) setActivitySearch(''); }}
                  placeholder={form.activity_id ? ((activities || []).find(a => String(a.id) === String(form.activity_id))?.title_fr || '…') : 'Rechercher une activité…'}
                  className="flex-1 text-xs font-medium outline-none bg-transparent min-w-0"
                  style={{ color: T.text }}
                />
                {form.activity_id && !activitySearch && (
                  <button type="button" onClick={() => { set('activity_id', ''); setActivitySearch(''); }}
                    className="text-[#A3A3A3] hover:text-[#525252] shrink-0"><X size={12} /></button>
                )}
              </div>
              {activitySearch.trim() && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-[#FFFFFF] rounded-xl shadow-xl overflow-hidden" style={{ border: `1px solid ${T.border}`, zIndex: 60, maxHeight: 180 }}>
                  <div className="overflow-y-auto" style={{ maxHeight: 180, scrollbarWidth: 'thin' }}>
                    <button type="button" onClick={() => { set('activity_id', ''); setActivitySearch(''); }}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAFAFA] transition-colors"
                      style={{ color: T.muted }}>— Aucune —</button>
                    {filteredActivities.length === 0
                      ? <div className="px-3 py-2 text-xs text-center" style={{ color: T.muted }}>Aucun résultat</div>
                      : filteredActivities.slice(0, 8).map(a => (
                        <button key={a.id} type="button"
                          onClick={() => { set('activity_id', a.id); setActivitySearch(a.title_fr || a.title_en || String(a.id)); }}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAFAFA] transition-colors"
                          style={{ color: T.text, fontWeight: String(a.id) === String(form.activity_id) ? 700 : 500 }}>
                          {a.title_fr || a.title_en || a.id}
                        </button>
                      ))
                    }
                  </div>
                </div>
              )}
            </div>
            {form.activity_id && !activitySearch && (() => {
              const a = (activities || []).find(x => String(x.id) === String(form.activity_id));
              return a ? <p className="text-[11px] px-1" style={{ color: T.green }}>✓ {a.title_fr || a.title_en}</p> : null;
            })()}
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Notes</label>
            <textarea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Informations supplémentaires…" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none resize-none" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
          </div>
        </form>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t" style={{ borderColor: T.border, background: T.bg }}>
          <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-[#F5F5F5] transition-colors" style={{ color: T.muted }}>Annuler</button>
          <button type="button" onClick={handleSubmit} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all disabled:opacity-60 shadow-sm" style={{ background: T.deepBlack, color: '#fff' }}>
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Sauvegarde…' : (deal ? 'Modifier' : 'Créer la demande')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DealModal;
