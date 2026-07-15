'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { W } from '@/lib/design-tokens';

export function WCalendar({ deals = [] }) {
  const [date, setDate] = useState(() => new Date());
  const today = new Date();
  const y = date.getFullYear(), m = date.getMonth();
  const firstDay = (new Date(y, m, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const days = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const monthName = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const eventColors = ['#2563EB', W.green, W.orange, W.purple, W.teal];
  // Map deals to calendar events by wanted_date
  const eventsByDay = {};
  deals.slice(0, 8).forEach((deal, i) => {
    if (deal.wanted_date) {
      const d = new Date(deal.wanted_date);
      if (d.getMonth() === m && d.getFullYear() === y) {
        const day = d.getDate();
        if (!eventsByDay[day]) eventsByDay[day] = [];
        eventsByDay[day].push({ label: deal.title?.split('—')[0]?.trim() || deal.title, color: eventColors[i % eventColors.length] });
      }
    }
    // Also place some on updated_at if no wanted_date
    if (!deal.wanted_date && deal.updated_at) {
      const d = new Date(deal.updated_at);
      if (d.getMonth() === m && d.getFullYear() === y) {
        const day = d.getDate();
        if (!eventsByDay[day]) eventsByDay[day] = [];
        if (eventsByDay[day].length < 2) eventsByDay[day].push({ label: deal.title?.split('—')[0]?.trim() || deal.title, color: eventColors[i % eventColors.length] });
      }
    }
  });

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold capitalize" style={{ color: W.text }}>{monthName}</span>
        <div className="flex gap-0.5">
          <button type="button" onClick={() => setDate(new Date(y, m - 1, 1))} className="p-1.5 rounded-lg hover:bg-[#F5F5F5] transition-colors"><ChevronLeft size={13} style={{ color: W.muted }} /></button>
          <button type="button" onClick={() => setDate(new Date(y, m + 1, 1))} className="p-1.5 rounded-lg hover:bg-[#F5F5F5] transition-colors"><ChevronRight size={13} style={{ color: W.muted }} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-0">
        {['Lu','Ma','Me','Je','Ve','Sa','Di'].map(d => (
          <div key={d} className="text-center text-[9px] font-bold pb-1.5" style={{ color: W.mutedLt }}>{d}</div>
        ))}
        {days.map((d, i) => {
          const isToday = d && today.getDate() === d && today.getMonth() === m && today.getFullYear() === y;
          const events = d ? eventsByDay[d] || [] : [];
          return (
            <div key={d ? `${y}-${m}-${d}` : `empty-${i}`} className={`min-h-[52px] border-r border-b p-0.5 ${!d ? 'bg-[#FAFAFA]/40' : 'hover:bg-[#FAFAFA] transition-colors'}`}
              style={{ borderColor: W.border }}>
              {d && (
                <>
                  <div className={`text-[11px] font-medium w-5 h-5 flex items-center justify-center rounded-full mx-auto mb-0.5 ${isToday ? 'text-[#FFFFFF] font-bold' : ''}`}
                    style={isToday ? { background: W.blue } : { color: W.textSoft }}>
                    {d}
                  </div>
                  <div className="space-y-0.5">
                    {events.slice(0, 2).map((ev) => (
                      <div key={ev.label} className="text-[8px] font-semibold px-1 py-0.5 rounded truncate"
                        style={{ background: ev.color + '20', color: ev.color }}>
                        {ev.label}
                      </div>
                    ))}
                    {events.length > 2 && <div className="text-[8px]" style={{ color: W.muted }}>+{events.length - 2}</div>}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default WCalendar;
