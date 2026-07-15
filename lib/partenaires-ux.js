'use client';

import React from 'react';
import { Plus, Search, X, Edit2, Trash2, Save, Loader2, AlertTriangle, CheckCircle2, Package } from 'lucide-react';
import { PTN_PRIORITES } from '@/lib/partenaires';

// ─── design tokens ────────────────────────────────────────────────────────────
export const W = {
  white: '#FFFFFF', bg: '#FFFFFF', canvas: '#F6F7F9', bgSoft: '#F8FAFC', border: '#E8EBF0',
  text: '#1E293B', textSoft: '#475569', muted: '#64748B', mutedLt: '#94A3B8',
  blue: '#3B82F6', blueDeep: '#2563EB', blueText: '#1D4ED8', blueLt: '#EFF6FF',
  green: '#16A34A', greenLt: '#DCFCE7',
  red: '#DC2626', redLt: '#FEE2E2', orange: '#EA580C', orangeLt: '#FFEDD5',
  purple: '#7C3AED', purpleLt: '#EDE9FE', teal: '#0891B2', tealLt: '#CFFAFE',
  dark: '#334155', shadow: '0 1px 3px rgba(16,24,40,0.06), 0 1px 2px rgba(16,24,40,0.04)',
};
export const BRAND = (process.env.NEXT_PUBLIC_CRM_BRAND || 'EMC AGENCY').trim() || 'EMC AGENCY';

// ─── formatting ───────────────────────────────────────────────────────────────
export const fmtMAD = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  return `${n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} MAD`;
};
export const fmtPct = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? '—' : `${Number(v).toFixed(1)} %`);
export const fmtDate = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR');
};
export const toInputDate = (v) => {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

// ─── api helper ───────────────────────────────────────────────────────────────
export const api = {
  get: (url) => fetch(url).then((r) => r.json()),
  post: (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json()),
  patch: (url, body) => fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json()),
  del: (url) => fetch(url, { method: 'DELETE' }).then((r) => r.json()),
};

// ─── small reusable UI ────────────────────────────────────────────────────────
export function Card({ children, className = '', style = {}, onClick }) {
  return (
    <div onClick={onClick} className={`bg-[#FFFFFF] rounded-xl border ${className}`}
      style={{ borderColor: W.border, boxShadow: W.shadow, ...style }}>
      {children}
    </div>
  );
}

export function Toolbar({ children }) {
  return (
    <div className="flex items-center gap-3 px-5 py-3 bg-[#FFFFFF] border-b shrink-0 flex-wrap" style={{ borderColor: W.border }}>
      {children}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative flex-1 min-w-[180px] max-w-xs">
      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: W.muted }} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full pl-8 pr-3 py-2 rounded-xl text-xs outline-none"
        style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
    </div>
  );
}

export function FilterSelect({ value, onChange, children, label }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}
      className="px-3 py-2 rounded-xl text-xs outline-none bg-[#FFFFFF]"
      style={{ border: `1.5px solid ${W.border}`, color: value ? W.text : W.muted }}>
      {children}
    </select>
  );
}

export function AddButton({ onClick, label }) {
  return (
    <button type="button" onClick={onClick}
      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black ml-auto shrink-0"
      style={{ background: W.dark, color: '#fff' }}>
      <Plus size={13} /> {label}
    </button>
  );
}

export function Empty({ icon: Icon = Package, text, hint, onAdd }) {
  return (
    <div className="text-center py-16">
      <Icon size={34} className="mx-auto mb-2" style={{ color: W.border }} />
      <p className="text-sm" style={{ color: W.muted }}>{text}</p>
      {onAdd && <button type="button" onClick={onAdd} className="mt-3 text-xs underline" style={{ color: W.blue }}>{hint || 'Ajouter le premier'}</button>}
    </div>
  );
}

export function Spinner() {
  return <div className="flex justify-center py-16"><Loader2 size={22} className="animate-spin" style={{ color: W.border }} /></div>;
}

export function Field({ label, children }) {
  return (
    <div>
      <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export const inputCls = 'w-full px-3 py-2 rounded-xl text-sm outline-none';
export const inputStyle = { border: `1.5px solid ${W.border}`, color: W.text, background: '#fff' };

export function TextInput({ value, onChange, type = 'text', placeholder }) {
  return <input type={type} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} style={inputStyle} />;
}
export function Select({ value, onChange, options, placeholder = '— Sélectionner —' }) {
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={inputCls} style={inputStyle}>
      <option value="">{placeholder}</option>
      {options.map((o) => typeof o === 'string'
        ? <option key={o} value={o}>{o}</option>
        : <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
export function Checkbox({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer text-sm" style={{ color: W.text }}>
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 rounded" />
      {label}
    </label>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} mx-4 overflow-hidden`} style={{ border: `1px solid ${W.border}` }}>
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: W.border }}>
          <h3 className="text-sm font-bold" style={{ color: W.text }}>{title}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-[#F5F5F5]"><X size={16} style={{ color: W.muted }} /></button>
        </div>
        <div className="p-5 space-y-3 max-h-[68vh] overflow-y-auto">{children}</div>
        {footer && <div className="flex justify-end gap-2 px-5 py-3 border-t" style={{ borderColor: W.border, background: W.bgSoft }}>{footer}</div>}
      </div>
    </div>
  );
}

export function SaveBtn({ onClick, saving, disabled, label = 'Enregistrer' }) {
  return (
    <button type="button" onClick={onClick} disabled={saving || disabled}
      className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-black disabled:opacity-60" style={{ background: W.dark, color: '#fff' }}>
      {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} {label}
    </button>
  );
}
export function CancelBtn({ onClick }) {
  return <button type="button" onClick={onClick} className="px-4 py-2 rounded-xl text-sm font-bold" style={{ color: W.muted }}>Annuler</button>;
}

export function ConfirmDelete({ item, label, onCancel, onConfirm, deleting }) {
  if (!item) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center">
      <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl p-6 w-full max-w-sm mx-4" style={{ border: `1px solid ${W.border}` }}>
        <h3 className="text-sm font-bold mb-2" style={{ color: W.text }}>Supprimer {label} ?</h3>
        <p className="text-xs mb-4" style={{ color: W.muted }}>Cette action est irréversible.</p>
        <div className="flex justify-end gap-2">
          <CancelBtn onClick={onCancel} />
          <button type="button" onClick={onConfirm} disabled={deleting}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-black disabled:opacity-60" style={{ background: W.red, color: '#fff' }}>
            {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />} Supprimer
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── badges ───────────────────────────────────────────────────────────────────
export function StatutBadge({ statut }) {
  const map = {
    'En discussion': { bg: W.orangeLt, c: W.orange },
    'Actif': { bg: W.greenLt, c: W.green },
    'Suspendu': { bg: W.blueLt, c: W.textSoft },
    'Contrat Expiré': { bg: W.redLt, c: W.red },
  };
  const cfg = map[statut] || { bg: W.blueLt, c: W.textSoft };
  return <span className="inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: cfg.bg, color: cfg.c }}>{statut || '—'}</span>;
}
export function PrioriteBadge({ priorite }) {
  const p = PTN_PRIORITES.find((x) => x.value === priorite);
  if (!p) return <span style={{ color: W.muted }}>—</span>;
  return <span className="inline-flex items-center gap-0.5 text-[11px] font-bold" style={{ color: '#B45309' }} title={p.label}>{'★'.repeat(p.stars)}<span className="ml-1" style={{ color: W.muted }}>{p.value}</span></span>;
}
export function SanteBadge({ sante }) {
  if (sante === 'retard') return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: W.redLt, color: W.red }}><AlertTriangle size={10} /> RETARD</span>;
  if (sante === 'ok') return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: W.greenLt, color: W.green }}><CheckCircle2 size={10} /> OK</span>;
  return <span style={{ color: W.mutedLt }}>—</span>;
}
export function PaiementBadge({ statut }) {
  const paid = statut === 'Payé';
  return <span className="inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: paid ? W.greenLt : W.orangeLt, color: paid ? W.green : W.orange }}>{statut || 'Dû'}</span>;
}

// ─── table primitives ─────────────────────────────────────────────────────────
export function Th({ children, className = '' }) {
  return <th className={`text-left px-3 py-2 text-[10px] font-black uppercase tracking-wider ${className}`} style={{ color: W.muted }}>{children}</th>;
}
export function Td({ children, className = '' }) {
  return <td className={`px-3 py-2.5 text-[13px] align-middle ${className}`} style={{ color: W.text }}>{children}</td>;
}

// ─── KPI / TotalRow helpers ──────────────────────────────────────────────────
export function Kpi({ label, value, color }) {
  return (
    <div className="px-3 py-1.5 rounded-lg bg-[#fff] border" style={{ borderColor: W.border }}>
      <p className="text-[9px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{label}</p>
      <p className="text-sm font-black" style={{ color: color || W.text }}>{value}</p>
    </div>
  );
}

export function TotalRow({ label, value, big, color }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className={`${big ? 'text-sm font-black' : 'text-xs'}`} style={{ color: big ? W.text : W.muted }}>{label}</span>
      <span className={`${big ? 'text-base font-black' : 'text-sm font-bold'}`} style={{ color: color || W.text }}>{value}</span>
    </div>
  );
}
