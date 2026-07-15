'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail, Phone, Users, Calendar, Edit2, RefreshCw, Loader2,
  Download, Plus, Trash2, Paperclip, Upload, Save,
  MessageSquare, PhoneCall, AtSign,
} from 'lucide-react';
import { Avatar, Badge, WCard, WCardHeader } from '@/components/ui';
import { T, W, SOURCE, STATUS_CFG } from '@/lib/design-tokens';
import { fmtDate, timeAgo } from '@/lib/formatting';
import { exportClientDevisPDF } from '@/lib/exports';

const INTERACTION_ICONS = {
  note:    { icon: MessageSquare, color: T.purple, label: 'Note' },
  call:    { icon: PhoneCall,     color: T.green,  label: 'Appel' },
  email:   { icon: AtSign,        color: T.blue,   label: 'Email' },
  meeting: { icon: Calendar,      color: T.orange, label: 'Réunion' },
};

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
                    const cfg = INTERACTION_ICONS[t]; const Icon = cfg.icon;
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
                    const cfg = INTERACTION_ICONS[inter.type] || INTERACTION_ICONS.note; const Icon = cfg.icon;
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

export { ClientDashboard };
export default ClientDashboard;
