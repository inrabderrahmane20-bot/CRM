'use client';

import React from 'react';
import { Bell, RefreshCw } from 'lucide-react';
import { W } from '@/lib/design-tokens';

export function PageHeader({ title, pendingCount, onBell, onRefresh, isLoading }) {
  return (
    <header className="flex items-center justify-between shrink-0 px-6 h-16 bg-[#FFFFFF] border-b" style={{ borderColor: W.border }}>
      <h1 className="text-[20px] font-bold truncate" style={{ color: W.text }}>{title}</h1>
      <div className="flex items-center gap-2 shrink-0">
        <button type="button" onClick={onBell} title="Notifications"
          className="relative p-2 rounded-lg transition-colors hover:bg-[#F8FAFC]">
          <Bell size={18} style={{ color: W.muted }} />
          {pendingCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center"
              style={{ background: W.red, color: '#fff' }}>{pendingCount > 9 ? '9+' : pendingCount}</span>
          )}
        </button>
        <button type="button" onClick={onRefresh}
          className="flex items-center gap-1.5 text-[13px] font-medium px-3 py-2 rounded-lg border transition-colors hover:bg-[#F8FAFC]"
          style={{ borderColor: W.border, color: W.textSoft }}>
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} style={{ color: W.muted }} />
          Actualiser
        </button>
      </div>
    </header>
  );
}
