'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { T } from '@/lib/design-tokens';

export function MiniCalendar() {
  const [date, setDate] = useState(() => new Date());
  const today = new Date();
  const year = date.getFullYear(), month = date.getMonth();
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7; // Mon-start
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const days = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const prev = () => setDate(new Date(year, month - 1, 1));
  const next = () => setDate(new Date(year, month + 1, 1));
  const isToday = (d) => d && today.getDate() === d && today.getMonth() === month && today.getFullYear() === year;

  return (
    <div className="p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-black capitalize" style={{ color: T.text }}>{monthName}</span>
        <div className="flex gap-0.5">
          <button type="button" onClick={prev} className="p-1 rounded hover:bg-[#F5F5F5] transition-colors"><ChevronLeft size={13} style={{ color: T.muted }} /></button>
          <button type="button" onClick={next} className="p-1 rounded hover:bg-[#F5F5F5] transition-colors"><ChevronRight size={13} style={{ color: T.muted }} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px">
        {['Lu','Ma','Me','Je','Ve','Sa','Di'].map(d => (
          <div key={d} className="text-center text-[9px] font-black pb-2" style={{ color: T.muted }}>{d}</div>
        ))}
        {days.map((d, i) => (
          <div key={i}
            className={`text-center text-[11px] py-1 rounded-full cursor-pointer transition-colors ${
              isToday(d) ? 'font-black text-[#FFFFFF]' : d ? 'hover:bg-[#F5F5F5] font-medium' : ''
            }`}
            style={isToday(d) ? { background: T.deepBlack, color: '#fff' } : { color: d ? T.text : 'transparent' }}>
            {d || '·'}
          </div>
        ))}
      </div>
    </div>
  );
}

export default MiniCalendar;
