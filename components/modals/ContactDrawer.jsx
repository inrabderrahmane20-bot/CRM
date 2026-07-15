'use client';

import { useState, useEffect } from 'react';
import { X, Mail, Phone, Calendar, Activity, Loader2 } from 'lucide-react';
import { T, SOURCE, INTERACTION } from '@/lib/design-tokens';
import { fmtDate, timeAgo } from '@/lib/formatting';
import { Avatar } from '@/components/ui';
import { Badge } from '@/components/ui';

export function ContactDrawer({ contact, onClose, onLogInteraction }) {
  const [interactions, setInteractions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState('note');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!contact) return;
    setLoading(true);
    fetch(`/api/crm/contacts/${contact.id}/interactions`)
      .then(r => r.json())
      .then(d => setInteractions(d.interactions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [contact]);

  if (!contact) return null;
  const src = SOURCE[contact.source] || SOURCE.manual;

  const submit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/crm/contacts/${contact.id}/interactions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, content: content.trim() }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setInteractions(p => [data.interaction, ...p]);
      setContent('');
      onLogInteraction?.();
    } catch { /* silent */ }
    finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="w-full max-w-[400px] bg-[#FFFFFF] flex flex-col shadow-2xl" style={{ borderLeft: `1px solid ${T.border}` }}>
        {/* Header */}
        <div className="p-6 border-b" style={{ borderColor: T.border, background: T.bg }}>
          <div className="flex items-start justify-between mb-4">
            <Avatar name={contact.full_name} isVip={contact.is_vip} size="lg" />
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#EBEBEB] transition-colors"><X size={17} style={{ color: T.muted }} /></button>
          </div>
          <h3 className="text-base font-black" style={{ color: T.text }}>{contact.full_name || '—'}</h3>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <Badge label={src.label} color={src.color} bg={src.bg} />
            {contact.is_vip && <Badge label="VIP" color="#92400E" bg="#FEFCE8" />}
          </div>
          <div className="mt-4 space-y-2">
            {contact.email && (
              <a href={`mailto:${contact.email}`} className="flex items-center gap-2 text-xs hover:underline" style={{ color: T.textSoft }}>
                <Mail size={12} style={{ color: T.muted }} />{contact.email}
              </a>
            )}
            {contact.phone && (
              <a href={`tel:${contact.phone}`} className="flex items-center gap-2 text-xs hover:underline" style={{ color: T.textSoft }}>
                <Phone size={12} style={{ color: T.muted }} />{contact.phone}
              </a>
            )}
            <p className="flex items-center gap-2 text-[10px]" style={{ color: T.muted }}>
              <Calendar size={11} />Créé le {fmtDate(contact.created_at)}
            </p>
          </div>
        </div>

        {/* Log interaction */}
        <div className="px-5 py-4 border-b" style={{ borderColor: T.border }}>
          <p className="text-[10px] font-black uppercase tracking-wider mb-3" style={{ color: T.muted }}>Enregistrer</p>
          <div className="flex gap-1.5 mb-3">
            {['note', 'call', 'email', 'meeting'].map(t => {
              const cfg = INTERACTION[t];
              const Icon = cfg.icon;
              return (
                <button key={t} type="button" onClick={() => setType(t)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all"
                  style={type === t ? { background: cfg.color, color: '#fff' } : { background: T.bg, color: T.muted }}>
                  <Icon size={11} />{cfg.label}
                </button>
              );
            })}
          </div>
          <form onSubmit={submit} className="flex gap-2">
            <textarea value={content} onChange={e => setContent(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(e); } }}
              rows={2} placeholder="Note, résumé d'appel…"
              className="flex-1 px-3 py-2 rounded-xl text-xs font-medium outline-none resize-none"
              style={{ border: `1.5px solid ${T.border}`, color: T.text }}
              onFocus={e => e.target.style.borderColor = T.deepBlack}
              onBlur={e => e.target.style.borderColor = T.border} />
            <button type="submit" disabled={submitting || !content.trim()}
              className="px-3 rounded-xl text-xs font-black transition-all disabled:opacity-50"
              style={{ background: T.deepBlack, color: '#fff' }}>
              {submitting ? <Loader2 size={13} className="animate-spin" /> : 'OK'}
            </button>
          </form>
        </div>

        {/* Timeline */}
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
          <p className="text-[10px] font-black uppercase tracking-wider mb-4" style={{ color: T.muted }}>Historique</p>
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 size={20} className="animate-spin" style={{ color: T.border }} /></div>
          ) : interactions.length === 0 ? (
            <div className="text-center py-10">
              <Activity size={28} className="mx-auto mb-2" style={{ color: T.border }} />
              <p className="text-xs" style={{ color: T.muted }}>Aucune interaction</p>
            </div>
          ) : (
            <div className="space-y-0">
              {interactions.map((inter, idx) => {
                const cfg = INTERACTION[inter.type] || INTERACTION.note;
                const Icon = cfg.icon;
                return (
                  <div key={inter.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                        style={{ background: cfg.color + '18' }}>
                        <Icon size={12} style={{ color: cfg.color }} />
                      </div>
                      {idx < interactions.length - 1 && (
                        <div className="w-px flex-1 my-1" style={{ background: T.border }} />
                      )}
                    </div>
                    <div className="pb-4 flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-black" style={{ color: cfg.color }}>{cfg.label}</span>
                        <span className="text-[10px]" style={{ color: T.muted }}>{timeAgo(inter.created_at)}</span>
                      </div>
                      <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: T.textSoft }}>{inter.content}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ContactDrawer;
