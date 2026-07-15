'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Edit2, Star, Phone, Globe, Instagram, MapPin, Package, CreditCard, Activity } from 'lucide-react';
import { Card, Spinner, StatutBadge, PrioriteBadge, SanteBadge, PaiementBadge, api, fmtMAD, fmtPct, fmtDate, W } from '@/lib/partenaires-ux';

function Info({ label, value, node }) {
  return (
    <div>
      <p className="text-[10px] font-black uppercase tracking-wider" style={{ color: W.muted }}>{label}</p>
      {node ? <div className="mt-0.5">{node}</div> : <p className="mt-0.5 font-semibold" style={{ color: value ? W.text : W.mutedLt }}>{value || '—'}</p>}
    </div>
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

export { PartenaireDetail };
export default PartenaireDetail;
