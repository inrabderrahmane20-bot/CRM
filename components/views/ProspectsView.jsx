'use client';

import React, { useState, useMemo } from 'react';
import {
  Search, Clock, Archive, RefreshCw, Plus, Loader2,
  RotateCcw, Trash2, CheckCircle, X, ArrowUpRight,
} from 'lucide-react';
import { Badge, EditableCell } from '@/components/ui';
import { T, SOURCE } from '@/lib/design-tokens';

export function ProspectsView({ contacts, loading, subView, onUpdateContact, onDeleteContact, onAddContact, onSync, syncing, onOpenClient }) {
  const isArchive = subView === 'archive';
  const [search, setSearch]       = useState('');
  const [srcFilter, setSrcFilter] = useState('');
  const [confirmDel, setConfirmDel] = useState(null);
  const [busy, setBusy]           = useState(null);

  const targetStatus = isArchive ? 'cancelled' : 'pending_confirmation';

  const list = useMemo(() => {
    let r = (contacts || []).filter(Boolean).filter(c => (c.status || 'pending_confirmation') === targetStatus);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter(c =>
        `${c.full_name ?? ''}${c.email ?? ''}${c.phone ?? ''}${c.client_code ?? ''}${c.activity_title ?? ''}${c.region ?? ''}`.toLowerCase().includes(q)
      );
    }
    if (srcFilter) r = r.filter(c => c.source === srcFilter);
    return r;
  }, [contacts, search, srcFilter, targetStatus]);

  const setStatus = async (c, status) => {
    setBusy(c.id);
    try { await onUpdateContact(c.id, { status }); }
    finally { setBusy(null); }
  };
  const doDelete = async (c) => {
    setBusy(c.id);
    try { await onDeleteContact(c.id); }
    finally { setBusy(null); setConfirmDel(null); }
  };

  const COLS = [
    { key: 'client_code',    label: 'ID',             w: 70,  readOnly: true, special: 'code' },
    { key: 'full_name',      label: 'Nom complet',    w: 140 },
    { key: 'email',          label: 'Email',          w: 160 },
    { key: 'phone',          label: 'Téléphone',      w: 130 },
    { key: 'source',         label: 'Source',         w: 90,  readOnly: true },
    { key: 'activity_title', label: 'Demande',        w: 150 },
    { key: 'wanted_date',    label: 'Date souhaitée', w: 110 },
    { key: 'guests',         label: 'Invités',        w: 65  },
    { key: 'region',         label: 'Région',         w: 100 },
    { key: 'city',           label: 'Ville',          w: 90  },
    { key: 'notes',          label: 'Notes',          w: 180 },
  ];

  return (
    <div className="h-full flex flex-col" style={{ background: T.bg }}>
      {/* Mode banner */}
      <div className="px-4 py-2 shrink-0 flex items-center gap-2" style={{ background: isArchive ? '#FEF2F2' : '#FFFBEB', borderBottom: `1px solid ${T.border}` }}>
        {isArchive ? <Archive size={13} style={{ color: T.red }} /> : <Clock size={13} style={{ color: T.orange }} />}
        <span className="text-[11px] font-black" style={{ color: isArchive ? T.red : '#92400E' }}>
          {isArchive
            ? 'Archive — prospects annulés. Restaurez-les pour les remettre en attente.'
            : 'Prospects en attente — vérifiez puis confirmez (→ Clients) ou annulez (→ Archive).'}
        </span>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-[#FFFFFF] border-b shrink-0" style={{ borderColor: T.border }}>
        <div className="relative min-w-[180px] flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: T.muted }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nom, email, téléphone, ID…"
            className="w-full pl-8 pr-3 py-2 rounded-xl text-xs font-medium outline-none"
            style={{ border: `1.5px solid ${T.border}`, color: T.text }}
            onFocus={e => e.target.style.borderColor = T.deepBlack}
            onBlur={e => e.target.style.borderColor = T.border} />
        </div>
        <select value={srcFilter} onChange={e => setSrcFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-bold outline-none bg-[#FFFFFF] shrink-0"
          style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
          <option value="">Toutes les sources</option>
          <option value="booking">Réservation</option>
          <option value="partner">Partenaire</option>
          <option value="manual">Manuel</option>
        </select>

        {!isArchive && (
          <div className="flex items-center gap-1.5 ml-auto shrink-0">
            <button type="button" onClick={onSync} disabled={syncing}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all disabled:opacity-60"
              style={{ background: T.bg, color: T.muted, border: `1.5px solid ${T.border}` }}>
              <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Sync…' : 'Sync réservations'}
            </button>
            <button type="button" onClick={onAddContact}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black shadow-sm transition-all hover:opacity-90"
              style={{ background: T.deepBlack, color: '#fff' }}>
              <Plus size={12} /> Ajouter prospect
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto custom-scrollbar">
        {loading ? (
          <div className="flex justify-center items-center py-24"><Loader2 size={24} className="animate-spin" style={{ color: T.border }} /></div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            {isArchive ? <Archive size={32} className="mb-2" style={{ color: T.border }} /> : <Clock size={32} className="mb-2" style={{ color: T.border }} />}
            <p className="text-sm font-medium mb-1" style={{ color: T.muted }}>
              {search ? 'Aucun résultat' : isArchive ? 'Aucun prospect archivé' : 'Aucun prospect en attente'}
            </p>
            {!search && !isArchive && <button type="button" onClick={onSync} className="mt-3 flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black" style={{ background: T.orange + '18', color: T.orange }}>
              <RefreshCw size={12} /> Importer depuis les réservations
            </button>}
          </div>
        ) : (
          <table className="text-xs" style={{ minWidth: COLS.reduce((s, c) => s + c.w, 120) + 'px', width: '100%' }}>
            <thead className="sticky top-0 z-10" style={{ background: '#FAFAFA' }}>
              <tr>
                {COLS.map(col => (
                  <th key={col.key} style={{ width: col.w, minWidth: col.w, color: T.muted, borderColor: T.border }}
                    className="text-left text-[9px] font-black uppercase tracking-wider px-3 py-2.5 whitespace-nowrap border-b">
                    {col.label}
                  </th>
                ))}
                <th className="px-3 py-2.5 border-b" style={{ width: 160, borderColor: T.border }} />
              </tr>
            </thead>
            <tbody className="divide-y bg-[#FFFFFF]" style={{ borderColor: T.border }}>
              {list.map(c => {
                const src = SOURCE[c.source] || SOURCE.manual;
                return (
                  <tr key={c.id} className="hover:bg-[#FAFAFA] transition-colors group" style={{ borderColor: T.border }}>
                    {COLS.map(col => (
                      <td key={col.key} className="px-2 py-2 align-middle" style={{ maxWidth: col.w }}>
                        {col.special === 'code' ? (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full"
                            style={{ background: T.deepBlack, color: '#fff', letterSpacing: 1 }}>
                            {c.client_code || '—'}
                          </span>
                        ) : col.readOnly ? (
                          col.key === 'source'
                            ? <Badge label={src.label} color={src.color} bg={src.bg} />
                            : <span className="text-xs" style={{ color: T.textSoft }}>{c[col.key] || '—'}</span>
                        ) : (
                          <EditableCell
                            key={`${c.id}-${col.key}-${c[col.key]}`}
                            value={c[col.key]}
                            onSave={v => onUpdateContact(c.id, { [col.key]: v })}
                          />
                        )}
                      </td>
                    ))}
                    <td className="px-2 py-2 align-middle">
                      <div className="flex items-center gap-1">
                        {isArchive ? (
                          <>
                            <button type="button" onClick={() => setStatus(c, 'pending_confirmation')} disabled={busy === c.id}
                              title="Remettre en attente"
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold hover:opacity-80 transition-opacity disabled:opacity-50"
                              style={{ background: T.orange + '18', color: T.orange }}>
                              <RotateCcw size={11} /> Restaurer
                            </button>
                            {confirmDel === c.id ? (
                              <>
                                <button type="button" onClick={() => doDelete(c)} disabled={busy === c.id}
                                  className="px-1.5 py-0.5 rounded text-[9px] font-black" style={{ background: T.red, color: '#fff' }}>
                                  {busy === c.id ? '…' : 'OK'}
                                </button>
                                <button type="button" onClick={() => setConfirmDel(null)} className="px-1.5 py-0.5 rounded text-[9px] font-black" style={{ background: T.bg, color: T.muted }}>✕</button>
                              </>
                            ) : (
                              <button type="button" onClick={() => setConfirmDel(c.id)} className="p-1 rounded hover:bg-[#F5F5F5] transition-colors" title="Supprimer définitivement">
                                <Trash2 size={12} style={{ color: T.muted }} />
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            <button type="button" onClick={() => setStatus(c, 'active')} disabled={busy === c.id}
                              title="Confirmer → Clients"
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold hover:opacity-80 transition-opacity disabled:opacity-50"
                              style={{ background: T.green, color: '#fff' }}>
                              <CheckCircle size={11} /> {busy === c.id ? '…' : 'Confirmer'}
                            </button>
                            <button type="button" onClick={() => setStatus(c, 'cancelled')} disabled={busy === c.id}
                              title="Annuler → Archive"
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold hover:opacity-80 transition-opacity disabled:opacity-50"
                              style={{ background: T.red + '18', color: T.red }}>
                              <X size={11} /> Annuler
                            </button>
                            {onOpenClient && (
                              <button type="button" onClick={() => onOpenClient(c.id)} title="Ouvrir le dossier"
                                className="p-1 rounded hover:bg-[#F5F5F5] transition-colors opacity-0 group-hover:opacity-100">
                                <ArrowUpRight size={12} style={{ color: T.muted }} />
                              </button>
                            )}
                          </>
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
        <p className="text-[10px] font-medium" style={{ color: T.muted }}>
          {list.length} {isArchive ? 'archivé' : 'prospect'}{list.length > 1 ? 's' : ''}
        </p>
      </div>
    </div>
  );
}

export default ProspectsView;
