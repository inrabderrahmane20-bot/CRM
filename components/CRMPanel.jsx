'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { Loader2 } from 'lucide-react';

// ── Design tokens & layout ──
import { T, W, BRAND, DEFAULT_SUB, SECTION_CONFIG } from '@/lib/design-tokens';
import { fmtDate, fmtValue, fmtShort, timeAgo, initials } from '@/lib/formatting';
import { exportPDF, exportExcel, exportWord } from '@/lib/exports';

// ── Layout ──
import { PrimarySidebar } from '@/components/layout/PrimarySidebar';
import { LeftSidebar }    from '@/components/layout/LeftSidebar';
import { PageHeader }     from '@/components/layout/PageHeader';

// ── Modals ──
import ContactModal from '@/components/modals/ContactModal';
import DealModal    from '@/components/modals/DealModal';

// ── Views ──
import DashboardView      from '@/components/views/DashboardView';
import ContactsView       from '@/components/views/ContactsView';
import ProspectsView      from '@/components/views/ProspectsView';
import PipelineView       from '@/components/views/PipelineView';
import AnalyticsView      from '@/components/views/AnalyticsView';
import FournisseursView   from '@/components/views/FournisseursView';
import ClientDashboard    from '@/components/views/ClientDashboard';
import AdminActivityView  from '@/components/views/AdminActivityView';
import AdminManagementView from '@/components/views/AdminManagementView';
import CalendarView       from '@/components/views/CalendarView';
import PartenairesView    from './PartenairesPanel';

// ─── DEMO data (fallback for empty APIs) ─────────────────────────────────────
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
    { id: 'da1', activity_title: 'Shooting Produit',     email: 'kenza.amrani@gmail.com',  phone: '+212 612 345 678', guests: 3, time_slot: '10:00', is_vip: false, wanted_date: _dayThisMonth(8) },
    { id: 'da2', activity_title: 'Réunion Créative',     email: 'k.sefrioui@gmail.com',    phone: '+212 615 887 766', guests: 5, time_slot: '14:30', is_vip: true,  wanted_date: _dayThisMonth(15) },
    { id: 'da3', activity_title: 'Tournage Spot',        email: 'salma.idrissi@gmail.com', phone: '+212 670 998 877', guests: 8, time_slot: '09:00', is_vip: false, wanted_date: _dayThisMonth(18) },
    { id: 'da4', activity_title: 'Présentation Maquette', email: 'omar.elfassi@gmail.com',  phone: '+212 655 112 233', guests: 2, time_slot: '11:00', is_vip: false, wanted_date: _dayThisMonth(22) },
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

// ─── Main CRM Panel ───────────────────────────────────────────────────────────

export default function CRMPanel() {
  const { data: session } = useSession();
  const isSuperAdmin = !session?.user?.adminRole || session?.user?.adminRole === 'super_admin';

  const [topSection, setTopSection]   = useState('dashboard');
  const [subView, setSubView]         = useState('');
  const [activeClientId, setActiveClientId] = useState(null);

  const [contacts, setContacts]       = useState([]);
  const [deals, setDeals]             = useState([]);
  const [stages, setStages]           = useState([]);
  const [activities, setActivities]   = useState([]);
  const [analytics, setAnalytics]     = useState(null);
  const [loadingC, setLoadingC]       = useState(true);
  const [loadingD, setLoadingD]       = useState(true);
  const [loadingA, setLoadingA]       = useState(false);
  const [syncing, setSyncing]         = useState(false);
  const [autoOpenFactureId, setAutoOpenFactureId] = useState(null);

  const [contactModal, setContactModal] = useState(false);
  const [dealModal, setDealModal]       = useState(false);

  const fetchContacts = useCallback(async () => {
    setLoadingC(true);
    try {
      const r = await fetch('/api/crm/contacts');
      if (!r.ok) { setContacts(DEMO.contacts); return; }
      const d = await r.json();
      const list = (d.contacts || []).filter(Boolean);
      setContacts(list.length ? list : DEMO.contacts);
    } catch { setContacts(DEMO.contacts); } finally { setLoadingC(false); }
  }, []);

  const fetchDeals = useCallback(async () => {
    setLoadingD(true);
    try {
      const r = await fetch('/api/crm/deals');
      if (!r.ok) { setDeals(DEMO.deals); return; }
      const d = await r.json();
      const list = (d.deals || []).filter(Boolean);
      setDeals(list.length ? list : DEMO.deals);
    } catch { setDeals(DEMO.deals); } finally { setLoadingD(false); }
  }, []);

  const fetchStages = useCallback(async () => {
    try {
      const r = await fetch('/api/crm/stages');
      if (!r.ok) { setStages(DEMO.stages); return; }
      const d = await r.json();
      const seen = new Set();
      const deduped = (d.stages || []).filter(Boolean).filter(s => {
        if (seen.has(s.name)) return false;
        seen.add(s.name);
        return true;
      });
      setStages(deduped.length ? deduped : DEMO.stages);
    } catch { setStages(DEMO.stages); }
  }, []);

  const fetchActivities = useCallback(async () => {
    try {
      const r = await fetch('/api/integrations/activities?limit=200');
      if (!r.ok) { setActivities(DEMO.activities); return; }
      const d = await r.json();
      const list = (d.activities || []).filter(Boolean);
      setActivities(list.length ? list : DEMO.activities);
    } catch { setActivities(DEMO.activities); }
  }, []);

  const fetchAnalytics = useCallback(async () => {
    setLoadingA(true);
    try {
      const r = await fetch('/api/crm/analytics');
      if (!r.ok) { setAnalytics(DEMO.analytics); return; }
      const d = await r.json();
      setAnalytics(d && Object.keys(d).length ? d : DEMO.analytics);
    } catch { setAnalytics(DEMO.analytics); } finally { setLoadingA(false); }
  }, []);

  useEffect(() => { fetchStages(); fetchContacts(); fetchDeals(); fetchActivities(); }, [fetchStages, fetchContacts, fetchDeals, fetchActivities]);
  useEffect(() => { if (topSection === 'dashboard' || topSection === 'factures') fetchAnalytics(); }, [topSection, fetchAnalytics]);

  const handleTopSectionChange = useCallback((section) => {
    setTopSection(section);
    setSubView(DEFAULT_SUB[section] || '');
    setActiveClientId(null);
  }, []);

  const createContact = async (data) => {
    const r = await fetch('/api/crm/contacts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error('Erreur serveur');
    const j = await r.json();
    if (j.contact) setContacts(p => [j.contact, ...p]);
    else await fetchContacts();
  };
  const deleteContact = async (id) => {
    const r = await fetch(`/api/crm/contacts/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error();
    setContacts(p => p.filter(c => c.id !== id));
    setDeals(p => p.filter(d => d.contact_id !== id));
  };
  const createDeal = async (data) => {
    const r = await fetch('/api/crm/deals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error('Erreur serveur');
    const j = await r.json();
    setDeals(p => [j.deal, ...p]);
  };
  const updateDeal = async (id, data) => {
    const r = await fetch(`/api/crm/deals/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error();
    const j = await r.json();
    setDeals(p => p.map(d => d.id === id ? { ...d, ...j.deal } : d));
  };
  const moveDeal = useCallback(async (dealId, newStageId) => {
    const prev = deals.find(d => d.id === dealId);
    const tgt  = stages.find(s => s.id === newStageId);
    setDeals(p => p.map(d => d.id === dealId ? { ...d, stage_id: newStageId, stage_name: tgt?.name || d.stage_name, stage_color: tgt?.color || d.stage_color } : d));
    try {
      await fetch(`/api/crm/deals/${dealId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stage_id: newStageId }) });
      if (tgt?.name === 'Terminé') {
        setAutoOpenFactureId(dealId);
        handleTopSectionChange('factures');
      }
    } catch { if (prev) setDeals(p => p.map(d => d.id === dealId ? prev : d)); }
  }, [deals, stages, handleTopSectionChange]);
  const deleteDeal = async (id) => {
    const r = await fetch(`/api/crm/deals/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error();
    setDeals(p => p.filter(d => d.id !== id));
  };
  const updateContact = useCallback(async (id, data) => {
    const r = await fetch(`/api/crm/contacts/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    if (!r.ok) throw new Error();
    const j = await r.json();
    setContacts(p => p.map(c => c.id === id ? { ...c, ...j.contact } : c));
  }, []);
  const syncBookings = useCallback(async () => {
    setSyncing(true);
    try {
      const r = await fetch('/api/crm/sync', { method: 'POST' });
      const j = await r.json();
      if (j.created > 0) await fetchContacts();
    } catch { /* silent */ }
    finally { setSyncing(false); }
  }, [fetchContacts]);

  const handleDashboardExport = useCallback(async (fmt) => {
    try {
      if (fmt === 'pdf')   await exportPDF(contacts);
      if (fmt === 'excel') await exportExcel(contacts);
      if (fmt === 'word')  await exportWord(contacts);
    } catch (e) { console.error('Export error', e); }
  }, [contacts]);

  const isLoading = loadingC || loadingD;
  const pendingCount = (contacts || []).filter(c => c?.status === 'pending_confirmation').length;
  const activeContact = activeClientId ? contacts.find(c => c.id === activeClientId) || null : null;

  const renderContent = () => {
    if (isLoading && stages.length === 0 && contacts.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-3" style={{ color: T.muted }}>
          <Loader2 size={28} className="animate-spin" style={{ color: T.border }} />
          <p className="text-sm font-medium">Chargement du CRM…</p>
        </div>
      );
    }

    if (topSection === 'dashboard') {
      return (
        <DashboardView
          contacts={contacts} deals={deals} stages={stages}
          analytics={analytics} loadingAnalytics={loadingA}
          onAddDeal={() => setDealModal(true)}
          onAddContact={() => setContactModal(true)}
          onExport={handleDashboardExport}
          onSync={syncBookings}
          syncing={syncing}
          onViewFactures={() => handleTopSectionChange('factures')}
        />
      );
    }

    if (topSection === 'prospects') {
      return (
        <ProspectsView
          contacts={contacts} loading={loadingC} subView={subView}
          onUpdateContact={updateContact} onDeleteContact={deleteContact}
          onAddContact={() => setContactModal(true)}
          onSync={syncBookings} syncing={syncing}
          onOpenClient={(id) => { setTopSection('clients'); setActiveClientId(id); setSubView('reservations'); }}
        />
      );
    }

    if (topSection === 'clients') {
      if (activeClientId) {
        return (
          <ClientDashboard
            contactId={activeClientId}
            subView={subView}
            onSubView={setSubView}
            onUpdateContact={updateContact}
          />
        );
      }
      return (
        <ContactsView
          contacts={contacts} loading={loadingC}
          vipOnly={subView === 'vip'}
          onAddContact={() => setContactModal(true)}
          onDeleteContact={deleteContact}
          onSelectContact={() => {}}
          onSelectClient={(id) => { setActiveClientId(id); setSubView('reservations'); }}
          onUpdateContact={updateContact}
          onSync={syncBookings}
          syncing={syncing}
        />
      );
    }

    if (topSection === 'factures') {
      return (
        <AnalyticsView
          analytics={analytics} stages={stages} deals={deals}
          contacts={contacts} activities={activities}
          loading={loadingA}
          onCreateDeal={createDeal}
          autoOpenId={autoOpenFactureId}
          onClearAutoOpen={() => setAutoOpenFactureId(null)}
          subView={subView}
        />
      );
    }

    if (topSection === 'demandes') {
      return (
        <PipelineView
          stages={stages} deals={deals} contacts={contacts} activities={activities}
          onMoveDeal={moveDeal} onAddDeal={createDeal} onEditDeal={updateDeal} onDeleteDeal={deleteDeal}
        />
      );
    }

    if (topSection === 'fournisseurs') {
      return <FournisseursView />;
    }

    if (topSection === 'partenaires') {
      return <PartenairesView subView={subView} />;
    }

    if (topSection === 'calendrier') {
      return <CalendarView />;
    }

    if (topSection === 'equipe' && isSuperAdmin) {
      return <AdminActivityView />;
    }

    if (topSection === 'admins' && isSuperAdmin) {
      return <AdminManagementView currentUserId={session?.user?.id} subView={subView} />;
    }

    return null;
  };

  const showSidebar = topSection !== 'dashboard';
  const sectionLabel = SECTION_CONFIG[topSection]?.label || '';
  const headerTitle = `${BRAND} — ${sectionLabel}`;

  return (
    <div className="flex h-full overflow-hidden" style={{ background: W.canvas }}>
      <PrimarySidebar
        activeSection={topSection}
        onSection={handleTopSectionChange}
        isSuperAdmin={isSuperAdmin}
        currentUser={session?.user}
        pendingCount={pendingCount}
      />

      <div className="flex flex-col flex-1 overflow-hidden">
        <PageHeader
          title={headerTitle}
          pendingCount={pendingCount}
          onBell={() => handleTopSectionChange('prospects')}
          onRefresh={() => { fetchContacts(); fetchDeals(); fetchStages(); }}
          isLoading={isLoading}
        />

        <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
          {showSidebar && (
            <LeftSidebar
              section={topSection}
              subView={subView}
              onSubView={setSubView}
              activeClientId={activeClientId}
              clientName={activeContact?.full_name || activeContact?.email || null}
              clientCode={activeContact?.client_code || null}
              onBackFromClient={() => { setActiveClientId(null); setSubView('list'); }}
              isSuperAdmin={isSuperAdmin}
              currentUser={session?.user}
            />
          )}

          <div className="flex-1 overflow-hidden" style={{ background: W.bg }}>
            {renderContent()}
          </div>
        </div>
      </div>

      <ContactModal open={contactModal} onClose={() => setContactModal(false)} onSave={createContact} />
      <DealModal open={dealModal} deal={null} stages={stages} contacts={contacts} activities={activities} onClose={() => setDealModal(false)} onSave={createDeal} />
    </div>
  );
}
