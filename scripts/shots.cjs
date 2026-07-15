/* eslint-disable */
// Local deployment verification + screenshots of every CRM view.
// Run: node scripts/shots.cjs   (Playwright resolved from the sibling Select project)
const { chromium } = require('C:/Users/inrab/Documents/GitHub/Select/node_modules/playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:3000';
const EMAIL = 'admin@example.com';
const PASSWORD = 'DemoPass12345';
const OUT = path.join(__dirname, '..', 'public', 'screenshots');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shot(page, name) {
  const file = path.join(OUT, name + '.png');
  await page.screenshot({ path: file, fullPage: true });
  console.log('  📸', name + '.png');
}

// Click a top-nav section by its visible label, then optional sub-view label.
async function go(page, sectionLabel, subLabel) {
  const sec = page.locator(`text=${sectionLabel}`).first();
  if (await sec.count()) { await sec.click({ timeout: 5000 }).catch(() => {}); await sleep(700); }
  if (subLabel) {
    const sub = page.locator(`text=${subLabel}`).first();
    if (await sub.count()) { await sub.click({ timeout: 5000 }).catch(() => {}); await sleep(700); }
  }
  await sleep(900);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const results = [];

  try {
    // 1) Sign-in page
    await page.goto(`${BASE}/account/signin`, { waitUntil: 'networkidle' });
    await sleep(500);
    await shot(page, '01-signin');

    // 2) Log in (verifies auth flow)
    await page.fill('#email', EMAIL);
    await page.fill('#password', PASSWORD);
    await Promise.all([
      page.waitForURL('**/crm**', { timeout: 20000 }).catch(() => {}),
      page.click('button[type=submit]'),
    ]);
    await sleep(2500); // let panel mount + crm_* tables bootstrap
    results.push('login: reached ' + page.url());

    // 3) Seed demo data via the authenticated API (verifies write endpoints)
    const post = async (url, body) => {
      const r = await ctx.request.post(`${BASE}${url}`, { data: body });
      return { status: r.status(), json: await r.json().catch(() => ({})) };
    };
    const c1 = await post('/api/crm/contacts', { full_name: 'Amine Tazi', email: 'amine@example.com', phone: '+212600112233', status: 'active', is_vip: true, city: 'Marrakech', notes: 'Client VIP — demande sur-mesure.' });
    const c2 = await post('/api/crm/contacts', { full_name: 'Sofia Bennani', email: 'sofia@example.com', phone: '+212611223344', status: 'pending_confirmation', city: 'Casablanca' });
    const c3 = await post('/api/crm/contacts', { full_name: 'Yassine El Idrissi', email: 'yassine@example.com', phone: '+212622334455', status: 'active', city: 'Rabat' });
    results.push(`contacts POST: ${c1.status}, ${c2.status}, ${c3.status}`);

    const cid = c1.json?.contact?.id;
    if (cid) {
      const i1 = await post(`/api/crm/contacts/${cid}/interactions`, { type: 'call', content: 'Appel de découverte — budget confirmé.' });
      results.push('interaction POST: ' + i1.status);
    }
    const d1 = await post('/api/crm/deals', { title: 'Séjour VIP 5 jours', contact_id: cid, value: 24000, priority: 'high', notes: 'Villa + chauffeur privé.' });
    const d2 = await post('/api/crm/deals', { title: 'Événement entreprise', value: 80000, priority: 'medium' });
    results.push(`deals POST: ${d1.status}, ${d2.status}`);

    const f1 = await post('/api/crm/fournisseurs', { name: 'Atlas Transport', contact_name: 'Karim', email: 'contact@atlas.ma', phone: '+212500000001', city: 'Marrakech', category: 'Transport' });
    const f2 = await post('/api/crm/fournisseurs', { name: 'Riad Lumière', contact_name: 'Nadia', email: 'hello@riadlumiere.ma', city: 'Marrakech', category: 'Hébergement' });
    results.push(`fournisseurs POST: ${f1.status}, ${f2.status}`);

    const p1 = await post('/api/integrations/partners', { business_name: 'Désert Tours', activity_type: 'Excursions', phone: '+212533445566', email: 'partner@deserttours.ma', manager_name: 'Hicham', city: 'Merzouga', description: 'Excursions désert haut de gamme.' });
    results.push('partner POST: ' + p1.status);

    // 4) Reload so the panel shows the seeded data
    await page.goto(`${BASE}/crm`, { waitUntil: 'networkidle' });
    await sleep(2500);

    // 5) Screenshot every section + key sub-views
    await go(page, 'Tableau de bord');                 await shot(page, '02-dashboard');
    await go(page, 'Clients', 'Tous les clients');     await shot(page, '03-clients-all');
    await go(page, 'Clients', 'Clients VIP');          await shot(page, '04-clients-vip');
    await go(page, 'Partenaires', 'Toutes les demandes'); await shot(page, '05-partners');
    await go(page, 'Factures', 'Factures & Devis');    await shot(page, '06-factures');
    await go(page, 'Factures', 'Statistiques');        await shot(page, '07-factures-stats');
    await go(page, 'Demandes', 'Pipeline Kanban');     await shot(page, '08-pipeline');
    await go(page, 'Fournisseurs', 'Tous les fournisseurs'); await shot(page, '09-fournisseurs');
    await go(page, 'Calendrier', 'Vue mensuelle');     await shot(page, '10-calendrier');
    await go(page, 'Activité équipe', "Journal d'activité"); await shot(page, '11-activite-equipe');
    await go(page, 'Gestion admins', 'Utilisateurs');  await shot(page, '12-admins-users');
    await go(page, 'Gestion admins', 'Sessions');      await shot(page, '13-admins-sessions');

    // 6) A contact detail drawer (rich view)
    await go(page, 'Clients', 'Tous les clients');
    const row = page.locator('text=Amine Tazi').first();
    if (await row.count()) { await row.click().catch(() => {}); await sleep(1500); await shot(page, '14-contact-detail'); }

    console.log('\n=== VERIFICATION RESULTS ===');
    results.forEach((r) => console.log(' •', r));
    console.log('\nScreenshots written to public/screenshots/');
  } catch (e) {
    console.error('SCRIPT ERROR:', e);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
