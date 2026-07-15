'use client';

import React, { useState, useMemo } from 'react';
import {
  Search, Briefcase, Plus, Loader2, Edit2, Trash2,
  ChevronUp, ChevronDown,
} from 'lucide-react';
import { Avatar } from '@/components/ui';
import { T } from '@/lib/design-tokens';
import { fmtValue, fmtDate } from '@/lib/formatting';
import { DealModal } from '@/components/modals/DealModal';

export function PipelineView({ stages, deals, contacts, activities, onMoveDeal, onAddDeal, onEditDeal, onDeleteDeal }) {
  const [sortCol, setSortCol]       = useState('created_at');
  const [sortDir, setSortDir]       = useState('desc');
  const [search, setSearch]         = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [editDeal, setEditDeal]     = useState(null);
  const [dealModal, setDealModal]   = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting, setDeleting]     = useState(null);

  const filtered = useMemo(() => {
    let list = deals || [];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(d =>
        (d.title || '').toLowerCase().includes(q) ||
        (d.contact_name || '').toLowerCase().includes(q) ||
        (d.activity_title || '').toLowerCase().includes(q) ||
        (d.stage_name || '').toLowerCase().includes(q)
      );
    }
    if (stageFilter) list = list.filter(d => d.stage_name === stageFilter);
    return [...list].sort((a, b) => {
      let va = a[sortCol] ?? '';
      let vb = b[sortCol] ?? '';
      if (sortCol === 'value') { va = Number(va) || 0; vb = Number(vb) || 0; }
      else { va = String(va).toLowerCase(); vb = String(vb).toLowerCase(); }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [deals, search, stageFilter, sortCol, sortDir]);

  const toggleSort = (col) => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(col); setSortDir('asc'); }
  };

  const doDelete = async (deal) => {
    setDeleting(deal.id);
    try { await onDeleteDeal(deal.id); }
    finally { setDeleting(null); setConfirmDel(null); }
  };

  const COLS = [
    { key: 'title',          label: 'Titre' },
    { key: 'contact_name',   label: 'Client' },
    { key: 'activity_title', label: 'Activit\u00e9' },
    { key: 'stage_name',     label: '\u00c9tape' },
    { key: 'value',          label: 'Valeur' },
    { key: 'created_at',     label: 'Date' },
  ];

  const SortIcon = ({ col }) => {
    if (sortCol !== col) return <span className="text-[9px] opacity-30">{'\u2195'}</span>;
    return sortDir === 'asc' ? <ChevronUp size={11} /> : <ChevronDown size={11} />;
  };

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ background: T.bg }}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-[#FFFFFF] border-b shrink-0" style={{ borderColor: T.border }}>
        {/* Stage filter chips */}
        <div className="flex items-center gap-1 flex-wrap flex-1 min-w-0">
          <button type="button" onClick={() => setStageFilter('')}
            className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all"
            style={!stageFilter
              ? { background: T.deepBlack, color: '#fff' }
              : { background: T.bg, color: T.muted, border: `1px solid ${T.border}` }}>
            Tout ({(deals || []).length})
          </button>
          {stages.map(s => (
            <button key={s.id} type="button" onClick={() => setStageFilter(stageFilter === s.name ? '' : s.name)}
              className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all"
              style={stageFilter === s.name
                ? { background: s.color, color: '#fff' }
                : { background: s.color + '18', color: s.color, border: `1px solid ${s.color}40` }}>
              {s.name} ({(deals || []).filter(d => d.stage_name === s.name).length})
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: T.muted }} />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher\u2026"
              className="pl-8 pr-3 py-2 rounded-xl text-xs font-medium outline-none w-[170px] lg:w-[200px]"
              style={{ border: `1.5px solid ${T.border}`, color: T.text, background: '#fff' }}
              onFocus={e => e.target.style.borderColor = T.deepBlack}
              onBlur={e => e.target.style.borderColor = T.border} />
          </div>
          <button type="button" onClick={() => { setEditDeal(null); setDealModal(true); }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all hover:opacity-90 whitespace-nowrap"
            style={{ background: T.deepBlack, color: '#fff' }}>
            <Plus size={13} />
            <span className="hidden sm:inline">Nouvelle demande</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto" style={{ scrollbarWidth: 'thin' }}>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3" style={{ color: T.muted }}>
            <Briefcase size={32} style={{ color: T.border }} />
            <p className="text-sm font-bold">{search || stageFilter ? 'Aucun r\u00e9sultat' : "Aucune demande pour l'instant"}</p>
            {!search && !stageFilter && (
              <button type="button" onClick={() => { setEditDeal(null); setDealModal(true); }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black"
                style={{ background: T.deepBlack, color: '#fff' }}>
                <Plus size={13} /> Cr\u00e9er une demande
              </button>
            )}
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr className="sticky top-0 z-10 bg-[#FFFFFF]" style={{ borderBottom: `2px solid ${T.border}` }}>
                {COLS.map(col => (
                  <th key={col.key}
                    onClick={() => toggleSort(col.key)}
                    className="text-left px-4 py-3 text-[10px] font-black uppercase tracking-wider cursor-pointer select-none transition-colors hover:bg-[#FAFAFA] whitespace-nowrap"
                    style={{ color: sortCol === col.key ? T.deepBlack : T.muted }}>
                    <div className="flex items-center gap-1">
                      {col.label} <SortIcon col={col.key} />
                    </div>
                  </th>
                ))}
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider text-right"
                  style={{ color: T.muted }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((deal, i) => {
                const stage = stages.find(s => s.name === deal.stage_name);
                return (
                  <tr key={deal.id}
                    className="border-b transition-colors hover:bg-[#FAFAFA]"
                    style={{ borderColor: T.border, background: '#fff' }}>
                    <td className="px-4 py-3 min-w-[160px]">
                      <span className="text-sm font-bold" style={{ color: T.text }}>{deal.title}</span>
                    </td>
                    <td className="px-4 py-3 min-w-[130px]">
                      {deal.contact_name
                        ? <div className="flex items-center gap-2">
                            <Avatar name={deal.contact_name} isVip={deal.contact_is_vip} size="sm" />
                            <span className="text-xs font-medium truncate max-w-[110px]" style={{ color: T.textSoft }}>{deal.contact_name}</span>
                          </div>
                        : <span style={{ color: T.muted }}>{'\u2014'}</span>}
                    </td>
                    <td className="px-4 py-3 min-w-[120px]">
                      <span className="text-xs truncate block max-w-[130px]" style={{ color: T.muted }}>{deal.activity_title || '\u2014'}</span>
                    </td>
                    <td className="px-4 py-3 min-w-[110px]">
                      {stage
                        ? <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap"
                            style={{ background: stage.color + '20', color: stage.color }}>
                            <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: stage.color }} />
                            {deal.stage_name}
                          </span>
                        : <span className="text-xs" style={{ color: T.muted }}>{deal.stage_name || '\u2014'}</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm font-black" style={{ color: T.text }}>{fmtValue(deal.value)}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-xs" style={{ color: T.muted }}>{fmtDate(deal.created_at)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button"
                          onClick={() => { setEditDeal(deal); setDealModal(true); }}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors hover:bg-[#F5F5F5]"
                          style={{ color: T.text }}>
                          <Edit2 size={12} /> <span className="hidden sm:inline">Modifier</span>
                        </button>
                        <button type="button"
                          onClick={() => setConfirmDel(deal)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors hover:bg-[#FEF2F2]"
                          style={{ color: T.red }}>
                          <Trash2 size={12} /> <span className="hidden sm:inline">Supprimer</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Row count */}
      {filtered.length > 0 && (
        <div className="px-4 py-2 bg-[#FFFFFF] border-t shrink-0" style={{ borderColor: T.border }}>
          <p className="text-[10px] font-medium" style={{ color: T.muted }}>
            {filtered.length} demande{filtered.length > 1 ? 's' : ''}{stageFilter ? ` \u00b7 ${stageFilter}` : ''}
          </p>
        </div>
      )}

      <DealModal open={dealModal} deal={editDeal} stages={stages} contacts={contacts} activities={activities}
        onClose={() => { setDealModal(false); setEditDeal(null); }}
        onSave={async (data) => { editDeal ? await onEditDeal(editDeal.id, data) : await onAddDeal(data); }} />

      {confirmDel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setConfirmDel(null)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl p-6 w-full max-w-sm mx-4" style={{ border: `1px solid ${T.border}` }}>
            <h3 className="text-base font-black mb-2" style={{ color: T.text }}>Supprimer cette demande ?</h3>
            <p className="text-sm mb-5" style={{ color: T.textSoft }}>
              <strong>{confirmDel.title}</strong> sera d\u00e9finitivement supprim\u00e9e.
            </p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmDel(null)} className="px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-[#F5F5F5]" style={{ color: T.muted }}>Annuler</button>
              <button type="button" onClick={() => doDelete(confirmDel)} disabled={deleting === confirmDel.id}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black disabled:opacity-60"
                style={{ background: T.red, color: '#fff' }}>
                {deleting === confirmDel.id && <Loader2 size={14} className="animate-spin" />} Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PipelineView;
