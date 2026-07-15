// ─── Export helpers (PDF, Excel, Word) — dynamic imports to avoid SSR ────────
import { BRAND, STATUS_CFG, SOURCE } from '@/lib/design-tokens';
import { fmtValue } from '@/lib/formatting';

export async function exportPDF(contacts) {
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

export async function exportExcel(contacts) {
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

export async function exportWord(contacts) {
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

export async function exportDealPDF(deal) {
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
  doc.text(deal.contact_name || 'Client', 14, 57);

  autoTable(doc, {
    startY: 68,
    head: [['Description', 'Activité', 'Montant']],
    body: [[
      deal.title || docType,
      deal.activity_title || '—',
      `${Number(deal.value || 0).toLocaleString('fr-FR')} MAD`,
    ]],
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [42, 32, 26], textColor: 255 },
  });

  const finalY = doc.lastAutoTable?.finalY || 90;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text('Total:', 140, finalY + 15);
  doc.setFontSize(14);
  doc.setTextColor(37, 99, 235);
  doc.text(`${Number(deal.value || 0).toLocaleString('fr-FR')} MAD`, 160, finalY + 15);

  doc.save(`${docNum.toLowerCase()}-${deal.id}.pdf`);
}

export async function exportDealExcel(deal) {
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

export async function exportDealWord(deal) {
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

export async function exportClientDevisPDF(contact, groups, customTotal) {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const code    = contact.client_code || '——';
  const dateStr = new Date().toLocaleDateString('fr-FR');
  const docNum  = `DEV-${code}-${new Date().getFullYear()}`;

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
