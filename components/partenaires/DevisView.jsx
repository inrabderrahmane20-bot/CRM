'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { FileText, Download, Edit2, Trash2, Plus } from 'lucide-react';
import { computeDevisLine, computeDevisTotals } from '@/lib/partenaires';
import { Card, Toolbar, AddButton, Empty, Spinner, Field, TextInput, SaveBtn, Th, Td, TotalRow, ConfirmDelete, api, fmtMAD, fmtDate, toInputDate, BRAND, inputStyle, W } from '@/lib/partenaires-ux';

// ─── branded client-side PDF ──────────────────────────────────────────────────
async function exportDevisPDF(devis) {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const lignes = (devis.lignes || []).map((l) => ({ ...l, ...computeDevisLine(l.quantite, l.prix_u_achat, l.prix_u_vente) }));
  const totals = devis.totals || computeDevisTotals(lignes);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const num = `DEV-${String(devis.id || 0).padStart(4, '0')}`;
  const dateStr = new Date(devis.date_devis || Date.now()).toLocaleDateString('fr-FR');

  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(42, 32, 26);
  doc.text(`${BRAND} — DEVIS`, 14, 20);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(107, 114, 128);
  doc.text('Marrakech, Maroc', 14, 27);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(107, 76, 56);
  doc.text(num, 196, 20, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(107, 114, 128);
  doc.text(`Date : ${dateStr}`, 196, 27, { align: 'right' });

  doc.setDrawColor(229, 229, 229); doc.setLineWidth(0.4); doc.line(14, 33, 196, 33);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(156, 163, 175);
  doc.text('CLIENT / ÉVÉNEMENT', 14, 43);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(17, 24, 39);
  doc.text(devis.client_evenement || '—', 14, 50);

  autoTable(doc, {
    startY: 58,
    head: [['Désignation', 'Fournisseur', 'Qté', 'P.U. vente', 'Sous-total']],
    body: lignes.map((l) => [
      l.designation_produit || '—', l.fournisseur || '—', String(l.quantite ?? ''),
      fmtMAD(l.prix_u_vente), fmtMAD(l.sous_total_client),
    ]),
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [42, 32, 26], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    columnStyles: { 2: { halign: 'center' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
  });

  let y = (doc.lastAutoTable?.finalY || 80) + 8;
  const right = 196; const labelX = 150;
  const row = (label, value, bold) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(bold ? 11 : 9);
    doc.setTextColor(bold ? 107 : 107, bold ? 76 : 114, bold ? 56 : 128);
    doc.text(label, labelX, y); doc.text(value, right, y, { align: 'right' }); y += bold ? 8 : 6;
  };
  row('Total HT', fmtMAD(totals.total_client_ht));
  row('TVA (20%)', fmtMAD(totals.tva));
  row('Total TTC', fmtMAD(totals.total_ttc), true);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(22, 163, 74);
  doc.text(`Marge EMC : ${fmtMAD(totals.total_marge_emc)}`, 14, y - 2);

  doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor(190, 190, 190);
  doc.text(`${BRAND} — Document généré automatiquement`, 14, 285);
  doc.save(`${num}.pdf`);
}

// ─── DevisEditor ──────────────────────────────────────────────────────────────
function DevisEditor({ devis, partners, catalogue, onClose, onSaved }) {
  const [client, setClient] = useState(devis.client_evenement || '');
  const [date, setDate] = useState(devis.date_devis || toInputDate(new Date()));
  const [lignes, setLignes] = useState(() => (devis.lignes || []).map((l) => ({
    catalogue_id: l.catalogue_id || '', categorie_service: l.categorie_service || '', fournisseur: l.fournisseur || '',
    designation_produit: l.designation_produit || '', quantite: l.quantite ?? 1, prix_u_achat: l.prix_u_achat ?? '', prix_u_vente: l.prix_u_vente ?? '',
  })));
  const [saving, setSaving] = useState(false);

  const addLine = () => setLignes((p) => [...p, { catalogue_id: '', categorie_service: '', fournisseur: '', designation_produit: '', quantite: 1, prix_u_achat: '', prix_u_vente: '' }]);
  const removeLine = (i) => setLignes((p) => p.filter((_, idx) => idx !== i));
  const setLine = (i, k, v) => setLignes((p) => p.map((l, idx) => (idx === i ? { ...l, [k]: v } : l)));

  const pickProduct = (i, catId) => {
    const item = catalogue.find((c) => String(c.id) === String(catId));
    if (!item) { setLine(i, 'catalogue_id', ''); return; }
    setLignes((p) => p.map((l, idx) => idx === i ? {
      ...l, catalogue_id: item.id, categorie_service: item.type_service, fournisseur: item.partenaire_nom || '',
      designation_produit: item.designation, prix_u_achat: item.prix_emc ?? '', prix_u_vente: item.prix_public ?? '',
    } : l));
  };

  const computed = useMemo(() => {
    const withCalc = lignes.map((l) => ({ ...l, ...computeDevisLine(l.quantite, l.prix_u_achat, l.prix_u_vente) }));
    return { lines: withCalc, totals: computeDevisTotals(withCalc) };
  }, [lignes]);

  const save = async () => {
    setSaving(true);
    try {
      const payload = { client_evenement: client, date_devis: date, lignes };
      if (devis.id) await api.patch(`/api/crm/partenaires/devis/${devis.id}`, payload);
      else await api.post('/api/crm/partenaires/devis', payload);
      await onSaved();
    } catch {/* */} finally { setSaving(false); }
  };

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <div className="px-5 py-3 border-b flex items-center gap-3 flex-wrap" style={{ borderColor: W.border, background: '#fff' }}>
        <button onClick={onClose} className="text-xs font-bold" style={{ color: W.muted }}>← Retour</button>
        <span className="text-sm font-black" style={{ color: W.text }}>{devis.id ? `DEV-${String(devis.id).padStart(4, '0')}` : 'Nouveau devis'}</span>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => exportDevisPDF({ ...devis, client_evenement: client, date_devis: date, lignes: computed.lines, totals: computed.totals })}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: W.blueLt, color: W.blue }}><Download size={12} /> Exporter PDF</button>
          <SaveBtn onClick={save} saving={saving} label={devis.id ? 'Enregistrer' : 'Créer le devis'} />
        </div>
      </div>

      <div className="flex-1 overflow-auto p-5 space-y-4">
        <Card className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Client / Événement"><TextInput value={client} onChange={setClient} /></Field>
            <Field label="Date du devis"><TextInput type="date" value={date} onChange={setDate} /></Field>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: W.border }}>
            <span className="text-sm font-bold" style={{ color: W.text }}>Lignes</span>
            <button type="button" onClick={addLine} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: W.blueLt, color: W.blue }}><Plus size={12} /> Ajouter une ligne</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead><tr className="border-b" style={{ borderColor: W.border, background: W.bgSoft }}>
                <Th>Produit (catalogue)</Th><Th>Fournisseur</Th><Th>Désignation</Th><Th className="w-16">Qté</Th><Th>P.U. achat</Th><Th>P.U. vente</Th><Th>Sous-total</Th><Th>Marge</Th><Th></Th>
              </tr></thead>
              <tbody>
                {computed.lines.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-8 text-xs" style={{ color: W.muted }}>Aucune ligne. Cliquez sur « Ajouter une ligne ».</td></tr>
                ) : computed.lines.map((l, i) => (
                  <tr key={i} className="border-b" style={{ borderColor: W.border }}>
                    <Td>
                      <select value={l.catalogue_id || ''} onChange={(e) => pickProduct(i, e.target.value)} className="px-2 py-1.5 rounded-lg text-xs outline-none min-w-[150px]" style={inputStyle}>
                        <option value="">— Libre —</option>
                        {catalogue.map((c) => <option key={c.id} value={c.id}>{c.partenaire_nom} | {c.designation}</option>)}
                      </select>
                    </Td>
                    <Td><input value={l.fournisseur || ''} onChange={(e) => setLine(i, 'fournisseur', e.target.value)} className="px-2 py-1.5 rounded-lg text-xs outline-none w-28" style={inputStyle} /></Td>
                    <Td><input value={l.designation_produit || ''} onChange={(e) => setLine(i, 'designation_produit', e.target.value)} className="px-2 py-1.5 rounded-lg text-xs outline-none w-36" style={inputStyle} /></Td>
                    <Td><input type="number" value={l.quantite} onChange={(e) => setLine(i, 'quantite', e.target.value)} className="px-2 py-1.5 rounded-lg text-xs outline-none w-14" style={inputStyle} /></Td>
                    <Td><input type="number" value={l.prix_u_achat} onChange={(e) => setLine(i, 'prix_u_achat', e.target.value)} className="px-2 py-1.5 rounded-lg text-xs outline-none w-20" style={inputStyle} /></Td>
                    <Td><input type="number" value={l.prix_u_vente} onChange={(e) => setLine(i, 'prix_u_vente', e.target.value)} className="px-2 py-1.5 rounded-lg text-xs outline-none w-20" style={inputStyle} /></Td>
                    <Td className="font-bold">{fmtMAD(l.sous_total_client)}</Td>
                    <Td className="font-bold" >{fmtMAD(l.marge_generee)}</Td>
                    <Td><button type="button" onClick={() => removeLine(i)} className="p-1.5 rounded-lg" style={{ background: W.redLt, color: W.red }}><Trash2 size={12} /></button></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="flex justify-end">
          <Card className="p-4 w-full max-w-sm">
            <TotalRow label="Total HT" value={fmtMAD(computed.totals.total_client_ht)} />
            <TotalRow label="Marge EMC" value={fmtMAD(computed.totals.total_marge_emc)} color={W.green} />
            <TotalRow label="TVA (20%)" value={fmtMAD(computed.totals.tva)} />
            <div className="border-t mt-2 pt-2" style={{ borderColor: W.border }}><TotalRow label="Total TTC" value={fmtMAD(computed.totals.total_ttc)} big color={W.blue} /></div>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─── DevisView (list) ─────────────────────────────────────────────────────────
function DevisView({ partners }) {
  const [list, setList] = useState([]); const [loading, setLoading] = useState(true);
  const [catalogue, setCatalogue] = useState([]);
  const [editor, setEditor] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null); const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [d, c] = await Promise.all([api.get('/api/crm/partenaires/devis'), api.get('/api/crm/partenaires/catalogue')]);
      setList(d.devis || []); setCatalogue(c.catalogue || []);
    } catch {/* */} finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const del = async (id) => { setDeleting(true); try { await api.del(`/api/crm/partenaires/devis/${id}`); setConfirmDel(null); await load(); } catch {/* */} finally { setDeleting(false); } };

  if (editor) return <DevisEditor devis={editor} partners={partners} catalogue={catalogue} onClose={() => setEditor(null)} onSaved={async () => { setEditor(null); await load(); }} />;

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <Toolbar>
        <span className="text-sm font-bold" style={{ color: W.text }}>Devis</span>
        <AddButton onClick={() => setEditor({ date_devis: toInputDate(new Date()), client_evenement: '', lignes: [] })} label="Nouveau devis" />
      </Toolbar>
      <div className="flex-1 overflow-auto p-4">
        {loading ? <Spinner /> : list.length === 0 ? <Empty icon={FileText} text="Aucun devis" hint="Créer le premier" onAdd={() => setEditor({ date_devis: toInputDate(new Date()), client_evenement: '', lignes: [] })} /> : (
          <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
            {list.map((d) => (
              <Card key={d.id} className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="font-mono text-[10px]" style={{ color: W.mutedLt }}>DEV-{String(d.id).padStart(4, '0')}</p>
                    <p className="text-[14px] font-bold" style={{ color: W.text }}>{d.client_evenement || 'Sans titre'}</p>
                    <p className="text-[11px]" style={{ color: W.muted }}>{fmtDate(d.date_devis)} · {d.nb_lignes} ligne(s)</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[12px] mb-3">
                  <div><span style={{ color: W.muted }}>Total HT</span><br /><span className="font-bold">{fmtMAD(d.totals.total_client_ht)}</span></div>
                  <div><span style={{ color: W.muted }}>TTC</span><br /><span className="font-bold" style={{ color: W.blue }}>{fmtMAD(d.totals.total_ttc)}</span></div>
                  <div><span style={{ color: W.muted }}>Marge EMC</span><br /><span className="font-bold" style={{ color: W.green }}>{fmtMAD(d.totals.total_marge_emc)}</span></div>
                  <div><span style={{ color: W.muted }}>TVA 20%</span><br /><span className="font-bold">{fmtMAD(d.totals.tva)}</span></div>
                </div>
                <div className="flex gap-2 pt-3 border-t" style={{ borderColor: W.border }}>
                  <button type="button" onClick={() => setEditor({ ...d, date_devis: toInputDate(d.date_devis) })} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold" style={{ background: W.blueLt, color: W.blue }}><Edit2 size={10} /> Ouvrir</button>
                  <button type="button" onClick={() => exportDevisPDF(d)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold" style={{ background: W.dark, color: '#fff' }}><Download size={10} /> PDF</button>
                  <button type="button" onClick={() => setConfirmDel(d)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold ml-auto" style={{ background: W.redLt, color: W.red }}><Trash2 size={10} /></button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
      <ConfirmDelete item={confirmDel} label={confirmDel ? `DEV-${String(confirmDel.id).padStart(4, '0')}` : ''} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

export { DevisView, DevisEditor, exportDevisPDF };
export default DevisView;
