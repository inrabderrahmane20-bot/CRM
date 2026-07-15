'use client';

import React from 'react';
import {
  ArrowLeft, Users, Crown, Clock, Archive, FileText, BarChart2,
  Briefcase, Package, Phone, CreditCard, Activity, Home, Shield, Lock,
  ListChecks, MessageSquare, Paperclip,
} from 'lucide-react';
import { W, T, SECTION_CONFIG } from '@/lib/design-tokens';

const ICON_MAP = {
  Users, Crown, Clock, Archive, FileText, BarChart2,
  Briefcase, Package, Phone, CreditCard, Activity, Home, Shield, Lock,
  ListChecks, MessageSquare, Paperclip,
};

export function LeftSidebar({ section, subView, onSubView, activeClientId, clientName, clientCode, onBackFromClient, isSuperAdmin, currentUser }) {
  const cfg = SECTION_CONFIG[section];
  if (!cfg) return null;

  const initials = currentUser?.name
    ? currentUser.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : (currentUser?.email?.[0]?.toUpperCase() ?? 'A');

  // Client sub-tabs when a client is open
  const clientTabs = [
    { id: 'reservations', label: 'Réservations',  icon: 'ListChecks' },
    { id: 'devis',        label: 'Devis',          icon: 'FileText' },
    { id: 'documents',    label: 'Documents',      icon: 'Paperclip' },
    { id: 'interactions', label: 'Interactions',   icon: 'MessageSquare' },
    { id: 'infos',        label: 'Informations',   icon: 'Users' },
  ];

  const items = (section === 'clients' && activeClientId) ? clientTabs : cfg.sub;
  const sectionLabel = (section === 'clients' && activeClientId)
    ? (clientName || 'Client')
    : cfg.label;

  return (
    <div className="flex flex-row lg:flex-col shrink-0 w-full lg:w-[180px] lg:h-full bg-[#FFFFFF] border-b lg:border-b-0 lg:border-r" style={{ borderColor: W.border }}>
      {/* Section title / client name — desktop */}
      <div className="hidden lg:block px-4 py-3 border-b shrink-0" style={{ borderColor: W.border }}>
        {section === 'clients' && activeClientId ? (
          <div>
            <button type="button" onClick={onBackFromClient}
              className="flex items-center gap-1 text-[11px] font-medium mb-2 hover:underline"
              style={{ color: W.blue }}>
              <ArrowLeft size={12} /> Retour aux clients
            </button>
            <p className="text-[13px] font-bold truncate" style={{ color: W.text }}>{clientName || 'Client'}</p>
            {clientCode && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full"
                style={{ background: T.deepBlack, color: '#fff', letterSpacing: 1 }}>
                {clientCode}
              </span>
            )}
          </div>
        ) : (
          <p className="text-[11px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{sectionLabel}</p>
        )}
      </div>
      {/* Mobile: back button shown inline before the tab strip */}
      {section === 'clients' && activeClientId && (
        <button type="button" onClick={onBackFromClient}
          className="lg:hidden flex items-center gap-1 px-3 shrink-0 border-r text-[11px] font-medium"
          style={{ color: W.blue, borderColor: W.border }}>
          <ArrowLeft size={12} />
        </button>
      )}

      {/* Sub-items */}
      <nav className="flex lg:flex-col flex-1 overflow-x-auto lg:overflow-y-auto px-1 lg:px-2 py-1.5 lg:py-2 gap-0.5 lg:gap-0 lg:space-y-0.5" style={{ scrollbarWidth: 'none' }}>
        {items.map(item => {
          const Icon = ICON_MAP[item.icon] || Package;
          const isActive = subView === item.id;
          return (
            <button key={item.id} type="button" onClick={() => onSubView(item.id)}
              className="shrink-0 lg:w-full flex flex-col lg:flex-row items-center gap-0.5 lg:gap-2.5 px-2.5 lg:px-3 py-1.5 lg:py-2.5 rounded-xl text-[9px] lg:text-[13px] font-medium transition-all text-center lg:text-left"
              style={isActive ? { background: W.blueLt, color: W.blueText, fontWeight: 700 } : { color: W.textSoft }}>
              <Icon size={14} className="shrink-0" style={{ color: isActive ? W.blue : W.muted }} />
              <span className="lg:flex-1 lg:truncate leading-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
