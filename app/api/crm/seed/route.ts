import { NextResponse } from 'next/server';
import { requireTenant, isSuperAdmin } from '@/packages/auth/src';
import { ensureCrmSchema, ensureTenantSchema } from '@/packages/database/src';
import { query } from '@/packages/database/src/pool';

export const dynamic = 'force-dynamic';

const CONTACTS = [
  { full_name: 'Fatima Zahra El Idrissi', email: 'fatima.zahra@riyadhdiamond.com', phone: '+212661234567', source: 'manual', status: 'active', is_vip: 1, notes: 'VIP client - Royal Marrakech events', city: 'Marrakech', region: 'Marrakech-Safi' },
  { full_name: 'Youssef Benali', email: 'y.benali@atlas-explore.ma', phone: '+212672345678', source: 'webhook', status: 'active', is_vip: 0, notes: 'Atlas Excursions - key contact for hiking packages', city: 'Marrakech', region: 'Marrakech-Safi' },
  { full_name: 'Amina Chaoui', email: 'amina@chaoui-events.com', phone: '+212683456789', source: 'manual', status: 'active', is_vip: 1, notes: 'Top wedding planner - brings 20+ bookings/year', city: 'Casablanca', region: 'Casablanca-Settat' },
  { full_name: 'Omar Fassi Fihri', email: 'omar@fassifihri-law.ma', phone: '+212694567890', source: 'booking', status: 'active', is_vip: 0, notes: 'Corporate retreats - Q4 planner', city: 'Rabat', region: 'Rabat-Salé-Kénitra' },
  { full_name: 'Salma Bennani', email: 'salma@bennani-travel.com', phone: '+212615678901', source: 'connector', status: 'active', is_vip: 0, notes: 'Bennani Travel Agency - group bookings', city: 'Fès', region: 'Fès-Meknès' },
  { full_name: 'Karim Idrissi', email: 'karim@idrissi-corp.com', phone: '+212626789012', source: 'manual', status: 'pending_confirmation', is_vip: 0, notes: 'New corporate lead - needs follow up', city: 'Tanger', region: 'Tanger-Tétouan-Al Hoceïma' },
  { full_name: 'Nadia El Mansouri', email: 'nadia@mansouri-wellness.com', phone: '+212637890123', source: 'booking', status: 'active', is_vip: 1, notes: 'Wellness retreats - premium client', city: 'Agadir', region: 'Souss-Massa' },
  { full_name: 'Hassan Tazi', email: 'hassan@tazi-holding.com', phone: '+212648901234', source: 'manual', status: 'active', is_vip: 0, notes: 'Annual company seminar - 80 pax', city: 'Marrakech', region: 'Marrakech-Safi' },
  { full_name: 'Leila Alami', email: 'leila@alami-design.ma', phone: '+212659012345', source: 'webhook', status: 'active', is_vip: 0, notes: 'Interior design firm - decor partnerships', city: 'Casablanca', region: 'Casablanca-Settat' },
  { full_name: 'Rachid Bouazza', email: 'rachid@bouazza-tourism.ma', phone: '+212660123456', source: 'booking', status: 'active', is_vip: 0, notes: 'Desert tours - Sahara partnerships', city: 'Ouarzazate', region: 'Drâa-Tafilalet' },
  { full_name: 'Meryem Tazi', email: 'meryem@tazi-gastro.com', phone: '+212671123456', source: 'import', status: 'active', is_vip: 0, notes: 'Catering services - reliable partner', city: 'Marrakech', region: 'Marrakech-Safi' },
  { full_name: 'Ahmed Soultani', email: 'ahmed@soultani-tech.com', phone: '+212682234567', source: 'manual', status: 'inactive', is_vip: 0, notes: 'IT solutions - last project was 6 months ago', city: 'Marrakech', region: 'Marrakech-Safi' },
];

const DEALS = [
  { title: 'Mariage El Idrissi - Royal Palm', contact_idx: 0, stage_id: 4, value: 185000, priority: 'high', notes: '3-day wedding, 200 guests, premium package' },
  { title: 'Séminaire Atlas 2025', contact_idx: 7, stage_id: 3, value: 95000, priority: 'medium', notes: 'Corporate retreat - 80 pax, 4 nights' },
  { title: 'Wellness Retreat Q4', contact_idx: 6, stage_id: 2, value: 120000, priority: 'high', notes: 'Premium wellness package - 30 participants' },
  { title: 'Team Building Benali', contact_idx: 1, stage_id: 1, value: 45000, priority: 'medium', notes: 'Atlas hiking + cultural activities' },
  { title: 'Event Chaoui - Gala Dinner', contact_idx: 2, stage_id: 5, value: 78000, priority: 'high', notes: 'Corporate gala - completed successfully' },
  { title: 'Voyage Groupe Fassi', contact_idx: 4, stage_id: 2, value: 62000, priority: 'low', notes: 'Group travel package - 45 clients' },
  { title: 'Conférence Soultani', contact_idx: 11, stage_id: 6, value: 25000, priority: 'low', notes: 'Cancelled - budget issues' },
];

const PARTNERS = [
  { id: 'PTN-001', nom_commercial: 'Riad Dar Anika', categorie: 'Hébergement', ville: 'Marrakech', statut: 'Actif', priorite: 'P1', commission_standard: 15, notes: 'Premium riad in Medina - excellent service' },
  { id: 'PTN-002', nom_commercial: 'Atlas Sky Adventures', categorie: 'Activités', ville: 'Marrakech', statut: 'Actif', priorite: 'P1', commission_standard: 20, notes: 'Top-rated adventure company - paragliding, hiking' },
  { id: 'PTN-003', nom_commercial: 'Catering Royal', categorie: 'Restauration', ville: 'Casablanca', statut: 'Actif', priorite: 'P2', commission_standard: 12, notes: 'High-end catering for events' },
  { id: 'PTN-004', nom_commercial: 'DJ Pulse Maroc', categorie: 'Musique & Animation', ville: 'Marrakech', statut: 'Actif', priorite: 'P2', commission_standard: 18, notes: 'Best DJ for weddings in Marrakech' },
  { id: 'PTN-005', nom_commercial: 'Studio Photo Atlas', categorie: 'Photo & Vidéo', ville: 'Marrakech', statut: 'En discussion', priorite: 'P3', commission_standard: 10, notes: 'New partnership - testing quality' },
  { id: 'PTN-006', nom_commercial: 'Spa Les Jardins', categorie: 'Bien-être', ville: 'Essaouira', statut: 'Actif', priorite: 'P2', commission_standard: 15, notes: 'Coastal wellness retreats' },
];

const SUPPLIERS = [
  { name: 'Transport Atlas', contact_name: 'Mohammed Ait Baha', email: 'contact@transportatlas.ma', phone: '+212524331122', city: 'Marrakech', category: 'Transport', status: 'active', notes: 'Fleet of luxury minibuses and 4x4s' },
  { name: 'Fleurs du Souss', contact_name: 'Khadija Ait Oussem', email: 'fleurs@souss-flowers.com', phone: '+212524442233', city: 'Agadir', category: 'Décoration', status: 'active', notes: 'Fresh flowers and event decoration' },
  { name: 'TechAV Solutions', contact_name: 'Said Mouline', email: 'solutions@techav.ma', phone: '+212524553344', city: 'Casablanca', category: 'Audio/Visuel', status: 'active', notes: 'Sound, lighting, and LED screens' },
];

const INTERACTIONS = [
  { contact_idx: 0, type: 'call', content: 'Discussed wedding menu options. Client wants traditional Moroccan + French fusion. Need to send updated pricing by Friday.' },
  { contact_idx: 0, type: 'email', content: 'Sent final contract for Mariage El Idrissi. Awaiting signature and 30% deposit.' },
  { contact_idx: 2, type: 'meeting', content: 'Met at Casablanca office. Discussed Q4 event calendar. She has 3 galas planned for December.' },
  { contact_idx: 7, type: 'call', content: 'Confirmed seminar dates: 15-19 March 2025. Need to book Atlas hotel + transport.' },
  { contact_idx: 6, type: 'email', content: 'Wellness retreat proposal sent. Includes yoga, spa, cooking classes. 5-day package at 4000 MAD/person.' },
  { contact_idx: 1, type: 'note', content: 'Atlas Excursions updated their pricing for 2025. New hiking packages start at 800 MAD/person.' },
  { contact_idx: 4, type: 'call', content: 'Group booking confirmed for 45 people. Fès to Marrakech circuit. 5 nights, full board.' },
  { contact_idx: 3, type: 'meeting', content: 'Corporate retreat planning meeting. Budget confirmed at 95,000 MAD. 80 pax, 4 nights Atlas.' },
];

const PARTNER_CONTACTS = [
  { partenaire_idx: 0, nom: 'Karim Benjelloun', fonction: 'Directeur Général', telephone: '+212524381100', email: 'karim@riyadhdarneka.com', whatsapp: 1, contact_principal: 1, langues: 'Français, Arabe, Anglais' },
  { partenaire_idx: 0, nom: 'Sara Alaoui', fonction: 'Responsable Reservations', telephone: '+212524381101', email: 'sara@riyadhdarneka.com', whatsapp: 1, contact_principal: 0, langues: 'Français, Arabe' },
  { partenaire_idx: 1, nom: 'Ahmed Ouaziz',fonction: 'Guide Principal', telephone: '+212661223344', email: 'ahmed@atlassky.com', whatsapp: 1, contact_principal: 1, langues: 'Français, Amazigh, Anglais' },
  { partenaire_idx: 2, nom: 'Fatima Zahra Bennani', fonction: 'Chef Cuisinier', telephone: '+212662334455', email: 'fatima@royalcatering.ma', whatsapp: 0, contact_principal: 1, langues: 'Français, Arabe' },
];

const CATALOGUE = [
  { partenaire_idx: 0, type_service: 'Hébergement', designation: 'Suite Royale', prix_public: 3500, prix_emc: 2800, conditions: 'Min 2 nuits' },
  { partenaire_idx: 0, type_service: 'Hébergement', designation: 'Chambre Standard', prix_public: 1200, prix_emc: 960, conditions: 'Min 1 nuit' },
  { partenaire_idx: 0, type_service: 'Hébergement', designation: 'Appartement Familial', prix_public: 4500, prix_emc: 3600, conditions: 'Min 3 nuits' },
  { partenaire_idx: 1, type_service: 'Activité', designation: 'Paragliding Atlas', prix_public: 1200, prix_emc: 960, conditions: 'Durée 2h, réservation 48h avant' },
  { partenaire_idx: 1, type_service: 'Activité', designation: 'Randonnée Ourika', prix_public: 650, prix_emc: 520, conditions: 'Journée complète, déjeuner inclus' },
  { partenaire_idx: 1, type_service: 'Activité', designation: 'Quad Désert', prix_public: 800, prix_emc: 640, conditions: 'Demi-journée, permis requis' },
  { partenaire_idx: 2, type_service: 'Traiteur', designation: 'Menu Royal', prix_public: 450, prix_emc: 380, conditions: 'Min 50 couverts' },
  { partenaire_idx: 2, type_service: 'Traiteur', designation: 'Cocktail Standing', prix_public: 280, prix_emc: 224, conditions: 'Min 30 personnes' },
];

const COMMISSIONS = [
  { partenaire_idx: 0, date: '2025-01-10', service: 'Suite Royale - 3 nuits', prix_achat: 8400, prix_vente: 10500, statut_paiement: 'Payé' },
  { partenaire_idx: 0, date: '2025-02-15', service: 'Appartement Familial - 5 nuits', prix_achat: 18000, prix_vente: 22500, statut_paiement: 'Payé' },
  { partenaire_idx: 1, date: '2025-01-20', service: 'Paragliding Atlas x8', prix_achat: 7680, prix_vente: 9600, statut_paiement: 'Payé' },
  { partenaire_idx: 2, date: '2025-03-01', service: 'Menu Royal x120', prix_achat: 45600, prix_vente: 54000, statut_paiement: 'Dû' },
  { partenaire_idx: 3, date: '2025-02-28', service: 'DJ Wedding Idrissi', prix_achat: 15000, prix_vente: 20000, statut_paiement: 'Payé' },
];

const SUIVI = [
  { partenaire_idx: 0, date_action: '2025-03-01', type_interaction: 'Appel', compte_rendu: 'Discussing new partnership terms for 2025 season. Rate card updated.', responsable_emc: 'Widad', date_relance: '2025-03-15' },
  { partenaire_idx: 1, date_action: '2025-02-20', type_interaction: 'Visite', compte_rendu: 'Site visit at Atlas base camp. Quality excellent. Ready to scale.', responsable_emc: 'Younes', date_relance: '2025-04-01' },
  { partenaire_idx: 2, date_action: '2025-03-05', type_interaction: 'Email', compte_rendu: 'Sent new catering menu. Awaiting feedback for spring events.', responsable_emc: 'Widad', date_relance: '2025-03-20' },
  { partenaire_idx: 4, date_action: '2025-03-10', type_interaction: 'Réunion', compte_rendu: 'First meeting - portfolio review. Interesting photography style. Need to see more samples.', responsable_emc: 'Younes', date_relance: '2025-03-25' },
];

export async function POST() {
  try {
    const { session, tenantId } = await requireTenant();
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    // Check if already seeded
    const existing = await query('SELECT COUNT(*) as cnt FROM crm_contacts WHERE tenant_id = ?', [tenantId]) as any;
    if (existing?.[0]?.cnt > 0) {
      return NextResponse.json({ message: 'Database already has data. Skipping seed.', skipped: true });
    }

    // 1. Seed contacts
    const contactIds: number[] = [];
    for (const c of CONTACTS) {
      const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 30)]).join('');
      const r = await query(
        `INSERT INTO crm_contacts (tenant_id, client_code, full_name, email, phone, source, status, is_vip, notes, city, region)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [tenantId, code, c.full_name, c.email, c.phone, c.source, c.status, c.is_vip, c.notes, c.city, c.region]
      ) as any;
      contactIds.push(Number(r.insertId));
    }

    // 2. Seed deals
    for (const d of DEALS) {
      await query(
        `INSERT INTO crm_deals (tenant_id, contact_id, title, stage_id, value, priority, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [tenantId, contactIds[d.contact_idx], d.title, d.stage_id, d.value, d.priority, d.notes]
      );
    }

    // 3. Seed interactions
    for (const i of INTERACTIONS) {
      await query(
        `INSERT INTO crm_interactions (tenant_id, contact_id, type, content)
         VALUES (?, ?, ?, ?)`,
        [tenantId, contactIds[i.contact_idx], i.type, i.content]
      );
    }

    // 4. Seed partners
    for (const p of PARTNERS) {
      await query(
        `INSERT INTO ptn_partenaires (id, tenant_id, nom_commercial, categorie, ville, statut, priorite, commission_standard, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.id, tenantId, p.nom_commercial, p.categorie, p.ville, p.statut, p.priorite, p.commission_standard, p.notes]
      );
    }

    // 5. Seed partner contacts
    for (const pc of PARTNER_CONTACTS) {
      const r = await query(
        `INSERT INTO ptn_contacts (id, tenant_id, partenaire_id, nom, fonction, telephone, email, whatsapp, contact_principal, langues)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `CON-${String(Math.floor(Math.random() * 900) + 100)}`,
          tenantId,
          PARTNERS[pc.partenaire_idx].id,
          pc.nom, pc.fonction, pc.telephone, pc.email, pc.whatsapp, pc.contact_principal, pc.langues
        ]
      ) as any;
    }

    // 6. Seed catalogue
    for (const c of CATALOGUE) {
      await query(
        `INSERT INTO ptn_catalogue (tenant_id, partenaire_id, type_service, designation, prix_public, prix_emc, conditions)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [tenantId, PARTNERS[c.partenaire_idx].id, c.type_service, c.designation, c.prix_public, c.prix_emc, c.conditions]
      );
    }

    // 7. Seed commissions
    for (const c of COMMISSIONS) {
      await query(
        `INSERT INTO ptn_commissions (tenant_id, date, partenaire_id, service, prix_achat, prix_vente, statut_paiement)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [tenantId, c.date, PARTNERS[c.partenaire_idx].id, c.service, c.prix_achat, c.prix_vente, c.statut_paiement]
      );
    }

    // 8. Seed suivi
    for (const s of SUIVI) {
      await query(
        `INSERT INTO ptn_suivi_commercial (tenant_id, date_action, partenaire_id, type_interaction, compte_rendu, responsable_emc, date_relance)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [tenantId, s.date_action, PARTNERS[s.partenaire_idx].id, s.type_interaction, s.compte_rendu, s.responsable_emc, s.date_relance]
      );
    }

    return NextResponse.json({
      success: true,
      seeded: {
        contacts: CONTACTS.length,
        deals: DEALS.length,
        interactions: INTERACTIONS.length,
        partners: PARTNERS.length,
        partnerContacts: PARTNER_CONTACTS.length,
        catalogueItems: CATALOGUE.length,
        commissions: COMMISSIONS.length,
        followUps: SUIVI.length,
      },
    });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM seed]', err);
    return NextResponse.json({ error: 'Seed failed' }, { status: 500 });
  }
}
