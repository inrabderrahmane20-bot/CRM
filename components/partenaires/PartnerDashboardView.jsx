'use client';

import React, { useState, useEffect } from 'react';
import { Users, CheckCircle2, MessageSquare, CreditCard, Activity, Filter, AlertTriangle } from 'lucide-react';
import { Card, Spinner, api, fmtMAD, fmtPct, W } from '@/lib/partenaires-ux';

function PartnerDashboardView() {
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

export { PartnerDashboardView };
export default PartnerDashboardView;
