'use client';

import React, { useState, useMemo } from 'react';
import {
  Search, Crown, Loader2, Users, ArrowUpRight, Trash2,
} from 'lucide-react';
import { Badge, EditableCell } from '@/components/ui';
import { T, STATUS_CFG, SOURCE } from '@/lib/design-tokens';

export function ContactsView({ contacts, loading, onAddContact, onDeleteContact, onSelectContact, onSelectClient, onUpdateContact, onSync, syncing, vipOnly }) {
  const [search, setSearch]       = useState('');
  const [srcFilter, setSrcFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting, setDeleting]   = useState(null);

  const list = useMemo(() => {
    // Clients only — prospects (en attente) and archived (annulés) live in the Prospects section
    let r = (contacts || []).filter(Boolean).filter(c => c.status !== 'pending_confirmation' && c.status !== 'cancelled');
    if (vipOnly) r = r.filter(c => c.is_vip);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter(c =>
        `${c.full_name ?? ''}${c.email ?? ''}${c.phone ?? ''}${c.client_code ?? ''}${c.activity_title ?? ''}${c.region ?? ''}`.toLowerCase().includes(q)
      );
    }
    if (srcFilter)    r = r.filter(c => c.source === srcFilter);
    if (statusFilter) r = r.filter(c => (c.status || 'active') === statusFilter);
    return r;
  }, [contacts, search, srcFilter, statusFilter, vipOnly]);

  const doDelete = async (c) => {
    setDeleting(c.id);
    try { await onDeleteContact(c.id); }
    finally { setDeleting(null); setConfirmDel(null); }
  };

  // Client lifecycle statuses only — prospect/archive states are managed in the Prospects section
  const CLIENT_STATUSES = ['active', 'inactive', 'refused', 'vip'];
  const statusOptions = CLIENT_STATUSES.map(value => ({ value, label: STATUS_CFG[value].label }));

  const COLS = [
    { key: 'client_code',      label: 'ID Client',        w: 80,  readOnly: true, special: 'code' },
    { key: 'full_name',        label: 'Nom complet',      w: 140 },
    { key: 'email',            label: 'Email',            w: 160 },
    { key: 'phone',            label: 'Téléphone',        w: 130 },
    { key: 'status',           label: 'Statut',           w: 130, type: 'select' },
    { key: 'source',           label: 'Source',           w: 90,  readOnly: true },
    { key: 'activity_title',   label: 'Activité',         w: 150 },
    { key: 'wanted_date',      label: 'Date souhaitée',   w: 110 },
    { key: 'guests',           label: 'Invités',          w: 65  },
    { key: 'region',           label: 'Région',           w: 100 },
    { key: 'city',             label: 'Ville',            w: 90  },
    { key: 'notes',            label: 'Notes',            w: 160 },
  ];

  return (
    <div className="h-full flex flex-col" style={{ background: T.bg }}>
      {/* VIP mode banner */}
      {vipOnly && (
        <div className="px-4 py-2 shrink-0 flex items-center gap-2" style={{ background: '#F5F5F5', borderBottom: '1px solid #E5E5E5' }}>
          <Crown size={13} className="text-amber-500" />
          <span className="text-[11px] font-black" style={{ color: T.text }}>Mode VIP — Affichage des clients VIP uniquement</span>
        </div>
      )}
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-[#FFFFFF] border-b shrink-0" style={{ borderColor: T.border }}>
        {/* Search */}
        <div className="relative min-w-[180px] flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: T.muted }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nom, email, téléphone, ID client…"
            className="w-full pl-8 pr-3 py-2 rounded-xl text-xs font-medium outline-none"
            style={{ border: `1.5px solid ${T.border}`, color: T.text }}
            onFocus={e => e.target.style.borderColor = T.deepBlack}
            onBlur={e => e.target.style.borderColor = T.border} />
        </div>
        {/* Filters */}
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-bold outline-none bg-[#FFFFFF] shrink-0"
          style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
          <option value="">Tous les statuts</option>
          {CLIENT_STATUSES.map(v => <option key={v} value={v}>{STATUS_CFG[v].label}</option>)}
        </select>
        <select value={srcFilter} onChange={e => setSrcFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-bold outline-none bg-[#FFFFFF] shrink-0"
          style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
          <option value="">Toutes les sources</option>
          <option value="booking">Réservation</option>
          <option value="partner">Partenaire</option>
          <option value="manual">Manuel</option>
        </select>
      </div>

      {/* Table hint */}
      {list.length > 0 && (
        <div className="px-4 py-1.5 bg-[#FFFFFF] border-b shrink-0" style={{ borderColor: T.border }}>
          <p className="text-[10px]" style={{ color: T.muted }}>
            Cliquez sur une cellule pour la modifier · Statut : sélecteur direct · <strong>Entrée</strong> pour valider
          </p>
        </div>
      )}

      {/* Table */}
      <div className="flex-1 overflow-auto custom-scrollbar">
        {loading ? (
          <div className="flex justify-center items-center py-24"><Loader2 size={24} className="animate-spin" style={{ color: T.border }} /></div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Users size={32} className="mb-2" style={{ color: T.border }} />
            <p className="text-sm font-medium mb-1" style={{ color: T.muted }}>{search ? 'Aucun résultat' : 'Aucun client confirmé'}</p>
            {!search && <p className="text-[11px] mt-1" style={{ color: T.mutedLt }}>Confirmez des prospects depuis la section <strong>Prospects</strong> pour les voir ici.</p>}
          </div>
        ) : (
          <table className="text-xs" style={{ minWidth: COLS.reduce((s, c) => s + c.w, 80) + 'px', width: '100%' }}>
            <thead className="sticky top-0 z-10" style={{ background: '#FAFAFA' }}>
              <tr>
                {COLS.map(col => (
                  <th key={col.key} style={{ width: col.w, minWidth: col.w, color: T.muted, borderColor: T.border }}
                    className="text-left text-[9px] font-black uppercase tracking-wider px-3 py-2.5 whitespace-nowrap border-b">
                    {col.label}
                  </th>
                ))}
                <th className="px-3 py-2.5 border-b" style={{ width: 80, borderColor: T.border }} />
              </tr>
            </thead>
            <tbody className="divide-y bg-[#FFFFFF]" style={{ borderColor: T.border }}>
              {list.map(c => {
                const src = SOURCE[c.source] || SOURCE.manual;
                const st  = STATUS_CFG[c.status || 'active'] || STATUS_CFG.active;
                return (
                  <tr key={c.id}
                    className="hover:bg-[#FAFAFA] transition-colors group cursor-pointer"
                    onClick={() => onSelectClient ? onSelectClient(c.id) : onSelectContact?.(c)}
                    style={{ borderColor: T.border }}>
                    {COLS.map(col => (
                      <td key={col.key} className="px-2 py-2 align-middle" style={{ maxWidth: col.w }}
                          onClick={col.type === 'select' || (!col.readOnly && !col.special) ? e => e.stopPropagation() : undefined}>
                        {col.special === 'code' ? (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full"
                            style={{ background: T.deepBlack, color: '#fff', letterSpacing: 1 }}>
                            {c.client_code || '—'}
                          </span>
                        ) : col.readOnly ? (
                          col.key === 'source'
                            ? <Badge label={src.label} color={src.color} bg={src.bg} />
                            : <span className="text-xs" style={{ color: T.textSoft }}>{c[col.key] || '—'}</span>
                        ) : col.type === 'select' ? (
                          <EditableCell
                            value={c.status || 'active'}
                            type="select"
                            options={statusOptions}
                            onSave={v => onUpdateContact(c.id, { status: v })}
                          />
                        ) : (
                          <EditableCell
                            key={`${c.id}-${col.key}-${c[col.key]}`}
                            value={c[col.key]}
                            onSave={v => onUpdateContact(c.id, { [col.key]: v })}
                          />
                        )}
                      </td>
                    ))}
                    <td className="px-2 py-2 align-middle" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button type="button"
                          onClick={() => onSelectClient ? onSelectClient(c.id) : onSelectContact(c)}
                          title="Ouvrir le dossier client"
                          className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold hover:opacity-80 transition-opacity"
                          style={{ background: T.deepBlack, color: '#fff' }}>
                          <ArrowUpRight size={11} /> Dossier
                        </button>
                        {confirmDel === c.id ? (
                          <>
                            <button type="button" onClick={() => doDelete(c)} disabled={deleting === c.id}
                              className="px-1.5 py-0.5 rounded text-[9px] font-black"
                              style={{ background: T.red, color: '#fff' }}>
                              {deleting === c.id ? '…' : 'OK'}
                            </button>
                            <button type="button" onClick={() => setConfirmDel(null)} className="px-1.5 py-0.5 rounded text-[9px] font-black"
                              style={{ background: T.bg, color: T.muted }}>✕</button>
                          </>
                        ) : (
                          <button type="button" onClick={() => setConfirmDel(c.id)} className="p-1 rounded hover:bg-[#F5F5F5] transition-colors">
                            <Trash2 size={12} style={{ color: T.muted }} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 bg-[#FFFFFF] border-t shrink-0 flex items-center gap-4" style={{ borderColor: T.border }}>
        <p className="text-[10px] font-medium" style={{ color: T.muted }}>{list.length} client{list.length > 1 ? 's' : ''}</p>
      </div>
    </div>
  );
}

export default ContactsView;
