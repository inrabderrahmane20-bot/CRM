'use client';

import React from 'react';

export function Sparkline({ data = [], color = '#AAAAAA', width = 72, height = 28 }) {
  if (!data || data.length < 2) return <svg width={width} height={height} />;
  const mn = Math.min(...data), mx = Math.max(...data), rng = mx - mn || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = 2 + (1 - (v - mn) / rng) * (height - 4);
    return [x.toFixed(1), y.toFixed(1)];
  });
  const d = pts.map(([x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const [px, py] = pts[i - 1];
    const cx = ((+px + +x) / 2).toFixed(1);
    return `C${cx} ${py} ${cx} ${y} ${x} ${y}`;
  }).join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
      <path d={d} stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function WSparkline({ data = [], color = '#3B82F6', width = 80, height = 30 }) {
  if (data.length < 2) return <svg width={width} height={height} />;
  const mn = Math.min(...data), mx = Math.max(...data), rng = mx - mn || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * (width - 4) + 2;
    const y = 2 + (1 - (v - mn) / rng) * (height - 4);
    return [x.toFixed(1), y.toFixed(1)];
  });
  const d = pts.map(([x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const [px, py] = pts[i - 1];
    const cx = ((+px + +x) / 2).toFixed(1);
    return `C${cx} ${py} ${cx} ${y} ${x} ${y}`;
  }).join(' ');
  const area = `${d} L${pts[pts.length-1][0]} ${height} L${pts[0][0]} ${height} Z`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
      <defs>
        <linearGradient id={`sg-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#sg-${color.replace('#','')})`} />
      <path d={d} stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function LineChart({ data1 = [], data2 = [], labels = [], height = 100 }) {
  const W = 400, H = height;
  if (data1.length < 2) return (
    <div className="flex items-center justify-center h-full text-xs" style={{ color: '#64748B' }}>
      Pas de données
    </div>
  );
  const all = [...data1, ...data2];
  const mn = Math.min(...all) * 0.85, mx = Math.max(...all) * 1.1, rng = mx - mn || 1;
  const toY = (v) => H - 8 - ((v - mn) / rng) * (H - 16);
  const toX = (i, len) => 4 + (i / (len - 1)) * (W - 8);

  const makePath = (values) => values.map((v, i) => {
    const x = toX(i, values.length), y = toY(v);
    if (i === 0) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const px = toX(i - 1, values.length), py = toY(values[i - 1]);
    const cx = ((px + x) / 2).toFixed(1);
    return `C${cx} ${py.toFixed(1)} ${cx} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');

  const makeArea = (values) => {
    const path = makePath(values);
    const lx = toX(values.length - 1, values.length).toFixed(1);
    const fx = toX(0, values.length).toFixed(1);
    return `${path} L${lx} ${H} L${fx} ${H} Z`;
  };

  const ticks = [0.25, 0.5, 0.75, 1].map(t => ({ y: toY(mn + t * rng).toFixed(1), v: Math.round(mn + t * rng) }));

  return (
    <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16A34A" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#16A34A" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map(t => (
        <line key={t.y} x1="0" x2={W} y1={t.y} y2={t.y} stroke="#E5E5E5" strokeWidth="1" />
      ))}
      {data2.length > 1 && <path d={makeArea(data2)} fill="url(#grad2)" />}
      {data1.length > 1 && <path d={makeArea(data1)} fill="url(#grad1)" />}
      {data2.length > 1 && <path d={makePath(data2)} stroke="#16A34A" strokeWidth="2" fill="none" strokeLinecap="round" />}
      {data1.length > 1 && <path d={makePath(data1)} stroke="#2563EB" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
      {data1.map((v, i) => (
        <circle key={i} cx={toX(i, data1.length)} cy={toY(v)} r="3"
          fill="#2563EB" stroke="#fff" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

export function WLineChart({ data1 = [], data2 = [], labels = [], height = 120 }) {
  const W = 500, H = height;
  if (data1.length < 2) return (
    <div className="flex items-center justify-center h-full text-xs" style={{ color: '#94A3B8' }}>Pas de données</div>
  );
  const all = [...data1, ...(data2.length ? data2 : [])];
  const mn = Math.min(...all) * 0.85, mx = Math.max(...all) * 1.1, rng = mx - mn || 1;
  const toY = v => H - 8 - ((v - mn) / rng) * (H - 16);
  const toX = (i, len) => 4 + (i / (len - 1)) * (W - 8);
  const mkPath = vals => vals.map((v, i) => {
    const x = toX(i, vals.length), y = toY(v);
    if (i === 0) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const px = toX(i - 1, vals.length), py = toY(vals[i - 1]);
    const cx = ((px + x) / 2).toFixed(1);
    return `C${cx} ${py.toFixed(1)} ${cx} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  const mkArea = vals => {
    const p = mkPath(vals);
    const lx = toX(vals.length-1, vals.length).toFixed(1);
    const fx = toX(0, vals.length).toFixed(1);
    return `${p} L${lx} ${H} L${fx} ${H} Z`;
  };
  return (
    <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id="wg1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="wg2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16A34A" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#16A34A" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map(t => {
        const y = toY(mn + t * rng).toFixed(1);
        return <line key={t} x1="0" x2={W} y1={y} y2={y} stroke="#E8EBF0" strokeWidth="1" />;
      })}
      {data2.length > 1 && <path d={mkArea(data2)} fill="url(#wg2)" />}
      <path d={mkArea(data1)} fill="url(#wg1)" />
      {data2.length > 1 && <path d={mkPath(data2)} stroke="#16A34A" strokeWidth="2" fill="none" strokeLinecap="round" />}
      <path d={mkPath(data1)} stroke="#2563EB" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {data1.map((v, i) => (
        <circle key={i} cx={toX(i, data1.length)} cy={toY(v)} r="3" fill="#2563EB" stroke="#fff" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

export function BarChart({ data = [], height = 80 }) {
  if (!data.length) return null;
  const mx = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex items-end gap-1.5" style={{ height }}>
      {data.map((d) => (
        <div key={d.label} className="flex flex-col items-center gap-1 flex-1 group cursor-pointer">
          <div className="w-full rounded-t-md transition-all duration-300 group-hover:opacity-80"
            style={{ height: `${Math.max((d.value / mx) * (height - 16), 4)}px`, background: d.color || '#2563EB' }} />
          <span className="text-[8px] font-bold truncate w-full text-center" style={{ color: '#64748B' }}>
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}
