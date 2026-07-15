'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/partenaires-ux';

import PartenairesListView    from '@/components/partenaires/PartenairesListView';
import ContactsView           from '@/components/partenaires/ContactsView';
import CatalogueView          from '@/components/partenaires/CatalogueView';
import CommissionsView        from '@/components/partenaires/CommissionsView';
import DevisView              from '@/components/partenaires/DevisView';
import SuiviView              from '@/components/partenaires/SuiviView';
import PartnerDashboardView   from '@/components/partenaires/PartnerDashboardView';

export default function PartenairesView({ subView }) {
  const view = subView || 'liste';
  const [partners, setPartners] = useState([]);
  const [loadingPartners, setLoadingPartners] = useState(true);

  const loadPartners = useCallback(async () => {
    setLoadingPartners(true);
    try { const d = await api.get('/api/crm/partenaires'); setPartners(d.partenaires || []); }
    catch { /* silent */ } finally { setLoadingPartners(false); }
  }, []);
  useEffect(() => { loadPartners(); }, [loadPartners]);

  const shared = { partners, loadingPartners, reloadPartners: loadPartners };

  if (view === 'contacts') return <ContactsView {...shared} />;
  if (view === 'catalogue') return <CatalogueView {...shared} />;
  if (view === 'commissions') return <CommissionsView {...shared} />;
  if (view === 'devis') return <DevisView {...shared} />;
  if (view === 'suivi') return <SuiviView {...shared} />;
  if (view === 'tableau') return <PartnerDashboardView />;
  return <PartenairesListView {...shared} />;
}
