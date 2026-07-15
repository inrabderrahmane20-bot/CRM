'use client';

import React from 'react';
import {
  Home, UserPlus, Users, FileText, Briefcase, Package, Handshake,
  Calendar, Activity, Shield, Clock, Archive, Crown, BarChart2,
  Phone, CreditCard, ChevronDown, ArrowLeft,
} from 'lucide-react';
import { W, BRAND, SECTION_CONFIG, SECTION_ORDER } from '@/lib/design-tokens';

const ICON_MAP = {
  Home, UserPlus, Users, FileText, Briefcase, Package, Handshake,
  Calendar, Activity, Shield, Clock, Archive, Crown, BarChart2,
  Phone, CreditCard,
};

export function PrimarySidebar({ activeSection, onSection, isSuperAdmin, currentUser, pendingCount }) {
  const initials = currentUser?.name
    ? currentUser.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : (currentUser?.email?.[0]?.toUpperCase() ?? 'A');

  const badgeFor = (key) => (key === 'prospects' && pendingCount > 0) ? pendingCount : null;

  return (
    <aside className="hidden lg:flex flex-col shrink-0 w-[230px] h-full bg-[#FFFFFF] border-r" style={{ borderColor: W.border }}>
      {/* Logo / brand */}
      <div className="flex items-center gap-2.5 px-5 h-16 shrink-0">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: 'linear-gradient(135deg,#3B82F6,#2563EB)' }}>
          <span className="text-[#FFFFFF] font-black text-[11px]">SE</span>
        </div>
        <span className="text-[15px] font-bold truncate" style={{ color: W.text }}>{BRAND}</span>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1" style={{ scrollbarWidth: 'thin' }}>
        {SECTION_ORDER.map(key => {
          const cfg = SECTION_CONFIG[key];
          if (cfg.superAdminOnly && !isSuperAdmin) return null;
          const Icon = ICON_MAP[cfg.icon] || Package;
          const isActive = activeSection === key;
          const badge = badgeFor(key);
          return (
            <button key={key} type="button" onClick={() => onSection(key)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] transition-colors"
              style={isActive
                ? { background: W.blueLt, color: W.blueText, fontWeight: 600 }
                : { color: W.textSoft, fontWeight: 500 }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#F8FAFC'; }}
              onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}>
              <Icon size={18} className="shrink-0" style={{ color: isActive ? W.blue : W.muted }} />
              <span className="flex-1 text-left truncate">{cfg.label}</span>
              {badge != null && (
                <span className="text-[10px] font-bold px-1.5 min-w-[18px] h-[18px] rounded-full flex items-center justify-center"
                  style={{ background: W.red, color: '#fff' }}>{badge > 9 ? '9+' : badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer: back to admin + user profile */}
      <div className="shrink-0 px-3 py-2 border-t" style={{ borderColor: W.border }}>
        <a href="/admin"
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors"
          style={{ color: W.muted }}
          onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
          <ArrowLeft size={16} className="shrink-0" /> Retour Admin
        </a>
        <div className="flex items-center gap-2.5 px-3 py-2 mt-1 rounded-lg" style={{ background: W.canvas }}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0"
            style={{ background: 'linear-gradient(135deg,#3B82F6,#2563EB)', color: '#fff' }}>
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-semibold truncate" style={{ color: W.text }}>
              {currentUser?.name || currentUser?.email || 'Admin'}
            </p>
            <p className="text-[11px] truncate" style={{ color: W.muted }}>
              {isSuperAdmin ? 'Super Admin' : 'Admin CRM'}
            </p>
          </div>
          <ChevronDown size={14} style={{ color: W.mutedLt }} />
        </div>
      </div>
    </aside>
  );
}
