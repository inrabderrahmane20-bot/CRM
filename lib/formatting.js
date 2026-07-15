// ─── Formatting helpers shared across components ─────────────────────────────

export const fmtDate = (raw) => {
  if (!raw) return '';
  try { return new Date(raw).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return ''; }
};

export const fmtShort = (raw) => {
  if (!raw) return '';
  try { return new Date(raw).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }); }
  catch { return ''; }
};

export const fmtValue = (v) => {
  const n = Number(v);
  if (!v && v !== 0) return '—';
  if (isNaN(n)) return '—';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD', minimumFractionDigits: 0 }).format(n);
};

export const fmtMAD = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  return `${n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} MAD`;
};

export const fmtPct = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? '—' : `${Number(v).toFixed(1)} %`);

export const toInputDate = (v) => {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

export const timeAgo = (raw) => {
  if (!raw) return '';
  try {
    const d = Date.now() - new Date(raw).getTime();
    const m = Math.floor(d / 60000);
    if (m < 1) return "à l'instant";
    if (m < 60) return `il y a ${m} min`;
    const h = Math.floor(m / 60);
    if (h < 24) return `il y a ${h}h`;
    const days = Math.floor(h / 24);
    return days < 7 ? `il y a ${days}j` : fmtShort(raw);
  } catch { return ''; }
};

export const initials = (n) => {
  if (!n) return '?';
  const p = String(n).trim().split(/\s+/).filter(Boolean);
  return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : (p[0]?.[0]?.toUpperCase() ?? '?');
};
