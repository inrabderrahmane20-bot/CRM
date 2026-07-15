'use client';

import React from 'react';
import { PTN_CATEGORIES, PTN_VILLES, PTN_PRIORITES, PTN_STATUTS, PTN_RESPONSABLES } from '@/lib/partenaires';
import { Modal, Field, TextInput, Select, Checkbox, CancelBtn, SaveBtn, inputCls, inputStyle } from '@/lib/partenaires-ux';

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

export { PartnerModal };
export default PartnerModal;
