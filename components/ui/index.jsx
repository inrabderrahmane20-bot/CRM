'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Crown } from 'lucide-react';
import { T, STATUS_CFG, SOURCE } from '@/lib/design-tokens';

export function Avatar({ name, color, isVip = false, size = 'md' }) {
  const sz = size === 'lg' ? 'w-12 h-12 text-base' : size === 'sm' ? 'w-6 h-6 text-[9px]' : 'w-8 h-8 text-xs';
  const bg = color || (isVip ? '#334155' : '#334155');
  const initialsVal = (() => {
    if (!name) return '?';
    const p = String(name).trim().split(/\s+/).filter(Boolean);
    return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : (p[0]?.[0]?.toUpperCase() ?? '?');
  })();

  return (
    <div className={`${sz} rounded-full flex items-center justify-center font-black shrink-0 relative`}
      style={{ background: bg, color: '#ffffff' }}>
      {initialsVal}
      {isVip && (
        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center bg-amber-400">
          <Crown size={7} color="#fff" />
        </span>
      )}
    </div>
  );
}

export function Badge({ label, color, bg }) {
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap"
      style={{ color, background: bg }}>
      {label}
    </span>
  );
}

export function SectionCard({ title, action, actionLabel, children, className = '' }) {
  return (
    <div className={`bg-[#FFFFFF] rounded-2xl border overflow-hidden ${className}`}
      style={{ borderColor: T.border, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
      {(title || action) && (
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: T.border }}>
          <h3 className="text-sm font-black" style={{ color: T.text }}>{title}</h3>
          {action && (
            <button type="button" onClick={action}
              className="flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors hover:opacity-80"
              style={{ background: T.deepBlack + '0D', color: T.deepBlack }}>
              {actionLabel}
            </button>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

export function WCard({ children, className = '', style = {} }) {
  const W = require('@/lib/design-tokens').W;
  return (
    <div className={`bg-[#FFFFFF] rounded-xl border ${className}`}
      style={{ borderColor: W.border, boxShadow: W.shadow, ...style }}>
      {children}
    </div>
  );
}

export function WCardHeader({ title, action, actionLabel, actionIcon: Icon, badge }) {
  const W = require('@/lib/design-tokens').W;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: W.border }}>
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold" style={{ color: W.text }}>{title}</span>
        {badge != null && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: W.orangeLt, color: W.orange }}>{badge}</span>}
      </div>
      {action && (
        <button type="button" onClick={action}
          className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-all hover:opacity-80"
          style={{ background: W.blue, color: '#fff' }}>
          {Icon && <Icon size={11} />}{actionLabel}
        </button>
      )}
    </div>
  );
}

export function WStatus({ status }) {
  const W = require('@/lib/design-tokens').W;
  const map = {
    pending_confirmation: { dot: W.orange, label: 'En attente',  bg: W.orangeLt, color: W.orange },
    active:               { dot: W.green,  label: 'Actif',       bg: W.greenLt,  color: W.green },
    inactive:             { dot: W.muted,  label: 'Inactif',     bg: W.bg,       color: W.muted },
    refused:              { dot: W.red,    label: 'Refusé',      bg: W.redLt,    color: W.red },
    vip:                  { dot: '#F59E0B',label: 'VIP',         bg: '#FEFCE8',  color: '#92400E' },
    cancelled:            { dot: W.red,    label: 'Annulé',      bg: W.redLt,    color: W.red },
    Réservé:              { dot: W.green,  label: 'Réservé',     bg: W.greenLt,  color: W.green },
    Terminé:              { dot: W.purple, label: 'Terminé',     bg: W.purpleLt, color: W.purple },
    Annulé:               { dot: W.red,    label: 'Annulé',      bg: W.redLt,    color: W.red },
    'Nouvelle Demande':   { dot: '#2563EB', label: 'Nouvelle',    bg: '#EFF6FF',  color: '#1D4ED8' },
    Qualifié:             { dot: W.purple, label: 'Qualifié',    bg: W.purpleLt, color: W.purple },
    Proposition:          { dot: W.orange, label: 'Proposition', bg: W.orangeLt, color: W.orange },
  };
  const cfg = map[status] || map.active;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
      style={{ background: cfg.bg, color: cfg.color }}>
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

export function EditableCell({ value, onSave, type = 'text', options }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value ?? '');
  const ref = useRef(null);

  useEffect(() => { if (editing) ref.current?.focus(); }, [editing]);
  useEffect(() => { setVal(value ?? ''); }, [value]);

  const commit = () => { setEditing(false); if (String(val) !== String(value ?? '')) onSave(val); };
  const cancel = () => { setEditing(false); setVal(value ?? ''); };

  if (type === 'select' && options) {
    return (
      <select value={val}
        onChange={e => { setVal(e.target.value); onSave(e.target.value); }}
        onClick={e => e.stopPropagation()}
        className="w-full text-[11px] font-bold rounded-lg px-2 py-1 outline-none cursor-pointer bg-transparent"
        style={{ color: STATUS_CFG[val]?.color || T.muted, border: `1.5px solid ${STATUS_CFG[val]?.color || T.border}`, background: STATUS_CFG[val]?.bg || T.bg }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }

  if (!editing) return (
    <span
      onClick={e => { e.stopPropagation(); setEditing(true); }}
      title="Cliquer pour modifier"
      className="block w-full min-h-[20px] text-xs rounded px-1 hover:bg-[#F5F5F5] cursor-text transition-colors truncate"
      style={{ color: val ? T.text : T.muted }}>
      {val || <span className="italic text-[10px]">—</span>}
    </span>
  );

  return (
    <input
      ref={ref}
      value={val}
      onChange={e => setVal(e.target.value)}
      onBlur={commit}
      onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') cancel(); }}
      onClick={e => e.stopPropagation()}
      className="w-full text-xs px-1.5 py-0.5 rounded-lg outline-none"
      style={{ border: `1.5px solid ${T.deepBlack}`, color: T.text, minWidth: 80 }}
    />
  );
}
