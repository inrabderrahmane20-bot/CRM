'use client';

import React, { useState } from 'react';
import {
  Plus, Search, RefreshCw, ChevronLeft, ChevronRight,
  MoreHorizontal, TrendingUp, TrendingDown, CheckCircle,
  Users, Briefcase, Activity, Eye, ChevronDown,
} from 'lucide-react';
import { WCard, WCardHeader, WStatus } from '@/components/ui';
import { WSparkline, WLineChart } from '@/components/ui/charts';
import { W, BRAND } from '@/lib/design-tokens';
import { fmtValue, timeAgo, initials } from '@/lib/formatting';
import WCalendar from '@/components/ui/WCalendar';
import { FactureDetailModal } from '@/components/modals/FactureDetailModal';

// ─── DEMO DATA (renders only when the API returns nothing — remove for production) ──
const _mins = (m) => new Date(Date.now() - m * 60000).toISOString();
const _dayThisMonth = (d) => { const x = new Date(); x.setDate(d); x.setHours(10, 0, 0, 0); return x.toISOString(); };
const DEMO = {
  stages: [
    { id: 'ds1', name: 'Nouvelle Demande', color: '#2563EB' },
    { id: 'ds2', name: 'Qualifié',         color: '#EA580C' },
    { id: 'ds3', name: 'Proposition',      color: '#16A34A' },
    { id: 'ds4', name: 'Réservé',          color: '#7C3AED' },
  ],
  contacts: [
    { id: 'dc1',  full_name: 'Kenza Amrani',    phone: '+212 612 345 678', email: 'kenza.amrani@gmail.com',  status: 'active',               client_code: 'CL-0001', activity_title: 'Campagne Print',      region: 'Casablanca', value: 15000, created_at: _mins(20) },
    { id: 'dc2',  full_name: 'Yassine Berrada',  phone: '+212 661 223 344', email: 'y.berrada@gmail.com',      status: 'active',               client_code: 'CL-0002', activity_title: 'Habillage Stand',     region: 'Rabat',      value: 15000, created_at: _mins(20) },
    { id: 'dc3',  full_name: 'Salma Idrissi',   phone: '+212 670 998 877', email: 'salma.idrissi@gmail.com',  status: 'pending_confirmation', client_code: 'CL-0003', activity_title: 'Spot Radio',          region: 'Marrakech',  value: 30000, created_at: _mins(45) },
    { id: 'dc4',  full_name: 'Omar El Fassi',   phone: '+212 655 112 233', email: 'omar.elfassi@gmail.com',   status: 'active',               client_code: 'CL-0004', activity_title: 'Affichage Urbain',    region: 'Tanger',     value: 30000, created_at: _mins(90) },
    { id: 'dc5',  full_name: 'Nadia Chraibi',   phone: '+212 678 445 566', email: 'nadia.chraibi@gmail.com',  status: 'vip',                  client_code: 'CL-0005', activity_title: 'Identité Visuelle',   region: 'Casablanca', value: 48000, created_at: _mins(140) },
    { id: 'dc6',  full_name: 'Hamza Tazi',      phone: '+212 663 778 899', email: 'hamza.tazi@gmail.com',     status: 'active',               client_code: 'CL-0006', activity_title: 'Vidéo Promo',         region: 'Fès',        value: 30000, created_at: _mins(22 * 60) },
    { id: 'dc7',  full_name: 'Imane Bouhaddou', phone: '+212 600 334 221', email: 'imane.b@gmail.com',        status: 'active',               client_code: 'CL-0007', activity_title: 'Réseaux Sociaux',     region: 'Agadir',     value: 12000, created_at: _mins(26 * 60) },
    { id: 'dc8',  full_name: 'Karim Sefrioui',  phone: '+212 615 887 766', email: 'k.sefrioui@gmail.com',     status: 'vip',                  client_code: 'CL-0008', activity_title: 'Événementiel',        region: 'Marrakech',  value: 65000, created_at: _mins(30 * 60) },
    { id: 'dc9',  full_name: 'Leila Ouazzani',  phone: '+212 690 112 003', email: 'leila.o@gmail.com',        status: 'inactive',             client_code: 'CL-0009', activity_title: 'Brochure',            region: 'Rabat',      value: 8000,  created_at: _mins(48 * 60) },
    { id: 'dc10', full_name: 'Mehdi Alaoui',    phone: '+212 622 445 998', email: 'mehdi.alaoui@gmail.com',   status: 'active',               client_code: 'CL-0010', activity_title: 'Packaging',           region: 'Casablanca', value: 22000, created_at: _mins(72 * 60) },
  ],
  deals: [
    { id: 'dd1', title: 'Campagne Print — Ramadan',     activity_title: 'Campagne Print',    contact_name: 'Kenza Amrani',    value: 15000, stage_name: 'Terminé',          stage_id: 'ds4', created_at: _dayThisMonth(3),  updated_at: _mins(23 * 60), wanted_date: _dayThisMonth(8) },
    { id: 'dd2', title: 'Habillage Stand — Salon Auto', activity_title: 'Habillage Stand',   contact_name: 'Yassine Berrada', value: 15000, stage_name: 'Réservé',          stage_id: 'ds4', created_at: _dayThisMonth(3),  updated_at: _mins(7),       wanted_date: _dayThisMonth(15) },
    { id: 'dd3', title: 'Spot Radio — Été',             activity_title: 'Spot Radio',        contact_name: 'Salma Idrissi',   value: 30000, stage_name: 'Proposition',      stage_id: 'ds3', created_at: _dayThisMonth(13), updated_at: _mins(13 * 60), wanted_date: _dayThisMonth(18) },
    { id: 'dd4', title: 'Affichage Urbain — Centre',    activity_title: 'Affichage Urbain',  contact_name: 'Omar El Fassi',   value: 30000, stage_name: 'Qualifié',         stage_id: 'ds2', created_at: _dayThisMonth(12), updated_at: _mins(2 * 60),  wanted_date: _dayThisMonth(22) },
    { id: 'dd5', title: 'Identité Visuelle — Rebrand',  activity_title: 'Identité Visuelle', contact_name: 'Nadia Chraibi',   value: 48000, stage_name: 'Nouvelle Demande', stage_id: 'ds1', created_at: _dayThisMonth(12), updated_at: _mins(35),      wanted_date: _dayThisMonth(25) },
    { id: 'dd6', title: 'Vidéo Promo — Lancement',      activity_title: 'Vidéo Promo',       contact_name: 'Hamza Tazi',      value: 30000, stage_name: 'Terminé',          stage_id: 'ds4', created_at: _dayThisMonth(5),  updated_at: _mins(3 * 60),  wanted_date: _dayThisMonth(28) },
    { id: 'dd7', title: 'Pack Réseaux Sociaux — Q3',    activity_title: 'Réseaux Sociaux',   contact_name: 'Imane Bouhaddou', value: 12000, stage_name: 'Qualifié',         stage_id: 'ds2', created_at: _dayThisMonth(9),  updated_at: _mins(5 * 60),  wanted_date: _dayThisMonth(20) },
    { id: 'dd8', title: 'Gala Annuel — Production',     activity_title: 'Événementiel',      contact_name: 'Karim Sefrioui',  value: 65000, stage_name: 'Proposition',      stage_id: 'ds3', created_at: _dayThisMonth(6),  updated_at: _mins(8 * 60),  wanted_date: _dayThisMonth(24) },
    { id: 'dd9', title: 'Brochure Corporate — 32p',     activity_title: 'Brochure',          contact_name: 'Leila Ouazzani',  value: 8000,  stage_name: 'Nouvelle Demande', stage_id: 'ds1', created_at: _dayThisMonth(2),  updated_at: _mins(20 * 60), wanted_date: _dayThisMonth(12) },
  ],
  activities: [
    { id: 'da1', activity_title: 'Shooting Produit',  email: 'kenza.amrani@gmail.com', phone: '+212 612 345 678', guests: 3, time_slot: '10:00', is_vip: false, wanted_date: _dayThisMonth(8) },
    { id: 'da2', activity_title: 'Réunion Créative',  email: 'k.sefrioui@gmail.com',   phone: '+212 615 887 766', guests: 5, time_slot: '14:30', is_vip: true,  wanted_date: _dayThisMonth(15) },
    { id: 'da3', activity_title: 'Tournage Spot',     email: 'salma.idrissi@gmail.com',phone: '+212 670 998 877', guests: 8, time_slot: '09:00', is_vip: false, wanted_date: _dayThisMonth(18) },
    { id: 'da4', activity_title: 'Présentation Maquette', email: 'omar.elfassi@gmail.com', phone: '+212 655 112 233', guests: 2, time_slot: '11:00', is_vip: false, wanted_date: _dayThisMonth(22) },
  ],
  fournisseurs: [
    { id: 'df1', name: 'Imprimerie Atlas',     contact_name: 'Rachid Naciri',  email: 'contact@imp-atlas.ma',   phone: '+212 522 334 455', city: 'Casablanca', category: 'Impression',   status: 'active' },
    { id: 'df2', name: 'MediaPrint Maroc',     contact_name: 'Sofia Bennani',  email: 'hello@mediaprint.ma',    phone: '+212 537 998 100', city: 'Rabat',      category: 'Grand Format', status: 'active' },
    { id: 'df3', name: 'Studio Lumière',       contact_name: 'Anas Cherkaoui', email: 'studio@lumiere.ma',      phone: '+212 524 778 221', city: 'Marrakech',  category: 'Production',   status: 'active' },
    { id: 'df4', name: 'Signaux & Enseignes',  contact_name: 'Hind Lahlou',    email: 'devis@signaux.ma',       phone: '+212 539 112 334', city: 'Tanger',     category: 'Signalétique', status: 'inactive' },
    { id: 'df5', name: 'PubDigital Agency',    contact_name: 'Younes Kabbaj',  email: 'ads@pubdigital.ma',      phone: '+212 522 665 887', city: 'Casablanca', category: 'Digital',      status: 'active' },
    { id: 'df6', name: 'Goodies Pro',          contact_name: 'Salwa Tahiri',   email: 'order@goodiespro.ma',    phone: '+212 528 443 776', city: 'Agadir',     category: 'Objets Pub',   status: 'active' },
  ],
  analytics: {
    totalContacts: 15,
    totalDeals: 11,
    totalPipelineValue: 85000,
    dealsMonthly: [
      { month: '2026-01', total_value: 42000, cnt: 8 },
      { month: '2026-02', total_value: 55000, cnt: 11 },
      { month: '2026-03', total_value: 48000, cnt: 9 },
      { month: '2026-04', total_value: 67000, cnt: 14 },
      { month: '2026-05', total_value: 72000, cnt: 16 },
      { month: '2026-06', total_value: 85000, cnt: 19 },
    ],
    dealsByStage: [
      { stage_name: 'Nouvelle Demande', color: '#2563EB', cnt: 2 },
      { stage_name: 'Qualifié',         color: '#EA580C', cnt: 2 },
      { stage_name: 'Proposition',      color: '#16A34A', cnt: 3 },
      { stage_name: 'Réservé',          color: '#7C3AED', cnt: 2 },
      { stage_name: 'Terminé',          color: '#0891B2', cnt: 2 },
    ],
    topActivities: [
      { activity_title: 'Campagne Print',   cnt: 6 },
      { activity_title: 'Affichage Urbain', cnt: 5 },
      { activity_title: 'Spot Radio',       cnt: 4 },
      { activity_title: 'Vidéo Promo',      cnt: 3 },
      { activity_title: 'Événementiel',     cnt: 2 },
    ],
  },
};

export function DashboardView({ contacts: _contacts, deals: _deals, stages: _stages, analytics: _analytics, loadingAnalytics: _loadingAnalytics, onAddDeal, onAddContact, onExport, syncing, onSync, onViewFactures }) {
  const [selectedFacture, setSelectedFacture] = useState(null);
  // Fall back to demo data when the API returns nothing (e.g. no session / empty DB).
  const _empty = !(_contacts?.length) && !(_deals?.length);
  const contacts  = _empty ? DEMO.contacts : _contacts;
  const deals     = _empty ? DEMO.deals    : _deals;
  const stages    = (_stages?.length ? _stages : DEMO.stages);
  const analytics = _empty ? DEMO.analytics : _analytics;
  const loadingAnalytics = _empty ? false : _loadingAnalytics;
  const totalContacts = analytics?.totalContacts ?? contacts.length;
  const activeDeals   = deals.filter(d => !['Terminé','Annulé'].includes(d.stage_name)).length;
  const pipeline      = analytics?.totalPipelineValue ?? deals.reduce((s, d) => s + Number(d.value || 0), 0);
  const closed        = deals.filter(d => d.stage_name === 'Terminé').length;
  const pending       = (contacts || []).filter(c => c?.status === 'pending_confirmation').length;
  const clientContacts = (contacts || []).filter(c => c && c.status !== 'pending_confirmation' && c.status !== 'cancelled');

  const monthly    = analytics?.dealsMonthly || [];
  const MONTHS     = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const chartData1 = monthly.map(m => Number(m.total_value || 0));
  const chartData2 = monthly.map(m => Number(m.cnt || 0) * 1500);
  const chartLabels= monthly.map(m => MONTHS[parseInt(m.month?.split('-')[1] || '1') - 1] || '');

  // Calculate real month-over-month changes from analytics data
  const revenueData  = monthly.map(m => Number(m.total_value || 0));
  const dealsCountData = monthly.map(m => Number(m.cnt || 0));
  const calcChange = (data) => {
    if (data.length < 2) return null;
    const prev = data[data.length - 2] || 0;
    const curr = data[data.length - 1] || 0;
    if (!prev) return null;
    return Math.round((curr - prev) / prev * 100);
  };
  const revenueChange = calcChange(revenueData);
  const dealsChange   = calcChange(dealsCountData);

  const statCards = [
    { label: "Chiffre d'Affaires", value: fmtValue(pipeline), badge: null,          color: '#2563EB', bg: '#EFF6FF', icon: TrendingUp,  spark: revenueData.length >= 2 ? revenueData : [], change: revenueChange },
    { label: 'Nouveaux Clients',   value: totalContacts,       badge: totalContacts, color: W.teal,    bg: W.tealLt,  icon: Users,       spark: dealsCountData.length >= 2 ? dealsCountData : [], change: null },
    { label: 'Commandes en Cours', value: activeDeals,         badge: null,          color: W.orange,  bg: W.orangeLt,icon: Briefcase,   spark: dealsCountData.length >= 2 ? dealsCountData : [], change: dealsChange },
    { label: 'Projets Terminés',   value: closed,              badge: closed,        color: W.green,   bg: W.greenLt, icon: CheckCircle, spark: dealsCountData.length >= 2 ? dealsCountData : [], change: null },
  ];

  // Interaction timeline items (from deals activity)
  const timeline = deals.slice(0, 5).map((d, i) => ({
    id: d.id,
    title: d.title,
    desc: `${d.contact_name || 'Contact'} · Statut: ${d.stage_name}`,
    time: timeAgo(d.updated_at),
    color: ['#2563EB', W.purple, W.teal, W.orange, W.green][i % 5],
    value: fmtValue(d.value),
  }));

  return (
    <div className="h-full overflow-y-auto p-5" style={{ background: W.canvas, scrollbarWidth: 'thin' }}>
      <div style={{ maxWidth: 1400 }} className="mx-auto space-y-4">

        {/* ── Row 1: Stats Clés ────────────────────────────── */}
        <div className="grid grid-cols-1 gap-4" style={{ gridTemplateColumns: 'repeat(4, 1fr) 1.4fr' }}>
          {statCards.map(card => {
            const Icon = card.icon;
            return (
              <WCard key={card.label} className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <p className="text-[11px] font-medium" style={{ color: W.muted }}>{card.label}</p>
                  {card.badge != null && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: card.bg, color: card.color }}>
                      {card.badge}
                    </span>
                  )}
                </div>
                <p className="text-2xl font-bold mb-0.5" style={{ color: W.text }}>
                  {loadingAnalytics
                    ? <span className="inline-block w-20 h-7 rounded-lg animate-pulse" style={{ background: W.border }} />
                    : card.value}
                </p>
                {card.change !== null && card.change !== undefined && (
                  <div className="flex items-center gap-1 mb-2">
                    {card.change >= 0
                      ? <TrendingUp size={11} style={{ color: W.green }} />
                      : <TrendingDown size={11} style={{ color: W.red }} />}
                    <p className="text-[10px]" style={{ color: card.change >= 0 ? W.green : W.red }}>
                      {card.change >= 0 ? '+' : ''}{card.change}% ce mois
                    </p>
                  </div>
                )}
                {card.spark.length >= 2 && (
                  <WSparkline data={card.spark} color={card.color} width={100} height={32} />
                )}
              </WCard>
            );
          })}

          {/* Analyse des Revenus */}
          <WCard className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold" style={{ color: W.text }}>Analyse des Revenus</span>
              <button type="button" className="text-[11px] font-medium px-2.5 py-1 rounded-lg border" style={{ borderColor: W.border, color: W.muted }}>
                Analyse de revenu ▾
              </button>
            </div>
            <div style={{ height: 80 }}>
              {chartData1.length >= 2
                ? <WLineChart data1={chartData1} data2={chartData2} labels={chartLabels} height={80} />
                : <div className="flex items-center justify-center h-full text-xs" style={{ color: W.mutedLt }}>Pas de données</div>}
            </div>
            {chartLabels.length > 0 && (
              <div className="flex justify-between mt-1">
                {chartLabels.map((l) => <span key={l} className="text-[9px]" style={{ color: W.mutedLt }}>{l}</span>)}
              </div>
            )}
          </WCard>
        </div>

        {/* ── Row 2: Clients | Calendar | Équipe ──────────── */}
        <div className="grid gap-4" style={{ gridTemplateColumns: '1.3fr 1.2fr 1fr' }}>
          {/* Gestion des Clients */}
          <WCard>
            <WCardHeader title="Gestion des Clients" action={onAddContact} actionLabel="Ajouter" actionIcon={Plus} badge={pending > 0 ? `${pending} en attente` : undefined} />
            <div className="px-4 py-2 border-b flex items-center gap-2" style={{ borderColor: W.border }}>
              <Search size={13} style={{ color: W.mutedLt }} />
              <input placeholder="Noms des Clients…" className="flex-1 text-xs outline-none bg-transparent" style={{ color: W.textSoft }} />
              <button type="button" onClick={onSync} disabled={syncing} className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg ml-auto transition-colors"
                style={{ background: W.blue, color: '#fff' }}>
                <RefreshCw size={10} className={syncing ? 'animate-spin' : ''} />
                {syncing ? '…' : 'Actualiser'}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead style={{ background: W.bg }}>
                  <tr>
                    <th className="w-6 px-3 py-2"><input type="checkbox" className="rounded" /></th>
                    {['Client','Contact','Email','Statut','Dernière Activité',''].map(h => (
                      <th key={h} className="text-left px-2 py-2 text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap" style={{ color: W.mutedLt }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: W.border }}>
                  {clientContacts.length === 0 ? (
                    <tr><td colSpan={7} className="py-6 text-center text-xs" style={{ color: W.muted }}>
                      Aucun client · <button type="button" className="underline" style={{ color: W.blue }} onClick={onAddContact}>en créer un</button>
                    </td></tr>
                  ) : clientContacts.slice(0, 6).map(c => (
                    <tr key={c.id} className="hover:bg-[#FAFAFA] transition-colors cursor-pointer">
                      <td className="px-3 py-2.5"><input type="checkbox" className="rounded" onClick={e => e.stopPropagation()} /></td>
                      <td className="px-2 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0"
                            style={{ background: W.dark, color: '#fff' }}>
                            {initials(c.full_name)}
                          </div>
                          <span className="text-[12px] font-medium truncate max-w-[80px]" style={{ color: W.text }}>
                            {c.full_name?.split(' ')[0] || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="px-2 py-2.5 text-[11px]" style={{ color: W.textSoft }}>{c.phone || '—'}</td>
                      <td className="px-2 py-2.5 text-[11px] truncate max-w-[120px]" style={{ color: W.textSoft }}>{c.email || '—'}</td>
                      <td className="px-2 py-2.5"><WStatus status={c.status || 'active'} /></td>
                      <td className="px-2 py-2.5 text-[10px]" style={{ color: W.mutedLt }}>{timeAgo(c.created_at)}</td>
                      <td className="px-2 py-2.5"><button type="button" className="p-1 rounded hover:bg-[#F5F5F5]"><MoreHorizontal size={13} style={{ color: W.mutedLt }} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {contacts.length > 0 && (
              <div className="px-4 py-2 border-t flex items-center justify-between" style={{ borderColor: W.border }}>
                <span className="text-[11px]" style={{ color: W.muted }}>Affichage 1–{Math.min(6, contacts.length)} sur {contacts.length}</span>
                <div className="flex gap-1">
                  <button type="button" className="w-6 h-6 rounded border text-[10px] flex items-center justify-center" style={{ borderColor: W.border }}><ChevronLeft size={11} /></button>
                  <button type="button" className="w-6 h-6 rounded text-[10px] font-bold flex items-center justify-center" style={{ background: W.blue, color: '#fff' }}>1</button>
                  <button type="button" className="w-6 h-6 rounded border text-[10px] flex items-center justify-center" style={{ borderColor: W.border }}><ChevronRight size={11} /></button>
                </div>
              </div>
            )}
          </WCard>

          {/* Calendrier Professionnel */}
          <WCard>
            <WCardHeader title="Calendrier Professionnel"
              action={() => {}}
              actionLabel="Interactif ▾" />
            <WCalendar deals={deals} />
          </WCard>

          {/* Gestion d'Équipe (pipeline stages) */}
          <WCard>
            <WCardHeader title="Gestion d'Équipe" action={() => {}} actionLabel="Membres ▾" />
            <div className="p-3 grid grid-cols-2 gap-3">
              {stages.slice(0, 4).map((s, i) => {
                const cnt = deals.filter(d => d.stage_id === s.id).length;
                const pct = deals.length ? Math.round((cnt / deals.length) * 100) : 0;
                const colors = [W.blue, W.orange, W.green, W.purple];
                const bgs    = [W.blueLt, W.orangeLt, W.greenLt, W.purpleLt];
                return (
                  <div key={s.id} className="p-3 rounded-xl border" style={{ borderColor: W.border }}>
                    <div className="flex items-center gap-1.5 mb-2">
                      <div className="w-5 h-5 rounded-full" style={{ background: s.color + '30' }} />
                      <span className="text-[10px] font-semibold truncate" style={{ color: W.textSoft }}>{s.name}</span>
                    </div>
                    <p className="text-xl font-bold mb-1" style={{ color: W.text }}>{cnt}</p>
                    <p className="text-[10px] mb-2" style={{ color: W.muted }}>{cnt} affaire{cnt !== 1 ? 's' : ''}</p>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: W.border }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: s.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </WCard>
        </div>

        {/* ── Row 3: Factures | Timeline | Commandes + Downloads ── */}
        <div className="grid gap-4" style={{ gridTemplateColumns: '1.3fr 1fr 1fr' }}>

          {/* Factures (deals as invoices) */}
          <WCard>
            <WCardHeader title="Factures" action={() => onViewFactures?.()} actionLabel="Voir tout →" />
            <div className="p-3 grid grid-cols-3 gap-2.5 max-h-[280px] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
              {deals.length === 0 ? (
                <div className="col-span-3 py-8 text-center text-xs" style={{ color: W.muted }}>
                  Aucune affaire — <button type="button" className="underline" style={{ color: W.blue }} onClick={onAddDeal}>créer une</button>
                </div>
              ) : deals.slice(0, 6).map((d, i) => {
                const dt = d.created_at ? new Date(d.created_at).toLocaleDateString('fr-FR', { day:'2-digit', month:'2-digit', year:'2-digit' }) : '—';
                const isPaid = d.stage_name === 'Terminé';
                const isCancelled = d.stage_name === 'Annulé';
                return (
                  <div key={d.id} className="rounded-xl border p-2.5 flex flex-col gap-1.5" style={{ borderColor: W.border }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold" style={{ color: W.textSoft }}>
                        Facture {i + 1}
                      </span>
                      <span className="text-[10px]" style={{ color: W.mutedLt }}>{dt}</span>
                    </div>
                    <p className="text-[9px]" style={{ color: W.muted }}>Client:</p>
                    <p className="text-[10px] font-medium truncate" style={{ color: W.textSoft }}>{d.contact_name || BRAND}</p>
                    <p className="text-[9px]" style={{ color: W.muted }}>Montant :</p>
                    <p className="text-sm font-bold" style={{ color: W.text }}>{fmtValue(d.value)}</p>
                    <p className="text-[9px] mb-0.5" style={{ color: W.muted }}>Statut :</p>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-center"
                      style={{ background: isPaid ? W.greenLt : isCancelled ? W.redLt : W.orangeLt, color: isPaid ? W.green : isCancelled ? W.red : W.orange }}>
                      {isPaid ? 'Payé' : isCancelled ? 'Annulé' : 'En cours'}
                    </span>
                    <button type="button"
                      onClick={() => setSelectedFacture(d)}
                      className="flex items-center justify-center gap-1 text-[9px] font-bold px-2 py-1 rounded-lg mt-1 w-full transition-colors hover:opacity-80"
                      style={{ background: W.blueLt, color: W.blue }}>
                      <Eye size={9} /> Voir détails
                    </button>
                  </div>
                );
              })}
            </div>
          </WCard>

          {/* Timeline d'Activité */}
          <WCard>
            <WCardHeader title="Timeline d'Activité" />
            <div className="p-3 space-y-0 max-h-[280px] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
              {timeline.length === 0 ? (
                <div className="py-8 text-center text-xs" style={{ color: W.muted }}>Aucune activité</div>
              ) : timeline.map((item, i) => (
                <div key={item.id} className="flex gap-3 pb-3">
                  <div className="flex flex-col items-center shrink-0">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ background: item.color + '20' }}>
                      <Activity size={13} style={{ color: item.color }} />
                    </div>
                    {i < timeline.length - 1 && <div className="w-px flex-1 mt-1" style={{ background: W.border, minHeight: 12 }} />}
                  </div>
                  <div className="flex-1 min-w-0 pb-1">
                    <p className="text-[12px] font-semibold leading-tight truncate" style={{ color: W.text }}>{item.title}</p>
                    <p className="text-[10px] mt-0.5 line-clamp-2 leading-relaxed" style={{ color: W.muted }}>{item.desc}</p>
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-[10px]" style={{ color: W.mutedLt }}>{item.time}</p>
                      <p className="text-[10px] font-semibold" style={{ color: W.text }}>{item.value}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </WCard>

          {/* Right col: Gestion des Commandes + Téléchargements */}
          <div className="flex flex-col gap-4">
            {/* Gestion des Commandes (3 top deals) */}
            <WCard className="flex-1">
              <WCardHeader title="Gestion des Commandes" action={onAddDeal} actionLabel="Nouvelle +" />
              <div className="p-3 space-y-2 max-h-[160px] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                {deals.length === 0 ? (
                  <div className="py-4 text-center text-xs" style={{ color: W.muted }}>Aucune affaire</div>
                ) : deals.slice(0, 3).map(d => {
                  const pct = d.stage_name === 'Terminé' ? 100 : d.stage_name === 'Réservé' ? 75 : d.stage_name === 'Proposition' ? 50 : d.stage_name === 'Qualifié' ? 25 : 10;
                  return (
                    <div key={d.id} className="p-2.5 rounded-xl border" style={{ borderColor: W.border }}>
                      <div className="flex items-start justify-between mb-1.5">
                        <p className="text-[11px] font-semibold leading-tight flex-1 min-w-0 truncate" style={{ color: W.text }}>{d.title}</p>
                        <button type="button" className="ml-1 shrink-0"><MoreHorizontal size={12} style={{ color: W.mutedLt }} /></button>
                      </div>
                      <div className="h-1 rounded-full overflow-hidden mb-1.5" style={{ background: W.border }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: W.blue }} />
                      </div>
                      <div className="grid grid-cols-2 gap-x-2 text-[9px]" style={{ color: W.muted }}>
                        <span>Client: <span className="font-medium" style={{ color: W.textSoft }}>{d.contact_name || '—'}</span></span>
                        <span>Statut: <span className="font-medium" style={{ color: W.textSoft }}>{d.stage_name}</span></span>
                        <span>Montant: <span className="font-medium" style={{ color: W.text }}>{fmtValue(d.value)}</span></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </WCard>
          </div>
        </div>

      </div>

      {/* Facture Detail Modal — opened from the dashboard tiles */}
      <FactureDetailModal
        open={!!selectedFacture}
        deal={selectedFacture}
        onClose={() => setSelectedFacture(null)}
      />
    </div>
  );
}

export default DashboardView;
