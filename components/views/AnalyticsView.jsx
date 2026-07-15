'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus, Loader2, BarChart2, Eye, FileText,
} from 'lucide-react';
import { Avatar, SectionCard, WStatus } from '@/components/ui';
import { T } from '@/lib/design-tokens';
import { fmtDate, fmtValue } from '@/lib/formatting';
import { FactureDetailModal } from '@/components/modals/FactureDetailModal';
import DealModal from '@/components/modals/DealModal';

function AnalyticsView({ analytics, stages, deals = [], contacts = [], activities = [], loading, onCreateDeal, autoOpenId, onClearAutoOpen, subView }) {
  const [filterTab, setFilterTab]   = useState('all');
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [dealModal, setDealModal]   = useState(false);
  const [newDealData, setNewDealData] = useState(null);

  const propositionStage = stages.find(s => s.name === 'Proposition');
  const termineStage     = stages.find(s => s.name === 'Terminé');

  useEffect(() => {
    if (!autoOpenId || !deals.length) return;
    const d = deals.find(d => d.id === autoOpenId);
    if (d) setSelectedDeal(d);
    onClearAutoOpen?.();
  }, [autoOpenId, deals, onClearAutoOpen]);

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 size={24} className="animate-spin" style={{ color: T.border }} /></div>;

  const monthly   = analytics?.dealsMonthly || [];
  const byStage   = analytics?.dealsByStage || stages.map(s => ({ stage_name: s.name, color: s.color, cnt: 0 }));
  const topActs   = analytics?.topActivities || [];
  const months    = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const mxMonth   = Math.max(...monthly.map(m => Number(m.total_value || 0)), 1);
  const mxStage   = Math.max(...byStage.map(s => Number(s.cnt || 0)), 1);
  const closeRate = analytics?.totalDeals
    ? Math.round((byStage.find(s => s.stage_name === 'Terminé')?.cnt || 0) / analytics.totalDeals * 100) : 0;

  const devisDeals    = deals.filter(d => d.stage_name !== 'Terminé' && d.stage_name !== 'Annulé');
  const facturesDeals = deals.filter(d => d.stage_name === 'Terminé');
  const filteredDeals = filterTab === 'devis' ? devisDeals : filterTab === 'factures' ? facturesDeals : deals;

  const openCreate = (type) => {
    const stageId = type === 'facture' ? (termineStage?.id ?? stages[stages.length - 1]?.id) : (propositionStage?.id ?? stages[0]?.id);
    setNewDealData({ stage_id: stageId });
    setDealModal(true);
  };

  return (
    <div className="h-full overflow-y-auto custom-scrollbar" style={{ background: T.bg }}>
      <div className="max-w-[1200px] mx-auto p-6 space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black" style={{ color: T.text }}>
              {subView === 'stats' ? 'Statistiques' : 'Devis & Factures'}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: T.muted }}>
              {devisDeals.length} devis · {facturesDeals.length} facture{facturesDeals.length !== 1 ? 's' : ''}
            </p>
          </div>
          {subView !== 'stats' && (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => openCreate('devis')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all hover:opacity-90 shadow-sm"
                style={{ background: T.blue, color: '#fff' }}>
                <Plus size={13} /> Créer un devis
              </button>
              <button type="button" onClick={() => openCreate('facture')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all hover:opacity-90 shadow-sm"
                style={{ background: T.green, color: '#fff' }}>
                <Plus size={13} /> Créer une facture
              </button>
            </div>
          )}
        </div>

        {/* Filter tabs — only in list mode */}
        {subView !== 'stats' && (
        <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: T.border + '80' }}>
          {[
            { id: 'all',      label: `Tout (${deals.length})` },
            { id: 'devis',    label: `Devis (${devisDeals.length})` },
            { id: 'factures', label: `Factures (${facturesDeals.length})` },
          ].map(tab => (
            <button key={tab.id} type="button" onClick={() => setFilterTab(tab.id)}
              className="px-4 py-1.5 rounded-lg text-xs font-bold transition-all"
              style={filterTab === tab.id
                ? { background: '#fff', color: T.text, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }
                : { color: T.muted }}>
              {tab.label}
            </button>
          ))}
        </div>
        )}

        {/* Factures / Devis table — hidden in stats-only view */}
        {subView !== 'stats' && (
        <div className="bg-[#FFFFFF] rounded-2xl overflow-hidden" style={{ border: `1px solid ${T.border}`, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
          {filteredDeals.length === 0 ? (
            <div className="flex flex-col items-center py-16 gap-3">
              <FileText size={32} style={{ color: T.border }} />
              <p className="text-sm font-bold" style={{ color: T.muted }}>Aucun document</p>
              <p className="text-xs" style={{ color: T.muted }}>Créez un devis ou une facture pour commencer</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr style={{ background: T.bg, borderBottom: `1px solid ${T.border}` }}>
                  {['N°', 'Type', 'Client', 'Activité', 'Date', 'Montant', 'Statut', ''].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredDeals.map((deal) => {
                  const isFact = deal.stage_name === 'Terminé';
                  const docNum = `${isFact ? 'FAC' : 'DEV'}-${String(deal.id).padStart(4, '0')}`;
                  return (
                    <tr key={deal.id}
                      className="hover:bg-[#FAFAFA] transition-colors cursor-pointer border-b last:border-b-0"
                      style={{ borderColor: T.border }}
                      onClick={() => setSelectedDeal(deal)}>
                      <td className="px-4 py-3">
                        <span className="text-[11px] font-mono font-bold" style={{ color: T.muted }}>{docNum}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full"
                          style={{ background: isFact ? '#ECFDF5' : '#EFF6FF', color: isFact ? T.green : T.blue }}>
                          {isFact ? 'Facture' : 'Devis'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={deal.contact_name} isVip={deal.contact_is_vip} size="sm" />
                          <span className="text-xs font-medium truncate max-w-[120px]" style={{ color: T.text }}>{deal.contact_name || '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs truncate max-w-[120px]" style={{ color: T.textSoft }}>{deal.activity_title || '—'}</td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: T.muted }}>{fmtDate(deal.created_at)}</td>
                      <td className="px-4 py-3 text-sm font-black whitespace-nowrap" style={{ color: T.text }}>{fmtValue(deal.value)}</td>
                      <td className="px-4 py-3">
                        <WStatus status={deal.stage_name} />
                      </td>
                      <td className="px-4 py-3">
                        <button type="button"
                          onClick={e => { e.stopPropagation(); setSelectedDeal(deal); }}
                          className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg transition-colors hover:bg-[#F5F5F5] whitespace-nowrap"
                          style={{ color: T.blue }}>
                          <Eye size={11} /> Voir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        )}

        {/* KPI row */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: 'Contacts totaux',  value: analytics?.totalContacts ?? '—', color: T.blue,   bg: '#EFF6FF' },
            { label: 'Affaires totales', value: analytics?.totalDeals ?? '—',    color: T.purple, bg: '#F5F3FF' },
            { label: 'Pipeline',         value: fmtValue(analytics?.totalPipelineValue), color: T.green, bg: '#ECFDF5' },
            { label: 'Taux de clôture',  value: `${closeRate}%`,                 color: T.orange, bg: '#FFFBEB' },
          ].map(k => (
            <div key={k.label} className="rounded-2xl p-5 text-center"
              style={{ background: k.bg, border: `1px solid ${k.color}25`, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
              <p className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: T.muted }}>{k.label}</p>
              <p className="text-3xl font-black" style={{ color: k.color }}>{k.value ?? '—'}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Monthly bar chart */}
          <SectionCard title="Valeur mensuelle (12 mois)">
            <div className="p-5">
              {monthly.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <BarChart2 size={28} className="mb-2" style={{ color: T.border }} />
                  <p className="text-xs" style={{ color: T.muted }}>Pas encore de données</p>
                </div>
              ) : (
                <>
                  <div className="flex items-end gap-2 mb-3" style={{ height: 120 }}>
                    {monthly.map(m => {
                      const pct = Math.max((Number(m.total_value) / mxMonth) * 100, 2);
                      return (
                        <div key={m.month} className="flex-1 flex flex-col items-center gap-0.5 group">
                          <div className="w-full rounded-t-lg relative group-hover:opacity-80 transition-all"
                            style={{ height: `${pct}%`, background: `linear-gradient(to top, #93C5FD, #2563EB)` }}>
                            <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-[#1F1F1F] text-[#FFFFFF] text-[9px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                              {fmtValue(m.total_value)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between">
                    {monthly.map(m => (
                      <span key={m.month} className="flex-1 text-center text-[8px] font-bold" style={{ color: T.muted }}>
                        {months[parseInt(m.month?.split('-')[1] || '1') - 1]}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </SectionCard>

          {/* Deals by stage */}
          <SectionCard title="Affaires par étape">
            <div className="p-5 space-y-4">
              {byStage.map(s => (
                <div key={s.stage_name} className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                  <span className="text-xs font-bold w-28 truncate" style={{ color: T.textSoft }}>{s.stage_name}</span>
                  <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: s.color + '20' }}>
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${Math.round((Number(s.cnt) / mxStage) * 100)}%`, background: s.color }} />
                  </div>
                  <span className="text-xs font-black w-5 text-right" style={{ color: T.muted }}>{s.cnt}</span>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        {topActs.length > 0 && (
          <SectionCard title="Activités les plus demandées">
            <div className="p-5 space-y-3">
              {topActs.map((act, i) => (
                <div key={act.activity_title} className="flex items-center gap-4">
                  <span className="text-xs font-black w-4 text-right shrink-0" style={{ color: T.muted }}>{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate" style={{ color: T.text }}>{act.activity_title}</p>
                  </div>
                  <span className="text-xs shrink-0" style={{ color: T.muted }}>{act.cnt} affaire{act.cnt > 1 ? 's' : ''}</span>
                  <div className="w-24 h-1.5 rounded-full overflow-hidden shrink-0" style={{ background: T.border }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.round((act.cnt / (topActs[0]?.cnt || 1)) * 100)}%`, background: 'linear-gradient(to right, #7C3AED, #2563EB)' }} />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}
      </div>

      {/* Facture detail modal */}
      <FactureDetailModal open={!!selectedDeal} deal={selectedDeal} onClose={() => setSelectedDeal(null)} />

      {/* Create devis / facture modal */}
      {dealModal && (
        <DealModal
          open={dealModal}
          deal={null}
          stages={stages}
          contacts={contacts}
          activities={activities}
          onClose={() => { setDealModal(false); setNewDealData(null); }}
          onSave={async (data) => {
            await onCreateDeal?.({ ...data, stage_id: newDealData?.stage_id ?? data.stage_id });
            setDealModal(false);
            setNewDealData(null);
          }}
        />
      )}
    </div>
  );
}

export { AnalyticsView };
export default AnalyticsView;
