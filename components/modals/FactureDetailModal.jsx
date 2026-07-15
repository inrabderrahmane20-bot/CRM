'use client';

import { useState } from 'react';
import { X, Loader2, FileText, Download } from 'lucide-react';
import { T } from '@/lib/design-tokens';
import { PRIORITY } from '@/lib/design-tokens';
import { fmtDate, fmtValue } from '@/lib/formatting';
import { exportDealPDF, exportDealExcel, exportDealWord } from '@/lib/exports';

export function FactureDetailModal({ open, deal, onClose }) {
  const [exporting, setExporting] = useState(null);
  if (!open || !deal) return null;

  const isFacture = deal.stage_name === 'Terminé';
  const docNum = `${isFacture ? 'FAC' : 'DEV'}-${String(deal.id).padStart(4, '0')}`;

  const handleExport = async (fmt) => {
    setExporting(fmt);
    try {
      if (fmt === 'pdf')   await exportDealPDF(deal);
      if (fmt === 'excel') await exportDealExcel(deal);
      if (fmt === 'word')  await exportDealWord(deal);
    } catch (e) { console.error('Export error', e); }
    finally { setExporting(null); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-2xl mx-4 flex flex-col"
        style={{ border: `1px solid ${T.border}`, maxHeight: '90vh' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b shrink-0" style={{ borderColor: T.border }}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-black px-2.5 py-1 rounded-full"
                style={{ background: isFacture ? '#ECFDF5' : '#EFF6FF', color: isFacture ? T.green : T.blue }}>
                {isFacture ? 'FACTURE' : 'DEVIS'}
              </span>
              <span className="text-xs font-mono font-bold" style={{ color: T.muted }}>{docNum}</span>
            </div>
            <h3 className="text-base font-black leading-tight" style={{ color: T.text }}>{deal.title}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#F5F5F5] transition-colors shrink-0">
            <X size={18} style={{ color: T.muted }} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4" style={{ scrollbarWidth: 'thin' }}>
          <div className="grid grid-cols-2 gap-4">
            {/* Client */}
            <div className="p-4 rounded-xl" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
              <p className="text-[10px] font-black uppercase tracking-wider mb-2" style={{ color: T.muted }}>Client</p>
              <p className="text-sm font-black" style={{ color: T.text }}>{deal.contact_name || '—'}</p>
              {deal.contact_email && <p className="text-xs mt-1" style={{ color: T.textSoft }}>{deal.contact_email}</p>}
              {deal.contact_phone && <p className="text-xs mt-0.5" style={{ color: T.textSoft }}>{deal.contact_phone}</p>}
            </div>
            {/* Infos */}
            <div className="p-4 rounded-xl" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
              <p className="text-[10px] font-black uppercase tracking-wider mb-2" style={{ color: T.muted }}>Informations</p>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between"><span style={{ color: T.muted }}>Date</span><span className="font-bold" style={{ color: T.text }}>{fmtDate(deal.created_at)}</span></div>
                <div className="flex justify-between"><span style={{ color: T.muted }}>Étape</span><span className="font-bold" style={{ color: T.text }}>{deal.stage_name}</span></div>
                <div className="flex justify-between"><span style={{ color: T.muted }}>Priorité</span>
                  <span className="font-bold" style={{ color: PRIORITY[deal.priority]?.color || T.muted }}>
                    {PRIORITY[deal.priority]?.label || deal.priority}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Items table */}
          <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${T.border}` }}>
            <table className="w-full">
              <thead>
                <tr style={{ background: T.deepBlack }}>
                  {['Désignation', 'Activité', 'Priorité', 'Montant TTC'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[10px] font-black uppercase tracking-wider" style={{ color: '#fff' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: `1px solid ${T.border}` }}>
                  <td className="px-4 py-3 text-sm font-medium" style={{ color: T.text }}>{deal.title}</td>
                  <td className="px-4 py-3 text-sm" style={{ color: T.textSoft }}>{deal.activity_title || '—'}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                      style={{ color: PRIORITY[deal.priority]?.color || T.muted, background: PRIORITY[deal.priority]?.bg || '#FAFAFA' }}>
                      {PRIORITY[deal.priority]?.label || deal.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-base font-black" style={{ color: T.text }}>{fmtValue(deal.value)}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr style={{ background: T.bg }}>
                  <td colSpan={3} className="px-4 py-3 text-xs font-black uppercase tracking-wider text-right" style={{ color: T.muted }}>Total TTC</td>
                  <td className="px-4 py-3 text-lg font-black" style={{ color: T.blue }}>{fmtValue(deal.value)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {deal.notes && (
            <div className="p-4 rounded-xl" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
              <p className="text-[10px] font-black uppercase tracking-wider mb-2" style={{ color: T.muted }}>Notes</p>
              <p className="text-xs leading-relaxed" style={{ color: T.textSoft }}>{deal.notes}</p>
            </div>
          )}
        </div>

        {/* Download footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t shrink-0" style={{ borderColor: T.border, background: T.bg }}>
          <p className="text-xs" style={{ color: T.muted }}>Télécharger ce document</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => handleExport('pdf')} disabled={!!exporting}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
              style={{ background: '#FEF2F2', color: T.red }}>
              {exporting === 'pdf' ? <Loader2 size={12} className="animate-spin" /> : <FileText size={12} />} PDF
            </button>
            <button type="button" onClick={() => handleExport('excel')} disabled={!!exporting}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
              style={{ background: '#ECFDF5', color: T.green }}>
              {exporting === 'excel' ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />} Excel
            </button>
            <button type="button" onClick={() => handleExport('word')} disabled={!!exporting}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
              style={{ background: '#EFF6FF', color: T.blue }}>
              {exporting === 'word' ? <Loader2 size={12} className="animate-spin" /> : <FileText size={12} />} Word
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FactureDetailModal;
