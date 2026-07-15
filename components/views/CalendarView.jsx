'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft, ChevronRight, Loader2, X,
  Mail, Phone, Users, Clock,
} from 'lucide-react';
import { Badge, WCard } from '@/components/ui';
import { T, W } from '@/lib/design-tokens';

const _dayThisMonth = (d) => { const x = new Date(); x.setDate(d); x.setHours(10, 0, 0, 0); return x.toISOString(); };

const DEMO_ACTIVITIES = [
  { id: 'da1', activity_title: 'Shooting Produit',  email: 'kenza.amrani@gmail.com', phone: '+212 612 345 678', guests: 3, time_slot: '10:00', is_vip: false, wanted_date: _dayThisMonth(8) },
  { id: 'da2', activity_title: 'Réunion Créative',  email: 'k.sefrioui@gmail.com',   phone: '+212 615 887 766', guests: 5, time_slot: '14:30', is_vip: true,  wanted_date: _dayThisMonth(15) },
  { id: 'da3', activity_title: 'Tournage Spot',     email: 'salma.idrissi@gmail.com',phone: '+212 670 998 877', guests: 8, time_slot: '09:00', is_vip: false, wanted_date: _dayThisMonth(18) },
  { id: 'da4', activity_title: 'Présentation Maquette', email: 'omar.elfassi@gmail.com', phone: '+212 655 112 233', guests: 2, time_slot: '11:00', is_vip: false, wanted_date: _dayThisMonth(22) },
];

function CalendarView() {
  const today = new Date();
  const [year, setYear]   = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-indexed
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState(null); // 'YYYY-MM-DD'

  useEffect(() => {
    setLoading(true);
    fetch('/api/integrations/bookings')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        const list = d?.bookings || [];
        setBookings(list.length ? list : DEMO_ACTIVITIES);
      })
      .catch(() => setBookings(DEMO_ACTIVITIES))
      .finally(() => setLoading(false));
  }, []);

  // Map YYYY-MM-DD → bookings[]
  const byDate = useMemo(() => {
    const m = new Map();
    bookings.forEach(b => {
      if (!b.wanted_date) return;
      const key = String(b.wanted_date).split('T')[0];
      if (!m.has(key)) m.set(key, []);
      m.get(key).push(b);
    });
    return m;
  }, [bookings]);

  const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const DAYS  = ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'];
  const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

  const prevMonth = () => { if (month === 0) { setYear(y => y-1); setMonth(11); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setYear(y => y+1); setMonth(0); } else setMonth(m => m+1); };

  const selectedBookings = selected ? (byDate.get(selected) || []) : [];

  return (
    <div className="relative h-full flex overflow-hidden" style={{ background: W.bg }}>
      {/* Calendar grid */}
      <div className="flex-1 flex flex-col overflow-hidden p-5">
        <WCard className="flex flex-col overflow-hidden" style={{ flex: 1 }}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b shrink-0" style={{ borderColor: W.border }}>
            <button type="button" onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-[#F5F5F5]"><ChevronLeft size={16} style={{ color: W.muted }} /></button>
            <h3 className="text-sm font-bold" style={{ color: W.text }}>{MONTHS[month]} {year}</h3>
            <button type="button" onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-[#F5F5F5]"><ChevronRight size={16} style={{ color: W.muted }} /></button>
          </div>
          {/* Day labels */}
          <div className="grid grid-cols-7 border-b shrink-0" style={{ borderColor: W.border }}>
            {DAYS.map(d => (
              <div key={d} className="text-center text-[10px] font-black uppercase py-2" style={{ color: W.muted }}>{d}</div>
            ))}
          </div>
          {/* Cells */}
          <div className="grid grid-cols-7 flex-1 overflow-auto">
            {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const d = i + 1;
              const mm = String(month + 1).padStart(2, '0');
              const dd = String(d).padStart(2, '0');
              const key = `${year}-${mm}-${dd}`;
              const dayBkgs = byDate.get(key) || [];
              const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
              const isSel = selected === key;
              return (
                <div key={key} onClick={() => setSelected(isSel ? null : key)}
                  className="border-b border-r p-1 min-h-[70px] cursor-pointer transition-colors hover:bg-[#FAFAFA]"
                  style={{ borderColor: W.border, background: isSel ? W.blueLt : undefined }}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold mb-1 ${isToday ? '' : ''}`}
                    style={{ background: isToday ? T.deepBlack : 'transparent', color: isToday ? '#fff' : W.text }}>
                    {d}
                  </div>
                  {dayBkgs.slice(0, 3).map((b, bi) => (
                    <div key={bi} className="text-[9px] truncate px-1 py-0.5 rounded mb-0.5"
                      style={{ background: W.blue + '20', color: W.blue }}>
                      {b.activity_title || `#${b.id}`}
                    </div>
                  ))}
                  {dayBkgs.length > 3 && <div className="text-[9px] px-1" style={{ color: W.muted }}>+{dayBkgs.length - 3} autres</div>}
                </div>
              );
            })}
          </div>
        </WCard>
      </div>

      {/* Side panel — bookings for selected day */}
      {selected && (
        <div className="w-72 border-l bg-[#FFFFFF] flex flex-col overflow-hidden shrink-0" style={{ borderColor: W.border }}>
          <div className="flex items-center justify-between px-4 py-3 border-b shrink-0" style={{ borderColor: W.border }}>
            <p className="text-sm font-bold" style={{ color: W.text }}>
              {new Date(selected + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            <button type="button" onClick={() => setSelected(null)} className="p-1 rounded hover:bg-[#F5F5F5]"><X size={14} style={{ color: W.muted }} /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {selectedBookings.length === 0 ? (
              <p className="text-xs text-center py-6" style={{ color: W.muted }}>Aucune réservation ce jour.</p>
            ) : selectedBookings.map(b => (
              <div key={b.id} className="p-3 rounded-xl border" style={{ borderColor: W.border }}>
                <p className="text-[12px] font-semibold" style={{ color: W.text }}>{b.activity_title || `#${b.id}`}</p>
                <div className="text-[10px] space-y-0.5 mt-1" style={{ color: W.muted }}>
                  {b.email && <p><Mail size={9} className="inline mr-1" />{b.email}</p>}
                  {b.phone && <p><Phone size={9} className="inline mr-1" />{b.phone}</p>}
                  {b.guests && <p><Users size={9} className="inline mr-1" />{b.guests} invité(s)</p>}
                  {b.time_slot && <p><Clock size={9} className="inline mr-1" />{b.time_slot}</p>}
                  {b.is_vip && <Badge label="VIP" color="#92400E" bg="#FEFCE8" />}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#FFFFFF]/50">
          <Loader2 size={24} className="animate-spin" style={{ color: W.muted }} />
        </div>
      )}
    </div>
  );
}

export { CalendarView };
export default CalendarView;
