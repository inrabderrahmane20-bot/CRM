'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Loader2, RefreshCw, Activity,
} from 'lucide-react';
import { W } from '@/lib/design-tokens';
import { ACTION_CFG } from '@/lib/design-tokens';
import { timeAgo } from '@/lib/formatting';

function AdminActivityView() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminFilter, setAdminFilter] = useState('');
  const [admins, setAdmins] = useState([]);

  const fetch_ = useCallback(async (adminId = '') => {
    setLoading(true);
    try {
      const url = `/api/crm/admin-activity?limit=200${adminId ? `&admin_id=${adminId}` : ''}`;
      const d = await fetch(url).then(r => r.json());
      setActivities(d.activities || []);
    } catch { setActivities([]); } finally { setLoading(false); }
  }, []);

  const fetchAdmins = useCallback(async () => {
    try {
      const d = await fetch('/api/crm/admins').then(r => r.json());
      setAdmins(d.admins || []);
    } catch { setAdmins([]); }
  }, []);

  useEffect(() => { fetch_(); fetchAdmins(); }, [fetch_, fetchAdmins]);

  useEffect(() => {
    const id = setInterval(() => fetch_(adminFilter), 30000);
    return () => clearInterval(id);
  }, [fetch_, adminFilter]);

  const handleFilterChange = (id) => {
    setAdminFilter(id);
    fetch_(id);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden p-6 gap-4">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-[17px] font-bold" style={{ color: W.text }}>Activité de l&apos;équipe</h2>
          <p className="text-[12px] mt-0.5" style={{ color: W.muted }}>Toutes les actions des admins en temps réel</p>
        </div>
        <div className="flex items-center gap-2">
          {admins.length > 0 && (
            <select value={adminFilter} onChange={e => handleFilterChange(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border outline-none"
              style={{ borderColor: W.border, color: W.textSoft, background: '#fff' }}>
              <option value="">Tous les admins</option>
              {admins.map(a => (
                <option key={a.id} value={a.id}>{a.name || a.email}</option>
              ))}
            </select>
          )}
          <button type="button" onClick={() => fetch_(adminFilter)}
            className="p-2 rounded-xl hover:bg-[#F5F5F5] transition-colors" style={{ color: W.muted }}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto space-y-2" style={{ scrollbarWidth: 'none' }}>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin" style={{ color: W.muted }} /></div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <Activity size={32} style={{ color: W.mutedLt }} />
            <p className="text-sm font-semibold" style={{ color: W.muted }}>Aucune activité enregistrée</p>
            <p className="text-xs text-center" style={{ color: W.mutedLt }}>Les actions des admins apparaîtront ici</p>
          </div>
        ) : activities.map(act => {
          const cfg = ACTION_CFG[act.action] || { label: act.action, color: W.muted, bg: W.bg };
          const adminInit = act.admin_name
            ? act.admin_name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
            : (act.admin_email?.[0]?.toUpperCase() ?? 'A');
          return (
            <div key={act.id} className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FFFFFF] border"
              style={{ borderColor: W.border, boxShadow: W.shadow }}>
              {/* Avatar */}
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0"
                style={{ background: 'linear-gradient(135deg,#3B82F6,#2563EB)', color: '#fff' }}>
                {adminInit}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[13px] font-semibold" style={{ color: W.text }}>
                    {act.admin_name || act.admin_email || 'Admin'}
                  </span>
                  <span className="text-[12px]" style={{ color: W.textSoft }}>{cfg.label}</span>
                  {act.entity_name && (
                    <span className="text-[12px] font-semibold px-1.5 py-0.5 rounded-md"
                      style={{ background: cfg.bg, color: cfg.color }}>
                      {act.entity_name}
                    </span>
                  )}
                </div>
                {act.details && (() => {
                  try {
                    const d = typeof act.details === 'string' ? JSON.parse(act.details) : act.details;
                    if (d.preview) return <p className="text-[11px] mt-0.5 truncate" style={{ color: W.muted }}>&ldquo;{d.preview}&rdquo;</p>;
                  } catch { return null; }
                })()}
                <p className="text-[11px] mt-1" style={{ color: W.mutedLt }}>{timeAgo(act.created_at)}</p>
              </div>
              {/* Action badge */}
              <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ background: cfg.bg, color: cfg.color }}>
                {act.entity_type}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export { AdminActivityView };
export default AdminActivityView;
