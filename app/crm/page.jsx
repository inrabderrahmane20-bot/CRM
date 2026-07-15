'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

// Render the CRM panel client-only (no SSR). This is a gated internal tool with
// browser-only state and time-based values, so SSR buys nothing and only causes
// hydration mismatches. ssr:false makes those mismatches structurally impossible.
const CRMPanel = dynamic(() => import('@/components/CRMPanel'), {
  ssr: false,
  loading: () => <Loader />,
});

// TEMP DEV BYPASS: set to false to re-enable the signin/auth gate before deploy.
const CRM_AUTH_BYPASS = true;

function Loader() {
  return (
    <div className="flex items-center justify-center h-screen bg-[#FFFFFF]">
      <div className="w-6 h-6 rounded-full border-2 border-[#E5E5E5] border-t-[#1F1F1F] animate-spin" />
    </div>
  );
}

function CRMGate() {
  const params = useSearchParams();
  const token  = params.get('token'); // optional — authenticated admin sessions don't need it
  const [state, setState] = useState(CRM_AUTH_BYPASS ? 'ok' : 'checking'); // 'checking' | 'ok' | 'denied'

  useEffect(() => {
    if (CRM_AUTH_BYPASS) return; // skip the auth check entirely
    fetch('/api/crm/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: token || null }),
    })
      .then(r => r.json())
      .then(d => setState(d.ok ? 'ok' : 'denied'))
      .catch(() => setState('denied'));
  }, [token]);

  if (state === 'checking') return <Loader />;

  if (state === 'denied') return (
    <div className="flex items-center justify-center h-screen bg-[#FFFFFF]">
      <div className="text-center space-y-2">
        <p className="text-2xl font-black text-[#1F1F1F]">404</p>
        <p className="text-sm text-[#A3A3A3]">Page introuvable</p>
      </div>
    </div>
  );

  return (
    <div className="h-screen overflow-hidden">
      <CRMPanel />
    </div>
  );
}

export default function CRMSecretPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CRMGate />
    </Suspense>
  );
}
