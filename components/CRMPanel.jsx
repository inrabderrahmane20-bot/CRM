'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  LayoutDashboard, Users, BarChart2, Briefcase,
  Plus, Search, X, Edit2, Trash2, MoreHorizontal, MoreVertical,
  Phone, Mail, Crown, Tag,
  MessageSquare, PhoneCall, AtSign, Calendar,
  TrendingUp, TrendingDown, CheckCircle,
  Loader2, RefreshCw, ChevronLeft, ChevronRight,
  Bell, Settings, Download, FileText, CreditCard, Folder,
  AlertCircle, UserCheck, Activity, ArrowUpRight,
  Shield, Eye, Lock, UserPlus, ShieldCheck, ChevronDown, Save,
  ArrowLeft, Package, Clock, Upload, Paperclip, Building2,
  ChevronUp, List, ExternalLink, Home, ListChecks,
  Archive, RotateCcw, Handshake,
} from 'lucide-react';
import PartenairesView from './PartenairesPanel';

// ─── branding ─────────────────────────────────────────────────────────────────
// Generic, configurable brand name. Set NEXT_PUBLIC_CRM_BRAND to rebrand the panel
// header and the generated PDF/Word/Excel exports for any host system.
const BRAND = (process.env.NEXT_PUBLIC_CRM_BRAND || 'CRM').trim() || 'CRM';

// ─── design tokens ──────────────────────────────────────────────────────────

const T = {
  // brand (matches project palette)
  deepBlack: '#3B82F6',   // repointed: primary CTA / accent now reference blue (was brown)
  sandBeige: '#E3D0BC',
  champagne: '#C7A67A',
  offWhite:  '#F7F1EA',
  // crm accent colours
  blue:      '#2563EB',
  purple:    '#7C3AED',
  green:     '#059669',
  orange:    '#D97706',
  red:       '#DC2626',
  teal:      '#0D9488',
  // neutral — all-white theme
  bg:        '#FFFFFF',
  card:      '#FFFFFF',
  border:    '#E8EBF0',
  muted:     '#64748B',
  text:      '#1E293B',
  textSoft:  '#475569',
};

// ─── helpers ─────────────────────────────────────────────────────────────────

const initials = (n) => {
  if (!n) return '?';
  const p = String(n).trim().split(/\s+/).filter(Boolean);
  return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : (p[0]?.[0]?.toUpperCase() ?? '?');
};

const fmtDate = (raw) => {
  if (!raw) return '';
  try { return new Date(raw).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return ''; }
};

const fmtShort = (raw) => {
  if (!raw) return '';
  try { return new Date(raw).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }); }
  catch { return ''; }
};

const fmtValue = (v) => {
  const n = Number(v);
  if (!v && v !== 0) return '—';
  if (isNaN(n)) return '—';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD', minimumFractionDigits: 0 }).format(n);
};

const timeAgo = (raw) => {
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

const PRIORITY = {
  high:   { label: 'Élevé',  color: T.red,    bg: '#FEF2F2' },
  medium: { label: 'Moyen',  color: T.orange, bg: '#FFFBEB' },
  low:    { label: 'Faible', color: T.muted,  bg: '#FAFAFA' },
};

const INTERACTION = {
  note:    { icon: MessageSquare, color: T.purple, label: 'Note' },
  call:    { icon: PhoneCall,     color: T.green,  label: 'Appel' },
  email:   { icon: AtSign,        color: T.blue,   label: 'Email' },
  meeting: { icon: Calendar,      color: T.orange, label: 'Réunion' },
};

const SOURCE = {
  booking: { label: 'Réservation', color: T.green,  bg: '#D1FAE5' },
  partner: { label: 'Partenaire',  color: T.purple, bg: '#EDE9FE' },
  manual:  { label: 'Manuel',      color: T.muted,  bg: '#F3F4F6' },
};

const STATUS_CFG = {
  pending_confirmation: { label: 'En attente',  color: T.orange,   bg: '#FFFBEB' },
  active:               { label: 'Actif',        color: T.green,    bg: '#ECFDF5' },
  inactive:             { label: 'Inactif',       color: T.muted,    bg: '#F3F4F6' },
  refused:              { label: 'Refusé',        color: T.red,      bg: '#FEF2F2' },
  vip:                  { label: 'VIP priorité',  color: '#92400E',  bg: '#FEFCE8' },
  cancelled:            { label: 'Annulé',        color: T.red,      bg: '#FEF2F2' },
};

// ─── Export helpers (dynamic imports to avoid SSR) ───────────────────────────

async function exportPDF(contacts) {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFontSize(14);
  doc.text(`Contacts CRM — ${BRAND}`, 14, 14);
  doc.setFontSize(9);
  doc.text(`Exporté le ${new Date().toLocaleDateString('fr-FR')}`, 14, 20);
  autoTable(doc, {
    startY: 25,
    head: [['Nom', 'Email', 'Téléphone', 'Statut', 'Source', 'Activité', 'Date souhaitée', 'Invités', 'Région', 'Notes']],
    body: contacts.map(c => [
      c.full_name || '—',
      c.email || '—',
      c.phone || '—',
      STATUS_CFG[c.status]?.label || c.status || '—',
      SOURCE[c.source]?.label || c.source || '—',
      c.activity_title || '—',
      c.wanted_date ? new Date(c.wanted_date).toLocaleDateString('fr-FR') : '—',
      c.guests ?? '—',
      c.region || '—',
      c.notes || '—',
    ]),
    styles: { fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: [42, 32, 26], textColor: 255, fontSize: 7, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 248, 245] },
  });
  doc.save(`contacts-crm-${Date.now()}.pdf`);
}

async function exportExcel(contacts) {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.json_to_sheet(contacts.map(c => ({
    'Nom complet':      c.full_name || '',
    'Prénom':           c.first_name || '',
    'Nom':              c.last_name || '',
    'Email':            c.email || '',
    'Téléphone':        c.phone || '',
    'Statut':           STATUS_CFG[c.status]?.label || c.status || '',
    'Source':           SOURCE[c.source]?.label || c.source || '',
    'VIP':              c.is_vip ? 'Oui' : 'Non',
    'Activité':         c.activity_title || '',
    'Catégorie':        c.activity_category || '',
    'Date souhaitée':   c.wanted_date || '',
    'Date fin':         c.wanted_end_date || '',
    'Créneau':          c.time_slot || '',
    'Invités':          c.guests ?? '',
    'Région':           c.region || '',
    'Ville':            c.city || '',
    'Notes':            c.notes || '',
    'Créé le':          c.created_at ? new Date(c.created_at).toLocaleDateString('fr-FR') : '',
  })));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Contacts CRM');
  XLSX.writeFile(wb, `contacts-crm-${Date.now()}.xlsx`);
}

async function exportWord(contacts) {
  const { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, WidthType, AlignmentType, HeadingLevel } = await import('docx');
  const headerCells = ['Nom', 'Email', 'Téléphone', 'Statut', 'Activité', 'Date', 'Invités', 'Région'].map(t =>
    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: t, bold: true, size: 18 })], alignment: AlignmentType.CENTER })], shading: { fill: '2A201A' } })
  );
  const rows = [
    new TableRow({ children: headerCells, tableHeader: true }),
    ...contacts.map(c => new TableRow({ children: [
      new TableCell({ children: [new Paragraph(c.full_name || '—')] }),
      new TableCell({ children: [new Paragraph(c.email || '—')] }),
      new TableCell({ children: [new Paragraph(c.phone || '—')] }),
      new TableCell({ children: [new Paragraph(STATUS_CFG[c.status]?.label || c.status || '—')] }),
      new TableCell({ children: [new Paragraph(c.activity_title || '—')] }),
      new TableCell({ children: [new Paragraph(c.wanted_date ? new Date(c.wanted_date).toLocaleDateString('fr-FR') : '—')] }),
      new TableCell({ children: [new Paragraph(String(c.guests ?? '—'))] }),
      new TableCell({ children: [new Paragraph(c.region || '—')] }),
    ]})),
  ];
  const doc = new Document({
    sections: [{
      children: [
        new Paragraph({ text: `Contacts CRM — ${BRAND}`, heading: HeadingLevel.HEADING_1 }),
        new Paragraph({ text: `Exporté le ${new Date().toLocaleDateString('fr-FR')}`, spacing: { after: 200 } }),
        new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } }),
      ],
    }],
  });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `contacts-crm-${Date.now()}.docx`; a.click();
  URL.revokeObjectURL(url);
}

// ─── Single-deal export helpers ──────────────────────────────────────────────

async function exportDealPDF(deal) {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const isFacture = deal.stage_name === 'Terminé';
  const docType = isFacture ? 'FACTURE' : 'DEVIS';
  const docNum = `${isFacture ? 'FAC' : 'DEV'}-${String(deal.id).padStart(4, '0')}`;
  const dateStr = new Date(deal.created_at || Date.now()).toLocaleDateString('fr-FR');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(42, 32, 26);
  doc.text(BRAND, 14, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  doc.text('Marrakech, Maroc', 14, 27);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(37, 99, 235);
  doc.text(docType, 196, 20, { align: 'right' });
  doc.setFontSize(10);
  doc.setTextColor(107, 114, 128);
  doc.text(docNum, 196, 28, { align: 'right' });
  doc.text(`Date : ${dateStr}`, 196, 34, { align: 'right' });

  doc.setDrawColor(241, 240, 238);
  doc.setLineWidth(0.4);
  doc.line(14, 40, 196, 40);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  doc.text('FACTURÉ À', 14, 50);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text(deal.contact_name || '—', 14, 57);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  if (deal.contact_email) doc.text(deal.contact_email, 14, 63);
  if (deal.contact_phone) doc.text(deal.contact_phone, 14, 68);

  autoTable(doc, {
    startY: 78,
    head: [['Désignation', 'Activité', 'Priorité', 'Montant TTC']],
    body: [[
      deal.title || '—',
      deal.activity_title || '—',
      deal.priority === 'high' ? 'Élevé' : deal.priority === 'medium' ? 'Moyen' : 'Faible',
      fmtValue(deal.value),
    ]],
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [42, 32, 26], textColor: 255, fontSize: 9, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 248, 245] },
    foot: [['', '', 'TOTAL TTC', fmtValue(deal.value)]],
    footStyles: { fillColor: [239, 246, 255], textColor: [37, 99, 235], fontStyle: 'bold', fontSize: 10 },
  });

  const finalY = doc.lastAutoTable?.finalY + 10 || 140;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  doc.text('STATUT', 14, finalY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.text(deal.stage_name || '—', 14, finalY + 6);

  if (deal.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text('NOTES', 14, finalY + 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    const lines = doc.splitTextToSize(deal.notes, 182);
    doc.text(lines, 14, finalY + 25);
  }

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(200, 200, 200);
  doc.text(`${BRAND} — Document généré automatiquement`, 14, 285);

  doc.save(`${docNum}-${(deal.contact_name || 'client').replace(/[^a-zA-Z0-9]/g, '-')}.pdf`);
}

async function exportDealExcel(deal) {
  const XLSX = await import('xlsx');
  const isFacture = deal.stage_name === 'Terminé';
  const docNum = `${isFacture ? 'FAC' : 'DEV'}-${String(deal.id).padStart(4, '0')}`;
  const ws = XLSX.utils.json_to_sheet([{
    'N° Document':   docNum,
    'Type':          isFacture ? 'Facture' : 'Devis',
    'Date':          new Date(deal.created_at || Date.now()).toLocaleDateString('fr-FR'),
    'Client':        deal.contact_name || '—',
    'Email':         deal.contact_email || '—',
    'Téléphone':     deal.contact_phone || '—',
    'Titre':         deal.title || '—',
    'Activité':      deal.activity_title || '—',
    'Priorité':      deal.priority === 'high' ? 'Élevé' : deal.priority === 'medium' ? 'Moyen' : 'Faible',
    'Montant (MAD)': deal.value ?? 0,
    'Statut':        deal.stage_name || '—',
    'Notes':         deal.notes || '',
  }]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, isFacture ? 'Facture' : 'Devis');
  XLSX.writeFile(wb, `${docNum}.xlsx`);
}

async function exportDealWord(deal) {
  const { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, WidthType, AlignmentType, HeadingLevel } = await import('docx');
  const isFacture = deal.stage_name === 'Terminé';
  const docNum = `${isFacture ? 'FAC' : 'DEV'}-${String(deal.id).padStart(4, '0')}`;
  const dateStr = new Date(deal.created_at || Date.now()).toLocaleDateString('fr-FR');
  const doc = new Document({
    sections: [{
      children: [
        new Paragraph({ text: BRAND, heading: HeadingLevel.HEADING_1 }),
        new Paragraph({ children: [new TextRun({ text: `${isFacture ? 'FACTURE' : 'DEVIS'} ${docNum}`, bold: true, size: 28 })], spacing: { after: 100 } }),
        new Paragraph({ text: `Date : ${dateStr}`, spacing: { after: 200 } }),
        new Paragraph({ children: [new TextRun({ text: 'FACTURÉ À', bold: true, color: '9CA3AF' })], spacing: { after: 60 } }),
        new Paragraph({ text: deal.contact_name || '—' }),
        ...(deal.contact_email ? [new Paragraph({ text: deal.contact_email })] : []),
        ...(deal.contact_phone ? [new Paragraph({ text: deal.contact_phone, spacing: { after: 200 } })] : [new Paragraph({ text: '', spacing: { after: 200 } })]),
        new Table({
          rows: [
            new TableRow({
              tableHeader: true,
              children: ['Désignation', 'Activité', 'Priorité', 'Montant TTC'].map(t =>
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: t, bold: true, color: 'FFFFFF' })], alignment: AlignmentType.CENTER })],
                  shading: { fill: '2A201A' },
                })
              ),
            }),
            new TableRow({
              children: [
                deal.title || '—',
                deal.activity_title || '—',
                deal.priority === 'high' ? 'Élevé' : deal.priority === 'medium' ? 'Moyen' : 'Faible',
                fmtValue(deal.value),
              ].map(t => new TableCell({ children: [new Paragraph(String(t))] })),
            }),
          ],
          width: { size: 100, type: WidthType.PERCENTAGE },
        }),
        new Paragraph({ spacing: { before: 200 } }),
        new Paragraph({ children: [new TextRun({ text: `Total TTC : ${fmtValue(deal.value)}`, bold: true, size: 24 })] }),
        new Paragraph({ text: `Statut : ${deal.stage_name || '—'}`, spacing: { before: 160 } }),
        ...(deal.notes ? [new Paragraph({ text: `Notes : ${deal.notes}`, spacing: { before: 100 } })] : []),
      ],
    }],
  });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `${docNum}.docx`; a.click();
  URL.revokeObjectURL(url);
}

// ─── Client Devis PDF Export ─────────────────────────────────────────────────
// Groups bookings by [Panier-XXXX] cart reference in notes field.
// Each group = one "demande". Admin selects which groups to include.

export async function exportClientDevisPDF(contact, groups, customTotal) {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const code    = contact.client_code || '——';
  const dateStr = new Date().toLocaleDateString('fr-FR');
  const docNum  = `DEV-${code}-${new Date().getFullYear()}`;

  // Header
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(42, 32, 26);
  doc.text(BRAND, 14, 20);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(107, 114, 128);
  doc.text('Marrakech, Maroc', 14, 27);

  doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(37, 99, 235);
  doc.text('DEVIS', 196, 20, { align: 'right' });
  doc.setFontSize(10); doc.setTextColor(107, 114, 128);
  doc.text(docNum, 196, 28, { align: 'right' });
  doc.text(`Date : ${dateStr}`, 196, 34, { align: 'right' });

  doc.setDrawColor(241, 240, 238); doc.setLineWidth(0.4); doc.line(14, 40, 196, 40);

  // Client info
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(156, 163, 175);
  doc.text('ÉTABLI POUR', 14, 50);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(17, 24, 39);
  doc.text(contact.full_name || '—', 14, 57);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(107, 114, 128);
  doc.text(`Réf. client : ${code}`, 14, 63);
  if (contact.email) doc.text(contact.email, 14, 68);
  if (contact.phone) doc.text(contact.phone, 14, 73);

  let yPos = 85;
  let grandTotal = 0;

  for (let g = 0; g < groups.length; g++) {
    const grp = groups[g];
    const grpDate = grp.items[0]?.created_at
      ? new Date(grp.items[0].created_at).toLocaleDateString('fr-FR')
      : '—';

    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(42, 32, 26);
    doc.text(`DEMANDE #${g + 1}  —  ${grpDate}`, 14, yPos);
    yPos += 2;

    const rows = grp.items.map(b => {
      const price = b.is_vip && b.activity_vip_price
        ? Number(b.activity_vip_price)
        : Number(b.activity_price || 0);
      const total = price * (Number(b.guests) || 1);
      grandTotal += total;
      return [
        b.activity_title || b.activity_title_en || '—',
        b.guests ?? 1,
        b.wanted_date ? new Date(b.wanted_date).toLocaleDateString('fr-FR') : '—',
        total ? fmtValue(total) : '—',
      ];
    });

    autoTable(doc, {
      startY: yPos,
      head: [['Activité', 'Invités', 'Date souhaitée', 'Montant']],
      body: rows,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [42, 32, 26], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [250, 248, 245] },
      margin: { left: 14, right: 14 },
    });
    yPos = (doc.lastAutoTable?.finalY ?? yPos) + 8;
  }

  const total = customTotal ?? grandTotal;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(37, 99, 235);
  doc.text(`TOTAL TTC : ${fmtValue(total)}`, 196, yPos, { align: 'right' });

  doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor(200, 200, 200);
  doc.text(`${BRAND} — Document généré automatiquement`, 14, 285);

  doc.save(`${docNum}-${(contact.full_name || 'client').replace(/[^a-zA-Z0-9]/g, '-')}.pdf`);
}

// ─── Facture / Devis Detail Modal ────────────────────────────────────────────

function FactureDetailModal({ open, deal, onClose }) {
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

// ─── micro-components ────────────────────────────────────────────────────────

function Avatar({ name, isVip, size = 'md', color }) {
  const sz = { sm: 'w-7 h-7 text-[10px]', md: 'w-9 h-9 text-xs', lg: 'w-11 h-11 text-sm' }[size];
  const bg = color || (isVip ? '#334155' : '#334155');
  return (
    <div className={`${sz} rounded-full flex items-center justify-center font-black shrink-0 relative`}
      style={{ background: bg, color: '#ffffff' }}>
      {initials(name)}
      {isVip && (
        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center bg-amber-400">
          <Crown size={7} color="#fff" />
        </span>
      )}
    </div>
  );
}

function Badge({ label, color, bg }) {
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap"
      style={{ color, background: bg }}>
      {label}
    </span>
  );
}

function SectionCard({ title, action, actionLabel, children, className = '' }) {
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

// ─── Sparkline ────────────────────────────────────────────────────────────────

function Sparkline({ data = [], color = '#AAAAAA', width = 72, height = 28 }) {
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

// ─── Line Chart ──────────────────────────────────────────────────────────────

function LineChart({ data1 = [], data2 = [], labels = [], height = 100 }) {
  const W = 400, H = height;
  if (data1.length < 2) return (
    <div className="flex items-center justify-center h-full text-xs" style={{ color: T.muted }}>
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

  const makeArea = (values, col) => {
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
          <stop offset="0%" stopColor={T.blue} stopOpacity="0.15" />
          <stop offset="100%" stopColor={T.blue} stopOpacity="0" />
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
      {data1.length > 1 && <path d={makePath(data1)} stroke={T.blue} strokeWidth="2.5" fill="none" strokeLinecap="round" />}
      {data1.map((v, i) => (
        <circle key={i} cx={toX(i, data1.length)} cy={toY(v)} r="3"
          fill={T.blue} stroke="#fff" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

// ─── Bar Chart ────────────────────────────────────────────────────────────────

function BarChart({ data = [], height = 80 }) {
  if (!data.length) return null;
  const mx = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex items-end gap-1.5" style={{ height }}>
      {data.map((d) => (
        <div key={d.label} className="flex flex-col items-center gap-1 flex-1 group cursor-pointer">
          <div className="w-full rounded-t-md transition-all duration-300 group-hover:opacity-80"
            style={{ height: `${Math.max((d.value / mx) * (height - 16), 4)}px`, background: d.color || T.blue }} />
          <span className="text-[8px] font-bold truncate w-full text-center" style={{ color: T.muted }}>
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Mini Calendar ────────────────────────────────────────────────────────────

function MiniCalendar() {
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

// ─── Deal Modal ──────────────────────────────────────────────────────────────

function DealModal({ open, deal, stages, contacts, activities, onClose, onSave }) {
  const blank = { title: '', contact_id: '', stage_id: stages[0]?.id ?? 1, value: '', activity_id: '', priority: 'medium', notes: '' };
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [activitySearch, setActivitySearch] = useState('');

  useEffect(() => {
    if (!open) return;
    setErr('');
    setContactSearch('');
    setActivitySearch('');
    setForm(deal ? { title: deal.title || '', contact_id: deal.contact_id || '', stage_id: deal.stage_id || stages[0]?.id || 1, value: deal.value ?? '', activity_id: deal.activity_id || '', priority: deal.priority || 'medium', notes: deal.notes || '' } : { ...blank, stage_id: stages[0]?.id ?? 1 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deal]);

  if (!open) return null;
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const filteredContacts = (contacts || []).filter(Boolean).filter(c => {
    if (!contactSearch.trim()) return true;
    const q = contactSearch.toLowerCase();
    return (c.full_name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q);
  });

  const filteredActivities = (activities || []).filter(a => {
    if (!activitySearch.trim()) return true;
    const q = activitySearch.toLowerCase();
    return (a.title_fr || a.title_en || '').toLowerCase().includes(q);
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setErr('Le titre est requis.'); return; }
    setSaving(true); setErr('');
    try {
      await onSave({ ...form, stage_id: Number(form.stage_id), contact_id: form.contact_id ? Number(form.contact_id) : null, value: form.value !== '' ? Number(form.value) : null });
      onClose();
    } catch (e2) { setErr(e2.message || 'Erreur'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden"
        style={{ border: `1px solid ${T.border}` }}>
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: T.border }}>
          <div>
            <h3 className="text-base font-black" style={{ color: T.text }}>{deal ? 'Modifier la demande' : 'Nouvelle demande'}</h3>
            <p className="text-xs mt-0.5" style={{ color: T.muted }}>Renseignez les informations de la demande</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#F5F5F5] transition-colors"><X size={18} style={{ color: T.muted }} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[65vh] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
          {err && <div className="flex items-center gap-2 p-3 rounded-xl text-sm" style={{ background: '#FEF2F2', color: T.red }}><AlertCircle size={15} />{err}</div>}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Titre *</label>
            <input value={form.title} onChange={e => set('title', e.target.value)} placeholder="Ex: Réservation villa — Dupont" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none transition-all" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Étape</label>
              <select value={form.stage_id} onChange={e => set('stage_id', e.target.value)} className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none bg-[#FFFFFF]" style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
                {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Priorité</label>
              <select value={form.priority} onChange={e => set('priority', e.target.value)} className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none bg-[#FFFFFF]" style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
                <option value="low">Faible</option>
                <option value="medium">Moyen</option>
                <option value="high">Élevé</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Contact</label>
              <div className="relative">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FFFFFF]" style={{ border: `1.5px solid ${contactSearch ? T.deepBlack : T.border}` }}>
                  <Search size={13} style={{ color: T.muted, flexShrink: 0 }} />
                  <input
                    value={contactSearch}
                    onChange={e => { setContactSearch(e.target.value); if (!e.target.value) set('contact_id', ''); }}
                    onFocus={() => { if (form.contact_id) setContactSearch(''); }}
                    placeholder={form.contact_id ? ((contacts || []).find(c => String(c.id) === String(form.contact_id))?.full_name || '…') : 'Rechercher un client…'}
                    className="flex-1 text-xs font-medium outline-none bg-transparent min-w-0"
                    style={{ color: T.text }}
                  />
                  {form.contact_id && !contactSearch && (
                    <button type="button" onClick={() => { set('contact_id', ''); setContactSearch(''); }}
                      className="text-[#A3A3A3] hover:text-[#525252] shrink-0"><X size={12} /></button>
                  )}
                </div>
                {contactSearch.trim() && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-[#FFFFFF] rounded-xl shadow-xl overflow-hidden" style={{ border: `1px solid ${T.border}`, zIndex: 60, maxHeight: 180 }}>
                    <div className="overflow-y-auto" style={{ maxHeight: 180, scrollbarWidth: 'thin' }}>
                      <button type="button" onClick={() => { set('contact_id', ''); setContactSearch(''); }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAFAFA] transition-colors"
                        style={{ color: T.muted }}>— Aucun —</button>
                      {filteredContacts.length === 0
                        ? <div className="px-3 py-2 text-xs text-center" style={{ color: T.muted }}>Aucun résultat</div>
                        : filteredContacts.slice(0, 8).map(c => (
                          <button key={c.id} type="button"
                            onClick={() => { set('contact_id', c.id); setContactSearch(c.full_name || c.email || `#${c.id}`); }}
                            className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAFAFA] transition-colors"
                            style={{ color: T.text, fontWeight: String(c.id) === String(form.contact_id) ? 700 : 500 }}>
                            {c.full_name || c.email || `#${c.id}`}
                          </button>
                        ))
                      }
                    </div>
                  </div>
                )}
              </div>
              {form.contact_id && !contactSearch && (() => {
                const c = (contacts || []).find(x => String(x.id) === String(form.contact_id));
                return c ? <p className="text-[11px] px-1" style={{ color: T.green }}>✓ {c.full_name || c.email}</p> : null;
              })()}
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Valeur (MAD)</label>
              <input type="number" min="0" value={form.value} onChange={e => set('value', e.target.value)} placeholder="0" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Activité liée</label>
            <div className="relative">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FFFFFF]" style={{ border: `1.5px solid ${activitySearch ? T.deepBlack : T.border}` }}>
                <Search size={13} style={{ color: T.muted, flexShrink: 0 }} />
                <input
                  value={activitySearch}
                  onChange={e => { setActivitySearch(e.target.value); if (!e.target.value) set('activity_id', ''); }}
                  onFocus={() => { if (form.activity_id) setActivitySearch(''); }}
                  placeholder={form.activity_id ? ((activities || []).find(a => String(a.id) === String(form.activity_id))?.title_fr || '…') : 'Rechercher une activité…'}
                  className="flex-1 text-xs font-medium outline-none bg-transparent min-w-0"
                  style={{ color: T.text }}
                />
                {form.activity_id && !activitySearch && (
                  <button type="button" onClick={() => { set('activity_id', ''); setActivitySearch(''); }}
                    className="text-[#A3A3A3] hover:text-[#525252] shrink-0"><X size={12} /></button>
                )}
              </div>
              {activitySearch.trim() && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-[#FFFFFF] rounded-xl shadow-xl overflow-hidden" style={{ border: `1px solid ${T.border}`, zIndex: 60, maxHeight: 180 }}>
                  <div className="overflow-y-auto" style={{ maxHeight: 180, scrollbarWidth: 'thin' }}>
                    <button type="button" onClick={() => { set('activity_id', ''); setActivitySearch(''); }}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAFAFA] transition-colors"
                      style={{ color: T.muted }}>— Aucune —</button>
                    {filteredActivities.length === 0
                      ? <div className="px-3 py-2 text-xs text-center" style={{ color: T.muted }}>Aucun résultat</div>
                      : filteredActivities.slice(0, 8).map(a => (
                        <button key={a.id} type="button"
                          onClick={() => { set('activity_id', a.id); setActivitySearch(a.title_fr || a.title_en || String(a.id)); }}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAFAFA] transition-colors"
                          style={{ color: T.text, fontWeight: String(a.id) === String(form.activity_id) ? 700 : 500 }}>
                          {a.title_fr || a.title_en || a.id}
                        </button>
                      ))
                    }
                  </div>
                </div>
              )}
            </div>
            {form.activity_id && !activitySearch && (() => {
              const a = (activities || []).find(x => String(x.id) === String(form.activity_id));
              return a ? <p className="text-[11px] px-1" style={{ color: T.green }}>✓ {a.title_fr || a.title_en}</p> : null;
            })()}
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Notes</label>
            <textarea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Informations supplémentaires…" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none resize-none" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
          </div>
        </form>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t" style={{ borderColor: T.border, background: T.bg }}>
          <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-[#F5F5F5] transition-colors" style={{ color: T.muted }}>Annuler</button>
          <button type="button" onClick={handleSubmit} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all disabled:opacity-60 shadow-sm" style={{ background: T.deepBlack, color: '#fff' }}>
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Sauvegarde…' : (deal ? 'Modifier' : 'Créer la demande')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Contact Modal ────────────────────────────────────────────────────────────

function ContactModal({ open, onClose, onSave }) {
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', source: 'manual', is_vip: false, notes: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    setForm({ full_name: '', email: '', phone: '', source: 'manual', is_vip: false, notes: '' });
    setErr('');
  }, [open]);

  if (!open) return null;
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim() && !form.email.trim()) { setErr('Nom ou email requis.'); return; }
    setSaving(true); setErr('');
    try { await onSave(form); onClose(); }
    catch (e2) { setErr(e2.message || 'Erreur'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden" style={{ border: `1px solid ${T.border}` }}>
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: T.border }}>
          <div>
            <h3 className="text-base font-black" style={{ color: T.text }}>Nouveau contact</h3>
            <p className="text-xs mt-0.5" style={{ color: T.muted }}>Ajoutez un contact à votre CRM</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#F5F5F5] transition-colors"><X size={18} style={{ color: T.muted }} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {err && <div className="flex items-center gap-2 p-3 rounded-xl text-sm" style={{ background: '#FEF2F2', color: T.red }}><AlertCircle size={15} />{err}</div>}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Nom complet</label>
            <input value={form.full_name} onChange={e => set('full_name', e.target.value)} placeholder="Sophie Dubois" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="sophie@example.com" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Téléphone</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+212 6XX XXX XXX" className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none" style={{ border: `1.5px solid ${T.border}`, color: T.text }} onFocus={e => e.target.style.borderColor = T.deepBlack} onBlur={e => e.target.style.borderColor = T.border} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Source</label>
              <select value={form.source} onChange={e => set('source', e.target.value)} className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none bg-[#FFFFFF]" style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
                <option value="manual">Manuel</option>
                <option value="booking">Réservation</option>
                <option value="partner">Partenaire</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>Statut VIP</label>
              <label className="flex items-center gap-2.5 h-[42px] px-4 rounded-xl cursor-pointer" style={{ border: `1.5px solid ${T.border}` }}>
                <input type="checkbox" checked={form.is_vip} onChange={e => set('is_vip', e.target.checked)} className="w-4 h-4 rounded" />
                <span className="text-sm font-bold" style={{ color: T.text }}>Client VIP</span>
              </label>
            </div>
          </div>
        </form>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t" style={{ borderColor: T.border, background: T.bg }}>
          <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-[#F5F5F5] transition-colors" style={{ color: T.muted }}>Annuler</button>
          <button type="button" onClick={handleSubmit} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all disabled:opacity-60 shadow-sm" style={{ background: T.deepBlack, color: '#fff' }}>
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Sauvegarde…' : 'Créer le contact'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Contact Drawer ───────────────────────────────────────────────────────────

function ContactDrawer({ contact, onClose, onLogInteraction }) {
  const [interactions, setInteractions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState('note');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!contact) return;
    setLoading(true);
    fetch(`/api/crm/contacts/${contact.id}/interactions`)
      .then(r => r.json())
      .then(d => setInteractions(d.interactions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [contact]);

  if (!contact) return null;
  const src = SOURCE[contact.source] || SOURCE.manual;

  const submit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/crm/contacts/${contact.id}/interactions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, content: content.trim() }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setInteractions(p => [data.interaction, ...p]);
      setContent('');
      onLogInteraction?.();
    } catch { /* silent */ }
    finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="w-full max-w-[400px] bg-[#FFFFFF] flex flex-col shadow-2xl" style={{ borderLeft: `1px solid ${T.border}` }}>
        {/* Header */}
        <div className="p-6 border-b" style={{ borderColor: T.border, background: T.bg }}>
          <div className="flex items-start justify-between mb-4">
            <Avatar name={contact.full_name} isVip={contact.is_vip} size="lg" />
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#EBEBEB] transition-colors"><X size={17} style={{ color: T.muted }} /></button>
          </div>
          <h3 className="text-base font-black" style={{ color: T.text }}>{contact.full_name || '—'}</h3>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <Badge label={src.label} color={src.color} bg={src.bg} />
            {contact.is_vip && <Badge label="VIP" color="#92400E" bg="#FEFCE8" />}
          </div>
          <div className="mt-4 space-y-2">
            {contact.email && (
              <a href={`mailto:${contact.email}`} className="flex items-center gap-2 text-xs hover:underline" style={{ color: T.textSoft }}>
                <Mail size={12} style={{ color: T.muted }} />{contact.email}
              </a>
            )}
            {contact.phone && (
              <a href={`tel:${contact.phone}`} className="flex items-center gap-2 text-xs hover:underline" style={{ color: T.textSoft }}>
                <Phone size={12} style={{ color: T.muted }} />{contact.phone}
              </a>
            )}
            <p className="flex items-center gap-2 text-[10px]" style={{ color: T.muted }}>
              <Calendar size={11} />Créé le {fmtDate(contact.created_at)}
            </p>
          </div>
        </div>

        {/* Log interaction */}
        <div className="px-5 py-4 border-b" style={{ borderColor: T.border }}>
          <p className="text-[10px] font-black uppercase tracking-wider mb-3" style={{ color: T.muted }}>Enregistrer</p>
          <div className="flex gap-1.5 mb-3">
            {['note', 'call', 'email', 'meeting'].map(t => {
              const cfg = INTERACTION[t];
              const Icon = cfg.icon;
              return (
                <button key={t} type="button" onClick={() => setType(t)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all"
                  style={type === t ? { background: cfg.color, color: '#fff' } : { background: T.bg, color: T.muted }}>
                  <Icon size={11} />{cfg.label}
                </button>
              );
            })}
          </div>
          <form onSubmit={submit} className="flex gap-2">
            <textarea value={content} onChange={e => setContent(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(e); } }}
              rows={2} placeholder="Note, résumé d'appel…"
              className="flex-1 px-3 py-2 rounded-xl text-xs font-medium outline-none resize-none"
              style={{ border: `1.5px solid ${T.border}`, color: T.text }}
              onFocus={e => e.target.style.borderColor = T.deepBlack}
              onBlur={e => e.target.style.borderColor = T.border} />
            <button type="submit" disabled={submitting || !content.trim()}
              className="px-3 rounded-xl text-xs font-black transition-all disabled:opacity-50"
              style={{ background: T.deepBlack, color: '#fff' }}>
              {submitting ? <Loader2 size={13} className="animate-spin" /> : 'OK'}
            </button>
          </form>
        </div>

        {/* Timeline */}
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
          <p className="text-[10px] font-black uppercase tracking-wider mb-4" style={{ color: T.muted }}>Historique</p>
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 size={20} className="animate-spin" style={{ color: T.border }} /></div>
          ) : interactions.length === 0 ? (
            <div className="text-center py-10">
              <Activity size={28} className="mx-auto mb-2" style={{ color: T.border }} />
              <p className="text-xs" style={{ color: T.muted }}>Aucune interaction</p>
            </div>
          ) : (
            <div className="space-y-0">
              {interactions.map((inter, idx) => {
                const cfg = INTERACTION[inter.type] || INTERACTION.note;
                const Icon = cfg.icon;
                return (
                  <div key={inter.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                        style={{ background: cfg.color + '18' }}>
                        <Icon size={12} style={{ color: cfg.color }} />
                      </div>
                      {idx < interactions.length - 1 && (
                        <div className="w-px flex-1 my-1" style={{ background: T.border }} />
                      )}
                    </div>
                    <div className="pb-4 flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-black" style={{ color: cfg.color }}>{cfg.label}</span>
                        <span className="text-[10px]" style={{ color: T.muted }}>{timeAgo(inter.created_at)}</span>
                      </div>
                      <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: T.textSoft }}>{inter.content}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard View (Widad design) ───────────────────────────────────────────

// ─── DEMO DATA (renders only when the API returns nothing — remove for production) ──
const _mins = (m) => new Date(Date.now() - m * 60000).toISOString();
const _dayThisMonth = (d) => { const x = new Date(); x.setDate(d); x.setHours(10, 0, 0, 0); return x.toISOString(); };
const DEMO = {
  stages: [
    { id: 'ds1', name: 'Nouvelle Demande', color: '#2563EB' },
    { id: 'ds2', name: 'Qualifié',         color: '#EA580C' },
    { id: 'ds3', name: 'Proposition',      color: '#16A34A' },
    { id: 'ds4', name: 'Réservé',          color: '#7C3AED' },
  ],
  contacts: [
    { id: 'dc1',  full_name: 'Kenza Amrani',    phone: '+212 612 345 678', email: 'kenza.amrani@gmail.com',  status: 'active',               client_code: 'CL-0001', activity_title: 'Campagne Print',      region: 'Casablanca', value: 15000, created_at: _mins(20) },
    { id: 'dc2',  full_name: 'Yassine Berrada',  phone: '+212 661 223 344', email: 'y.berrada@gmail.com',      status: 'active',               client_code: 'CL-0002', activity_title: 'Habillage Stand',     region: 'Rabat',      value: 15000, created_at: _mins(20) },
    { id: 'dc3',  full_name: 'Salma Idrissi',   phone: '+212 670 998 877', email: 'salma.idrissi@gmail.com',  status: 'pending_confirmation', client_code: 'CL-0003', activity_title: 'Spot Radio',          region: 'Marrakech',  value: 30000, created_at: _mins(45) },
    { id: 'dc4',  full_name: 'Omar El Fassi',   phone: '+212 655 112 233', email: 'omar.elfassi@gmail.com',   status: 'active',               client_code: 'CL-0004', activity_title: 'Affichage Urbain',    region: 'Tanger',     value: 30000, created_at: _mins(90) },
    { id: 'dc5',  full_name: 'Nadia Chraibi',   phone: '+212 678 445 566', email: 'nadia.chraibi@gmail.com',  status: 'vip',                  client_code: 'CL-0005', activity_title: 'Identité Visuelle',   region: 'Casablanca', value: 48000, created_at: _mins(140) },
    { id: 'dc6',  full_name: 'Hamza Tazi',      phone: '+212 663 778 899', email: 'hamza.tazi@gmail.com',     status: 'active',               client_code: 'CL-0006', activity_title: 'Vidéo Promo',         region: 'Fès',        value: 30000, created_at: _mins(22 * 60) },
    { id: 'dc7',  full_name: 'Imane Bouhaddou', phone: '+212 600 334 221', email: 'imane.b@gmail.com',        status: 'active',               client_code: 'CL-0007', activity_title: 'Réseaux Sociaux',     region: 'Agadir',     value: 12000, created_at: _mins(26 * 60) },
    { id: 'dc8',  full_name: 'Karim Sefrioui',  phone: '+212 615 887 766', email: 'k.sefrioui@gmail.com',     status: 'vip',                  client_code: 'CL-0008', activity_title: 'Événementiel',        region: 'Marrakech',  value: 65000, created_at: _mins(30 * 60) },
    { id: 'dc9',  full_name: 'Leila Ouazzani',  phone: '+212 690 112 003', email: 'leila.o@gmail.com',        status: 'inactive',             client_code: 'CL-0009', activity_title: 'Brochure',            region: 'Rabat',      value: 8000,  created_at: _mins(48 * 60) },
    { id: 'dc10', full_name: 'Mehdi Alaoui',    phone: '+212 622 445 998', email: 'mehdi.alaoui@gmail.com',   status: 'active',               client_code: 'CL-0010', activity_title: 'Packaging',           region: 'Casablanca', value: 22000, created_at: _mins(72 * 60) },
  ],
  deals: [
    { id: 'dd1', title: 'Campagne Print — Ramadan',     activity_title: 'Campagne Print',    contact_name: 'Kenza Amrani',    value: 15000, stage_name: 'Terminé',          stage_id: 'ds4', created_at: _dayThisMonth(3),  updated_at: _mins(23 * 60), wanted_date: _dayThisMonth(8) },
    { id: 'dd2', title: 'Habillage Stand — Salon Auto', activity_title: 'Habillage Stand',   contact_name: 'Yassine Berrada', value: 15000, stage_name: 'Réservé',          stage_id: 'ds4', created_at: _dayThisMonth(3),  updated_at: _mins(7),       wanted_date: _dayThisMonth(15) },
    { id: 'dd3', title: 'Spot Radio — Été',             activity_title: 'Spot Radio',        contact_name: 'Salma Idrissi',   value: 30000, stage_name: 'Proposition',      stage_id: 'ds3', created_at: _dayThisMonth(13), updated_at: _mins(13 * 60), wanted_date: _dayThisMonth(18) },
    { id: 'dd4', title: 'Affichage Urbain — Centre',    activity_title: 'Affichage Urbain',  contact_name: 'Omar El Fassi',   value: 30000, stage_name: 'Qualifié',         stage_id: 'ds2', created_at: _dayThisMonth(12), updated_at: _mins(2 * 60),  wanted_date: _dayThisMonth(22) },
    { id: 'dd5', title: 'Identité Visuelle — Rebrand',  activity_title: 'Identité Visuelle', contact_name: 'Nadia Chraibi',   value: 48000, stage_name: 'Nouvelle Demande', stage_id: 'ds1', created_at: _dayThisMonth(12), updated_at: _mins(35),      wanted_date: _dayThisMonth(25) },
    { id: 'dd6', title: 'Vidéo Promo — Lancement',      activity_title: 'Vidéo Promo',       contact_name: 'Hamza Tazi',      value: 30000, stage_name: 'Terminé',          stage_id: 'ds4', created_at: _dayThisMonth(5),  updated_at: _mins(3 * 60),  wanted_date: _dayThisMonth(28) },
    { id: 'dd7', title: 'Pack Réseaux Sociaux — Q3',    activity_title: 'Réseaux Sociaux',   contact_name: 'Imane Bouhaddou', value: 12000, stage_name: 'Qualifié',         stage_id: 'ds2', created_at: _dayThisMonth(9),  updated_at: _mins(5 * 60),  wanted_date: _dayThisMonth(20) },
    { id: 'dd8', title: 'Gala Annuel — Production',     activity_title: 'Événementiel',      contact_name: 'Karim Sefrioui',  value: 65000, stage_name: 'Proposition',      stage_id: 'ds3', created_at: _dayThisMonth(6),  updated_at: _mins(8 * 60),  wanted_date: _dayThisMonth(24) },
    { id: 'dd9', title: 'Brochure Corporate — 32p',     activity_title: 'Brochure',          contact_name: 'Leila Ouazzani',  value: 8000,  stage_name: 'Nouvelle Demande', stage_id: 'ds1', created_at: _dayThisMonth(2),  updated_at: _mins(20 * 60), wanted_date: _dayThisMonth(12) },
  ],
  activities: [
    { id: 'da1', activity_title: 'Shooting Produit',  email: 'kenza.amrani@gmail.com', phone: '+212 612 345 678', guests: 3, time_slot: '10:00', is_vip: false, wanted_date: _dayThisMonth(8) },
    { id: 'da2', activity_title: 'Réunion Créative',  email: 'k.sefrioui@gmail.com',   phone: '+212 615 887 766', guests: 5, time_slot: '14:30', is_vip: true,  wanted_date: _dayThisMonth(15) },
    { id: 'da3', activity_title: 'Tournage Spot',     email: 'salma.idrissi@gmail.com',phone: '+212 670 998 877', guests: 8, time_slot: '09:00', is_vip: false, wanted_date: _dayThisMonth(18) },
    { id: 'da4', activity_title: 'Présentation Maquette', email: 'omar.elfassi@gmail.com', phone: '+212 655 112 233', guests: 2, time_slot: '11:00', is_vip: false, wanted_date: _dayThisMonth(22) },
  ],
  fournisseurs: [
    { id: 'df1', name: 'Imprimerie Atlas',     contact_name: 'Rachid Naciri',  email: 'contact@imp-atlas.ma',   phone: '+212 522 334 455', city: 'Casablanca', category: 'Impression',   status: 'active' },
    { id: 'df2', name: 'MediaPrint Maroc',     contact_name: 'Sofia Bennani',  email: 'hello@mediaprint.ma',    phone: '+212 537 998 100', city: 'Rabat',      category: 'Grand Format', status: 'active' },
    { id: 'df3', name: 'Studio Lumière',       contact_name: 'Anas Cherkaoui', email: 'studio@lumiere.ma',      phone: '+212 524 778 221', city: 'Marrakech',  category: 'Production',   status: 'active' },
    { id: 'df4', name: 'Signaux & Enseignes',  contact_name: 'Hind Lahlou',    email: 'devis@signaux.ma',       phone: '+212 539 112 334', city: 'Tanger',     category: 'Signalétique', status: 'inactive' },
    { id: 'df5', name: 'PubDigital Agency',    contact_name: 'Younes Kabbaj',  email: 'ads@pubdigital.ma',      phone: '+212 522 665 887', city: 'Casablanca', category: 'Digital',      status: 'active' },
    { id: 'df6', name: 'Goodies Pro',          contact_name: 'Salwa Tahiri',   email: 'order@goodiespro.ma',    phone: '+212 528 443 776', city: 'Agadir',     category: 'Objets Pub',   status: 'active' },
  ],
  analytics: {
    totalContacts: 15,
    totalDeals: 11,
    totalPipelineValue: 85000,
    dealsMonthly: [
      { month: '2026-01', total_value: 42000, cnt: 8 },
      { month: '2026-02', total_value: 55000, cnt: 11 },
      { month: '2026-03', total_value: 48000, cnt: 9 },
      { month: '2026-04', total_value: 67000, cnt: 14 },
      { month: '2026-05', total_value: 72000, cnt: 16 },
      { month: '2026-06', total_value: 85000, cnt: 19 },
    ],
    dealsByStage: [
      { stage_name: 'Nouvelle Demande', color: '#2563EB', cnt: 2 },
      { stage_name: 'Qualifié',         color: '#EA580C', cnt: 2 },
      { stage_name: 'Proposition',      color: '#16A34A', cnt: 3 },
      { stage_name: 'Réservé',          color: '#7C3AED', cnt: 2 },
      { stage_name: 'Terminé',          color: '#0891B2', cnt: 2 },
    ],
    topActivities: [
      { activity_title: 'Campagne Print',   cnt: 6 },
      { activity_title: 'Affichage Urbain', cnt: 5 },
      { activity_title: 'Spot Radio',       cnt: 4 },
      { activity_title: 'Vidéo Promo',      cnt: 3 },
      { activity_title: 'Événementiel',     cnt: 2 },
    ],
  },
};

function DashboardView({ contacts: _contacts, deals: _deals, stages: _stages, analytics: _analytics, loadingAnalytics: _loadingAnalytics, onAddDeal, onAddContact, onExport, syncing, onSync, onViewFactures }) {
  const [selectedFacture, setSelectedFacture] = useState(null);
  // Fall back to demo data when the API returns nothing (e.g. no session / empty DB).
  const _empty = !(_contacts?.length) && !(_deals?.length);
  const contacts  = _empty ? DEMO.contacts : _contacts;
  const deals     = _empty ? DEMO.deals    : _deals;
  const stages    = (_stages?.length ? _stages : DEMO.stages);
  const analytics = _empty ? DEMO.analytics : _analytics;
  const loadingAnalytics = _empty ? false : _loadingAnalytics;
  const totalContacts = analytics?.totalContacts ?? contacts.length;
  const activeDeals   = deals.filter(d => !['Terminé','Annulé'].includes(d.stage_name)).length;
  const pipeline      = analytics?.totalPipelineValue ?? deals.reduce((s, d) => s + Number(d.value || 0), 0);
  const closed        = deals.filter(d => d.stage_name === 'Terminé').length;
  const pending       = (contacts || []).filter(c => c?.status === 'pending_confirmation').length;
  const clientContacts = (contacts || []).filter(c => c && c.status !== 'pending_confirmation' && c.status !== 'cancelled');

  const monthly    = analytics?.dealsMonthly || [];
  const MONTHS     = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const chartData1 = monthly.map(m => Number(m.total_value || 0));
  const chartData2 = monthly.map(m => Number(m.cnt || 0) * 1500);
  const chartLabels= monthly.map(m => MONTHS[parseInt(m.month?.split('-')[1] || '1') - 1] || '');

  // Calculate real month-over-month changes from analytics data
  const revenueData  = monthly.map(m => Number(m.total_value || 0));
  const dealsCountData = monthly.map(m => Number(m.cnt || 0));
  const calcChange = (data) => {
    if (data.length < 2) return null;
    const prev = data[data.length - 2] || 0;
    const curr = data[data.length - 1] || 0;
    if (!prev) return null;
    return Math.round((curr - prev) / prev * 100);
  };
  const revenueChange = calcChange(revenueData);
  const dealsChange   = calcChange(dealsCountData);

  const statCards = [
    { label: "Chiffre d'Affaires", value: fmtValue(pipeline), badge: null,          color: '#2563EB', bg: '#EFF6FF', icon: TrendingUp,  spark: revenueData.length >= 2 ? revenueData : [], change: revenueChange },
    { label: 'Nouveaux Clients',   value: totalContacts,       badge: totalContacts, color: W.teal,    bg: W.tealLt,  icon: Users,       spark: dealsCountData.length >= 2 ? dealsCountData : [], change: null },
    { label: 'Commandes en Cours', value: activeDeals,         badge: null,          color: W.orange,  bg: W.orangeLt,icon: Briefcase,   spark: dealsCountData.length >= 2 ? dealsCountData : [], change: dealsChange },
    { label: 'Projets Terminés',   value: closed,              badge: closed,        color: W.green,   bg: W.greenLt, icon: CheckCircle, spark: dealsCountData.length >= 2 ? dealsCountData : [], change: null },
  ];

  // Interaction timeline items (from deals activity)
  const timeline = deals.slice(0, 5).map((d, i) => ({
    id: d.id,
    title: d.title,
    desc: `${d.contact_name || 'Contact'} · Statut: ${d.stage_name}`,
    time: timeAgo(d.updated_at),
    color: ['#2563EB', W.purple, W.teal, W.orange, W.green][i % 5],
    value: fmtValue(d.value),
  }));

  return (
    <div className="h-full overflow-y-auto p-5" style={{ background: W.canvas, scrollbarWidth: 'thin' }}>
      <div style={{ maxWidth: 1400 }} className="mx-auto space-y-4">

        {/* ── Row 1: Stats Clés ────────────────────────────── */}
        <div className="grid grid-cols-1 gap-4" style={{ gridTemplateColumns: 'repeat(4, 1fr) 1.4fr' }}>
          {statCards.map(card => {
            const Icon = card.icon;
            return (
              <WCard key={card.label} className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <p className="text-[11px] font-medium" style={{ color: W.muted }}>{card.label}</p>
                  {card.badge != null && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: card.bg, color: card.color }}>
                      {card.badge}
                    </span>
                  )}
                </div>
                <p className="text-2xl font-bold mb-0.5" style={{ color: W.text }}>
                  {loadingAnalytics
                    ? <span className="inline-block w-20 h-7 rounded-lg animate-pulse" style={{ background: W.border }} />
                    : card.value}
                </p>
                {card.change !== null && card.change !== undefined && (
                  <div className="flex items-center gap-1 mb-2">
                    {card.change >= 0
                      ? <TrendingUp size={11} style={{ color: W.green }} />
                      : <TrendingDown size={11} style={{ color: W.red }} />}
                    <p className="text-[10px]" style={{ color: card.change >= 0 ? W.green : W.red }}>
                      {card.change >= 0 ? '+' : ''}{card.change}% ce mois
                    </p>
                  </div>
                )}
                {card.spark.length >= 2 && (
                  <WSparkline data={card.spark} color={card.color} width={100} height={32} />
                )}
              </WCard>
            );
          })}

          {/* Analyse des Revenus */}
          <WCard className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold" style={{ color: W.text }}>Analyse des Revenus</span>
              <button type="button" className="text-[11px] font-medium px-2.5 py-1 rounded-lg border" style={{ borderColor: W.border, color: W.muted }}>
                Analyse de revenu ▾
              </button>
            </div>
            <div style={{ height: 80 }}>
              {chartData1.length >= 2
                ? <WLineChart data1={chartData1} data2={chartData2} labels={chartLabels} height={80} />
                : <div className="flex items-center justify-center h-full text-xs" style={{ color: W.mutedLt }}>Pas de données</div>}
            </div>
            {chartLabels.length > 0 && (
              <div className="flex justify-between mt-1">
                {chartLabels.map((l) => <span key={l} className="text-[9px]" style={{ color: W.mutedLt }}>{l}</span>)}
              </div>
            )}
          </WCard>
        </div>

        {/* ── Row 2: Clients | Calendar | Équipe ──────────── */}
        <div className="grid gap-4" style={{ gridTemplateColumns: '1.3fr 1.2fr 1fr' }}>

          {/* Gestion des Clients */}
          <WCard>
            <WCardHeader title="Gestion des Clients" action={onAddContact} actionLabel="Ajouter" actionIcon={Plus} badge={pending > 0 ? `${pending} en attente` : undefined} />
            <div className="px-4 py-2 border-b flex items-center gap-2" style={{ borderColor: W.border }}>
              <Search size={13} style={{ color: W.mutedLt }} />
              <input placeholder="Noms des Clients…" className="flex-1 text-xs outline-none bg-transparent" style={{ color: W.textSoft }} />
              <button type="button" onClick={onSync} disabled={syncing} className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg ml-auto transition-colors"
                style={{ background: W.blue, color: '#fff' }}>
                <RefreshCw size={10} className={syncing ? 'animate-spin' : ''} />
                {syncing ? '…' : 'Actualiser'}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead style={{ background: W.bg }}>
                  <tr>
                    <th className="w-6 px-3 py-2"><input type="checkbox" className="rounded" /></th>
                    {['Client','Contact','Email','Statut','Dernière Activité',''].map(h => (
                      <th key={h} className="text-left px-2 py-2 text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap" style={{ color: W.mutedLt }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: W.border }}>
                  {clientContacts.length === 0 ? (
                    <tr><td colSpan={7} className="py-6 text-center text-xs" style={{ color: W.muted }}>
                      Aucun client · <button type="button" className="underline" style={{ color: W.blue }} onClick={onAddContact}>en créer un</button>
                    </td></tr>
                  ) : clientContacts.slice(0, 6).map(c => (
                    <tr key={c.id} className="hover:bg-[#FAFAFA] transition-colors cursor-pointer">
                      <td className="px-3 py-2.5"><input type="checkbox" className="rounded" onClick={e => e.stopPropagation()} /></td>
                      <td className="px-2 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0"
                            style={{ background: W.dark, color: '#fff' }}>
                            {initials(c.full_name)}
                          </div>
                          <span className="text-[12px] font-medium truncate max-w-[80px]" style={{ color: W.text }}>
                            {c.full_name?.split(' ')[0] || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="px-2 py-2.5 text-[11px]" style={{ color: W.textSoft }}>{c.phone || '—'}</td>
                      <td className="px-2 py-2.5 text-[11px] truncate max-w-[120px]" style={{ color: W.textSoft }}>{c.email || '—'}</td>
                      <td className="px-2 py-2.5"><WStatus status={c.status || 'active'} /></td>
                      <td className="px-2 py-2.5 text-[10px]" style={{ color: W.mutedLt }}>{timeAgo(c.created_at)}</td>
                      <td className="px-2 py-2.5"><button type="button" className="p-1 rounded hover:bg-[#F5F5F5]"><MoreHorizontal size={13} style={{ color: W.mutedLt }} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {contacts.length > 0 && (
              <div className="px-4 py-2 border-t flex items-center justify-between" style={{ borderColor: W.border }}>
                <span className="text-[11px]" style={{ color: W.muted }}>Affichage 1–{Math.min(6, contacts.length)} sur {contacts.length}</span>
                <div className="flex gap-1">
                  <button type="button" className="w-6 h-6 rounded border text-[10px] flex items-center justify-center" style={{ borderColor: W.border }}><ChevronLeft size={11} /></button>
                  <button type="button" className="w-6 h-6 rounded text-[10px] font-bold flex items-center justify-center" style={{ background: W.blue, color: '#fff' }}>1</button>
                  <button type="button" className="w-6 h-6 rounded border text-[10px] flex items-center justify-center" style={{ borderColor: W.border }}><ChevronRight size={11} /></button>
                </div>
              </div>
            )}
          </WCard>

          {/* Calendrier Professionnel */}
          <WCard>
            <WCardHeader title="Calendrier Professionnel"
              action={() => {}}
              actionLabel="Interactif ▾" />
            <WCalendar deals={deals} />
          </WCard>

          {/* Gestion d'Équipe (pipeline stages) */}
          <WCard>
            <WCardHeader title="Gestion d'Équipe" action={() => {}} actionLabel="Membres ▾" />
            <div className="p-3 grid grid-cols-2 gap-3">
              {stages.slice(0, 4).map((s, i) => {
                const cnt = deals.filter(d => d.stage_id === s.id).length;
                const pct = deals.length ? Math.round((cnt / deals.length) * 100) : 0;
                const colors = [W.blue, W.orange, W.green, W.purple];
                const bgs    = [W.blueLt, W.orangeLt, W.greenLt, W.purpleLt];
                return (
                  <div key={s.id} className="p-3 rounded-xl border" style={{ borderColor: W.border }}>
                    <div className="flex items-center gap-1.5 mb-2">
                      <div className="w-5 h-5 rounded-full" style={{ background: s.color + '30' }} />
                      <span className="text-[10px] font-semibold truncate" style={{ color: W.textSoft }}>{s.name}</span>
                    </div>
                    <p className="text-xl font-bold mb-1" style={{ color: W.text }}>{cnt}</p>
                    <p className="text-[10px] mb-2" style={{ color: W.muted }}>{cnt} affaire{cnt !== 1 ? 's' : ''}</p>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: W.border }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: s.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </WCard>
        </div>

        {/* ── Row 3: Factures | Timeline | Commandes + Downloads ── */}
        <div className="grid gap-4" style={{ gridTemplateColumns: '1.3fr 1fr 1fr' }}>

          {/* Factures (deals as invoices) */}
          <WCard>
            <WCardHeader title="Factures" action={() => onViewFactures?.()} actionLabel="Voir tout →" />
            <div className="p-3 grid grid-cols-3 gap-2.5 max-h-[280px] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
              {deals.length === 0 ? (
                <div className="col-span-3 py-8 text-center text-xs" style={{ color: W.muted }}>
                  Aucune affaire — <button type="button" className="underline" style={{ color: W.blue }} onClick={onAddDeal}>créer une</button>
                </div>
              ) : deals.slice(0, 6).map((d, i) => {
                const dt = d.created_at ? new Date(d.created_at).toLocaleDateString('fr-FR', { day:'2-digit', month:'2-digit', year:'2-digit' }) : '—';
                const isPaid = d.stage_name === 'Terminé';
                const isCancelled = d.stage_name === 'Annulé';
                return (
                  <div key={d.id} className="rounded-xl border p-2.5 flex flex-col gap-1.5" style={{ borderColor: W.border }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold" style={{ color: W.textSoft }}>
                        Facture {i + 1}
                      </span>
                      <span className="text-[10px]" style={{ color: W.mutedLt }}>{dt}</span>
                    </div>
                    <p className="text-[9px]" style={{ color: W.muted }}>Client:</p>
                    <p className="text-[10px] font-medium truncate" style={{ color: W.textSoft }}>{d.contact_name || BRAND}</p>
                    <p className="text-[9px]" style={{ color: W.muted }}>Montant :</p>
                    <p className="text-sm font-bold" style={{ color: W.text }}>{fmtValue(d.value)}</p>
                    <p className="text-[9px] mb-0.5" style={{ color: W.muted }}>Statut :</p>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-center"
                      style={{ background: isPaid ? W.greenLt : isCancelled ? W.redLt : W.orangeLt, color: isPaid ? W.green : isCancelled ? W.red : W.orange }}>
                      {isPaid ? 'Payé' : isCancelled ? 'Annulé' : 'En cours'}
                    </span>
                    <button type="button"
                      onClick={() => setSelectedFacture(d)}
                      className="flex items-center justify-center gap-1 text-[9px] font-bold px-2 py-1 rounded-lg mt-1 w-full transition-colors hover:opacity-80"
                      style={{ background: W.blueLt, color: W.blue }}>
                      <Eye size={9} /> Voir détails
                    </button>
                  </div>
                );
              })}
            </div>
          </WCard>

          {/* Timeline d'Activité */}
          <WCard>
            <WCardHeader title="Timeline d'Activité" />
            <div className="p-3 space-y-0 max-h-[280px] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
              {timeline.length === 0 ? (
                <div className="py-8 text-center text-xs" style={{ color: W.muted }}>Aucune activité</div>
              ) : timeline.map((item, i) => (
                <div key={item.id} className="flex gap-3 pb-3">
                  <div className="flex flex-col items-center shrink-0">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ background: item.color + '20' }}>
                      <Activity size={13} style={{ color: item.color }} />
                    </div>
                    {i < timeline.length - 1 && <div className="w-px flex-1 mt-1" style={{ background: W.border, minHeight: 12 }} />}
                  </div>
                  <div className="flex-1 min-w-0 pb-1">
                    <p className="text-[12px] font-semibold leading-tight truncate" style={{ color: W.text }}>{item.title}</p>
                    <p className="text-[10px] mt-0.5 line-clamp-2 leading-relaxed" style={{ color: W.muted }}>{item.desc}</p>
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-[10px]" style={{ color: W.mutedLt }}>{item.time}</p>
                      <p className="text-[10px] font-semibold" style={{ color: W.text }}>{item.value}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </WCard>

          {/* Right col: Gestion des Commandes + Téléchargements */}
          <div className="flex flex-col gap-4">
            {/* Gestion des Commandes (3 top deals) */}
            <WCard className="flex-1">
              <WCardHeader title="Gestion des Commandes" action={onAddDeal} actionLabel="Nouvelle +" />
              <div className="p-3 space-y-2 max-h-[160px] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                {deals.length === 0 ? (
                  <div className="py-4 text-center text-xs" style={{ color: W.muted }}>Aucune affaire</div>
                ) : deals.slice(0, 3).map(d => {
                  const pct = d.stage_name === 'Terminé' ? 100 : d.stage_name === 'Réservé' ? 75 : d.stage_name === 'Proposition' ? 50 : d.stage_name === 'Qualifié' ? 25 : 10;
                  return (
                    <div key={d.id} className="p-2.5 rounded-xl border" style={{ borderColor: W.border }}>
                      <div className="flex items-start justify-between mb-1.5">
                        <p className="text-[11px] font-semibold leading-tight flex-1 min-w-0 truncate" style={{ color: W.text }}>{d.title}</p>
                        <button type="button" className="ml-1 shrink-0"><MoreHorizontal size={12} style={{ color: W.mutedLt }} /></button>
                      </div>
                      <div className="h-1 rounded-full overflow-hidden mb-1.5" style={{ background: W.border }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: W.blue }} />
                      </div>
                      <div className="grid grid-cols-2 gap-x-2 text-[9px]" style={{ color: W.muted }}>
                        <span>Client: <span className="font-medium" style={{ color: W.textSoft }}>{d.contact_name || '—'}</span></span>
                        <span>Statut: <span className="font-medium" style={{ color: W.textSoft }}>{d.stage_name}</span></span>
                        <span>Montant: <span className="font-medium" style={{ color: W.text }}>{fmtValue(d.value)}</span></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </WCard>

          </div>
        </div>

      </div>

      {/* Facture Detail Modal — opened from the dashboard tiles */}
      <FactureDetailModal
        open={!!selectedFacture}
        deal={selectedFacture}
        onClose={() => setSelectedFacture(null)}
      />
    </div>
  );
}

// ─── Contacts View ────────────────────────────────────────────────────────────

function EditableCell({ value, onSave, type = 'text', options }) {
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

function ContactsView({ contacts, loading, onAddContact, onDeleteContact, onSelectContact, onSelectClient, onUpdateContact, onSync, syncing, vipOnly }) {
  const [search, setSearch]       = useState('');
  const [srcFilter, setSrcFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting, setDeleting]   = useState(null);

  const list = useMemo(() => {
    // Clients only — prospects (en attente) and archived (annulés) live in the Prospects section
    let r = (contacts || []).filter(Boolean).filter(c => c.status !== 'pending_confirmation' && c.status !== 'cancelled');
    if (vipOnly) r = r.filter(c => c.is_vip);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter(c =>
        `${c.full_name ?? ''}${c.email ?? ''}${c.phone ?? ''}${c.client_code ?? ''}${c.activity_title ?? ''}${c.region ?? ''}`.toLowerCase().includes(q)
      );
    }
    if (srcFilter)    r = r.filter(c => c.source === srcFilter);
    if (statusFilter) r = r.filter(c => (c.status || 'active') === statusFilter);
    return r;
  }, [contacts, search, srcFilter, statusFilter, vipOnly]);

  const doDelete = async (c) => {
    setDeleting(c.id);
    try { await onDeleteContact(c.id); }
    finally { setDeleting(null); setConfirmDel(null); }
  };

  // Client lifecycle statuses only — prospect/archive states are managed in the Prospects section
  const CLIENT_STATUSES = ['active', 'inactive', 'refused', 'vip'];
  const statusOptions = CLIENT_STATUSES.map(value => ({ value, label: STATUS_CFG[value].label }));

  const COLS = [
    { key: 'client_code',      label: 'ID Client',        w: 80,  readOnly: true, special: 'code' },
    { key: 'full_name',        label: 'Nom complet',      w: 140 },
    { key: 'email',            label: 'Email',            w: 160 },
    { key: 'phone',            label: 'Téléphone',        w: 130 },
    { key: 'status',           label: 'Statut',           w: 130, type: 'select' },
    { key: 'source',           label: 'Source',           w: 90,  readOnly: true },
    { key: 'activity_title',   label: 'Activité',         w: 150 },
    { key: 'wanted_date',      label: 'Date souhaitée',   w: 110 },
    { key: 'guests',           label: 'Invités',          w: 65  },
    { key: 'region',           label: 'Région',           w: 100 },
    { key: 'city',             label: 'Ville',            w: 90  },
    { key: 'notes',            label: 'Notes',            w: 160 },
  ];

  return (
    <div className="h-full flex flex-col" style={{ background: T.bg }}>
      {/* VIP mode banner */}
      {vipOnly && (
        <div className="px-4 py-2 shrink-0 flex items-center gap-2" style={{ background: '#F5F5F5', borderBottom: '1px solid #E5E5E5' }}>
          <Crown size={13} className="text-amber-500" />
          <span className="text-[11px] font-black" style={{ color: T.text }}>Mode VIP — Affichage des clients VIP uniquement</span>
        </div>
      )}
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-[#FFFFFF] border-b shrink-0" style={{ borderColor: T.border }}>
        {/* Search */}
        <div className="relative min-w-[180px] flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: T.muted }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nom, email, téléphone, ID client…"
            className="w-full pl-8 pr-3 py-2 rounded-xl text-xs font-medium outline-none"
            style={{ border: `1.5px solid ${T.border}`, color: T.text }}
            onFocus={e => e.target.style.borderColor = T.deepBlack}
            onBlur={e => e.target.style.borderColor = T.border} />
        </div>
        {/* Filters */}
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-bold outline-none bg-[#FFFFFF] shrink-0"
          style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
          <option value="">Tous les statuts</option>
          {CLIENT_STATUSES.map(v => <option key={v} value={v}>{STATUS_CFG[v].label}</option>)}
        </select>
        <select value={srcFilter} onChange={e => setSrcFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-bold outline-none bg-[#FFFFFF] shrink-0"
          style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
          <option value="">Toutes les sources</option>
          <option value="booking">Réservation</option>
          <option value="partner">Partenaire</option>
          <option value="manual">Manuel</option>
        </select>
      </div>

      {/* Table hint */}
      {list.length > 0 && (
        <div className="px-4 py-1.5 bg-[#FFFFFF] border-b shrink-0" style={{ borderColor: T.border }}>
          <p className="text-[10px]" style={{ color: T.muted }}>
            Cliquez sur une cellule pour la modifier · Statut : sélecteur direct · <strong>Entrée</strong> pour valider
          </p>
        </div>
      )}

      {/* Table */}
      <div className="flex-1 overflow-auto custom-scrollbar">
        {loading ? (
          <div className="flex justify-center items-center py-24"><Loader2 size={24} className="animate-spin" style={{ color: T.border }} /></div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Users size={32} className="mb-2" style={{ color: T.border }} />
            <p className="text-sm font-medium mb-1" style={{ color: T.muted }}>{search ? 'Aucun résultat' : 'Aucun client confirmé'}</p>
            {!search && <p className="text-[11px] mt-1" style={{ color: T.mutedLt }}>Confirmez des prospects depuis la section <strong>Prospects</strong> pour les voir ici.</p>}
          </div>
        ) : (
          <table className="text-xs" style={{ minWidth: COLS.reduce((s, c) => s + c.w, 80) + 'px', width: '100%' }}>
            <thead className="sticky top-0 z-10" style={{ background: '#FAFAFA' }}>
              <tr>
                {COLS.map(col => (
                  <th key={col.key} style={{ width: col.w, minWidth: col.w, color: T.muted, borderColor: T.border }}
                    className="text-left text-[9px] font-black uppercase tracking-wider px-3 py-2.5 whitespace-nowrap border-b">
                    {col.label}
                  </th>
                ))}
                <th className="px-3 py-2.5 border-b" style={{ width: 80, borderColor: T.border }} />
              </tr>
            </thead>
            <tbody className="divide-y bg-[#FFFFFF]" style={{ borderColor: T.border }}>
              {list.map(c => {
                const src = SOURCE[c.source] || SOURCE.manual;
                const st  = STATUS_CFG[c.status || 'active'] || STATUS_CFG.active;
                return (
                  <tr key={c.id}
                    className="hover:bg-[#FAFAFA] transition-colors group cursor-pointer"
                    onClick={() => onSelectClient ? onSelectClient(c.id) : onSelectContact?.(c)}
                    style={{ borderColor: T.border }}>
                    {COLS.map(col => (
                      <td key={col.key} className="px-2 py-2 align-middle" style={{ maxWidth: col.w }}
                          onClick={col.type === 'select' || (!col.readOnly && !col.special) ? e => e.stopPropagation() : undefined}>
                        {col.special === 'code' ? (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full"
                            style={{ background: T.deepBlack, color: '#fff', letterSpacing: 1 }}>
                            {c.client_code || '—'}
                          </span>
                        ) : col.readOnly ? (
                          col.key === 'source'
                            ? <Badge label={src.label} color={src.color} bg={src.bg} />
                            : <span className="text-xs" style={{ color: T.textSoft }}>{c[col.key] || '—'}</span>
                        ) : col.type === 'select' ? (
                          <EditableCell
                            value={c.status || 'active'}
                            type="select"
                            options={statusOptions}
                            onSave={v => onUpdateContact(c.id, { status: v })}
                          />
                        ) : (
                          <EditableCell
                            key={`${c.id}-${col.key}-${c[col.key]}`}
                            value={c[col.key]}
                            onSave={v => onUpdateContact(c.id, { [col.key]: v })}
                          />
                        )}
                      </td>
                    ))}
                    <td className="px-2 py-2 align-middle" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button type="button"
                          onClick={() => onSelectClient ? onSelectClient(c.id) : onSelectContact(c)}
                          title="Ouvrir le dossier client"
                          className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold hover:opacity-80 transition-opacity"
                          style={{ background: T.deepBlack, color: '#fff' }}>
                          <ArrowUpRight size={11} /> Dossier
                        </button>
                        {confirmDel === c.id ? (
                          <>
                            <button type="button" onClick={() => doDelete(c)} disabled={deleting === c.id}
                              className="px-1.5 py-0.5 rounded text-[9px] font-black"
                              style={{ background: T.red, color: '#fff' }}>
                              {deleting === c.id ? '…' : 'OK'}
                            </button>
                            <button type="button" onClick={() => setConfirmDel(null)} className="px-1.5 py-0.5 rounded text-[9px] font-black"
                              style={{ background: T.bg, color: T.muted }}>✕</button>
                          </>
                        ) : (
                          <button type="button" onClick={() => setConfirmDel(c.id)} className="p-1 rounded hover:bg-[#F5F5F5] transition-colors">
                            <Trash2 size={12} style={{ color: T.muted }} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 bg-[#FFFFFF] border-t shrink-0 flex items-center gap-4" style={{ borderColor: T.border }}>
        <p className="text-[10px] font-medium" style={{ color: T.muted }}>{list.length} client{list.length > 1 ? 's' : ''}</p>
      </div>
    </div>
  );
}

// ─── Prospects View (intake stage before Clients) ────────────────────────────
function ProspectsView({ contacts, loading, subView, onUpdateContact, onDeleteContact, onAddContact, onSync, syncing, onOpenClient }) {
  const isArchive = subView === 'archive';
  const [search, setSearch]       = useState('');
  const [srcFilter, setSrcFilter] = useState('');
  const [confirmDel, setConfirmDel] = useState(null);
  const [busy, setBusy]           = useState(null);

  const targetStatus = isArchive ? 'cancelled' : 'pending_confirmation';

  const list = useMemo(() => {
    let r = (contacts || []).filter(Boolean).filter(c => (c.status || 'pending_confirmation') === targetStatus);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter(c =>
        `${c.full_name ?? ''}${c.email ?? ''}${c.phone ?? ''}${c.client_code ?? ''}${c.activity_title ?? ''}${c.region ?? ''}`.toLowerCase().includes(q)
      );
    }
    if (srcFilter) r = r.filter(c => c.source === srcFilter);
    return r;
  }, [contacts, search, srcFilter, targetStatus]);

  const setStatus = async (c, status) => {
    setBusy(c.id);
    try { await onUpdateContact(c.id, { status }); }
    finally { setBusy(null); }
  };
  const doDelete = async (c) => {
    setBusy(c.id);
    try { await onDeleteContact(c.id); }
    finally { setBusy(null); setConfirmDel(null); }
  };

  const COLS = [
    { key: 'client_code',    label: 'ID',             w: 70,  readOnly: true, special: 'code' },
    { key: 'full_name',      label: 'Nom complet',    w: 140 },
    { key: 'email',          label: 'Email',          w: 160 },
    { key: 'phone',          label: 'Téléphone',      w: 130 },
    { key: 'source',         label: 'Source',         w: 90,  readOnly: true },
    { key: 'activity_title', label: 'Demande',        w: 150 },
    { key: 'wanted_date',    label: 'Date souhaitée', w: 110 },
    { key: 'guests',         label: 'Invités',        w: 65  },
    { key: 'region',         label: 'Région',         w: 100 },
    { key: 'city',           label: 'Ville',          w: 90  },
    { key: 'notes',          label: 'Notes',          w: 180 },
  ];

  return (
    <div className="h-full flex flex-col" style={{ background: T.bg }}>
      {/* Mode banner */}
      <div className="px-4 py-2 shrink-0 flex items-center gap-2" style={{ background: isArchive ? '#FEF2F2' : '#FFFBEB', borderBottom: `1px solid ${T.border}` }}>
        {isArchive ? <Archive size={13} style={{ color: T.red }} /> : <Clock size={13} style={{ color: T.orange }} />}
        <span className="text-[11px] font-black" style={{ color: isArchive ? T.red : '#92400E' }}>
          {isArchive
            ? 'Archive — prospects annulés. Restaurez-les pour les remettre en attente.'
            : 'Prospects en attente — vérifiez puis confirmez (→ Clients) ou annulez (→ Archive).'}
        </span>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-[#FFFFFF] border-b shrink-0" style={{ borderColor: T.border }}>
        <div className="relative min-w-[180px] flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: T.muted }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nom, email, téléphone, ID…"
            className="w-full pl-8 pr-3 py-2 rounded-xl text-xs font-medium outline-none"
            style={{ border: `1.5px solid ${T.border}`, color: T.text }}
            onFocus={e => e.target.style.borderColor = T.deepBlack}
            onBlur={e => e.target.style.borderColor = T.border} />
        </div>
        <select value={srcFilter} onChange={e => setSrcFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-bold outline-none bg-[#FFFFFF] shrink-0"
          style={{ border: `1.5px solid ${T.border}`, color: T.text }}>
          <option value="">Toutes les sources</option>
          <option value="booking">Réservation</option>
          <option value="partner">Partenaire</option>
          <option value="manual">Manuel</option>
        </select>

        {!isArchive && (
          <div className="flex items-center gap-1.5 ml-auto shrink-0">
            <button type="button" onClick={onSync} disabled={syncing}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all disabled:opacity-60"
              style={{ background: T.bg, color: T.muted, border: `1.5px solid ${T.border}` }}>
              <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Sync…' : 'Sync réservations'}
            </button>
            <button type="button" onClick={onAddContact}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black shadow-sm transition-all hover:opacity-90"
              style={{ background: T.deepBlack, color: '#fff' }}>
              <Plus size={12} /> Ajouter prospect
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto custom-scrollbar">
        {loading ? (
          <div className="flex justify-center items-center py-24"><Loader2 size={24} className="animate-spin" style={{ color: T.border }} /></div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            {isArchive ? <Archive size={32} className="mb-2" style={{ color: T.border }} /> : <Clock size={32} className="mb-2" style={{ color: T.border }} />}
            <p className="text-sm font-medium mb-1" style={{ color: T.muted }}>
              {search ? 'Aucun résultat' : isArchive ? 'Aucun prospect archivé' : 'Aucun prospect en attente'}
            </p>
            {!search && !isArchive && <button type="button" onClick={onSync} className="mt-3 flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black" style={{ background: T.orange + '18', color: T.orange }}>
              <RefreshCw size={12} /> Importer depuis les réservations
            </button>}
          </div>
        ) : (
          <table className="text-xs" style={{ minWidth: COLS.reduce((s, c) => s + c.w, 120) + 'px', width: '100%' }}>
            <thead className="sticky top-0 z-10" style={{ background: '#FAFAFA' }}>
              <tr>
                {COLS.map(col => (
                  <th key={col.key} style={{ width: col.w, minWidth: col.w, color: T.muted, borderColor: T.border }}
                    className="text-left text-[9px] font-black uppercase tracking-wider px-3 py-2.5 whitespace-nowrap border-b">
                    {col.label}
                  </th>
                ))}
                <th className="px-3 py-2.5 border-b" style={{ width: 160, borderColor: T.border }} />
              </tr>
            </thead>
            <tbody className="divide-y bg-[#FFFFFF]" style={{ borderColor: T.border }}>
              {list.map(c => {
                const src = SOURCE[c.source] || SOURCE.manual;
                return (
                  <tr key={c.id} className="hover:bg-[#FAFAFA] transition-colors group" style={{ borderColor: T.border }}>
                    {COLS.map(col => (
                      <td key={col.key} className="px-2 py-2 align-middle" style={{ maxWidth: col.w }}>
                        {col.special === 'code' ? (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full"
                            style={{ background: T.deepBlack, color: '#fff', letterSpacing: 1 }}>
                            {c.client_code || '—'}
                          </span>
                        ) : col.readOnly ? (
                          col.key === 'source'
                            ? <Badge label={src.label} color={src.color} bg={src.bg} />
                            : <span className="text-xs" style={{ color: T.textSoft }}>{c[col.key] || '—'}</span>
                        ) : (
                          <EditableCell
                            key={`${c.id}-${col.key}-${c[col.key]}`}
                            value={c[col.key]}
                            onSave={v => onUpdateContact(c.id, { [col.key]: v })}
                          />
                        )}
                      </td>
                    ))}
                    <td className="px-2 py-2 align-middle">
                      <div className="flex items-center gap-1">
                        {isArchive ? (
                          <>
                            <button type="button" onClick={() => setStatus(c, 'pending_confirmation')} disabled={busy === c.id}
                              title="Remettre en attente"
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold hover:opacity-80 transition-opacity disabled:opacity-50"
                              style={{ background: T.orange + '18', color: T.orange }}>
                              <RotateCcw size={11} /> Restaurer
                            </button>
                            {confirmDel === c.id ? (
                              <>
                                <button type="button" onClick={() => doDelete(c)} disabled={busy === c.id}
                                  className="px-1.5 py-0.5 rounded text-[9px] font-black" style={{ background: T.red, color: '#fff' }}>
                                  {busy === c.id ? '…' : 'OK'}
                                </button>
                                <button type="button" onClick={() => setConfirmDel(null)} className="px-1.5 py-0.5 rounded text-[9px] font-black" style={{ background: T.bg, color: T.muted }}>✕</button>
                              </>
                            ) : (
                              <button type="button" onClick={() => setConfirmDel(c.id)} className="p-1 rounded hover:bg-[#F5F5F5] transition-colors" title="Supprimer définitivement">
                                <Trash2 size={12} style={{ color: T.muted }} />
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            <button type="button" onClick={() => setStatus(c, 'active')} disabled={busy === c.id}
                              title="Confirmer → Clients"
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold hover:opacity-80 transition-opacity disabled:opacity-50"
                              style={{ background: T.green, color: '#fff' }}>
                              <CheckCircle size={11} /> {busy === c.id ? '…' : 'Confirmer'}
                            </button>
                            <button type="button" onClick={() => setStatus(c, 'cancelled')} disabled={busy === c.id}
                              title="Annuler → Archive"
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold hover:opacity-80 transition-opacity disabled:opacity-50"
                              style={{ background: T.red + '18', color: T.red }}>
                              <X size={11} /> Annuler
                            </button>
                            {onOpenClient && (
                              <button type="button" onClick={() => onOpenClient(c.id)} title="Ouvrir le dossier"
                                className="p-1 rounded hover:bg-[#F5F5F5] transition-colors opacity-0 group-hover:opacity-100">
                                <ArrowUpRight size={12} style={{ color: T.muted }} />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 bg-[#FFFFFF] border-t shrink-0 flex items-center gap-4" style={{ borderColor: T.border }}>
        <p className="text-[10px] font-medium" style={{ color: T.muted }}>
          {list.length} {isArchive ? 'archivé' : 'prospect'}{list.length > 1 ? 's' : ''}
        </p>
      </div>
    </div>
  );
}

// ─── Demandes Table View ──────────────────────────────────────────────────────

function PipelineView({ stages, deals, contacts, activities, onMoveDeal, onAddDeal, onEditDeal, onDeleteDeal }) {
  const [sortCol, setSortCol]       = useState('created_at');
  const [sortDir, setSortDir]       = useState('desc');
  const [search, setSearch]         = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [editDeal, setEditDeal]     = useState(null);
  const [dealModal, setDealModal]   = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting, setDeleting]     = useState(null);

  const filtered = useMemo(() => {
    let list = deals || [];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(d =>
        (d.title || '').toLowerCase().includes(q) ||
        (d.contact_name || '').toLowerCase().includes(q) ||
        (d.activity_title || '').toLowerCase().includes(q) ||
        (d.stage_name || '').toLowerCase().includes(q)
      );
    }
    if (stageFilter) list = list.filter(d => d.stage_name === stageFilter);
    return [...list].sort((a, b) => {
      let va = a[sortCol] ?? '';
      let vb = b[sortCol] ?? '';
      if (sortCol === 'value') { va = Number(va) || 0; vb = Number(vb) || 0; }
      else { va = String(va).toLowerCase(); vb = String(vb).toLowerCase(); }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [deals, search, stageFilter, sortCol, sortDir]);

  const toggleSort = (col) => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(col); setSortDir('asc'); }
  };

  const doDelete = async (deal) => {
    setDeleting(deal.id);
    try { await onDeleteDeal(deal.id); }
    finally { setDeleting(null); setConfirmDel(null); }
  };

  const COLS = [
    { key: 'title',          label: 'Titre' },
    { key: 'contact_name',   label: 'Client' },
    { key: 'activity_title', label: 'Activité' },
    { key: 'stage_name',     label: 'Étape' },
    { key: 'value',          label: 'Valeur' },
    { key: 'created_at',     label: 'Date' },
  ];

  const SortIcon = ({ col }) => {
    if (sortCol !== col) return <span className="text-[9px] opacity-30">↕</span>;
    return sortDir === 'asc' ? <ChevronUp size={11} /> : <ChevronDown size={11} />;
  };

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ background: T.bg }}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-[#FFFFFF] border-b shrink-0" style={{ borderColor: T.border }}>
        {/* Stage filter chips */}
        <div className="flex items-center gap-1 flex-wrap flex-1 min-w-0">
          <button type="button" onClick={() => setStageFilter('')}
            className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all"
            style={!stageFilter
              ? { background: T.deepBlack, color: '#fff' }
              : { background: T.bg, color: T.muted, border: `1px solid ${T.border}` }}>
            Tout ({(deals || []).length})
          </button>
          {stages.map(s => (
            <button key={s.id} type="button" onClick={() => setStageFilter(stageFilter === s.name ? '' : s.name)}
              className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all"
              style={stageFilter === s.name
                ? { background: s.color, color: '#fff' }
                : { background: s.color + '18', color: s.color, border: `1px solid ${s.color}40` }}>
              {s.name} ({(deals || []).filter(d => d.stage_name === s.name).length})
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: T.muted }} />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher…"
              className="pl-8 pr-3 py-2 rounded-xl text-xs font-medium outline-none w-[170px] lg:w-[200px]"
              style={{ border: `1.5px solid ${T.border}`, color: T.text, background: '#fff' }}
              onFocus={e => e.target.style.borderColor = T.deepBlack}
              onBlur={e => e.target.style.borderColor = T.border} />
          </div>
          <button type="button" onClick={() => { setEditDeal(null); setDealModal(true); }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all hover:opacity-90 whitespace-nowrap"
            style={{ background: T.deepBlack, color: '#fff' }}>
            <Plus size={13} />
            <span className="hidden sm:inline">Nouvelle demande</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto" style={{ scrollbarWidth: 'thin' }}>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3" style={{ color: T.muted }}>
            <Briefcase size={32} style={{ color: T.border }} />
            <p className="text-sm font-bold">{search || stageFilter ? 'Aucun résultat' : 'Aucune demande pour l\'instant'}</p>
            {!search && !stageFilter && (
              <button type="button" onClick={() => { setEditDeal(null); setDealModal(true); }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black"
                style={{ background: T.deepBlack, color: '#fff' }}>
                <Plus size={13} /> Créer une demande
              </button>
            )}
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr className="sticky top-0 z-10 bg-[#FFFFFF]" style={{ borderBottom: `2px solid ${T.border}` }}>
                {COLS.map(col => (
                  <th key={col.key}
                    onClick={() => toggleSort(col.key)}
                    className="text-left px-4 py-3 text-[10px] font-black uppercase tracking-wider cursor-pointer select-none transition-colors hover:bg-[#FAFAFA] whitespace-nowrap"
                    style={{ color: sortCol === col.key ? T.deepBlack : T.muted }}>
                    <div className="flex items-center gap-1">
                      {col.label} <SortIcon col={col.key} />
                    </div>
                  </th>
                ))}
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider text-right"
                  style={{ color: T.muted }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((deal, i) => {
                const stage = stages.find(s => s.name === deal.stage_name);
                return (
                  <tr key={deal.id}
                    className="border-b transition-colors hover:bg-[#FAFAFA]"
                    style={{ borderColor: T.border, background: '#fff' }}>
                    <td className="px-4 py-3 min-w-[160px]">
                      <span className="text-sm font-bold" style={{ color: T.text }}>{deal.title}</span>
                    </td>
                    <td className="px-4 py-3 min-w-[130px]">
                      {deal.contact_name
                        ? <div className="flex items-center gap-2">
                            <Avatar name={deal.contact_name} isVip={deal.contact_is_vip} size="sm" />
                            <span className="text-xs font-medium truncate max-w-[110px]" style={{ color: T.textSoft }}>{deal.contact_name}</span>
                          </div>
                        : <span style={{ color: T.muted }}>—</span>}
                    </td>
                    <td className="px-4 py-3 min-w-[120px]">
                      <span className="text-xs truncate block max-w-[130px]" style={{ color: T.muted }}>{deal.activity_title || '—'}</span>
                    </td>
                    <td className="px-4 py-3 min-w-[110px]">
                      {stage
                        ? <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap"
                            style={{ background: stage.color + '20', color: stage.color }}>
                            <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: stage.color }} />
                            {deal.stage_name}
                          </span>
                        : <span className="text-xs" style={{ color: T.muted }}>{deal.stage_name || '—'}</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm font-black" style={{ color: T.text }}>{fmtValue(deal.value)}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-xs" style={{ color: T.muted }}>{fmtDate(deal.created_at)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button"
                          onClick={() => { setEditDeal(deal); setDealModal(true); }}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors hover:bg-[#F5F5F5]"
                          style={{ color: T.text }}>
                          <Edit2 size={12} /> <span className="hidden sm:inline">Modifier</span>
                        </button>
                        <button type="button"
                          onClick={() => setConfirmDel(deal)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors hover:bg-[#FEF2F2]"
                          style={{ color: T.red }}>
                          <Trash2 size={12} /> <span className="hidden sm:inline">Supprimer</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Row count */}
      {filtered.length > 0 && (
        <div className="px-4 py-2 bg-[#FFFFFF] border-t shrink-0" style={{ borderColor: T.border }}>
          <p className="text-[10px] font-medium" style={{ color: T.muted }}>
            {filtered.length} demande{filtered.length > 1 ? 's' : ''}{stageFilter ? ` · ${stageFilter}` : ''}
          </p>
        </div>
      )}

      <DealModal open={dealModal} deal={editDeal} stages={stages} contacts={contacts} activities={activities}
        onClose={() => { setDealModal(false); setEditDeal(null); }}
        onSave={async (data) => { editDeal ? await onEditDeal(editDeal.id, data) : await onAddDeal(data); }} />

      {confirmDel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setConfirmDel(null)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl p-6 w-full max-w-sm mx-4" style={{ border: `1px solid ${T.border}` }}>
            <h3 className="text-base font-black mb-2" style={{ color: T.text }}>Supprimer cette demande ?</h3>
            <p className="text-sm mb-5" style={{ color: T.textSoft }}>
              <strong>{confirmDel.title}</strong> sera définitivement supprimée.
            </p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmDel(null)} className="px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-[#F5F5F5]" style={{ color: T.muted }}>Annuler</button>
              <button type="button" onClick={() => doDelete(confirmDel)} disabled={deleting === confirmDel.id}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black disabled:opacity-60"
                style={{ background: T.red, color: '#fff' }}>
                {deleting === confirmDel.id && <Loader2 size={14} className="animate-spin" />} Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Analytics View ───────────────────────────────────────────────────────────

function AnalyticsView({ analytics, stages, deals = [], contacts = [], activities = [], loading, onCreateDeal, autoOpenId, onClearAutoOpen, subView }) {
  const [filterTab, setFilterTab]   = useState('all');
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [dealModal, setDealModal]   = useState(false);
  const [newDealData, setNewDealData] = useState(null);

  const propositionStage = stages.find(s => s.name === 'Proposition');
  const termineStage     = stages.find(s => s.name === 'Terminé');

  // Auto-open a deal (e.g. after it was moved to Terminé)
  useEffect(() => {
    if (!autoOpenId || !deals.length) return;
    const d = deals.find(d => d.id === autoOpenId);
    if (d) setSelectedDeal(d);
    onClearAutoOpen?.();
  }, [autoOpenId, deals, onClearAutoOpen]);

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 size={24} className="animate-spin" style={{ color: T.border }} /></div>;

  const monthly   = analytics?.dealsMonthly || [];
  const byStage   = analytics?.dealsByStage || stages.map(s => ({ stage_name: s.name, color: s.color, cnt: 0 }));
  const topActs   = analytics?.topActivities || [];
  const months    = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const mxMonth   = Math.max(...monthly.map(m => Number(m.total_value || 0)), 1);
  const mxStage   = Math.max(...byStage.map(s => Number(s.cnt || 0)), 1);
  const closeRate = analytics?.totalDeals
    ? Math.round((byStage.find(s => s.stage_name === 'Terminé')?.cnt || 0) / analytics.totalDeals * 100) : 0;

  const devisDeals    = deals.filter(d => d.stage_name !== 'Terminé' && d.stage_name !== 'Annulé');
  const facturesDeals = deals.filter(d => d.stage_name === 'Terminé');
  const filteredDeals = filterTab === 'devis' ? devisDeals : filterTab === 'factures' ? facturesDeals : deals;

  const openCreate = (type) => {
    const stageId = type === 'facture' ? (termineStage?.id ?? stages[stages.length - 1]?.id) : (propositionStage?.id ?? stages[0]?.id);
    setNewDealData({ stage_id: stageId });
    setDealModal(true);
  };

  return (
    <div className="h-full overflow-y-auto custom-scrollbar" style={{ background: T.bg }}>
      <div className="max-w-[1200px] mx-auto p-6 space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black" style={{ color: T.text }}>
              {subView === 'stats' ? 'Statistiques' : 'Devis & Factures'}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: T.muted }}>
              {devisDeals.length} devis · {facturesDeals.length} facture{facturesDeals.length !== 1 ? 's' : ''}
            </p>
          </div>
          {subView !== 'stats' && (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => openCreate('devis')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all hover:opacity-90 shadow-sm"
                style={{ background: T.blue, color: '#fff' }}>
                <Plus size={13} /> Créer un devis
              </button>
              <button type="button" onClick={() => openCreate('facture')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all hover:opacity-90 shadow-sm"
                style={{ background: T.green, color: '#fff' }}>
                <Plus size={13} /> Créer une facture
              </button>
            </div>
          )}
        </div>

        {/* Filter tabs — only in list mode */}
        {subView !== 'stats' && (
        <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: T.border + '80' }}>
          {[
            { id: 'all',      label: `Tout (${deals.length})` },
            { id: 'devis',    label: `Devis (${devisDeals.length})` },
            { id: 'factures', label: `Factures (${facturesDeals.length})` },
          ].map(tab => (
            <button key={tab.id} type="button" onClick={() => setFilterTab(tab.id)}
              className="px-4 py-1.5 rounded-lg text-xs font-bold transition-all"
              style={filterTab === tab.id
                ? { background: '#fff', color: T.text, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }
                : { color: T.muted }}>
              {tab.label}
            </button>
          ))}
        </div>
        )}

        {/* Factures / Devis table — hidden in stats-only view */}
        {subView !== 'stats' && (
        <div className="bg-[#FFFFFF] rounded-2xl overflow-hidden" style={{ border: `1px solid ${T.border}`, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
          {filteredDeals.length === 0 ? (
            <div className="flex flex-col items-center py-16 gap-3">
              <FileText size={32} style={{ color: T.border }} />
              <p className="text-sm font-bold" style={{ color: T.muted }}>Aucun document</p>
              <p className="text-xs" style={{ color: T.muted }}>Créez un devis ou une facture pour commencer</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr style={{ background: T.bg, borderBottom: `1px solid ${T.border}` }}>
                  {['N°', 'Type', 'Client', 'Activité', 'Date', 'Montant', 'Statut', ''].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[10px] font-black uppercase tracking-wider" style={{ color: T.muted }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredDeals.map((deal) => {
                  const isFact = deal.stage_name === 'Terminé';
                  const docNum = `${isFact ? 'FAC' : 'DEV'}-${String(deal.id).padStart(4, '0')}`;
                  return (
                    <tr key={deal.id}
                      className="hover:bg-[#FAFAFA] transition-colors cursor-pointer border-b last:border-b-0"
                      style={{ borderColor: T.border }}
                      onClick={() => setSelectedDeal(deal)}>
                      <td className="px-4 py-3">
                        <span className="text-[11px] font-mono font-bold" style={{ color: T.muted }}>{docNum}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full"
                          style={{ background: isFact ? '#ECFDF5' : '#EFF6FF', color: isFact ? T.green : T.blue }}>
                          {isFact ? 'Facture' : 'Devis'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={deal.contact_name} isVip={deal.contact_is_vip} size="sm" />
                          <span className="text-xs font-medium truncate max-w-[120px]" style={{ color: T.text }}>{deal.contact_name || '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs truncate max-w-[120px]" style={{ color: T.textSoft }}>{deal.activity_title || '—'}</td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: T.muted }}>{fmtDate(deal.created_at)}</td>
                      <td className="px-4 py-3 text-sm font-black whitespace-nowrap" style={{ color: T.text }}>{fmtValue(deal.value)}</td>
                      <td className="px-4 py-3">
                        <WStatus status={deal.stage_name} />
                      </td>
                      <td className="px-4 py-3">
                        <button type="button"
                          onClick={e => { e.stopPropagation(); setSelectedDeal(deal); }}
                          className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg transition-colors hover:bg-[#F5F5F5] whitespace-nowrap"
                          style={{ color: T.blue }}>
                          <Eye size={11} /> Voir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        )}

        {/* KPI row */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: 'Contacts totaux',  value: analytics?.totalContacts ?? '—', color: T.blue,   bg: '#EFF6FF' },
            { label: 'Affaires totales', value: analytics?.totalDeals ?? '—',    color: T.purple, bg: '#F5F3FF' },
            { label: 'Pipeline',         value: fmtValue(analytics?.totalPipelineValue), color: T.green, bg: '#ECFDF5' },
            { label: 'Taux de clôture',  value: `${closeRate}%`,                 color: T.orange, bg: '#FFFBEB' },
          ].map(k => (
            <div key={k.label} className="rounded-2xl p-5 text-center"
              style={{ background: k.bg, border: `1px solid ${k.color}25`, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
              <p className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: T.muted }}>{k.label}</p>
              <p className="text-3xl font-black" style={{ color: k.color }}>{k.value ?? '—'}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Monthly bar chart */}
          <SectionCard title="Valeur mensuelle (12 mois)">
            <div className="p-5">
              {monthly.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <BarChart2 size={28} className="mb-2" style={{ color: T.border }} />
                  <p className="text-xs" style={{ color: T.muted }}>Pas encore de données</p>
                </div>
              ) : (
                <>
                  <div className="flex items-end gap-2 mb-3" style={{ height: 120 }}>
                    {monthly.map(m => {
                      const pct = Math.max((Number(m.total_value) / mxMonth) * 100, 2);
                      return (
                        <div key={m.month} className="flex-1 flex flex-col items-center gap-0.5 group">
                          <div className="w-full rounded-t-lg relative group-hover:opacity-80 transition-all"
                            style={{ height: `${pct}%`, background: `linear-gradient(to top, #93C5FD, #2563EB)` }}>
                            <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-[#1F1F1F] text-[#FFFFFF] text-[9px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                              {fmtValue(m.total_value)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between">
                    {monthly.map(m => (
                      <span key={m.month} className="flex-1 text-center text-[8px] font-bold" style={{ color: T.muted }}>
                        {months[parseInt(m.month?.split('-')[1] || '1') - 1]}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </SectionCard>

          {/* Deals by stage */}
          <SectionCard title="Affaires par étape">
            <div className="p-5 space-y-4">
              {byStage.map(s => (
                <div key={s.stage_name} className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                  <span className="text-xs font-bold w-28 truncate" style={{ color: T.textSoft }}>{s.stage_name}</span>
                  <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: s.color + '20' }}>
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${Math.round((Number(s.cnt) / mxStage) * 100)}%`, background: s.color }} />
                  </div>
                  <span className="text-xs font-black w-5 text-right" style={{ color: T.muted }}>{s.cnt}</span>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        {topActs.length > 0 && (
          <SectionCard title="Activités les plus demandées">
            <div className="p-5 space-y-3">
              {topActs.map((act, i) => (
                <div key={act.activity_title} className="flex items-center gap-4">
                  <span className="text-xs font-black w-4 text-right shrink-0" style={{ color: T.muted }}>{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate" style={{ color: T.text }}>{act.activity_title}</p>
                  </div>
                  <span className="text-xs shrink-0" style={{ color: T.muted }}>{act.cnt} affaire{act.cnt > 1 ? 's' : ''}</span>
                  <div className="w-24 h-1.5 rounded-full overflow-hidden shrink-0" style={{ background: T.border }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.round((act.cnt / (topActs[0]?.cnt || 1)) * 100)}%`, background: 'linear-gradient(to right, #7C3AED, #2563EB)' }} />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}
      </div>

      {/* Facture detail modal */}
      <FactureDetailModal open={!!selectedDeal} deal={selectedDeal} onClose={() => setSelectedDeal(null)} />

      {/* Create devis / facture modal */}
      {dealModal && (
        <DealModal
          open={dealModal}
          deal={null}
          stages={stages}
          contacts={contacts}
          activities={activities}
          onClose={() => { setDealModal(false); setNewDealData(null); }}
          onSave={async (data) => {
            await onCreateDeal?.({ ...data, stage_id: newDealData?.stage_id ?? data.stage_id });
            setDealModal(false);
            setNewDealData(null);
          }}
        />
      )}
    </div>
  );
}

// ─── Design tokens (Widad style — white/clean) ───────────────────────────────
const W = {
  white:    '#FFFFFF',
  bg:       '#FFFFFF',
  canvas:   '#F6F7F9',   // page background behind cards (reference light gray)
  bgSoft:   '#F8FAFC',
  border:   '#E8EBF0',
  text:     '#1E293B',   // cool slate — headings / values
  textSoft: '#475569',
  muted:    '#64748B',
  mutedLt:  '#94A3B8',
  // primary accent — reference blue (buttons, active nav, progress, links)
  blue:     '#3B82F6',
  blueDeep: '#2563EB',   // chart line / links on white (deeper for contrast)
  blueText: '#1D4ED8',   // text on light-blue pills
  blueLt:   '#EFF6FF',
  green:    '#16A34A',
  greenLt:  '#DCFCE7',
  red:      '#DC2626',
  redLt:    '#FEE2E2',
  orange:   '#EA580C',
  orangeLt: '#FFEDD5',
  purple:   '#7C3AED',
  purpleLt: '#EDE9FE',
  teal:     '#0891B2',
  tealLt:   '#CFFAFE',
  dark:     '#334155',   // neutral slate — avatars / today marker
  shadow:   '0 1px 3px rgba(16,24,40,0.06), 0 1px 2px rgba(16,24,40,0.04)',
  shadowMd: '0 4px 12px rgba(16,24,40,0.08), 0 2px 4px rgba(16,24,40,0.04)',
};

// ─── Top-nav section + left-sidebar config ────────────────────────────────────
const SECTION_CONFIG = {
  dashboard:    { icon: Home,           label: 'Tableau de bord', sub: [] },
  prospects:    { icon: UserPlus,       label: 'Prospects',       sub: [
    { id: 'pending', label: 'En attente', icon: Clock },
    { id: 'archive', label: 'Archive',    icon: Archive },
  ]},
  clients:      { icon: Users,          label: 'Clients',         sub: [
    { id: 'list', label: 'Tous les clients',  icon: Users },
    { id: 'vip',  label: 'Clients VIP',       icon: Crown },
  ]},
  factures:     { icon: FileText,       label: 'Factures',        sub: [
    { id: 'all',   label: 'Factures & Devis',  icon: FileText },
    { id: 'stats', label: 'Statistiques',       icon: BarChart2 },
  ]},
  demandes:     { icon: Briefcase,      label: 'Demandes',        sub: [
    { id: 'pipeline', label: 'Pipeline Kanban', icon: Briefcase },
  ]},
  fournisseurs: { icon: Package,        label: 'Fournisseurs',    sub: [
    { id: 'all', label: 'Tous les fournisseurs', icon: Package },
  ]},
  partenaires:  { icon: Handshake,      label: 'Partenaires',     sub: [
    { id: 'liste',       label: 'Partenaires',       icon: Users },
    { id: 'contacts',    label: 'Contacts',           icon: Phone },
    { id: 'catalogue',   label: 'Catalogue',          icon: Package },
    { id: 'commissions', label: 'Commissions',        icon: CreditCard },
    { id: 'devis',       label: 'Devis',              icon: FileText },
    { id: 'suivi',       label: 'Suivi Commercial',   icon: Activity },
    { id: 'tableau',     label: 'Dashboard',          icon: Home },
  ]},
  calendrier:   { icon: Calendar,       label: 'Calendrier',      sub: [
    { id: 'month', label: 'Vue mensuelle', icon: Calendar },
  ]},
  equipe:       { icon: Activity,       label: 'Activité équipe', superAdminOnly: true, sub: [
    { id: 'log', label: "Journal d'activité", icon: Activity },
  ]},
  admins:       { icon: Shield,         label: 'Gestion admins',  superAdminOnly: true, sub: [
    { id: 'users',    label: 'Utilisateurs',    icon: Users },
    { id: 'sessions', label: 'Sessions',         icon: Lock },
  ]},
};

const SECTION_ORDER = ['dashboard','prospects','clients','factures','demandes','fournisseurs','partenaires','calendrier','equipe','admins'];
const DEFAULT_SUB   = { dashboard:'', prospects:'pending', clients:'list', factures:'all', demandes:'pipeline', fournisseurs:'all', partenaires:'liste', calendrier:'month', equipe:'log', admins:'users' };

// ─── W-style Card wrapper ─────────────────────────────────────────────────────
function WCard({ children, className = '', style = {} }) {
  return (
    <div className={`bg-[#FFFFFF] rounded-xl border ${className}`}
      style={{ borderColor: W.border, boxShadow: W.shadow, ...style }}>
      {children}
    </div>
  );
}

function WCardHeader({ title, action, actionLabel, actionIcon: Icon, badge }) {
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

// ─── Status pill (Widad style) ────────────────────────────────────────────────
function WStatus({ status }) {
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

// ─── W mini line chart ────────────────────────────────────────────────────────
function WSparkline({ data = [], color = W.blue, width = 80, height = 30 }) {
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

// ─── W Revenue Line Chart ─────────────────────────────────────────────────────
function WLineChart({ data1 = [], data2 = [], labels = [], height = 120 }) {
  const W2 = 500, H = height;
  if (data1.length < 2) return (
    <div className="flex items-center justify-center h-full text-xs" style={{ color: W.mutedLt }}>Pas de données</div>
  );
  const all = [...data1, ...(data2.length ? data2 : [])];
  const mn = Math.min(...all) * 0.85, mx = Math.max(...all) * 1.1, rng = mx - mn || 1;
  const toY = v => H - 8 - ((v - mn) / rng) * (H - 16);
  const toX = (i, len) => 4 + (i / (len - 1)) * (W2 - 8);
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
    <svg width="100%" height={H} viewBox={`0 0 ${W2} ${H}`} preserveAspectRatio="none" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id="wg1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={W.blueDeep} stopOpacity="0.14" />
          <stop offset="100%" stopColor={W.blueDeep} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="wg2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={W.green} stopOpacity="0.1" />
          <stop offset="100%" stopColor={W.green} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map(t => {
        const y = toY(mn + t * rng).toFixed(1);
        return <line key={t} x1="0" x2={W2} y1={y} y2={y} stroke={W.border} strokeWidth="1" />;
      })}
      {data2.length > 1 && <path d={mkArea(data2)} fill="url(#wg2)" />}
      <path d={mkArea(data1)} fill="url(#wg1)" />
      {data2.length > 1 && <path d={mkPath(data2)} stroke={W.green} strokeWidth="2" fill="none" strokeLinecap="round" />}
      <path d={mkPath(data1)} stroke="#2563EB" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {data1.map((v, i) => (
        <circle key={i} cx={toX(i, data1.length)} cy={toY(v)} r="3" fill="#2563EB" stroke="#fff" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

// ─── W Calendar ───────────────────────────────────────────────────────────────
function WCalendar({ deals = [] }) {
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

// ─── Top Navbar ───────────────────────────────────────────────────────────────

function TopNavbar({ activeSection, onSection, isSuperAdmin, currentUser, pendingCount, onRefresh, isLoading }) {
  const initials = currentUser?.name
    ? currentUser.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : (currentUser?.email?.[0]?.toUpperCase() ?? 'A');

  return (
    <div className="flex items-center gap-0 shrink-0 border-b" style={{ background: '#FFFFFF', borderColor: '#E5E5E5', height: 48 }}>
      {/* Logo + brand */}
      <div className="flex items-center gap-2.5 px-4 shrink-0 border-r" style={{ borderColor: '#E5E5E5', height: '100%' }}>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: 'linear-gradient(135deg,#3B82F6,#2563EB)' }}>
          <span className="text-[#FFFFFF] font-black text-[10px]">SE</span>
        </div>
        <span className="text-[13px] font-black hidden lg:block whitespace-nowrap" style={{ color: W.text, letterSpacing: '0.02em' }}>{BRAND}</span>
      </div>

      {/* Back to admin */}
      <a href="/admin"
        className="flex items-center gap-1.5 px-3 h-full text-[11px] font-medium transition-all border-r shrink-0 hover:bg-[#F5F5F5]"
        style={{ color: '#8A8A8A', borderColor: '#E5E5E5' }}>
        <ArrowLeft size={13} /> <span className="hidden sm:inline">Admin</span>
      </a>

      {/* Section tabs — scrollable on smaller screens */}
      <nav className="flex items-center flex-1 h-full overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {SECTION_ORDER.map(key => {
          const cfg = SECTION_CONFIG[key];
          if (cfg.superAdminOnly && !isSuperAdmin) return null;
          const Icon = cfg.icon;
          const isActive = activeSection === key;
          return (
            <button key={key} type="button"
              onClick={() => onSection(key)}
              className="flex items-center gap-1.5 px-3 h-full text-[12px] whitespace-nowrap transition-all shrink-0 border-b-2"
              style={{
                color: isActive ? W.blueText : '#64748B',
                borderBottomColor: isActive ? W.blue : 'transparent',
                background: isActive ? W.blueLt : 'transparent',
                fontWeight: isActive ? 700 : 500,
              }}>
              <Icon size={14} style={{ color: isActive ? W.blue : '#94A3B8' }} />{cfg.label}
            </button>
          );
        })}
      </nav>

      {/* Right actions */}
      <div className="flex items-center gap-1 px-3 shrink-0 border-l" style={{ borderColor: '#E5E5E5' }}>
        {pendingCount > 0 && (
          <button type="button" onClick={() => onSection('prospects')} title={`${pendingCount} prospect(s) en attente`}
            className="relative p-1.5 rounded-lg transition-colors hover:bg-[#F5F5F5]">
            <Bell size={16} style={{ color: '#8A8A8A' }} />
            <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full text-[8px] font-black flex items-center justify-center"
              style={{ background: '#C93030', color: '#fff' }}>{pendingCount > 9 ? '9+' : pendingCount}</span>
          </button>
        )}
        <button type="button" onClick={onRefresh} title="Rafraîchir"
          className="p-1.5 rounded-lg transition-colors hover:bg-[#F5F5F5]">
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} style={{ color: '#8A8A8A' }} />
        </button>
        <div className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold ml-1 shrink-0"
          style={{ background: 'linear-gradient(135deg,#3B82F6,#2563EB)', color: '#fff' }}>
          {initials}
        </div>
      </div>
    </div>
  );
}

// ─── Left Sidebar (dynamic per section) ───────────────────────────────────────

function LeftSidebar({ section, subView, onSubView, activeClientId, clientName, clientCode, onBackFromClient, isSuperAdmin, currentUser }) {
  const cfg = SECTION_CONFIG[section];
  if (!cfg) return null;

  const initials = currentUser?.name
    ? currentUser.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : (currentUser?.email?.[0]?.toUpperCase() ?? 'A');

  // Client sub-tabs when a client is open
  const clientTabs = [
    { id: 'reservations', label: 'Réservations',  icon: ListChecks },
    { id: 'devis',        label: 'Devis',          icon: FileText },
    { id: 'documents',    label: 'Documents',      icon: Paperclip },
    { id: 'interactions', label: 'Interactions',   icon: MessageSquare },
    { id: 'infos',        label: 'Informations',   icon: Users },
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
          const Icon = item.icon;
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

// ─── Action label helpers ─────────────────────────────────────────────────────
const ACTION_CFG = {
  'contact.create':      { label: 'a ajouté un contact',      color: '#059669', bg: '#ECFDF5' },
  'contact.update':      { label: 'a modifié un contact',     color: '#2563EB', bg: '#EFF6FF' },
  'contact.delete':      { label: 'a supprimé un contact',    color: '#DC2626', bg: '#FEF2F2' },
  'deal.create':         { label: 'a créé une affaire',        color: '#059669', bg: '#ECFDF5' },
  'deal.update':         { label: 'a modifié une affaire',    color: '#2563EB', bg: '#EFF6FF' },
  'deal.delete':         { label: 'a supprimé une affaire',   color: '#DC2626', bg: '#FEF2F2' },
  'interaction.create':  { label: 'a ajouté une interaction', color: '#7C3AED', bg: '#F5F3FF' },
};

// ─── Admin Activity Feed View ─────────────────────────────────────────────────
function AdminActivityView() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminFilter, setAdminFilter] = useState('');
  const [admins, setAdmins] = useState([]);

  const fetch_ = useCallback(async (adminId = '') => {
    setLoading(true);
    try {
      const url = `/api/crm/admin-activity?limit=200${adminId ? `&admin_id=${adminId}` : ''}`;
      const d = await fetch(url).then(r => r.json());
      setActivities(d.activities || []);
    } catch { setActivities([]); } finally { setLoading(false); }
  }, []);

  const fetchAdmins = useCallback(async () => {
    try {
      const d = await fetch('/api/crm/admins').then(r => r.json());
      setAdmins(d.admins || []);
    } catch { setAdmins([]); }
  }, []);

  useEffect(() => { fetch_(); fetchAdmins(); }, [fetch_, fetchAdmins]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const id = setInterval(() => fetch_(adminFilter), 30000);
    return () => clearInterval(id);
  }, [fetch_, adminFilter]);

  const handleFilterChange = (id) => {
    setAdminFilter(id);
    fetch_(id);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden p-6 gap-4">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-[17px] font-bold" style={{ color: W.text }}>Activité de l&apos;équipe</h2>
          <p className="text-[12px] mt-0.5" style={{ color: W.muted }}>Toutes les actions des admins en temps réel</p>
        </div>
        <div className="flex items-center gap-2">
          {admins.length > 0 && (
            <select value={adminFilter} onChange={e => handleFilterChange(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border outline-none"
              style={{ borderColor: W.border, color: W.textSoft, background: '#fff' }}>
              <option value="">Tous les admins</option>
              {admins.map(a => (
                <option key={a.id} value={a.id}>{a.name || a.email}</option>
              ))}
            </select>
          )}
          <button type="button" onClick={() => fetch_(adminFilter)}
            className="p-2 rounded-xl hover:bg-[#F5F5F5] transition-colors" style={{ color: W.muted }}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto space-y-2" style={{ scrollbarWidth: 'none' }}>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin" style={{ color: W.muted }} /></div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <Activity size={32} style={{ color: W.mutedLt }} />
            <p className="text-sm font-semibold" style={{ color: W.muted }}>Aucune activité enregistrée</p>
            <p className="text-xs text-center" style={{ color: W.mutedLt }}>Les actions des admins apparaîtront ici</p>
          </div>
        ) : activities.map(act => {
          const cfg = ACTION_CFG[act.action] || { label: act.action, color: W.muted, bg: W.bg };
          const adminInit = act.admin_name
            ? act.admin_name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
            : (act.admin_email?.[0]?.toUpperCase() ?? 'A');
          return (
            <div key={act.id} className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FFFFFF] border"
              style={{ borderColor: W.border, boxShadow: W.shadow }}>
              {/* Avatar */}
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0"
                style={{ background: 'linear-gradient(135deg,#3B82F6,#2563EB)', color: '#fff' }}>
                {adminInit}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[13px] font-semibold" style={{ color: W.text }}>
                    {act.admin_name || act.admin_email || 'Admin'}
                  </span>
                  <span className="text-[12px]" style={{ color: W.textSoft }}>{cfg.label}</span>
                  {act.entity_name && (
                    <span className="text-[12px] font-semibold px-1.5 py-0.5 rounded-md"
                      style={{ background: cfg.bg, color: cfg.color }}>
                      {act.entity_name}
                    </span>
                  )}
                </div>
                {act.details && (() => {
                  try {
                    const d = typeof act.details === 'string' ? JSON.parse(act.details) : act.details;
                    if (d.preview) return <p className="text-[11px] mt-0.5 truncate" style={{ color: W.muted }}>&ldquo;{d.preview}&rdquo;</p>;
                  } catch { return null; }
                })()}
                <p className="text-[11px] mt-1" style={{ color: W.mutedLt }}>{timeAgo(act.created_at)}</p>
              </div>
              {/* Action badge */}
              <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ background: cfg.bg, color: cfg.color }}>
                {act.entity_type}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Admin Management View ────────────────────────────────────────────────────
function AdminManagementView({ currentUserId, subView = 'users' }) {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | admin-object
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [confirmDel, setConfirmDel] = useState(null);
  const [revoking, setRevoking] = useState(false);
  const [revokeConfirm, setRevokeConfirm] = useState(false);

  const [form, setForm] = useState({ email: '', name: '', password: '', admin_role: 'admin' });

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const d = await fetch('/api/crm/admins').then(r => r.json());
      setAdmins(d.admins || []);
    } catch { setAdmins([]); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAdmins(); }, [fetchAdmins]);

  const openCreate = () => {
    setForm({ email: '', name: '', password: '', admin_role: 'admin' });
    setErr('');
    setModal('create');
  };

  const openEdit = (admin) => {
    // NULL means legacy super_admin (bootstrapped before roles existed) — keep as super_admin, never downgrade
    const role = admin.admin_role ?? 'super_admin';
    setForm({ email: admin.email, name: admin.name || '', password: '', admin_role: role });
    setErr('');
    setModal(admin);
  };

  const handleSave = async () => {
    setErr('');
    if (!form.email?.trim()) { setErr('Email requis'); return; }
    if (modal === 'create' && !form.password) { setErr('Mot de passe requis'); return; }
    setSaving(true);
    try {
      if (modal === 'create') {
        const r = await fetch('/api/crm/admins', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        const j = await r.json();
        if (!r.ok) { setErr(j.error || 'Erreur'); return; }
        setAdmins(p => [...p, j.admin]);
      } else {
        const payload = { email: form.email, name: form.name, admin_role: form.admin_role };
        if (form.password) payload.password = form.password;
        const r = await fetch(`/api/crm/admins/${modal.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const j = await r.json();
        if (!r.ok) { setErr(j.error || 'Erreur'); return; }
        setAdmins(p => p.map(a => a.id === modal.id ? j.admin : a));
      }
      setModal(null);
    } catch { setErr('Erreur réseau'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (admin) => {
    try {
      const r = await fetch(`/api/crm/admins/${admin.id}`, { method: 'DELETE' });
      if (!r.ok) { const j = await r.json(); alert(j.error || 'Erreur'); return; }
      setAdmins(p => p.filter(a => a.id !== admin.id));
    } catch { alert('Erreur réseau'); }
    finally { setConfirmDel(null); }
  };

  const handleRevokeSessions = async () => {
    setRevoking(true);
    try {
      await fetch('/api/crm/revoke-sessions', { method: 'POST' });
    } catch { /* silent */ }
    finally { setRevoking(false); setRevokeConfirm(false); }
  };

  const ROLE_CFG = {
    super_admin:    { label: 'Super Admin',    color: '#92400E', bg: '#FEFCE8', icon: ShieldCheck },
    admin:          { label: 'Admin CRM',      color: W.blue,    bg: W.blueLt,  icon: Shield },
    dashboard_only: { label: 'Admin Dashboard',color: W.purple,  bg: W.purpleLt,icon: LayoutDashboard },
  };

  return (
    <div className="h-full flex flex-col overflow-hidden p-6 gap-4">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-[17px] font-bold" style={{ color: W.text }}>
            {subView === 'sessions' ? 'Gestion des sessions' : 'Gestion des admins'}
          </h2>
          <p className="text-[12px] mt-0.5" style={{ color: W.muted }}>
            {subView === 'sessions' ? 'Invalider les sessions actives de tous les admins' : 'Ajoutez, modifiez ou supprimez les comptes admin'}
          </p>
        </div>
        {subView === 'users' && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all hover:opacity-90"
              style={{ background: W.dark, color: '#fff' }}>
              <UserPlus size={15} /> Nouvel admin
            </button>
          </div>
        )}
      </div>

      {/* Sessions management view */}
      {subView === 'sessions' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <div className="bg-[#FFFFFF] rounded-2xl p-8 w-full max-w-md text-center" style={{ border: `1px solid ${W.border}`, boxShadow: W.shadow }}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: '#FEF2F2' }}>
              <Lock size={28} style={{ color: W.red }} />
            </div>
            <h3 className="text-base font-bold mb-2" style={{ color: W.text }}>Révoquer toutes les sessions</h3>
            <p className="text-sm mb-6" style={{ color: W.muted }}>
              Tous les administrateurs actuellement connectés seront déconnectés immédiatement. Chacun devra se reconnecter.
            </p>
            <button type="button" onClick={() => setRevokeConfirm(true)}
              className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl text-sm font-bold transition-all hover:opacity-90"
              style={{ background: W.red, color: '#fff' }}>
              <Lock size={15} /> Déconnecter tous les admins
            </button>
            <p className="text-[11px] mt-4" style={{ color: W.mutedLt }}>
              Cette action ne supprime aucun compte. Les admins pourront se reconnecter normalement.
            </p>
          </div>
        </div>
      )}

      {/* Admin list */}
      {subView === 'users' && <div className="flex-1 overflow-y-auto space-y-3" style={{ scrollbarWidth: 'none' }}>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin" style={{ color: W.muted }} /></div>
        ) : (admins || []).filter(Boolean).map(admin => {
          const roleCfg = ROLE_CFG[admin.admin_role] || ROLE_CFG.admin;
          const RoleIcon = roleCfg.icon;
          const adInit = admin.name
            ? admin.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
            : admin.email[0].toUpperCase();
          const isSelf = String(admin.id) === String(currentUserId);
          return (
            <div key={admin.id} className="flex items-center gap-4 p-4 rounded-xl bg-[#FFFFFF] border"
              style={{ borderColor: W.border, boxShadow: W.shadow }}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                style={{ background: 'linear-gradient(135deg,#3B82F6,#2563EB)', color: '#fff' }}>
                {adInit}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[14px] font-semibold truncate" style={{ color: W.text }}>
                    {admin.name || 'Sans nom'}
                  </p>
                  {isSelf && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md" style={{ background: '#EFF6FF', color: W.blue }}>Vous</span>
                  )}
                </div>
                <p className="text-[12px] truncate" style={{ color: W.muted }}>{admin.email}</p>
              </div>
              <span className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0"
                style={{ background: roleCfg.bg, color: roleCfg.color }}>
                <RoleIcon size={11} /> {roleCfg.label}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={() => openEdit(admin)}
                  className="p-2 rounded-lg hover:bg-[#F5F5F5] transition-colors" title="Modifier"
                  style={{ color: W.textSoft }}>
                  <Edit2 size={14} />
                </button>
                <button type="button" onClick={() => setConfirmDel(admin)}
                  disabled={isSelf}
                  className="p-2 rounded-lg hover:bg-[#FEF2F2] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  title={isSelf ? 'Impossible de supprimer votre propre compte' : 'Supprimer'}
                  style={{ color: W.red }}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>}

      {/* Create / Edit modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setModal(null)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
            style={{ border: `1px solid ${W.border}` }}>
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: W.border }}>
              <div className="flex items-center gap-2">
                <Shield size={16} style={{ color: W.blue }} />
                <h3 className="text-sm font-bold" style={{ color: W.text }}>
                  {modal === 'create' ? 'Nouvel admin' : "Modifier l'admin"}
                </h3>
              </div>
              <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded-lg hover:bg-[#F5F5F5]">
                <X size={16} style={{ color: W.muted }} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-[12px] font-semibold mb-1.5" style={{ color: W.textSoft }}>Nom complet</label>
                <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="Ex: Sophie Martin"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors focus:border-[#60A5FA]"
                  style={{ borderColor: W.border, color: W.text }} />
              </div>
              {/* Email */}
              <div>
                <label className="block text-[12px] font-semibold mb-1.5" style={{ color: W.textSoft }}>Adresse email <span style={{ color: W.red }}>*</span></label>
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="admin@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors focus:border-[#60A5FA]"
                  style={{ borderColor: W.border, color: W.text }} />
              </div>
              {/* Password */}
              <div>
                <label className="block text-[12px] font-semibold mb-1.5" style={{ color: W.textSoft }}>
                  Mot de passe {modal !== 'create' && <span style={{ color: W.mutedLt }}>(laisser vide pour ne pas changer)</span>}
                  {modal === 'create' && <span style={{ color: W.red }}>*</span>}
                </label>
                <div className="relative">
                  <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: W.mutedLt }} />
                  <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                    placeholder={modal === 'create' ? 'Min. 6 caractères' : '••••••••'}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors focus:border-[#60A5FA]"
                    style={{ borderColor: W.border, color: W.text }} />
                </div>
              </div>
              {/* Role */}
              <div>
                <label className="block text-[12px] font-semibold mb-1.5" style={{ color: W.textSoft }}>Rôle</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'admin',          label: 'Admin CRM',      desc: 'CRM uniquement' },
                    { value: 'dashboard_only', label: 'Admin Tableau',  desc: 'Dashboard uniquement' },
                    { value: 'super_admin',    label: 'Super Admin',    desc: 'Accès total' },
                  ].map(opt => (
                    <button key={opt.value} type="button"
                      onClick={() => setForm(p => ({ ...p, admin_role: opt.value }))}
                      className="px-2 py-2.5 rounded-xl border-2 text-left transition-all"
                      style={form.admin_role === opt.value
                        ? { borderColor: W.dark, background: '#FAFAFA' }
                        : { borderColor: W.border }}>
                      <p className="text-[11px] font-bold" style={{ color: W.text }}>{opt.label}</p>
                      <p className="text-[10px] leading-tight mt-0.5" style={{ color: W.muted }}>{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {err && <p className="text-[12px] font-medium px-3 py-2 rounded-lg" style={{ background: '#FEF2F2', color: W.red }}>{err}</p>}
            </div>

            <div className="flex items-center gap-2 px-6 py-4 border-t" style={{ borderColor: W.border }}>
              <button type="button" onClick={() => setModal(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors hover:bg-[#FAFAFA]"
                style={{ borderColor: W.border, color: W.textSoft }}>
                Annuler
              </button>
              <button type="button" onClick={handleSave} disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-50"
                style={{ background: W.dark, color: '#fff' }}>
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {modal === 'create' ? 'Créer' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke all sessions confirmation */}
      {revokeConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setRevokeConfirm(false)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center"
            style={{ border: `1px solid ${W.border}` }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: '#FEF2F2' }}>
              <Lock size={22} style={{ color: W.red }} />
            </div>
            <h3 className="text-sm font-bold mb-1" style={{ color: W.text }}>Déconnecter tous les admins ?</h3>
            <p className="text-[12px] mb-4" style={{ color: W.muted }}>
              Toutes les sessions actives seront invalidées dans les 30 secondes. Chaque admin devra se reconnecter.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setRevokeConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border text-sm font-medium"
                style={{ borderColor: W.border, color: W.textSoft }}>
                Annuler
              </button>
              <button type="button" onClick={handleRevokeSessions} disabled={revoking}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
                style={{ background: W.red, color: '#fff' }}>
                {revoking ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {confirmDel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setConfirmDel(null)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center"
            style={{ border: `1px solid ${W.border}` }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: '#FEF2F2' }}>
              <Trash2 size={22} style={{ color: W.red }} />
            </div>
            <h3 className="text-sm font-bold mb-1" style={{ color: W.text }}>Supprimer cet admin ?</h3>
            <p className="text-[12px] mb-4" style={{ color: W.muted }}>
              <strong>{confirmDel.name || confirmDel.email}</strong> perdra tout accès au CRM.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmDel(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border text-sm font-medium"
                style={{ borderColor: W.border, color: W.textSoft }}>
                Annuler
              </button>
              <button type="button" onClick={() => handleDelete(confirmDel)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold"
                style={{ background: W.red, color: '#fff' }}>
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ClientDashboard ─────────────────────────────────────────────────────────

function ClientDashboard({ contactId, subView, onSubView, onUpdateContact }) {
  const [contact, setContact]           = useState(null);
  const [bookings, setBookings]         = useState([]);
  const [documents, setDocuments]       = useState([]);
  const [interactions, setInteractions] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [syncing, setSyncing]           = useState(false);
  const [syncMsg, setSyncMsg]           = useState('');
  const [editing, setEditing]           = useState(false);
  const [editForm, setEditForm]         = useState({});
  const [saving, setSaving]             = useState(false);

  // ── interaction state ──
  const [interType, setInterType] = useState('note');
  const [interContent, setInterContent] = useState('');
  const [interSaving, setInterSaving] = useState(false);

  // ── document state ──
  const [docName, setDocName]       = useState('');
  const [docFile, setDocFile]       = useState(null);
  const [docUploading, setDocUploading] = useState(false);
  const [docErr, setDocErr]         = useState('');

  // ── devis state ──
  const [devisYear, setDevisYear]       = useState(new Date().getFullYear());
  const [devisGroups, setDevisGroups]   = useState([]);
  const [devisSelected, setDevisSelected] = useState(new Set());
  const [devisExporting, setDevisExporting] = useState(false);

  const load = useCallback(async () => {
    if (!contactId) return;
    setLoading(true);
    try {
      const [cRes, dRes] = await Promise.all([
        fetch(`/api/crm/contacts/${contactId}`),
        fetch(`/api/crm/contacts/${contactId}/documents`),
      ]);
      const cData = await cRes.json();
      const dData = await dRes.json();
      setContact(cData.contact || null);
      setBookings(cData.bookings || []);
      setInteractions(cData.interactions || []);
      setDocuments(dData.documents || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [contactId]);

  useEffect(() => { load(); }, [load]);

  // Build devis groups when bookings change
  useEffect(() => {
    const grpMap = new Map();
    const filtered = bookings.filter(b => {
      const y = b.created_at ? new Date(b.created_at).getFullYear() : null;
      return !devisYear || y === devisYear;
    });
    filtered.forEach(b => {
      const match = String(b.notes || '').match(/\[Panier-(\d+)\]/);
      const key = match ? match[0] : `single-${b.id}`;
      if (!grpMap.has(key)) grpMap.set(key, { key, cartRef: match?.[0] || null, items: [] });
      grpMap.get(key).items.push(b);
    });
    const groups = Array.from(grpMap.values());
    setDevisGroups(groups);
    setDevisSelected(new Set(groups.map(g => g.key)));
  }, [bookings, devisYear]);

  const handleSync = async () => {
    setSyncing(true); setSyncMsg('');
    try {
      const r = await fetch(`/api/crm/contacts/${contactId}`);
      const data = await r.json();
      setContact(data.contact || null);
      setBookings(data.bookings || []);
      setSyncMsg(`Synchronisé — ${(data.bookings || []).length} réservation(s) trouvée(s)`);
      setTimeout(() => setSyncMsg(''), 4000);
    } catch { setSyncMsg('Erreur de synchronisation'); }
    finally { setSyncing(false); }
  };

  const handleSaveInfo = async () => {
    setSaving(true);
    try {
      await onUpdateContact(contactId, editForm);
      setEditing(false);
      await load();
    } catch { /* silent */ }
    finally { setSaving(false); }
  };

  const submitInteraction = async (e) => {
    e?.preventDefault();
    if (!interContent.trim()) return;
    setInterSaving(true);
    try {
      const r = await fetch(`/api/crm/contacts/${contactId}/interactions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: interType, content: interContent.trim() }),
      });
      const d = await r.json();
      if (d.interaction) setInteractions(p => [d.interaction, ...p]);
      setInterContent('');
    } catch { /* silent */ }
    finally { setInterSaving(false); }
  };

  const handleDocUpload = async () => {
    if (!docName.trim() || !docFile) { setDocErr('Nom et fichier requis.'); return; }
    setDocUploading(true); setDocErr('');
    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const fileData = ev.target?.result;
        const r = await fetch(`/api/crm/contacts/${contactId}/documents`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: docName, file_name: docFile.name, file_type: docFile.type, file_size: docFile.size, file_data: fileData }),
        });
        const d = await r.json();
        if (d.document) { setDocuments(p => [d.document, ...p]); setDocName(''); setDocFile(null); }
        else setDocErr(d.error || 'Erreur upload');
        setDocUploading(false);
      };
      reader.readAsDataURL(docFile);
    } catch (e) { setDocErr(String(e)); setDocUploading(false); }
  };

  const handleDocDelete = async (docId) => {
    try {
      await fetch(`/api/crm/contacts/${contactId}/documents?doc_id=${docId}`, { method: 'DELETE' });
      setDocuments(p => p.filter(d => d.id !== docId));
    } catch { /* silent */ }
  };

  const handleDocDownload = async (doc) => {
    try {
      const r = await fetch(`/api/crm/contacts/${contactId}/documents`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc_id: doc.id }),
      });
      const d = await r.json();
      if (d.document?.file_data) {
        const a = document.createElement('a');
        a.href = d.document.file_data;
        a.download = d.document.file_name || d.document.name;
        a.click();
      }
    } catch { /* silent */ }
  };

  const handleDevisExport = async () => {
    const selected = devisGroups.filter(g => devisSelected.has(g.key));
    if (!selected.length) return;
    setDevisExporting(true);
    try { await exportClientDevisPDF(contact, selected, null); }
    catch (e) { console.error(e); }
    finally { setDevisExporting(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <Loader2 size={24} className="animate-spin" style={{ color: W.muted }} />
    </div>
  );
  if (!contact) return (
    <div className="flex items-center justify-center h-full">
      <p className="text-sm" style={{ color: W.muted }}>Client introuvable.</p>
    </div>
  );

  const src = SOURCE[contact.source] || SOURCE.manual;
  const st  = STATUS_CFG[contact.status] || STATUS_CFG.active;

  return (
    <div className="h-full overflow-y-auto" style={{ background: W.bg, scrollbarWidth: 'thin' }}>
      {/* ── Client header card ── */}
      <div className="p-5 pb-0">
        <WCard className="p-4 mb-4">
          <div className="flex items-start gap-4">
            <Avatar name={contact.full_name} isVip={contact.is_vip} size="lg" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="text-lg font-bold" style={{ color: W.text }}>{contact.full_name || '—'}</h2>
                {contact.client_code && (
                  <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full tracking-widest"
                    style={{ background: T.deepBlack, color: '#fff' }}>
                    {contact.client_code}
                  </span>
                )}
                {contact.is_vip && <Badge label="VIP" color="#92400E" bg="#FEFCE8" />}
                <Badge label={st.label} color={st.color} bg={st.bg} />
              </div>
              <div className="flex flex-wrap gap-4 text-[12px]" style={{ color: W.muted }}>
                {contact.email && <a href={`mailto:${contact.email}`} className="flex items-center gap-1 hover:underline"><Mail size={12} />{contact.email}</a>}
                {contact.phone && <a href={`tel:${contact.phone}`} className="flex items-center gap-1 hover:underline"><Phone size={12} />{contact.phone}</a>}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {syncMsg && <span className="text-[11px] px-2 py-1 rounded-lg" style={{ background: '#ECFDF5', color: '#059669' }}>{syncMsg}</span>}
              <button type="button" onClick={handleSync} disabled={syncing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors hover:bg-[#FAFAFA] disabled:opacity-60"
                style={{ borderColor: W.border, color: W.textSoft }}>
                <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
                {syncing ? 'Sync…' : 'Synchroniser'}
              </button>
              <button type="button" onClick={() => { setEditing(true); setEditForm({ full_name: contact.full_name, email: contact.email, phone: contact.phone, notes: contact.notes, status: contact.status }); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors hover:bg-[#FAFAFA]"
                style={{ borderColor: W.border, color: W.textSoft }}>
                <Edit2 size={12} /> Modifier
              </button>
            </div>
          </div>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t" style={{ borderColor: W.border }}>
            {[
              { label: 'Réservations', value: bookings.length, color: W.blue, bg: W.blueLt },
              { label: 'Documents',    value: documents.length, color: W.purple, bg: W.purpleLt },
              { label: 'Interactions', value: interactions.length, color: W.green, bg: W.greenLt },
            ].map(s => (
              <div key={s.label} className="text-center p-3 rounded-xl" style={{ background: s.bg }}>
                <p className="text-xl font-bold" style={{ color: s.color }}>{s.value}</p>
                <p className="text-[11px] font-medium" style={{ color: W.textSoft }}>{s.label}</p>
              </div>
            ))}
          </div>
        </WCard>
      </div>

      {/* ── Tab content ── */}
      <div className="px-5 pb-5">

        {/* RÉSERVATIONS */}
        {subView === 'reservations' && (
          <WCard>
            <WCardHeader title={`Réservations (${bookings.length})`} />
            {bookings.length === 0 ? (
              <div className="p-8 text-center text-sm" style={{ color: W.muted }}>
                Aucune réservation trouvée pour cet email/téléphone.
                <br />
                <button type="button" onClick={handleSync} className="mt-2 text-[#3B82F6] underline text-xs">Synchroniser</button>
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: W.border }}>
                {bookings.map(b => (
                  <div key={b.id} className="px-4 py-3 flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold truncate" style={{ color: W.text }}>
                        {b.activity_title || b.activity_title_en || `Réservation #${b.id}`}
                      </p>
                      <div className="flex flex-wrap gap-3 mt-1 text-[11px]" style={{ color: W.muted }}>
                        {b.wanted_date && <span><Calendar size={10} className="inline mr-1" />{new Date(b.wanted_date).toLocaleDateString('fr-FR')}</span>}
                        {b.guests && <span><Users size={10} className="inline mr-1" />{b.guests} invité(s)</span>}
                        {b.region && <span>{b.region}</span>}
                        {b.is_vip ? <Badge label="VIP" color="#92400E" bg="#FEFCE8" /> : null}
                      </div>
                      {String(b.notes || '').match(/\[Panier-(\d+)\]/) && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded mt-1 inline-block" style={{ background: W.blueLt, color: W.blue }}>
                          Panier #{String(b.notes).match(/\[Panier-(\d+)\]/)[1]}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] shrink-0" style={{ color: W.mutedLt }}>
                      {b.created_at ? new Date(b.created_at).toLocaleDateString('fr-FR') : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </WCard>
        )}

        {/* DEVIS */}
        {subView === 'devis' && (
          <WCard>
            <WCardHeader title="Générer un Devis" />
            <div className="p-4 space-y-4">
              {/* Year filter + export btn */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <label className="text-[11px] font-bold" style={{ color: W.muted }}>Année</label>
                  <select value={devisYear} onChange={e => setDevisYear(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold outline-none bg-[#FFFFFF]"
                    style={{ border: `1.5px solid ${W.border}`, color: W.text }}>
                    {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
                <button type="button"
                  onClick={() => setDevisSelected(new Set(devisGroups.map(g => g.key)))}
                  className="text-[11px] px-2.5 py-1.5 rounded-lg" style={{ background: W.blueLt, color: W.blue }}>
                  Tout sélectionner
                </button>
                <button type="button"
                  onClick={() => setDevisSelected(new Set())}
                  className="text-[11px] px-2.5 py-1.5 rounded-lg" style={{ background: W.redLt, color: W.red }}>
                  Tout désélectionner
                </button>
                <button type="button" onClick={handleDevisExport} disabled={devisExporting || devisSelected.size === 0}
                  className="ml-auto flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black disabled:opacity-50 transition-all"
                  style={{ background: T.deepBlack, color: '#fff' }}>
                  {devisExporting ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                  Télécharger PDF ({devisSelected.size})
                </button>
              </div>

              {devisGroups.length === 0 ? (
                <p className="text-sm text-center py-6" style={{ color: W.muted }}>Aucune réservation pour {devisYear}.</p>
              ) : (
                <div className="space-y-3">
                  {devisGroups.map((grp, i) => {
                    const checked = devisSelected.has(grp.key);
                    const date = grp.items[0]?.created_at ? new Date(grp.items[0].created_at).toLocaleDateString('fr-FR') : '—';
                    return (
                      <div key={grp.key} className="rounded-xl border p-3"
                        style={{ borderColor: checked ? W.blue : W.border, background: checked ? W.blueLt + '40' : '#fff' }}>
                        <div className="flex items-center gap-3 mb-2">
                          <input type="checkbox" checked={checked}
                            onChange={e => {
                              const s = new Set(devisSelected);
                              e.target.checked ? s.add(grp.key) : s.delete(grp.key);
                              setDevisSelected(s);
                            }} className="w-4 h-4 rounded cursor-pointer" />
                          <p className="text-[12px] font-bold" style={{ color: W.text }}>
                            Demande #{i + 1} — {date}
                          </p>
                          <span className="text-[10px] px-1.5 py-0.5 rounded ml-auto" style={{ background: W.border, color: W.muted }}>
                            {grp.items.length} activité(s)
                          </span>
                        </div>
                        <div className="space-y-1 ml-7">
                          {grp.items.map(b => (
                            <p key={b.id} className="text-[11px]" style={{ color: W.textSoft }}>
                              • {b.activity_title || `Activité #${b.activity_id}`}
                              {b.guests ? ` — ${b.guests} invité(s)` : ''}
                            </p>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </WCard>
        )}

        {/* DOCUMENTS */}
        {subView === 'documents' && (
          <WCard>
            <WCardHeader title={`Documents (${documents.length})`} />
            <div className="p-4 space-y-4">
              {/* Upload form */}
              <div className="rounded-xl border p-3 space-y-3" style={{ borderColor: W.border, background: W.bg }}>
                <p className="text-[11px] font-black uppercase tracking-wider" style={{ color: W.muted }}>Ajouter un document</p>
                {docErr && <p className="text-xs text-[#DC2626]">{docErr}</p>}
                <div className="flex gap-2">
                  <input value={docName} onChange={e => setDocName(e.target.value)}
                    placeholder="Nom du document (ex: Carte d'identité)"
                    className="flex-1 px-3 py-2 rounded-xl text-xs font-medium outline-none"
                    style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
                  <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer border transition-colors hover:bg-[#FAFAFA]"
                    style={{ borderColor: W.border, color: W.textSoft }}>
                    <Upload size={12} />
                    {docFile ? docFile.name.slice(0, 20) + (docFile.name.length > 20 ? '…' : '') : 'Choisir…'}
                    <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                      onChange={e => setDocFile(e.target.files[0] || null)} />
                  </label>
                  <button type="button" onClick={handleDocUpload} disabled={docUploading || !docName.trim() || !docFile}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black disabled:opacity-50"
                    style={{ background: T.deepBlack, color: '#fff' }}>
                    {docUploading ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
                    Ajouter
                  </button>
                </div>
              </div>

              {/* Documents list */}
              {documents.length === 0 ? (
                <p className="text-sm text-center py-4" style={{ color: W.muted }}>Aucun document pour ce client.</p>
              ) : (
                <div className="space-y-2">
                  {documents.map(doc => (
                    <div key={doc.id} className="flex items-center gap-3 p-3 rounded-xl border" style={{ borderColor: W.border }}>
                      <Paperclip size={14} style={{ color: W.muted }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold truncate" style={{ color: W.text }}>{doc.name}</p>
                        <p className="text-[10px]" style={{ color: W.muted }}>
                          {doc.file_name} · {doc.uploaded_by} · {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                      <button type="button" onClick={() => handleDocDownload(doc)}
                        className="p-1.5 rounded-lg hover:bg-[#F5F5F5]" title="Télécharger">
                        <Download size={13} style={{ color: W.blue }} />
                      </button>
                      <button type="button" onClick={() => handleDocDelete(doc.id)}
                        className="p-1.5 rounded-lg hover:bg-[#FEF2F2]" title="Supprimer">
                        <Trash2 size={13} style={{ color: W.red }} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WCard>
        )}

        {/* INTERACTIONS */}
        {subView === 'interactions' && (
          <WCard>
            <WCardHeader title="Interactions" />
            <div className="p-4 space-y-4">
              {/* Log form */}
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  {['note','call','email','meeting'].map(t => {
                    const cfg = INTERACTION[t]; const Icon = cfg.icon;
                    return (
                      <button key={t} type="button" onClick={() => setInterType(t)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all"
                        style={interType === t ? { background: cfg.color, color: '#fff' } : { background: W.bg, color: W.muted }}>
                        <Icon size={10} />{cfg.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <textarea value={interContent} onChange={e => setInterContent(e.target.value)} rows={2}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitInteraction(e); } }}
                    placeholder="Note, résumé d'appel…"
                    className="flex-1 px-3 py-2 rounded-xl text-xs font-medium outline-none resize-none"
                    style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
                  <button type="button" onClick={submitInteraction} disabled={interSaving || !interContent.trim()}
                    className="px-3 rounded-xl text-xs font-black disabled:opacity-50"
                    style={{ background: T.deepBlack, color: '#fff' }}>
                    {interSaving ? <Loader2 size={13} className="animate-spin" /> : 'OK'}
                  </button>
                </div>
              </div>
              {/* Timeline */}
              {interactions.length === 0 ? (
                <p className="text-sm text-center py-4" style={{ color: W.muted }}>Aucune interaction enregistrée.</p>
              ) : (
                <div className="space-y-2">
                  {interactions.map(inter => {
                    const cfg = INTERACTION[inter.type] || INTERACTION.note; const Icon = cfg.icon;
                    return (
                      <div key={inter.id} className="flex gap-3 p-3 rounded-xl border" style={{ borderColor: W.border }}>
                        <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                          style={{ background: cfg.color + '18' }}>
                          <Icon size={12} style={{ color: cfg.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px]" style={{ color: W.text }}>{inter.content}</p>
                          <p className="text-[10px] mt-0.5" style={{ color: W.muted }}>{timeAgo(inter.created_at)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </WCard>
        )}

        {/* INFORMATIONS */}
        {subView === 'infos' && (
          <WCard>
            <WCardHeader title="Informations client" action={!editing ? () => { setEditing(true); setEditForm({ full_name: contact.full_name, email: contact.email, phone: contact.phone, notes: contact.notes, status: contact.status, region: contact.region, city: contact.city }); } : undefined} actionLabel="Modifier" actionIcon={Edit2} />
            <div className="p-4">
              {editing ? (
                <div className="space-y-3">
                  {[
                    { key: 'full_name', label: 'Nom complet', type: 'text' },
                    { key: 'email',     label: 'Email',       type: 'email' },
                    { key: 'phone',     label: 'Téléphone',   type: 'tel' },
                    { key: 'region',    label: 'Région',      type: 'text' },
                    { key: 'city',      label: 'Ville',       type: 'text' },
                  ].map(f => (
                    <div key={f.key}>
                      <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{f.label}</label>
                      <input type={f.type} value={editForm[f.key] || ''} onChange={e => setEditForm(p => ({ ...p, [f.key]: e.target.value }))}
                        className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none"
                        style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
                    </div>
                  ))}
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>Statut</label>
                    <select value={editForm.status || 'active'} onChange={e => setEditForm(p => ({ ...p, status: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none bg-[#FFFFFF]"
                      style={{ border: `1.5px solid ${W.border}`, color: W.text }}>
                      {Object.entries(STATUS_CFG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>Notes</label>
                    <textarea rows={3} value={editForm.notes || ''} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none resize-none"
                      style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button type="button" onClick={handleSaveInfo} disabled={saving}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-black disabled:opacity-60"
                      style={{ background: T.deepBlack, color: '#fff' }}>
                      {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} Sauvegarder
                    </button>
                    <button type="button" onClick={() => setEditing(false)}
                      className="px-4 py-2 rounded-xl text-sm font-bold" style={{ color: W.muted }}>Annuler</button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {[
                    ['ID Client', contact.client_code, true],
                    ['Nom complet', contact.full_name],
                    ['Email', contact.email],
                    ['Téléphone', contact.phone],
                    ['Statut', STATUS_CFG[contact.status]?.label || contact.status],
                    ['Source', SOURCE[contact.source]?.label || contact.source],
                    ['Région', contact.region],
                    ['Ville', contact.city],
                    ['Dernière activité', contact.activity_title],
                    ['Date souhaitée', contact.wanted_date ? new Date(contact.wanted_date).toLocaleDateString('fr-FR') : null],
                    ['Invités', contact.guests],
                    ['Notes', contact.notes],
                    ['Créé le', fmtDate(contact.created_at)],
                  ].filter(([, v]) => v).map(([label, value, code]) => (
                    <div key={label} className="flex items-start gap-2 py-1.5 border-b" style={{ borderColor: W.border }}>
                      <span className="text-[11px] font-semibold w-32 shrink-0" style={{ color: W.muted }}>{label}</span>
                      {code ? (
                        <span className="text-[11px] font-black px-2 py-0.5 rounded-full tracking-widest"
                          style={{ background: T.deepBlack, color: '#fff' }}>{value}</span>
                      ) : (
                        <span className="text-[13px] flex-1" style={{ color: W.text }}>{String(value)}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WCard>
        )}
      </div>
    </div>
  );
}

// ─── FournisseursView ─────────────────────────────────────────────────────────

function FournisseursView() {
  const [list, setList]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]     = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm]       = useState({});
  const [saving, setSaving]   = useState(false);
  const [search, setSearch]   = useState('');
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting, setDeleting]     = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/crm/fournisseurs');
      if (!r.ok) { setList(DEMO.fournisseurs); return; }
      const d = await r.json();
      const l = (d.fournisseurs || []);
      setList(l.length ? l : DEMO.fournisseurs);
    } catch { setList(DEMO.fournisseurs); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(f => `${f.name}${f.email}${f.phone}${f.city}${f.category}`.toLowerCase().includes(q));
  }, [list, search]);

  const blank = { name: '', contact_name: '', email: '', phone: '', city: '', category: '', address: '', notes: '', status: 'active' };

  const openAdd = () => { setEditing(null); setForm(blank); setModal(true); };
  const openEdit = (f) => { setEditing(f); setForm({ name: f.name, contact_name: f.contact_name || '', email: f.email || '', phone: f.phone || '', city: f.city || '', category: f.category || '', address: f.address || '', notes: f.notes || '', status: f.status || 'active' }); setModal(true); };

  const handleSave = async () => {
    if (!form.name?.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        const r = await fetch(`/api/crm/fournisseurs/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
        const d = await r.json();
        setList(p => p.map(x => x.id === editing.id ? d.fournisseur : x));
      } else {
        const r = await fetch('/api/crm/fournisseurs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
        const d = await r.json();
        if (d.fournisseur) setList(p => [d.fournisseur, ...p]);
      }
      setModal(false);
    } catch { /* silent */ } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    setDeleting(true);
    try { await fetch(`/api/crm/fournisseurs/${id}`, { method: 'DELETE' }); setList(p => p.filter(x => x.id !== id)); setConfirmDel(null); }
    catch { /* silent */ } finally { setDeleting(false); }
  };

  const CATS = ['Activités', 'Transport', 'Restauration', 'Hébergement', 'Événementiel', 'Logistique', 'Autre'];

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-5 py-3 bg-[#FFFFFF] border-b shrink-0" style={{ borderColor: W.border }}>
        <div className="relative flex-1 max-w-xs">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: W.muted }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un fournisseur…"
            className="w-full pl-8 pr-3 py-2 rounded-xl text-xs outline-none"
            style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
        </div>
        <button type="button" onClick={openAdd}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black ml-auto"
          style={{ background: T.deepBlack, color: '#fff' }}>
          <Plus size={13} /> Nouveau fournisseur
        </button>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto p-4">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 size={22} className="animate-spin" style={{ color: W.border }} /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <Package size={32} className="mx-auto mb-2" style={{ color: W.border }} />
            <p className="text-sm" style={{ color: W.muted }}>{search ? 'Aucun résultat' : 'Aucun fournisseur'}</p>
            {!search && <button type="button" onClick={openAdd} className="mt-3 text-xs text-[#3B82F6] underline">Ajouter le premier</button>}
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map(f => (
              <WCard key={f.id} className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold truncate" style={{ color: W.text }}>{f.name}</p>
                    {f.category && <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: W.blueLt, color: W.blue }}>{f.category}</span>}
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full shrink-0 font-bold"
                    style={{ background: f.status === 'active' ? W.greenLt : W.redLt, color: f.status === 'active' ? W.green : W.red }}>
                    {f.status === 'active' ? 'Actif' : 'Inactif'}
                  </span>
                </div>
                <div className="space-y-1 text-[11px]" style={{ color: W.muted }}>
                  {f.contact_name && <p><Users size={10} className="inline mr-1" />{f.contact_name}</p>}
                  {f.email && <p><Mail size={10} className="inline mr-1" />{f.email}</p>}
                  {f.phone && <p><Phone size={10} className="inline mr-1" />{f.phone}</p>}
                  {f.city && <p><Building2 size={10} className="inline mr-1" />{f.city}</p>}
                </div>
                <div className="flex gap-2 mt-3 pt-3 border-t" style={{ borderColor: W.border }}>
                  <button type="button" onClick={() => openEdit(f)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold"
                    style={{ background: W.blueLt, color: W.blue }}>
                    <Edit2 size={10} /> Modifier
                  </button>
                  <button type="button" onClick={() => setConfirmDel(f)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold"
                    style={{ background: W.redLt, color: W.red }}>
                    <Trash2 size={10} /> Supprimer
                  </button>
                </div>
              </WCard>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setModal(false)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden" style={{ border: `1px solid ${W.border}` }}>
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: W.border }}>
              <h3 className="text-sm font-bold" style={{ color: W.text }}>{editing ? 'Modifier le fournisseur' : 'Nouveau fournisseur'}</h3>
              <button type="button" onClick={() => setModal(false)} className="p-1 rounded-lg hover:bg-[#F5F5F5]"><X size={16} style={{ color: W.muted }} /></button>
            </div>
            <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto">
              {[
                { key: 'name',         label: 'Nom *',              type: 'text' },
                { key: 'contact_name', label: 'Nom du contact',      type: 'text' },
                { key: 'email',        label: 'Email',               type: 'email' },
                { key: 'phone',        label: 'Téléphone',           type: 'tel' },
                { key: 'city',         label: 'Ville',               type: 'text' },
                { key: 'address',      label: 'Adresse',             type: 'text' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{f.label}</label>
                  <input type={f.type} value={form[f.key] || ''} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none"
                    style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
                </div>
              ))}
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>Catégorie</label>
                <select value={form.category || ''} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none bg-[#FFFFFF]"
                  style={{ border: `1.5px solid ${W.border}`, color: W.text }}>
                  <option value="">— Aucune —</option>
                  {CATS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>Statut</label>
                <select value={form.status || 'active'} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none bg-[#FFFFFF]"
                  style={{ border: `1.5px solid ${W.border}`, color: W.text }}>
                  <option value="active">Actif</option>
                  <option value="inactive">Inactif</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>Notes</label>
                <textarea rows={2} value={form.notes || ''} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl text-sm outline-none resize-none"
                  style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 border-t" style={{ borderColor: W.border, background: W.bg }}>
              <button type="button" onClick={() => setModal(false)} className="px-4 py-2 rounded-xl text-sm font-bold" style={{ color: W.muted }}>Annuler</button>
              <button type="button" onClick={handleSave} disabled={saving || !form.name?.trim()}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-black disabled:opacity-60"
                style={{ background: T.deepBlack, color: '#fff' }}>
                {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                {editing ? 'Modifier' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete */}
      {confirmDel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setConfirmDel(null)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl p-6 w-full max-w-sm mx-4" style={{ border: `1px solid ${W.border}` }}>
            <h3 className="text-sm font-bold mb-2" style={{ color: W.text }}>Supprimer {confirmDel.name} ?</h3>
            <p className="text-xs mb-4" style={{ color: W.muted }}>Cette action est irréversible.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDel(null)} className="px-4 py-2 rounded-xl text-sm font-bold" style={{ color: W.muted }}>Annuler</button>
              <button type="button" onClick={() => handleDelete(confirmDel.id)} disabled={deleting}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-black disabled:opacity-60"
                style={{ background: W.red, color: '#fff' }}>
                {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />} Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── CalendarView ─────────────────────────────────────────────────────────────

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
        setBookings(list.length ? list : DEMO.activities);
      })
      .catch(() => setBookings(DEMO.activities))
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

// ─── Primary Sidebar (vertical, reference layout) ─────────────────────────────
function PrimarySidebar({ activeSection, onSection, isSuperAdmin, currentUser, pendingCount }) {
  const initials = currentUser?.name
    ? currentUser.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : (currentUser?.email?.[0]?.toUpperCase() ?? 'A');

  const badgeFor = (key) => (key === 'prospects' && pendingCount > 0) ? pendingCount : null;

  return (
    <aside className="hidden lg:flex flex-col shrink-0 w-[230px] h-full bg-[#FFFFFF] border-r" style={{ borderColor: W.border }}>
      {/* Logo / brand */}
      <div className="flex items-center gap-2.5 px-5 h-16 shrink-0">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: 'linear-gradient(135deg,#3B82F6,#2563EB)' }}>
          <span className="text-[#FFFFFF] font-black text-[11px]">SE</span>
        </div>
        <span className="text-[15px] font-bold truncate" style={{ color: W.text }}>{BRAND}</span>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1" style={{ scrollbarWidth: 'thin' }}>
        {SECTION_ORDER.map(key => {
          const cfg = SECTION_CONFIG[key];
          if (cfg.superAdminOnly && !isSuperAdmin) return null;
          const Icon = cfg.icon;
          const isActive = activeSection === key;
          const badge = badgeFor(key);
          return (
            <button key={key} type="button" onClick={() => onSection(key)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] transition-colors"
              style={isActive
                ? { background: W.blueLt, color: W.blueText, fontWeight: 600 }
                : { color: W.textSoft, fontWeight: 500 }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#F8FAFC'; }}
              onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}>
              <Icon size={18} className="shrink-0" style={{ color: isActive ? W.blue : W.muted }} />
              <span className="flex-1 text-left truncate">{cfg.label}</span>
              {badge != null && (
                <span className="text-[10px] font-bold px-1.5 min-w-[18px] h-[18px] rounded-full flex items-center justify-center"
                  style={{ background: W.red, color: '#fff' }}>{badge > 9 ? '9+' : badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer: back to admin + user profile */}
      <div className="shrink-0 px-3 py-2 border-t" style={{ borderColor: W.border }}>
        <a href="/admin"
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors"
          style={{ color: W.muted }}
          onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
          <ArrowLeft size={16} className="shrink-0" /> Retour Admin
        </a>
        <div className="flex items-center gap-2.5 px-3 py-2 mt-1 rounded-lg" style={{ background: W.canvas }}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0"
            style={{ background: 'linear-gradient(135deg,#3B82F6,#2563EB)', color: '#fff' }}>
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-semibold truncate" style={{ color: W.text }}>
              {currentUser?.name || currentUser?.email || 'Admin'}
            </p>
            <p className="text-[11px] truncate" style={{ color: W.muted }}>
              {isSuperAdmin ? 'Super Admin' : 'Admin CRM'}
            </p>
          </div>
          <ChevronDown size={14} style={{ color: W.mutedLt }} />
        </div>
      </div>
    </aside>
  );
}

// ─── Page Header (title bar, reference layout) ────────────────────────────────
function PageHeader({ title, pendingCount, onBell, onRefresh, isLoading }) {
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

// ─── Main CRM Panel ───────────────────────────────────────────────────────────

export default function CRMPanel() {
  const { data: session } = useSession();
  const isSuperAdmin = !session?.user?.adminRole || session?.user?.adminRole === 'super_admin';

  // ── navigation state ──
  const [topSection, setTopSection]   = useState('dashboard');
  const [subView, setSubView]         = useState('');
  const [activeClientId, setActiveClientId] = useState(null);

  // ── data state ──
  const [contacts, setContacts]       = useState([]);
  const [deals, setDeals]             = useState([]);
  const [stages, setStages]           = useState([]);
  const [activities, setActivities]   = useState([]);
  const [analytics, setAnalytics]     = useState(null);
  const [loadingC, setLoadingC]       = useState(true);
  const [loadingD, setLoadingD]       = useState(true);
  const [loadingA, setLoadingA]       = useState(false);
  const [syncing, setSyncing]         = useState(false);
  const [autoOpenFactureId, setAutoOpenFactureId] = useState(null);

  // ── modal state ──
  const [contactModal, setContactModal] = useState(false);
  const [dealModal, setDealModal]       = useState(false);

  // ── data fetchers ──
  // DEMO fallback: when the API returns nothing (no session / empty DB), show demo data.
  const fetchContacts = useCallback(async () => {
    setLoadingC(true);
    try {
      const r = await fetch('/api/crm/contacts');
      if (!r.ok) { setContacts(DEMO.contacts); return; }
      const d = await r.json();
      const list = (d.contacts || []).filter(Boolean);
      setContacts(list.length ? list : DEMO.contacts);
    } catch { setContacts(DEMO.contacts); } finally { setLoadingC(false); }
  }, []);

  const fetchDeals = useCallback(async () => {
    setLoadingD(true);
    try {
      const r = await fetch('/api/crm/deals');
      if (!r.ok) { setDeals(DEMO.deals); return; }
      const d = await r.json();
      const list = (d.deals || []).filter(Boolean);
      setDeals(list.length ? list : DEMO.deals);
    } catch { setDeals(DEMO.deals); } finally { setLoadingD(false); }
  }, []);

  const fetchStages = useCallback(async () => {
    try {
      const r = await fetch('/api/crm/stages');
      if (!r.ok) { setStages(DEMO.stages); return; }
      const d = await r.json();
      const seen = new Set();
      const deduped = (d.stages || []).filter(Boolean).filter(s => {
        if (seen.has(s.name)) return false;
        seen.add(s.name);
        return true;
      });
      setStages(deduped.length ? deduped : DEMO.stages);
    } catch { setStages(DEMO.stages); }
  }, []);

  const fetchActivities = useCallback(async () => {
    try {
      const r = await fetch('/api/integrations/activities?limit=200');
      if (!r.ok) { setActivities(DEMO.activities); return; }
      const d = await r.json();
      const list = (d.activities || []).filter(Boolean);
      setActivities(list.length ? list : DEMO.activities);
    } catch { setActivities(DEMO.activities); }
  }, []);

  const fetchAnalytics = useCallback(async () => {
    setLoadingA(true);
    try {
      const r = await fetch('/api/crm/analytics');
      if (!r.ok) { setAnalytics(DEMO.analytics); return; }
      const d = await r.json();
      setAnalytics(d && Object.keys(d).length ? d : DEMO.analytics);
    } catch { setAnalytics(DEMO.analytics); } finally { setLoadingA(false); }
  }, []);

  useEffect(() => { fetchStages(); fetchContacts(); fetchDeals(); fetchActivities(); }, [fetchStages, fetchContacts, fetchDeals, fetchActivities]);
  useEffect(() => { if (topSection === 'dashboard' || topSection === 'factures') fetchAnalytics(); }, [topSection, fetchAnalytics]);

  // ── navigation handler ──
  const handleTopSectionChange = useCallback((section) => {
    setTopSection(section);
    setSubView(DEFAULT_SUB[section] || '');
    setActiveClientId(null);
  }, []);

  // ── actions ──
  const createContact = async (data) => {
    const r = await fetch('/api/crm/contacts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error('Erreur serveur');
    const j = await r.json();
    if (j.contact) setContacts(p => [j.contact, ...p]);
    else await fetchContacts();
  };
  const deleteContact = async (id) => {
    const r = await fetch(`/api/crm/contacts/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error();
    setContacts(p => p.filter(c => c.id !== id));
    setDeals(p => p.filter(d => d.contact_id !== id));
  };
  const createDeal = async (data) => {
    const r = await fetch('/api/crm/deals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error('Erreur serveur');
    const j = await r.json();
    setDeals(p => [j.deal, ...p]);
  };
  const updateDeal = async (id, data) => {
    const r = await fetch(`/api/crm/deals/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error();
    const j = await r.json();
    setDeals(p => p.map(d => d.id === id ? { ...d, ...j.deal } : d));
  };
  const moveDeal = useCallback(async (dealId, newStageId) => {
    const prev = deals.find(d => d.id === dealId);
    const tgt  = stages.find(s => s.id === newStageId);
    setDeals(p => p.map(d => d.id === dealId ? { ...d, stage_id: newStageId, stage_name: tgt?.name || d.stage_name, stage_color: tgt?.color || d.stage_color } : d));
    try {
      await fetch(`/api/crm/deals/${dealId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stage_id: newStageId }) });
      if (tgt?.name === 'Terminé') {
        setAutoOpenFactureId(dealId);
        handleTopSectionChange('factures');
      }
    } catch { if (prev) setDeals(p => p.map(d => d.id === dealId ? prev : d)); }
  }, [deals, stages, handleTopSectionChange]);
  const deleteDeal = async (id) => {
    const r = await fetch(`/api/crm/deals/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error();
    setDeals(p => p.filter(d => d.id !== id));
  };
  const updateContact = useCallback(async (id, data) => {
    const r = await fetch(`/api/crm/contacts/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    if (!r.ok) throw new Error();
    const j = await r.json();
    setContacts(p => p.map(c => c.id === id ? { ...c, ...j.contact } : c));
  }, []);
  const syncBookings = useCallback(async () => {
    setSyncing(true);
    try {
      const r = await fetch('/api/crm/sync', { method: 'POST' });
      const j = await r.json();
      if (j.created > 0) await fetchContacts();
    } catch { /* silent */ }
    finally { setSyncing(false); }
  }, [fetchContacts]);

  const handleDashboardExport = useCallback(async (fmt) => {
    try {
      if (fmt === 'pdf')   await exportPDF(contacts);
      if (fmt === 'excel') await exportExcel(contacts);
      if (fmt === 'word')  await exportWord(contacts);
    } catch (e) { console.error('Export error', e); }
  }, [contacts]);

  const isLoading = loadingC || loadingD;
  const pendingCount = (contacts || []).filter(c => c?.status === 'pending_confirmation').length;
  const activeContact = activeClientId ? contacts.find(c => c.id === activeClientId) || null : null;

  // ── content renderer ──
  const renderContent = () => {
    if (isLoading && stages.length === 0 && contacts.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-3" style={{ color: T.muted }}>
          <Loader2 size={28} className="animate-spin" style={{ color: T.border }} />
          <p className="text-sm font-medium">Chargement du CRM…</p>
        </div>
      );
    }

    if (topSection === 'dashboard') {
      return (
        <DashboardView
          contacts={contacts} deals={deals} stages={stages}
          analytics={analytics} loadingAnalytics={loadingA}
          onAddDeal={() => setDealModal(true)}
          onAddContact={() => setContactModal(true)}
          onExport={handleDashboardExport}
          onSync={syncBookings}
          syncing={syncing}
          onViewFactures={() => handleTopSectionChange('factures')}
        />
      );
    }

    if (topSection === 'prospects') {
      return (
        <ProspectsView
          contacts={contacts} loading={loadingC} subView={subView}
          onUpdateContact={updateContact} onDeleteContact={deleteContact}
          onAddContact={() => setContactModal(true)}
          onSync={syncBookings} syncing={syncing}
          onOpenClient={(id) => { setTopSection('clients'); setActiveClientId(id); setSubView('reservations'); }}
        />
      );
    }

    if (topSection === 'clients') {
      if (activeClientId) {
        return (
          <ClientDashboard
            contactId={activeClientId}
            subView={subView}
            onSubView={setSubView}
            onUpdateContact={updateContact}
          />
        );
      }
      return (
        <ContactsView
          contacts={contacts} loading={loadingC}
          vipOnly={subView === 'vip'}
          onAddContact={() => setContactModal(true)}
          onDeleteContact={deleteContact}
          onSelectContact={() => {}}
          onSelectClient={(id) => { setActiveClientId(id); setSubView('reservations'); }}
          onUpdateContact={updateContact}
          onSync={syncBookings}
          syncing={syncing}
        />
      );
    }

    if (topSection === 'factures') {
      return (
        <AnalyticsView
          analytics={analytics} stages={stages} deals={deals}
          contacts={contacts} activities={activities}
          loading={loadingA}
          onCreateDeal={createDeal}
          autoOpenId={autoOpenFactureId}
          onClearAutoOpen={() => setAutoOpenFactureId(null)}
          subView={subView}
        />
      );
    }

    if (topSection === 'demandes') {
      return (
        <PipelineView
          stages={stages} deals={deals} contacts={contacts} activities={activities}
          onMoveDeal={moveDeal} onAddDeal={createDeal} onEditDeal={updateDeal} onDeleteDeal={deleteDeal}
        />
      );
    }

    if (topSection === 'fournisseurs') {
      return <FournisseursView />;
    }

    if (topSection === 'partenaires') {
      return <PartenairesView subView={subView} />;
    }

    if (topSection === 'calendrier') {
      return <CalendarView />;
    }

    if (topSection === 'equipe' && isSuperAdmin) {
      return <AdminActivityView />;
    }

    if (topSection === 'admins' && isSuperAdmin) {
      return <AdminManagementView currentUserId={session?.user?.id} subView={subView} />;
    }

    return null;
  };

  const showSidebar = topSection !== 'dashboard';
  const sectionLabel = SECTION_CONFIG[topSection]?.label || '';
  const headerTitle = `${BRAND} — ${sectionLabel}`;

  return (
    <div className="flex h-full overflow-hidden" style={{ background: W.canvas }}>
      {/* Primary vertical sidebar (reference layout) */}
      <PrimarySidebar
        activeSection={topSection}
        onSection={handleTopSectionChange}
        isSuperAdmin={isSuperAdmin}
        currentUser={session?.user}
        pendingCount={pendingCount}
      />

      {/* Main column: page-title header + body */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <PageHeader
          title={headerTitle}
          pendingCount={pendingCount}
          onBell={() => handleTopSectionChange('prospects')}
          onRefresh={() => { fetchContacts(); fetchDeals(); fetchStages(); }}
          isLoading={isLoading}
        />

        {/* Body: optional secondary (sub-view) sidebar + content */}
        <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
          {showSidebar && (
            <LeftSidebar
              section={topSection}
              subView={subView}
              onSubView={setSubView}
              activeClientId={activeClientId}
              clientName={activeContact?.full_name || activeContact?.email || null}
              clientCode={activeContact?.client_code || null}
              onBackFromClient={() => { setActiveClientId(null); setSubView('list'); }}
              isSuperAdmin={isSuperAdmin}
              currentUser={session?.user}
            />
          )}

          <div className="flex-1 overflow-hidden" style={{ background: W.bg }}>
            {renderContent()}
          </div>
        </div>
      </div>

      {/* Modals */}
      <ContactModal open={contactModal} onClose={() => setContactModal(false)} onSave={createContact} />
      <DealModal open={dealModal} deal={null} stages={stages} contacts={contacts} activities={activities} onClose={() => setDealModal(false)} onSave={createDeal} />
    </div>
  );
}
