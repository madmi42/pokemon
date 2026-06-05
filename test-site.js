process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const { chromium } = require('playwright-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
chromium.use(StealthPlugin());

const AES_KEY = 'oe61R0RgVTJm9omokoKuRem2N2GUbUZ8';
const BASE_URL = 'https://www.pokecardex.com';

const PAGE_HELPERS = `
window.__aesKey = '${AES_KEY}';
window.__decrypt = async function(enc, iv) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(window.__aesKey), {name:'AES-CBC'}, false, ['decrypt']);
  const dec = await crypto.subtle.decrypt({name:'AES-CBC', iv: Uint8Array.from(atob(iv),c=>c.charCodeAt(0))}, key, Uint8Array.from(atob(enc),c=>c.charCodeAt(0)));
  return JSON.parse(new TextDecoder().decode(dec));
};
window.__apiPost = async function(path, body) {
  const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
  const res = await fetch(path, {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body: body+'&csrf_test_name='+csrf, credentials:'include'});
  const j = await res.json();
  if (!j.data) return j; // not encrypted
  return window.__decrypt(j.data, j.iv);
};
`;

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport:{width:1280,height:900}, userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36', locale:'en-US' });
  await context.addInitScript(PAGE_HELPERS);
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/forums/ucp.php?mode=login`, { timeout: 30000 });
  await page.waitForTimeout(2000);
  await page.fill('input[name="username"]', 'Maqs');
  await page.fill('input[name="password"]', 'MadsErPokemon69');
  await page.click('input[type="submit"]');
  await page.waitForTimeout(3000);
  await page.goto(`${BASE_URL}/en/collection`, { timeout: 30000 });
  await page.waitForTimeout(4000);

  const result = await page.evaluate(async () => {
    // Fetch series 202 (Promos Scarlet & Violet) which contains Pikachu Grey Felt Hat
    const data = await window.__apiPost('/api/get_cartes', 'id=202&lang=en&masterSetMode=false');

    // Find the grey hat card
    const greyHat = (data.cartes || []).find(c => (c.name_card_en || '').includes('Grey Felt'));
    const collectionKeys = greyHat ? Object.keys(greyHat).filter(k => k.startsWith('total_') || k.startsWith('max_')) : [];
    const collectionValues = greyHat ? Object.fromEntries(collectionKeys.map(k => [k, greyHat[k]])) : {};

    // Check the 'collection' field — these are graded cards
    const collectionField = data.collection || [];
    const gradedSample = collectionField.slice(0, 3).map(g => JSON.stringify(g).substring(0, 400));

    // Find all graded cards by looking at total_G > 0
    const gradedFromCartes = (data.cartes || []).filter(c => (c.total_G || 0) > 0);

    // Full keys of first card to understand all fields
    const firstCard = data.cartes?.[0] || {};
    const allKeys = Object.keys(firstCard);

    return {
      greyHatFound: !!greyHat,
      greyHatCollectionValues: collectionValues,
      collectionFieldCount: collectionField.length,
      collectionFieldSamples: gradedSample,
      gradedFromCartesCount: gradedFromCartes.length,
      gradedSamples: gradedFromCartes.slice(0, 2).map(c => JSON.stringify(c).substring(0, 300)),
      allCardKeys: allKeys,
    };
  });

  console.log(JSON.stringify(result, null, 2));

  await browser.close();
})().catch(e => { console.error('ERROR:', e.stack); process.exit(1); });
