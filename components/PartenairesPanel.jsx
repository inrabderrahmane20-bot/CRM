'use client';

/**
 * "Partenaires" — a small relational CRM inside the CRM (EMC Agency spec).
 *
 * One section, seven internal sub-views driven by the host CRM's left sidebar:
 *   liste · contacts · catalogue · commissions · devis · suivi · tableau
 *
 * Everything links back to a partner through partenaire_id. Financial figures are
 * computed/validated server-side; the Devis editor recomputes live for UX and
 * exports a branded PDF the same way the rest of the CRM does (client-side jspdf).
 *
 * French UI · MAD currency · DD/MM/YYYY dates.
 */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus, Search, X, Edit2, Trash2, Save, Loader2, Star, Phone, Mail,
  Globe, Instagram, MapPin, MessageSquare, Download, FileText,
  AlertTriangle, CheckCircle2, Users, Package, CreditCard, Activity,
  Filter, Eye,
} from 'lucide-react';
import {
  PTN_CATEGORIES, PTN_VILLES, PTN_PRIORITES, PTN_STATUTS, PTN_RESPONSABLES,
  PTN_TYPE_INTERACTIONS, PTN_STATUTS_PAIEMENT, PTN_ATTRIBUT_SCHEMAS,
  computeDevisLine, computeDevisTotals,
} from '@/lib/partenaires';

// ─── design tokens (mirrors the host CRM palette) ─────────────────────────────
const W = {
  white: '#FFFFFF', bg: '#FFFFFF', canvas: '#F6F7F9', bgSoft: '#F8FAFC', border: '#E8EBF0',
  text: '#1E293B', textSoft: '#475569', muted: '#64748B', mutedLt: '#94A3B8',
  blue: '#3B82F6', blueDeep: '#2563EB', blueText: '#1D4ED8', blueLt: '#EFF6FF',
  green: '#16A34A', greenLt: '#DCFCE7',
  red: '#DC2626', redLt: '#FEE2E2', orange: '#EA580C', orangeLt: '#FFEDD5',
  purple: '#7C3AED', purpleLt: '#EDE9FE', teal: '#0891B2', tealLt: '#CFFAFE',
  dark: '#334155', shadow: '0 1px 3px rgba(16,24,40,0.06), 0 1px 2px rgba(16,24,40,0.04)',
};
const BRAND = (process.env.NEXT_PUBLIC_CRM_BRAND || 'EMC AGENCY').trim() || 'EMC AGENCY';

// ─── formatting ───────────────────────────────────────────────────────────────
const fmtMAD = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  return `${n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} MAD`;
};
const fmtPct = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? '—' : `${Number(v).toFixed(1)} %`);
const fmtDate = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR'); // DD/MM/YYYY
};
const toInputDate = (v) => {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

// ─── api helper ───────────────────────────────────────────────────────────────
const api = {
  get: (url) => fetch(url).then((r) => r.json()),
  post: (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json()),
  patch: (url, body) => fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json()),
  del: (url) => fetch(url, { method: 'DELETE' }).then((r) => r.json()),
};

// ─── small reusable UI ────────────────────────────────────────────────────────
function Card({ children, className = '', style = {}, onClick }) {
  return (
    <div onClick={onClick} className={`bg-[#FFFFFF] rounded-xl border ${className}`}
      style={{ borderColor: W.border, boxShadow: W.shadow, ...style }}>
      {children}
    </div>
  );
}

function Toolbar({ children }) {
  return (
    <div className="flex items-center gap-3 px-5 py-3 bg-[#FFFFFF] border-b shrink-0 flex-wrap" style={{ borderColor: W.border }}>
      {children}
    </div>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative flex-1 min-w-[180px] max-w-xs">
      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: W.muted }} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full pl-8 pr-3 py-2 rounded-xl text-xs outline-none"
        style={{ border: `1.5px solid ${W.border}`, color: W.text }} />
    </div>
  );
}

function FilterSelect({ value, onChange, children, label }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}
      className="px-3 py-2 rounded-xl text-xs outline-none bg-[#FFFFFF]"
      style={{ border: `1.5px solid ${W.border}`, color: value ? W.text : W.muted }}>
      {children}
    </select>
  );
}

function AddButton({ onClick, label }) {
  return (
    <button type="button" onClick={onClick}
      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black ml-auto shrink-0"
      style={{ background: W.dark, color: '#fff' }}>
      <Plus size={13} /> {label}
    </button>
  );
}

function Empty({ icon: Icon = Package, text, hint, onAdd }) {
  return (
    <div className="text-center py-16">
      <Icon size={34} className="mx-auto mb-2" style={{ color: W.border }} />
      <p className="text-sm" style={{ color: W.muted }}>{text}</p>
      {onAdd && <button type="button" onClick={onAdd} className="mt-3 text-xs underline" style={{ color: W.blue }}>{hint || 'Ajouter le premier'}</button>}
    </div>
  );
}

function Spinner() {
  return <div className="flex justify-center py-16"><Loader2 size={22} className="animate-spin" style={{ color: W.border }} /></div>;
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

const inputCls = 'w-full px-3 py-2 rounded-xl text-sm outline-none';
const inputStyle = { border: `1.5px solid ${W.border}`, color: W.text, background: '#fff' };

function TextInput({ value, onChange, type = 'text', placeholder }) {
  return <input type={type} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} style={inputStyle} />;
}
function Select({ value, onChange, options, placeholder = '— Sélectionner —' }) {
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={inputCls} style={inputStyle}>
      <option value="">{placeholder}</option>
      {options.map((o) => typeof o === 'string'
        ? <option key={o} value={o}>{o}</option>
        : <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
function Checkbox({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer text-sm" style={{ color: W.text }}>
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 rounded" />
      {label}
    </label>
  );
}

function Modal({ open, onClose, title, children, footer, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} mx-4 overflow-hidden`} style={{ border: `1px solid ${W.border}` }}>
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: W.border }}>
          <h3 className="text-sm font-bold" style={{ color: W.text }}>{title}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-[#F5F5F5]"><X size={16} style={{ color: W.muted }} /></button>
        </div>
        <div className="p-5 space-y-3 max-h-[68vh] overflow-y-auto">{children}</div>
        {footer && <div className="flex justify-end gap-2 px-5 py-3 border-t" style={{ borderColor: W.border, background: W.bgSoft }}>{footer}</div>}
      </div>
    </div>
  );
}

function SaveBtn({ onClick, saving, disabled, label = 'Enregistrer' }) {
  return (
    <button type="button" onClick={onClick} disabled={saving || disabled}
      className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-black disabled:opacity-60" style={{ background: W.dark, color: '#fff' }}>
      {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} {label}
    </button>
  );
}
function CancelBtn({ onClick }) {
  return <button type="button" onClick={onClick} className="px-4 py-2 rounded-xl text-sm font-bold" style={{ color: W.muted }}>Annuler</button>;
}

function ConfirmDelete({ item, label, onCancel, onConfirm, deleting }) {
  if (!item) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center">
      <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl p-6 w-full max-w-sm mx-4" style={{ border: `1px solid ${W.border}` }}>
        <h3 className="text-sm font-bold mb-2" style={{ color: W.text }}>Supprimer {label} ?</h3>
        <p className="text-xs mb-4" style={{ color: W.muted }}>Cette action est irréversible.</p>
        <div className="flex justify-end gap-2">
          <CancelBtn onClick={onCancel} />
          <button type="button" onClick={onConfirm} disabled={deleting}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-black disabled:opacity-60" style={{ background: W.red, color: '#fff' }}>
            {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />} Supprimer
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── badges ───────────────────────────────────────────────────────────────────
function StatutBadge({ statut }) {
  const map = {
    'En discussion': { bg: W.orangeLt, c: W.orange },
    'Actif': { bg: W.greenLt, c: W.green },
    'Suspendu': { bg: W.blueLt, c: W.textSoft },
    'Contrat Expiré': { bg: W.redLt, c: W.red },
  };
  const cfg = map[statut] || { bg: W.blueLt, c: W.textSoft };
  return <span className="inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: cfg.bg, color: cfg.c }}>{statut || '—'}</span>;
}
function PrioriteBadge({ priorite }) {
  const p = PTN_PRIORITES.find((x) => x.value === priorite);
  if (!p) return <span style={{ color: W.muted }}>—</span>;
  return <span className="inline-flex items-center gap-0.5 text-[11px] font-bold" style={{ color: '#B45309' }} title={p.label}>{'★'.repeat(p.stars)}<span className="ml-1" style={{ color: W.muted }}>{p.value}</span></span>;
}
function SanteBadge({ sante }) {
  if (sante === 'retard') return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: W.redLt, color: W.red }}><AlertTriangle size={10} /> RETARD</span>;
  if (sante === 'ok') return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: W.greenLt, color: W.green }}><CheckCircle2 size={10} /> OK</span>;
  return <span style={{ color: W.mutedLt }}>—</span>;
}
function PaiementBadge({ statut }) {
  const paid = statut === 'Payé';
  return <span className="inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: paid ? W.greenLt : W.orangeLt, color: paid ? W.green : W.orange }}>{statut || 'Dû'}</span>;
}

// ─── table primitives ─────────────────────────────────────────────────────────
function Th({ children, className = '' }) {
  return <th className={`text-left px-3 py-2 text-[10px] font-black uppercase tracking-wider ${className}`} style={{ color: W.muted }}>{children}</th>;
}
function Td({ children, className = '' }) {
  return <td className={`px-3 py-2.5 text-[13px] align-middle ${className}`} style={{ color: W.text }}>{children}</td>;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  ROOT
// ═══════════════════════════════════════════════════════════════════════════════
export default function PartenairesView({ subView }) {
  const view = subView || 'liste';
  const [partners, setPartners] = useState([]);
  const [loadingPartners, setLoadingPartners] = useState(true);

  const loadPartners = useCallback(async () => {
    setLoadingPartners(true);
    try { const d = await api.get('/api/crm/partenaires'); setPartners(d.partenaires || []); }
    catch { /* silent */ } finally { setLoadingPartners(false); }
  }, []);
  useEffect(() => { loadPartners(); }, [loadPartners]);

  const shared = { partners, loadingPartners, reloadPartners: loadPartners };

  if (view === 'contacts') return <ContactsView {...shared} />;
  if (view === 'catalogue') return <CatalogueView {...shared} />;
  if (view === 'commissions') return <CommissionsView {...shared} />;
  if (view === 'devis') return <DevisView {...shared} />;
  if (view === 'suivi') return <SuiviView {...shared} />;
  if (view === 'tableau') return <DashboardView />;
  return <PartenairesListView {...shared} />;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  1 · PARTENAIRES (master list + detail)
// ═══════════════════════════════════════════════════════════════════════════════
const BLANK_PARTNER = {
  nom_commercial: '', categorie: '', sous_categorie: '', ville: '', adresse: '', priorite: '',
  statut: 'En discussion', commission_standard: '', contrat_signe: false, date_signature: '',
  date_expiration: '', responsable_emc: '', dernier_contact: '', prochaine_relance: '',
  site_web: '', instagram: '', google_maps: '', tags: '', notes: '',
};

function PartenairesListView({ partners, loadingPartners, reloadPartners }) {
  const [search, setSearch] = useState('');
  const [fCat, setFCat] = useState(''); const [fVille, setFVille] = useState('');
  const [fPrio, setFPrio] = useState(''); const [fStatut, setFStatut] = useState(''); const [fResp, setFResp] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK_PARTNER);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [detailId, setDetailId] = useState(null);

  const filtered = useMemo(() => {
    return partners.filter((p) => {
      if (fCat && p.categorie !== fCat) return false;
      if (fVille && p.ville !== fVille) return false;
      if (fPrio && p.priorite !== fPrio) return false;
      if (fStatut && p.statut !== fStatut) return false;
      if (fResp && p.responsable_emc !== fResp) return false;
      if (search.trim() && !`${p.nom_commercial} ${p.id}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [partners, search, fCat, fVille, fPrio, fStatut, fResp]);

  const openAdd = () => { setEditing(null); setForm(BLANK_PARTNER); setModal(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({
      ...BLANK_PARTNER, ...p,
      commission_standard: p.commission_standard ?? '',
      contrat_signe: !!p.contrat_signe,
      date_signature: toInputDate(p.date_signature), date_expiration: toInputDate(p.date_expiration),
      dernier_contact: toInputDate(p.dernier_contact), prochaine_relance: toInputDate(p.prochaine_relance),
      tags: Array.isArray(p.tags) ? p.tags.join(', ') : (p.tags || ''),
    });
    setModal(true);
  };

  const save = async () => {
    if (!form.nom_commercial?.trim()) return;
    setSaving(true);
    try {
      const payload = { ...form, tags: form.tags };
      if (editing) await api.patch(`/api/crm/partenaires/${editing.id}`, payload);
      else await api.post('/api/crm/partenaires', payload);
      setModal(false); await reloadPartners();
    } catch { /* silent */ } finally { setSaving(false); }
  };
  const del = async (id) => {
    setDeleting(true);
    try { await api.del(`/api/crm/partenaires/${id}`); setConfirmDel(null); await reloadPartners(); }
    catch { /* silent */ } finally { setDeleting(false); }
  };

  if (detailId) return <PartenaireDetail id={detailId} onBack={() => setDetailId(null)} onEdit={(p) => { setDetailId(null); openEdit(p); }} />;

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un partenaire…" />
        <FilterSelect value={fCat} onChange={setFCat} label="Catégorie"><option value="">Catégorie</option>{PTN_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</FilterSelect>
        <FilterSelect value={fVille} onChange={setFVille} label="Ville"><option value="">Ville</option>{PTN_VILLES.map((v) => <option key={v.code} value={v.name}>{v.name}</option>)}</FilterSelect>
        <FilterSelect value={fPrio} onChange={setFPrio} label="Priorité"><option value="">Priorité</option>{PTN_PRIORITES.map((p) => <option key={p.value} value={p.value}>{p.value}</option>)}</FilterSelect>
        <FilterSelect value={fStatut} onChange={setFStatut} label="Statut"><option value="">Statut</option>{PTN_STATUTS.map((s) => <option key={s} value={s}>{s}</option>)}</FilterSelect>
        <FilterSelect value={fResp} onChange={setFResp} label="Responsable"><option value="">Responsable</option>{PTN_RESPONSABLES.map((r) => <option key={r} value={r}>{r}</option>)}</FilterSelect>
        <AddButton onClick={openAdd} label="Nouveau partenaire" />
      </Toolbar>

      <div className="flex-1 overflow-auto p-4">
        {loadingPartners ? <Spinner /> : filtered.length === 0 ? (
          <Empty icon={Users} text={search || fCat || fStatut ? 'Aucun résultat' : 'Aucun partenaire'} onAdd={!(search || fCat || fStatut) ? openAdd : undefined} />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead><tr className="border-b" style={{ borderColor: W.border, background: W.bgSoft }}>
                  <Th>ID</Th><Th>Nom commercial</Th><Th>Catégorie</Th><Th>Ville</Th><Th>Priorité</Th>
                  <Th>Statut</Th><Th>Comm. %</Th><Th>Responsable</Th><Th>Prochaine relance</Th><Th>Santé</Th><Th></Th>
                </tr></thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className="border-b hover:bg-[#FAFAFA] cursor-pointer" style={{ borderColor: W.border }} onClick={() => setDetailId(p.id)}>
                      <Td className="font-mono text-[11px]" >{p.id}</Td>
                      <Td className="font-bold">{p.nom_commercial}</Td>
                      <Td>{p.categorie || '—'}</Td>
                      <Td>{p.ville || '—'}</Td>
                      <Td><PrioriteBadge priorite={p.priorite} /></Td>
                      <Td><StatutBadge statut={p.statut} /></Td>
                      <Td>{p.commission_standard != null && p.commission_standard !== '' ? `${Number(p.commission_standard)} %` : '—'}</Td>
                      <Td>{p.responsable_emc || '—'}</Td>
                      <Td>{fmtDate(p.prochaine_relance)}</Td>
                      <Td><SanteBadge sante={p.sante_compte} /></Td>
                      <Td>
                        <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button type="button" onClick={() => setDetailId(p.id)} className="p-1.5 rounded-lg" style={{ background: W.blueLt, color: W.blue }} title="Détail"><Eye size={13} /></button>
                          <button type="button" onClick={() => openEdit(p)} className="p-1.5 rounded-lg" style={{ background: W.blueLt, color: W.blue }} title="Modifier"><Edit2 size={13} /></button>
                          <button type="button" onClick={() => setConfirmDel(p)} className="p-1.5 rounded-lg" style={{ background: W.redLt, color: W.red }} title="Supprimer"><Trash2 size={13} /></button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <PartnerModal open={modal} editing={editing} form={form} setForm={setForm} onClose={() => setModal(false)} onSave={save} saving={saving} />
      <ConfirmDelete item={confirmDel} label={confirmDel?.nom_commercial} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

function PartnerModal({ open, editing, form, setForm, onClose, onSave, saving }) {
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  return (
    <Modal open={open} onClose={onClose} wide title={editing ? `Modifier ${editing.id}` : 'Nouveau partenaire'}
      footer={<><CancelBtn onClick={onClose} /><SaveBtn onClick={onSave} saving={saving} disabled={!form.nom_commercial?.trim()} label={editing ? 'Modifier' : 'Créer'} /></>}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="md:col-span-2"><Field label="Nom commercial *"><TextInput value={form.nom_commercial} onChange={(v) => set('nom_commercial', v)} /></Field></div>
        <Field label="Catégorie"><Select value={form.categorie} onChange={(v) => set('categorie', v)} options={[...PTN_CATEGORIES]} /></Field>
        <Field label="Sous-catégorie"><TextInput value={form.sous_categorie} onChange={(v) => set('sous_categorie', v)} /></Field>
        <Field label="Ville"><Select value={form.ville} onChange={(v) => set('ville', v)} options={PTN_VILLES.map((v) => ({ value: v.name, label: `${v.name} (${v.code})` }))} /></Field>
        <Field label="Priorité"><Select value={form.priorite} onChange={(v) => set('priorite', v)} options={PTN_PRIORITES.map((p) => ({ value: p.value, label: p.label }))} /></Field>
        <div className="md:col-span-2"><Field label="Adresse"><TextInput value={form.adresse} onChange={(v) => set('adresse', v)} /></Field></div>
        <Field label="Statut"><Select value={form.statut} onChange={(v) => set('statut', v)} options={[...PTN_STATUTS]} placeholder="—" /></Field>
        <Field label="Commission standard (%)"><TextInput type="number" value={form.commission_standard} onChange={(v) => set('commission_standard', v)} /></Field>
        <Field label="Responsable EMC"><Select value={form.responsable_emc} onChange={(v) => set('responsable_emc', v)} options={[...PTN_RESPONSABLES]} /></Field>
        <div className="flex items-end pb-2"><Checkbox checked={form.contrat_signe} onChange={(v) => set('contrat_signe', v)} label="Contrat signé" /></div>
        <Field label="Date signature"><TextInput type="date" value={form.date_signature} onChange={(v) => set('date_signature', v)} /></Field>
        <Field label="Date expiration"><TextInput type="date" value={form.date_expiration} onChange={(v) => set('date_expiration', v)} /></Field>
        <Field label="Dernier contact"><TextInput type="date" value={form.dernier_contact} onChange={(v) => set('dernier_contact', v)} /></Field>
        <Field label="Prochaine relance"><TextInput type="date" value={form.prochaine_relance} onChange={(v) => set('prochaine_relance', v)} /></Field>
        <Field label="Site web"><TextInput value={form.site_web} onChange={(v) => set('site_web', v)} /></Field>
        <Field label="Instagram"><TextInput value={form.instagram} onChange={(v) => set('instagram', v)} /></Field>
        <Field label="Google Maps"><TextInput value={form.google_maps} onChange={(v) => set('google_maps', v)} /></Field>
        <Field label="Tags (séparés par virgule)"><TextInput value={form.tags} onChange={(v) => set('tags', v)} /></Field>
        <div className="md:col-span-2"><Field label="Notes"><textarea rows={2} value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} className={`${inputCls} resize-none`} style={inputStyle} /></Field></div>
      </div>
    </Modal>
  );
}

function PartenaireDetail({ id, onBack, onEdit }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try { const d = await api.get(`/api/crm/partenaires/${id}`); setData(d); } catch { /* silent */ } finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="h-full" style={{ background: W.bg }}><Spinner /></div>;
  if (!data?.partenaire) return <div className="p-6"><button onClick={onBack} className="text-sm underline" style={{ color: W.blue }}>← Retour</button><p className="mt-4 text-sm" style={{ color: W.muted }}>Partenaire introuvable.</p></div>;
  const p = data.partenaire;

  const Section = ({ title, icon: Icon, count, children }) => (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b" style={{ borderColor: W.border }}>
        <Icon size={14} style={{ color: W.blue }} /><span className="text-sm font-bold" style={{ color: W.text }}>{title}</span>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: W.blueLt, color: W.textSoft }}>{count}</span>
      </div>
      <div className="p-4">{children}</div>
    </Card>
  );

  return (
    <div className="h-full overflow-auto" style={{ background: W.bg }}>
      <div className="px-5 py-3 border-b flex items-center gap-3 sticky top-0 z-10" style={{ borderColor: W.border, background: '#fff' }}>
        <button onClick={onBack} className="text-xs font-bold flex items-center gap-1" style={{ color: W.muted }}>← Retour</button>
        <span className="font-mono text-[11px] px-2 py-0.5 rounded" style={{ background: W.bgSoft, color: W.muted }}>{p.id}</span>
        <h2 className="text-base font-black" style={{ color: W.text }}>{p.nom_commercial}</h2>
        <StatutBadge statut={p.statut} />
        <SanteBadge sante={p.sante_compte} />
        <button type="button" onClick={() => onEdit(p)} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: W.blueLt, color: W.blue }}><Edit2 size={12} /> Modifier</button>
      </div>

      <div className="p-5 space-y-4">
        <Card className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[13px]">
            <Info label="Catégorie" value={p.categorie} />
            <Info label="Sous-catégorie" value={p.sous_categorie} />
            <Info label="Ville" value={p.ville} />
            <Info label="Priorité" node={<PrioriteBadge priorite={p.priorite} />} />
            <Info label="Commission std" value={p.commission_standard != null && p.commission_standard !== '' ? `${Number(p.commission_standard)} %` : null} />
            <Info label="Responsable" value={p.responsable_emc} />
            <Info label="Contrat signé" value={p.contrat_signe ? 'Oui' : 'Non'} />
            <Info label="Expiration" value={fmtDate(p.date_expiration)} />
            <Info label="Dernier contact" value={fmtDate(p.dernier_contact)} />
            <Info label="Prochaine relance" value={fmtDate(p.prochaine_relance)} />
          </div>
          {(p.site_web || p.instagram || p.google_maps) && (
            <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t" style={{ borderColor: W.border }}>
              {p.site_web && <a href={p.site_web} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs" style={{ color: W.blue }}><Globe size={12} /> Site web</a>}
              {p.instagram && <a href={p.instagram} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs" style={{ color: W.blue }}><Instagram size={12} /> Instagram</a>}
              {p.google_maps && <a href={p.google_maps} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs" style={{ color: W.blue }}><MapPin size={12} /> Maps</a>}
            </div>
          )}
          {Array.isArray(p.tags) && p.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">{p.tags.map((t) => <span key={t} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: W.purpleLt, color: W.purple }}>{t}</span>)}</div>
          )}
          {p.notes && <p className="text-[13px] mt-3 pt-3 border-t" style={{ borderColor: W.border, color: W.textSoft }}>{p.notes}</p>}
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Section title="Contacts" icon={Phone} count={data.contacts.length}>
            {data.contacts.length === 0 ? <p className="text-xs" style={{ color: W.muted }}>Aucun contact.</p> : (
              <div className="space-y-2">{data.contacts.map((c) => (
                <div key={c.id} className="flex items-center gap-2 text-[13px]">
                  {c.contact_principal && <Star size={12} style={{ color: '#F59E0B' }} fill="#F59E0B" />}
                  <span className="font-semibold">{c.nom}</span>
                  {c.fonction && <span style={{ color: W.muted }}>· {c.fonction}</span>}
                  {c.telephone && <span style={{ color: W.muted }} className="ml-auto">{c.telephone}</span>}
                </div>
              ))}</div>
            )}
          </Section>
          <Section title="Catalogue" icon={Package} count={data.catalogue.length}>
            {data.catalogue.length === 0 ? <p className="text-xs" style={{ color: W.muted }}>Aucune offre.</p> : (
              <div className="space-y-2">{data.catalogue.map((c) => (
                <div key={c.id} className="flex items-center gap-2 text-[13px]">
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: W.tealLt, color: W.teal }}>{c.type_service}</span>
                  <span className="font-semibold truncate">{c.designation}</span>
                  <span className="ml-auto" style={{ color: W.muted }}>{fmtMAD(c.prix_public)} · {fmtPct(c.commission)}</span>
                </div>
              ))}</div>
            )}
          </Section>
          <Section title="Commissions" icon={CreditCard} count={data.commissions.length}>
            {data.commissions.length === 0 ? <p className="text-xs" style={{ color: W.muted }}>Aucune commission.</p> : (
              <div className="space-y-2">{data.commissions.map((c) => (
                <div key={c.id} className="flex items-center gap-2 text-[13px]">
                  <span style={{ color: W.muted }}>{fmtDate(c.date)}</span>
                  <span className="font-semibold truncate">{c.service || '—'}</span>
                  <span className="ml-auto font-bold" style={{ color: W.green }}>{fmtMAD(c.marge)}</span>
                  <PaiementBadge statut={c.statut_paiement} />
                </div>
              ))}</div>
            )}
          </Section>
          <Section title="Suivi commercial" icon={Activity} count={data.suivi.length}>
            {data.suivi.length === 0 ? <p className="text-xs" style={{ color: W.muted }}>Aucune interaction.</p> : (
              <div className="space-y-2">{data.suivi.map((s) => (
                <div key={s.id} className="text-[13px]">
                  <div className="flex items-center gap-2">
                    <span style={{ color: W.muted }}>{fmtDate(s.date_action)}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: W.blueLt, color: W.textSoft }}>{s.type_interaction}</span>
                    {s.responsable_emc && <span style={{ color: W.muted }}>· {s.responsable_emc}</span>}
                  </div>
                  {s.compte_rendu && <p style={{ color: W.textSoft }} className="mt-0.5">{s.compte_rendu}</p>}
                </div>
              ))}</div>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, node }) {
  return (
    <div>
      <p className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{label}</p>
      {node ? <div className="mt-0.5">{node}</div> : <p className="mt-0.5 font-semibold" style={{ color: value ? W.text : W.mutedLt }}>{value || '—'}</p>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  2 · CONTACTS
// ═══════════════════════════════════════════════════════════════════════════════
const BLANK_CONTACT = { partenaire_id: '', nom: '', fonction: '', telephone: '', whatsapp: false, email: '', langues: '', contact_principal: false, notes: '' };

function ContactsView({ partners }) {
  const [list, setList] = useState([]); const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(''); const [fPartner, setFPartner] = useState('');
  const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK_CONTACT); const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null); const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { const d = await api.get('/api/crm/partenaires/contacts'); setList(d.contacts || []); } catch { /* silent */ } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => list.filter((c) => {
    if (fPartner && c.partenaire_id !== fPartner) return false;
    if (search.trim() && !`${c.nom} ${c.email} ${c.partenaire_nom}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [list, search, fPartner]);

  const openAdd = () => { setEditing(null); setForm(BLANK_CONTACT); setModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...BLANK_CONTACT, ...c, whatsapp: !!c.whatsapp, contact_principal: !!c.contact_principal }); setModal(true); };
  const save = async () => {
    if (!form.partenaire_id || !form.nom?.trim()) return;
    setSaving(true);
    try {
      if (editing) await api.patch(`/api/crm/partenaires/contacts/${editing.id}`, form);
      else await api.post('/api/crm/partenaires/contacts', form);
      setModal(false); await load();
    } catch { /* silent */ } finally { setSaving(false); }
  };
  const del = async (id) => { setDeleting(true); try { await api.del(`/api/crm/partenaires/contacts/${id}`); setConfirmDel(null); await load(); } catch {/* */} finally { setDeleting(false); } };
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un contact…" />
        <FilterSelect value={fPartner} onChange={setFPartner} label="Partenaire"><option value="">Tous les partenaires</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.nom_commercial}</option>)}</FilterSelect>
        <AddButton onClick={openAdd} label="Nouveau contact" />
      </Toolbar>
      <div className="flex-1 overflow-auto p-4">
        {loading ? <Spinner /> : filtered.length === 0 ? <Empty icon={Phone} text="Aucun contact" onAdd={openAdd} /> : (
          <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((c) => (
              <Card key={c.id} className="p-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold truncate flex items-center gap-1.5" style={{ color: W.text }}>
                      {c.contact_principal && <Star size={13} style={{ color: '#F59E0B' }} fill="#F59E0B" />}{c.nom}
                    </p>
                    {c.fonction && <p className="text-[11px]" style={{ color: W.muted }}>{c.fonction}</p>}
                  </div>
                  <span className="font-mono text-[10px] shrink-0" style={{ color: W.mutedLt }}>{c.id}</span>
                </div>
                <p className="text-[11px] mb-2" style={{ color: W.blue }}>{c.partenaire_nom}</p>
                <div className="space-y-1 text-[11px]" style={{ color: W.muted }}>
                  {c.telephone && <p className="flex items-center gap-1.5"><Phone size={10} />{c.telephone}{c.whatsapp ? <MessageSquare size={10} style={{ color: W.green }} /> : null}</p>}
                  {c.email && <p className="flex items-center gap-1.5"><Mail size={10} />{c.email}</p>}
                  {c.langues && <p className="flex items-center gap-1.5"><Globe size={10} />{c.langues}</p>}
                </div>
                <div className="flex gap-2 mt-3 pt-3 border-t" style={{ borderColor: W.border }}>
                  <button type="button" onClick={() => openEdit(c)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold" style={{ background: W.blueLt, color: W.blue }}><Edit2 size={10} /> Modifier</button>
                  <button type="button" onClick={() => setConfirmDel(c)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold" style={{ background: W.redLt, color: W.red }}><Trash2 size={10} /> Supprimer</button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? `Modifier ${editing.id}` : 'Nouveau contact'}
        footer={<><CancelBtn onClick={() => setModal(false)} /><SaveBtn onClick={save} saving={saving} disabled={!form.partenaire_id || !form.nom?.trim()} label={editing ? 'Modifier' : 'Créer'} /></>}>
        <Field label="Partenaire *"><Select value={form.partenaire_id} onChange={(v) => set('partenaire_id', v)} options={partners.map((p) => ({ value: p.id, label: p.nom_commercial }))} /></Field>
        <Field label="Nom *"><TextInput value={form.nom} onChange={(v) => set('nom', v)} /></Field>
        <Field label="Fonction"><TextInput value={form.fonction} onChange={(v) => set('fonction', v)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Téléphone"><TextInput value={form.telephone} onChange={(v) => set('telephone', v)} /></Field>
          <Field label="Email"><TextInput type="email" value={form.email} onChange={(v) => set('email', v)} /></Field>
        </div>
        <Field label="Langues"><TextInput value={form.langues} onChange={(v) => set('langues', v)} placeholder="FR, EN, AR…" /></Field>
        <div className="flex gap-6 pt-1">
          <Checkbox checked={form.whatsapp} onChange={(v) => set('whatsapp', v)} label="WhatsApp" />
          <Checkbox checked={form.contact_principal} onChange={(v) => set('contact_principal', v)} label="Contact principal" />
        </div>
        <Field label="Notes"><textarea rows={2} value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} className={`${inputCls} resize-none`} style={inputStyle} /></Field>
      </Modal>
      <ConfirmDelete item={confirmDel} label={confirmDel?.nom} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  3 · CATALOGUE (8 service types, adaptive attributs)
// ═══════════════════════════════════════════════════════════════════════════════
function CatalogueView({ partners }) {
  const [list, setList] = useState([]); const [loading, setLoading] = useState(true);
  const [type, setType] = useState(''); const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ partenaire_id: '', type_service: '', designation: '', prix_public: '', prix_emc: '', conditions: '', attributs: {} });
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null); const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { const url = type ? `/api/crm/partenaires/catalogue?type_service=${encodeURIComponent(type)}` : '/api/crm/partenaires/catalogue'; const d = await api.get(url); setList(d.catalogue || []); }
    catch { /* silent */ } finally { setLoading(false); }
  }, [type]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => list.filter((c) => !search.trim() || `${c.designation} ${c.partenaire_nom}`.toLowerCase().includes(search.toLowerCase())), [list, search]);

  const openAdd = () => { setEditing(null); setForm({ partenaire_id: '', type_service: type || '', designation: '', prix_public: '', prix_emc: '', conditions: '', attributs: {} }); setModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...c, prix_public: c.prix_public ?? '', prix_emc: c.prix_emc ?? '', attributs: c.attributs || {} }); setModal(true); };
  const save = async () => {
    if (!form.partenaire_id || !form.type_service || !form.designation?.trim()) return;
    setSaving(true);
    try {
      if (editing) await api.patch(`/api/crm/partenaires/catalogue/${editing.id}`, form);
      else await api.post('/api/crm/partenaires/catalogue', form);
      setModal(false); await load();
    } catch { /* silent */ } finally { setSaving(false); }
  };
  const del = async (id) => { setDeleting(true); try { await api.del(`/api/crm/partenaires/catalogue/${id}`); setConfirmDel(null); await load(); } catch {/* */} finally { setDeleting(false); } };
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const setAttr = (k, v) => setForm((p) => ({ ...p, attributs: { ...p.attributs, [k]: v } }));
  const schema = PTN_ATTRIBUT_SCHEMAS[form.type_service] || [];

  // liveCommission for the form preview (mirrors the server formula, divide-by-zero safe)
  const liveComm = useMemo(() => {
    const pub = parseFloat(form.prix_public), emc = parseFloat(form.prix_emc);
    if (!Number.isFinite(pub) || pub === 0 || !Number.isFinite(emc)) return null;
    return Math.round((1 - emc / pub) * 100 * 100) / 100;
  }, [form.prix_public, form.prix_emc]);

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      {/* type tabs */}
      <div className="flex items-center gap-1.5 px-5 pt-3 overflow-x-auto border-b bg-[#fff]" style={{ borderColor: W.border }}>
        <TypeTab active={type === ''} onClick={() => setType('')}>Tous</TypeTab>
        {PTN_CATEGORIES.map((t) => <TypeTab key={t} active={type === t} onClick={() => setType(t)}>{t}</TypeTab>)}
      </div>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher une offre…" />
        <AddButton onClick={openAdd} label="Nouvelle offre" />
      </Toolbar>
      <div className="flex-1 overflow-auto p-4">
        {loading ? <Spinner /> : filtered.length === 0 ? <Empty icon={Package} text="Aucune offre" onAdd={openAdd} /> : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead><tr className="border-b" style={{ borderColor: W.border, background: W.bgSoft }}>
                  <Th>Type</Th><Th>Partenaire</Th><Th>Désignation</Th><Th>Prix public</Th><Th>Prix EMC</Th><Th>Commission</Th><Th></Th>
                </tr></thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.id} className="border-b hover:bg-[#FAFAFA]" style={{ borderColor: W.border }}>
                      <Td><span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: W.tealLt, color: W.teal }}>{c.type_service}</span></Td>
                      <Td>{c.partenaire_nom || '—'}</Td>
                      <Td className="font-semibold">{c.designation}</Td>
                      <Td>{fmtMAD(c.prix_public)}</Td>
                      <Td>{fmtMAD(c.prix_emc)}</Td>
                      <Td><span className="font-bold" style={{ color: c.commission != null ? W.green : W.mutedLt }}>{fmtPct(c.commission)}</span></Td>
                      <Td>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => openEdit(c)} className="p-1.5 rounded-lg" style={{ background: W.blueLt, color: W.blue }}><Edit2 size={13} /></button>
                          <button type="button" onClick={() => setConfirmDel(c)} className="p-1.5 rounded-lg" style={{ background: W.redLt, color: W.red }}><Trash2 size={13} /></button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} wide title={editing ? 'Modifier l’offre' : 'Nouvelle offre'}
        footer={<><CancelBtn onClick={() => setModal(false)} /><SaveBtn onClick={save} saving={saving} disabled={!form.partenaire_id || !form.type_service || !form.designation?.trim()} label={editing ? 'Modifier' : 'Créer'} /></>}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Partenaire *"><Select value={form.partenaire_id} onChange={(v) => set('partenaire_id', v)} options={partners.map((p) => ({ value: p.id, label: p.nom_commercial }))} /></Field>
          <Field label="Type de service *"><Select value={form.type_service} onChange={(v) => setForm((p) => ({ ...p, type_service: v, attributs: {} }))} options={[...PTN_CATEGORIES]} /></Field>
          <div className="md:col-span-2"><Field label="Désignation *"><TextInput value={form.designation} onChange={(v) => set('designation', v)} /></Field></div>
          <Field label="Prix public (MAD)"><TextInput type="number" value={form.prix_public} onChange={(v) => set('prix_public', v)} /></Field>
          <Field label="Prix EMC (MAD)"><TextInput type="number" value={form.prix_emc} onChange={(v) => set('prix_emc', v)} /></Field>
        </div>
        <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl" style={{ background: W.bgSoft, color: W.textSoft }}>
          <Filter size={12} /> Commission calculée : <span className="font-black" style={{ color: liveComm != null ? W.green : W.mutedLt }}>{fmtPct(liveComm)}</span>
          <span style={{ color: W.mutedLt }}>= 1 − (prix EMC / prix public)</span>
        </div>
        {schema.length > 0 && (
          <div className="pt-1">
            <p className="text-[10px] font-black uppercase tracking-wider mb-2" style={{ color: W.muted }}>Attributs · {form.type_service}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {schema.map((f) => (
                <div key={f.key}>
                  {f.type === 'bool' ? (
                    <div className="pt-5"><Checkbox checked={form.attributs?.[f.key]} onChange={(v) => setAttr(f.key, v)} label={f.label} /></div>
                  ) : (
                    <Field label={f.label}><TextInput type={f.type === 'number' ? 'number' : 'text'} value={form.attributs?.[f.key] ?? ''} onChange={(v) => setAttr(f.key, v)} /></Field>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        <Field label="Conditions"><textarea rows={2} value={form.conditions || ''} onChange={(e) => set('conditions', e.target.value)} className={`${inputCls} resize-none`} style={inputStyle} /></Field>
      </Modal>
      <ConfirmDelete item={confirmDel} label={confirmDel?.designation} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

function TypeTab({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick}
      className="px-3 py-2 text-xs font-bold whitespace-nowrap border-b-2 -mb-px transition-colors"
      style={{ borderColor: active ? W.dark : 'transparent', color: active ? W.text : W.muted }}>
      {children}
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  4 · COMMISSIONS
// ═══════════════════════════════════════════════════════════════════════════════
function CommissionsView({ partners }) {
  const [list, setList] = useState([]); const [loading, setLoading] = useState(true);
  const [fPartner, setFPartner] = useState(''); const [fStatut, setFStatut] = useState('');
  const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ date: toInputDate(new Date()), partenaire_id: '', service: '', prix_achat: '', prix_vente: '', statut_paiement: 'Dû' });
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null); const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (fPartner) qs.set('partenaire_id', fPartner);
    if (fStatut) qs.set('statut_paiement', fStatut);
    if (from) qs.set('from', from); if (to) qs.set('to', to);
    try { const d = await api.get(`/api/crm/partenaires/commissions?${qs}`); setList(d.commissions || []); } catch {/* */} finally { setLoading(false); }
  }, [fPartner, fStatut, from, to]);
  useEffect(() => { load(); }, [load]);

  const totals = useMemo(() => list.reduce((a, c) => ({ ca: a.ca + Number(c.prix_vente || 0), marge: a.marge + Number(c.marge || 0) }), { ca: 0, marge: 0 }), [list]);

  const openAdd = () => { setEditing(null); setForm({ date: toInputDate(new Date()), partenaire_id: '', service: '', prix_achat: '', prix_vente: '', statut_paiement: 'Dû' }); setModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...c, date: toInputDate(c.date), prix_achat: c.prix_achat ?? '', prix_vente: c.prix_vente ?? '' }); setModal(true); };
  const save = async () => {
    if (!form.partenaire_id) return;
    setSaving(true);
    try {
      if (editing) await api.patch(`/api/crm/partenaires/commissions/${editing.id}`, form);
      else await api.post('/api/crm/partenaires/commissions', form);
      setModal(false); await load();
    } catch {/* */} finally { setSaving(false); }
  };
  const del = async (id) => { setDeleting(true); try { await api.del(`/api/crm/partenaires/commissions/${id}`); setConfirmDel(null); await load(); } catch {/* */} finally { setDeleting(false); } };
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <Toolbar>
        <FilterSelect value={fPartner} onChange={setFPartner} label="Partenaire"><option value="">Tous les partenaires</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.nom_commercial}</option>)}</FilterSelect>
        <FilterSelect value={fStatut} onChange={setFStatut} label="Paiement"><option value="">Tout statut</option>{PTN_STATUTS_PAIEMENT.map((s) => <option key={s} value={s}>{s}</option>)}</FilterSelect>
        <label className="text-[11px]" style={{ color: W.muted }}>Du</label>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="px-2 py-1.5 rounded-lg text-xs outline-none" style={inputStyle} />
        <label className="text-[11px]" style={{ color: W.muted }}>au</label>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-2 py-1.5 rounded-lg text-xs outline-none" style={inputStyle} />
        <AddButton onClick={openAdd} label="Nouvelle commission" />
      </Toolbar>

      <div className="flex gap-3 px-5 py-3 border-b" style={{ borderColor: W.border, background: W.bgSoft }}>
        <Kpi label="CA (sélection)" value={fmtMAD(totals.ca)} />
        <Kpi label="Marge (sélection)" value={fmtMAD(totals.marge)} color={W.green} />
        <Kpi label="Taux marge moyen" value={totals.ca ? fmtPct((totals.marge / totals.ca) * 100) : '—'} />
      </div>

      <div className="flex-1 overflow-auto p-4">
        {loading ? <Spinner /> : list.length === 0 ? <Empty icon={CreditCard} text="Aucune commission" onAdd={openAdd} /> : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead><tr className="border-b" style={{ borderColor: W.border, background: W.bgSoft }}>
                  <Th>Date</Th><Th>Partenaire</Th><Th>Service</Th><Th>Prix achat</Th><Th>Prix vente</Th><Th>Marge</Th><Th>% Marge</Th><Th>Paiement</Th><Th></Th>
                </tr></thead>
                <tbody>
                  {list.map((c) => (
                    <tr key={c.id} className="border-b hover:bg-[#FAFAFA]" style={{ borderColor: W.border }}>
                      <Td>{fmtDate(c.date)}</Td>
                      <Td>{c.partenaire_nom || '—'}</Td>
                      <Td className="font-semibold">{c.service || '—'}</Td>
                      <Td>{fmtMAD(c.prix_achat)}</Td>
                      <Td>{fmtMAD(c.prix_vente)}</Td>
                      <Td><span className="font-bold" style={{ color: W.green }}>{fmtMAD(c.marge)}</span></Td>
                      <Td>{fmtPct(c.pourcentage_marge)}</Td>
                      <Td><PaiementBadge statut={c.statut_paiement} /></Td>
                      <Td>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => openEdit(c)} className="p-1.5 rounded-lg" style={{ background: W.blueLt, color: W.blue }}><Edit2 size={13} /></button>
                          <button type="button" onClick={() => setConfirmDel(c)} className="p-1.5 rounded-lg" style={{ background: W.redLt, color: W.red }}><Trash2 size={13} /></button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Modifier la commission' : 'Nouvelle commission'}
        footer={<><CancelBtn onClick={() => setModal(false)} /><SaveBtn onClick={save} saving={saving} disabled={!form.partenaire_id} label={editing ? 'Modifier' : 'Créer'} /></>}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date"><TextInput type="date" value={form.date} onChange={(v) => set('date', v)} /></Field>
          <Field label="Statut paiement"><Select value={form.statut_paiement} onChange={(v) => set('statut_paiement', v)} options={[...PTN_STATUTS_PAIEMENT]} placeholder="—" /></Field>
        </div>
        <Field label="Partenaire *"><Select value={form.partenaire_id} onChange={(v) => set('partenaire_id', v)} options={partners.map((p) => ({ value: p.id, label: p.nom_commercial }))} /></Field>
        <Field label="Service"><TextInput value={form.service} onChange={(v) => set('service', v)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prix achat (MAD)"><TextInput type="number" value={form.prix_achat} onChange={(v) => set('prix_achat', v)} /></Field>
          <Field label="Prix vente (MAD)"><TextInput type="number" value={form.prix_vente} onChange={(v) => set('prix_vente', v)} /></Field>
        </div>
        <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl" style={{ background: W.bgSoft, color: W.textSoft }}>
          Marge = <span className="font-black" style={{ color: W.green }}>{fmtMAD((parseFloat(form.prix_vente) || 0) - (parseFloat(form.prix_achat) || 0))}</span>
        </div>
      </Modal>
      <ConfirmDelete item={confirmDel} label={confirmDel?.service || 'cette commission'} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

function Kpi({ label, value, color }) {
  return (
    <div className="px-3 py-1.5 rounded-lg bg-[#fff] border" style={{ borderColor: W.border }}>
      <p className="text-[9px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{label}</p>
      <p className="text-sm font-black" style={{ color: color || W.text }}>{value}</p>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  5 · DEVIS (interactive editor + PDF)
// ═══════════════════════════════════════════════════════════════════════════════
function DevisView({ partners }) {
  const [list, setList] = useState([]); const [loading, setLoading] = useState(true);
  const [catalogue, setCatalogue] = useState([]);
  const [editor, setEditor] = useState(null); // null | { id?, ...devis }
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

  // Pick a catalogue product → auto-fill fournisseur, désignation, prices, catégorie.
  const pickProduct = (i, catId) => {
    const item = catalogue.find((c) => String(c.id) === String(catId));
    if (!item) { setLine(i, 'catalogue_id', ''); return; }
    setLignes((p) => p.map((l, idx) => idx === i ? {
      ...l, catalogue_id: item.id, categorie_service: item.type_service, fournisseur: item.partenaire_nom || '',
      designation_produit: item.designation, prix_u_achat: item.prix_emc ?? '', prix_u_vente: item.prix_public ?? '',
    } : l));
  };

  // Live totals (mirrors server formula).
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

function TotalRow({ label, value, big, color }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className={`${big ? 'text-sm font-black' : 'text-xs'}`} style={{ color: big ? W.text : W.muted }}>{label}</span>
      <span className={`${big ? 'text-base font-black' : 'text-sm font-bold'}`} style={{ color: color || W.text }}>{value}</span>
    </div>
  );
}

// branded client-side PDF (same approach as the rest of the CRM exports)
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

// ═══════════════════════════════════════════════════════════════════════════════
//  6 · SUIVI COMMERCIAL
// ═══════════════════════════════════════════════════════════════════════════════
function SuiviView({ partners }) {
  const [list, setList] = useState([]); const [loading, setLoading] = useState(true);
  const [fPartner, setFPartner] = useState(''); const [fResp, setFResp] = useState('');
  const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ date_action: toInputDate(new Date()), partenaire_id: '', type_interaction: '', compte_rendu: '', responsable_emc: '', date_relance: '' });
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null); const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (fPartner) qs.set('partenaire_id', fPartner); if (fResp) qs.set('responsable', fResp);
    try { const d = await api.get(`/api/crm/partenaires/suivi?${qs}`); setList(d.suivi || []); } catch {/* */} finally { setLoading(false); }
  }, [fPartner, fResp]);
  useEffect(() => { load(); }, [load]);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const isOverdue = (d) => { if (!d) return false; const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime() < today.getTime(); };

  const openAdd = () => { setEditing(null); setForm({ date_action: toInputDate(new Date()), partenaire_id: '', type_interaction: '', compte_rendu: '', responsable_emc: '', date_relance: '' }); setModal(true); };
  const openEdit = (s) => { setEditing(s); setForm({ ...s, date_action: toInputDate(s.date_action), date_relance: toInputDate(s.date_relance) }); setModal(true); };
  const save = async () => {
    if (!form.partenaire_id) return;
    setSaving(true);
    try {
      if (editing) await api.patch(`/api/crm/partenaires/suivi/${editing.id}`, form);
      else await api.post('/api/crm/partenaires/suivi', form);
      setModal(false); await load();
    } catch {/* */} finally { setSaving(false); }
  };
  const del = async (id) => { setDeleting(true); try { await api.del(`/api/crm/partenaires/suivi/${id}`); setConfirmDel(null); await load(); } catch {/* */} finally { setDeleting(false); } };
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="h-full flex flex-col" style={{ background: W.bg }}>
      <Toolbar>
        <FilterSelect value={fPartner} onChange={setFPartner} label="Partenaire"><option value="">Tous les partenaires</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.nom_commercial}</option>)}</FilterSelect>
        <FilterSelect value={fResp} onChange={setFResp} label="Responsable"><option value="">Tous responsables</option>{PTN_RESPONSABLES.map((r) => <option key={r} value={r}>{r}</option>)}</FilterSelect>
        <AddButton onClick={openAdd} label="Nouvelle interaction" />
      </Toolbar>
      <div className="flex-1 overflow-auto p-4">
        {loading ? <Spinner /> : list.length === 0 ? <Empty icon={Activity} text="Aucune interaction" onAdd={openAdd} /> : (
          <div className="space-y-2 max-w-3xl">
            {list.map((s) => (
              <Card key={s.id} className="p-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold" style={{ color: W.text }}>{fmtDate(s.date_action)}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: W.blueLt, color: W.textSoft }}>{s.type_interaction || '—'}</span>
                  <span className="text-xs font-semibold" style={{ color: W.blue }}>{s.partenaire_nom}</span>
                  {s.responsable_emc && <span className="text-[11px]" style={{ color: W.muted }}>· {s.responsable_emc}</span>}
                  {s.date_relance && (
                    <span className="ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
                      style={{ background: isOverdue(s.date_relance) ? W.redLt : W.greenLt, color: isOverdue(s.date_relance) ? W.red : W.green }}>
                      {isOverdue(s.date_relance) && <AlertTriangle size={10} />} Relance {fmtDate(s.date_relance)}
                    </span>
                  )}
                </div>
                {s.compte_rendu && <p className="text-[13px] mt-2" style={{ color: W.textSoft }}>{s.compte_rendu}</p>}
                <div className="flex gap-2 mt-3 pt-2 border-t" style={{ borderColor: W.border }}>
                  <button type="button" onClick={() => openEdit(s)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold" style={{ background: W.blueLt, color: W.blue }}><Edit2 size={10} /> Modifier</button>
                  <button type="button" onClick={() => setConfirmDel(s)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold" style={{ background: W.redLt, color: W.red }}><Trash2 size={10} /> Supprimer</button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Modifier l’interaction' : 'Nouvelle interaction'}
        footer={<><CancelBtn onClick={() => setModal(false)} /><SaveBtn onClick={save} saving={saving} disabled={!form.partenaire_id} label={editing ? 'Modifier' : 'Créer'} /></>}>
        <Field label="Partenaire *"><Select value={form.partenaire_id} onChange={(v) => set('partenaire_id', v)} options={partners.map((p) => ({ value: p.id, label: p.nom_commercial }))} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date action"><TextInput type="date" value={form.date_action} onChange={(v) => set('date_action', v)} /></Field>
          <Field label="Type d'interaction"><Select value={form.type_interaction} onChange={(v) => set('type_interaction', v)} options={[...PTN_TYPE_INTERACTIONS]} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Responsable EMC"><Select value={form.responsable_emc} onChange={(v) => set('responsable_emc', v)} options={[...PTN_RESPONSABLES]} /></Field>
          <Field label="Date de relance"><TextInput type="date" value={form.date_relance} onChange={(v) => set('date_relance', v)} /></Field>
        </div>
        <Field label="Compte rendu"><textarea rows={3} value={form.compte_rendu || ''} onChange={(e) => set('compte_rendu', e.target.value)} className={`${inputCls} resize-none`} style={inputStyle} /></Field>
      </Modal>
      <ConfirmDelete item={confirmDel} label="cette interaction" onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel.id)} deleting={deleting} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  7 · DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════
function DashboardView() {
  const [d, setD] = useState(null); const [loading, setLoading] = useState(true);
  useEffect(() => { (async () => { setLoading(true); try { setD(await api.get('/api/crm/partenaires/dashboard')); } catch {/* */} finally { setLoading(false); } })(); }, []);

  if (loading) return <div className="h-full" style={{ background: W.bg }}><Spinner /></div>;
  if (!d) return <div className="p-6"><p className="text-sm" style={{ color: W.muted }}>Données indisponibles.</p></div>;

  const cards = [
    { label: 'Total Partenaires', value: d.total_partenaires, icon: Users, color: W.blue },
    { label: 'Partenaires Actifs', value: d.partenaires_actifs, icon: CheckCircle2, color: W.green },
    { label: 'Prospects en Discussion', value: d.prospects_discussion, icon: MessageSquare, color: W.orange },
    { label: "Chiffre d'Affaires Global", value: fmtMAD(d.chiffre_affaires_global), icon: CreditCard, color: W.text },
    { label: 'Marge Totale Générée', value: fmtMAD(d.marge_totale), icon: Activity, color: W.green },
    { label: 'Taux de Marge Moyen', value: fmtPct(d.taux_marge_moyen), icon: Filter, color: W.purple },
  ];

  return (
    <div className="h-full overflow-auto p-5 space-y-4" style={{ background: W.bg }}>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {cards.map((c) => (
          <Card key={c.label} className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{c.label}</p>
              <c.icon size={16} style={{ color: c.color }} />
            </div>
            <p className="text-2xl font-black mt-2" style={{ color: c.color }}>{c.value}</p>
          </Card>
        ))}
      </div>

      {d.relances_en_retard > 0 && (
        <Card className="p-4 flex items-center gap-2" style={{ borderColor: W.red }}>
          <AlertTriangle size={16} style={{ color: W.red }} />
          <span className="text-sm font-bold" style={{ color: W.red }}>{d.relances_en_retard} relance(s) en retard</span>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b text-sm font-bold" style={{ borderColor: W.border, color: W.text }}>Top partenaires (CA)</div>
          <div className="p-4">
            {(!d.top_partenaires || d.top_partenaires.length === 0) ? <p className="text-xs" style={{ color: W.muted }}>Aucune donnée.</p> : (
              <div className="space-y-2">{d.top_partenaires.map((t) => (
                <div key={t.partenaire_id} className="flex items-center gap-2 text-[13px]">
                  <span className="font-semibold truncate">{t.nom_commercial || t.partenaire_id}</span>
                  <span className="ml-auto font-bold">{fmtMAD(t.ca)}</span>
                  <span className="font-bold" style={{ color: W.green }}>({fmtMAD(t.marge)})</span>
                </div>
              ))}</div>
            )}
          </div>
        </Card>
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b text-sm font-bold" style={{ borderColor: W.border, color: W.text }}>Répartition par catégorie</div>
          <div className="p-4">
            {(!d.par_categorie || d.par_categorie.length === 0) ? <p className="text-xs" style={{ color: W.muted }}>Aucune donnée.</p> : (
              <div className="space-y-2">{d.par_categorie.map((c) => (
                <div key={c.categorie} className="flex items-center gap-2 text-[13px]">
                  <span className="font-semibold">{c.categorie}</span>
                  <span className="ml-auto font-bold">{c.cnt}</span>
                </div>
              ))}</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
