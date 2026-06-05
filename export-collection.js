/**
 * PokéCardex Collection Exporter
 *
 * Approach:
 *  1. Login via Playwright (needed for session cookies + Tiger Protect bypass)
 *  2. From the browser context, call /api/series → get all blocs/series with IDs
 *  3. For each series, call /api/get_cartes → decrypt → filter collected cards
 *  4. Export collected cards (all variants) to Excel
 */

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

require('dotenv').config();

const { chromium } = require('playwright-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

chromium.use(StealthPlugin());

// ─── CONFIG ────────────────────────────────────────────────────────────────
const USERNAME = process.env.POKECARDEX_USERNAME;
const PASSWORD = process.env.POKECARDEX_PASSWORD;

if (!USERNAME || !PASSWORD) {
  console.error('Error: POKECARDEX_USERNAME and POKECARDEX_PASSWORD must be set in .env');
  process.exit(1);
}
const BASE_URL = 'https://www.pokecardex.com';
const AES_KEY = 'oe61R0RgVTJm9omokoKuRem2N2GUbUZ8';
const OUTPUT_FILE = path.join(__dirname, 'pokemon-collection.xlsx');
const BATCH_SIZE = 20; // parallel API calls per round

// ─── BROWSER INJECT ────────────────────────────────────────────────────────
// Runs inside the browser page — exposes decrypt + apiPost to page.evaluate()
const PAGE_HELPERS = `
window.__aesKey = '${AES_KEY}';

window.__decrypt = async function(enc, iv) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(window.__aesKey), { name: 'AES-CBC' }, false, ['decrypt']
  );
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-CBC', iv: Uint8Array.from(atob(iv), c => c.charCodeAt(0)) },
    key,
    Uint8Array.from(atob(enc), c => c.charCodeAt(0))
  );
  return JSON.parse(new TextDecoder().decode(decrypted));
};

window.__apiPost = async function(path, body) {
  const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body + '&csrf_test_name=' + csrf,
    credentials: 'include',
  });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + path);
  const json = await res.json();
  return window.__decrypt(json.data, json.iv);
};
`;

// ─── MAIN ────────────────────────────────────────────────────────────────────
async function main() {
  console.log('═══════════════════════════════════════════════════════');
  console.log('          PokéCardex Collection Exporter               ');
  console.log('═══════════════════════════════════════════════════════\n');

  const browser = await chromium.launch({
    headless: true,    // run in background (faster)
    slowMo: 0,
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
    locale: 'en-US',
    timezoneId: 'Europe/Copenhagen',
  });

  await context.addInitScript(PAGE_HELPERS);
  const page = await context.newPage();

  // ── STEP 1: LOGIN ──────────────────────────────────────────────────────────
  console.log('→ Logging in...');
  await page.goto(`${BASE_URL}/forums/ucp.php?mode=login`, { timeout: 30000 });
  await page.waitForTimeout(2000);
  await page.fill('input[name="username"]', USERNAME);
  await page.fill('input[name="password"]', PASSWORD);
  await page.click('input[type="submit"]');
  await page.waitForTimeout(3000);

  if (page.url().includes('ucp.php?mode=login')) {
    await page.screenshot({ path: 'debug-login-failed.png' });
    throw new Error('Login failed — still on login page. Check credentials and debug-login-failed.png');
  }
  console.log('  ✓ Logged in');

  // Navigate to collection page to activate session + CSRF
  console.log('→ Loading collection page...');
  await page.goto(`${BASE_URL}/en/collection`, { timeout: 30000 });
  await page.waitForTimeout(5000);

  const csrfCheck = await page.$eval('meta[name="csrf-token"]', el => el.content).catch(() => null);
  if (!csrfCheck) {
    await page.screenshot({ path: 'debug-no-csrf.png' });
    throw new Error('CSRF token not found on collection page. Check debug-no-csrf.png');
  }
  console.log('  ✓ CSRF token acquired');

  // ── STEP 2: GET ALL SERIES ─────────────────────────────────────────────────
  console.log('\n→ Fetching series list...');

  const seriesList = await page.evaluate(async () => {
    const data = await window.__apiPost('/api/series', 'lang=en');
    const allSeries = [];

    for (const bloc of (data.blocs || [])) {
      const blocName = bloc.nom_bloc_us || bloc.nom_bloc || '';
      for (const serie of (bloc.series || [])) {
        allSeries.push({
          id: serie.id_serie,
          name: serie.nom_us || serie.nom_ext || serie.nom_court || String(serie.id_serie),
          code: serie.nom_court || '',
          bloc: blocName,
          totalCards: serie.nb_cartes || 0,
        });
      }
    }

    return allSeries;
  });

  if (seriesList.length === 0) {
    throw new Error('No series found from API. Check /api/series response.');
  }
  console.log(`  ✓ Found ${seriesList.length} series across all blocs\n`);

  // ── STEP 3: FETCH COLLECTED CARDS FOR EACH SERIES ─────────────────────────
  console.log(`→ Fetching collected cards (${seriesList.length} series, batch size ${BATCH_SIZE})...`);
  console.log('  (Only series with ≥1 collected card will be shown)\n');

  const allCollectedCards = [];
  let done = 0;

  for (let i = 0; i < seriesList.length; i += BATCH_SIZE) {
    const batch = seriesList.slice(i, i + BATCH_SIZE);

    const batchResults = await page.evaluate(async (batchParam) => {
      const results = await Promise.all(batchParam.map(async (serie) => {
        try {
          const data = await window.__apiPost(
            '/api/get_cartes',
            `id=${serie.id}&lang=en&masterSetMode=false`
          );

          const collected = [];
          for (const card of (data.cartes || [])) {
            // Standard collection variants (normale, reverse, first_edition, alternative, etc.)
            const collectionKeys = Object.keys(card).filter(k => k.startsWith('total_collection_'));
            for (const key of collectionKeys) {
              const qty = card[key] || 0;
              if (qty <= 0) continue;

              let variantName = key.replace('total_collection_', '').replace(/_/g, ' ');
              variantName = variantName.charAt(0).toUpperCase() + variantName.slice(1);
              if (variantName === 'Normale') variantName = 'Standard';

              collected.push({
                setName: serie.name,
                setCode: serie.code,
                bloc: serie.bloc,
                number: card.num_card || '',
                name: card.name_card_en || card.name_card_fr || '',
                nameFr: card.name_card_fr || '',
                variant: variantName,
                quantity: qty,
                rareteId: card.id_rarete || 0,
                cardmarketUrl: card.cardmarket_url
                  ? 'https://www.cardmarket.com/en/Pokemon/Products/Singles/' + card.cardmarket_url
                  : '',
              });
            }

            // Graded cards are stored in total_G (separate from standard collection)
            const gradedQty = card.total_G || 0;
            if (gradedQty > 0) {
              collected.push({
                setName: serie.name,
                setCode: serie.code,
                bloc: serie.bloc,
                number: card.num_card || '',
                name: card.name_card_en || card.name_card_fr || '',
                nameFr: card.name_card_fr || '',
                variant: 'Graded',
                quantity: gradedQty,
                rareteId: card.id_rarete || 0,
                cardmarketUrl: card.cardmarket_url
                  ? 'https://www.cardmarket.com/en/Pokemon/Products/Singles/' + card.cardmarket_url
                  : '',
              });
            }
          }

          return { series: serie, collected, error: null };
        } catch (e) {
          return { series: serie, collected: [], error: e.message };
        }
      }));
      return results;
    }, batch);

    for (const result of batchResults) {
      done++;
      if (result.error) {
        console.log(`  [${done}/${seriesList.length}] ✗ ${result.series.name}: ${result.error}`);
      } else if (result.collected.length > 0) {
        console.log(`  [${done}/${seriesList.length}] ✓ ${result.series.name}: ${result.collected.length} collected`);
        allCollectedCards.push(...result.collected);
      } else {
        process.stdout.write(`  [${done}/${seriesList.length}] - ${result.series.name}: 0\n`);
      }
    }

    // Small delay between batches
    await page.waitForTimeout(100);
  }

  await browser.close();

  // ── STEP 4: EXPORT TO EXCEL ────────────────────────────────────────────────
  console.log(`\n═══════════════════════════════════════════════════════`);
  console.log(`Total collected card entries: ${allCollectedCards.length}`);
  console.log(`═══════════════════════════════════════════════════════`);

  if (allCollectedCards.length === 0) {
    console.warn('\n⚠ No collected cards found.');
    console.warn('Your collection may be empty, or login may have failed silently.');
    return;
  }

  await exportToExcel(allCollectedCards);
  console.log(`\n✓ Done! Open the file:`);
  console.log(`  ${OUTPUT_FILE}`);
}

// ─── EXCEL EXPORT ────────────────────────────────────────────────────────────
async function exportToExcel(cards) {
  console.log(`\n→ Writing Excel file...`);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'PokéCardex Exporter';
  workbook.created = new Date();

  const GREEN = 'FF1A6B3A';
  const BLUE = 'FF3B4CCA';
  const WHITE = 'FFFFFFFF';
  const STRIPE_A = 'FFFAFAFA';
  const STRIPE_B = 'FFE8F5E9';

  function styleSheet(sheet, color) {
    const hdr = sheet.getRow(1);
    hdr.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
      cell.font = { bold: true, color: { argb: WHITE }, size: 12 };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: false };
      cell.border = { bottom: { style: 'medium', color: { argb: 'FFcccccc' } } };
    });
    hdr.height = 24;
    sheet.eachRow((row, i) => {
      if (i === 1) return;
      const bg = i % 2 === 0 ? STRIPE_A : STRIPE_B;
      row.eachCell((cell) => {
        if (!cell.fill || cell.fill.type !== 'pattern') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        }
      });
      row.height = 18;
    });
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
  }

  // ── SUMMARY ──
  const summary = workbook.addWorksheet('📋 Summary');
  summary.columns = [
    { header: 'Set Name', key: 'setName', width: 40 },
    { header: 'Code', key: 'code', width: 10 },
    { header: 'Era / Bloc', key: 'bloc', width: 25 },
    { header: 'Unique Cards', key: 'unique', width: 14 },
    { header: 'Total Entries', key: 'total', width: 14 },
  ];

  const setBuckets = {};
  for (const c of cards) {
    if (!setBuckets[c.setCode]) setBuckets[c.setCode] = { setName: c.setName, code: c.setCode, bloc: c.bloc, cardNums: new Set(), total: 0 };
    setBuckets[c.setCode].cardNums.add(c.number);
    setBuckets[c.setCode].total++;
  }

  for (const b of Object.values(setBuckets).sort((a, b) => a.setName.localeCompare(b.setName))) {
    summary.addRow({ setName: b.setName, code: b.code, bloc: b.bloc, unique: b.cardNums.size, total: b.total });
  }
  const totalUniqueCards = new Set(cards.map(c => `${c.setCode}-${c.number}`)).size;
  summary.addRow({});
  const totRow = summary.addRow({ setName: 'TOTAL', code: '', bloc: '', unique: totalUniqueCards, total: cards.length });
  totRow.eachCell(c => { c.font = { bold: true, size: 12 }; });
  styleSheet(summary, GREEN);

  // ── ALL CARDS (flat) ──
  const allSheet = workbook.addWorksheet('All Cards');
  allSheet.columns = [
    { header: 'Set', key: 'setName', width: 35 },
    { header: 'Code', key: 'setCode', width: 8 },
    { header: 'Card #', key: 'number', width: 10 },
    { header: 'Name (EN)', key: 'name', width: 28 },
    { header: 'Variant', key: 'variant', width: 16 },
    { header: 'Quantity', key: 'quantity', width: 10 },
    { header: 'CardMarket', key: 'cardmarketUrl', width: 65 },
  ];

  for (const c of cards) {
    const row = allSheet.addRow(c);
    if (c.cardmarketUrl) {
      row.getCell('cardmarketUrl').value = { text: c.cardmarketUrl.split('/Singles/')[1] || c.cardmarketUrl, hyperlink: c.cardmarketUrl };
      row.getCell('cardmarketUrl').font = { color: { argb: 'FF1155CC' }, underline: true };
    }
  }
  styleSheet(allSheet, GREEN);

  // ── PER-SET SHEETS ──
  const setGroups = {};
  for (const c of cards) {
    const key = c.setCode || c.setName;
    if (!setGroups[key]) setGroups[key] = { name: c.setName, cards: [] };
    setGroups[key].cards.push(c);
  }

  for (const [, { name, cards: setCards }] of Object.entries(setGroups).sort(([, a], [, b]) => a.name.localeCompare(b.name))) {
    const sheetName = name.replace(/[/\\?*[\]:]/g, '-').substring(0, 31);
    const sheet = workbook.addWorksheet(sheetName);
    sheet.columns = [
      { header: 'Card #', key: 'number', width: 10 },
      { header: 'Name (EN)', key: 'name', width: 28 },
      { header: 'Variant', key: 'variant', width: 16 },
      { header: 'Quantity', key: 'quantity', width: 10 },
      { header: 'CardMarket', key: 'cardmarketUrl', width: 65 },
    ];
    for (const c of setCards) {
      const row = sheet.addRow({ number: c.number, name: c.name, variant: c.variant, quantity: c.quantity, cardmarketUrl: c.cardmarketUrl });
      if (c.cardmarketUrl) {
        row.getCell('cardmarketUrl').value = { text: c.cardmarketUrl.split('/Singles/')[1] || c.cardmarketUrl, hyperlink: c.cardmarketUrl };
        row.getCell('cardmarketUrl').font = { color: { argb: 'FF1155CC' }, underline: true };
      }
    }
    styleSheet(sheet, BLUE);
  }

  await workbook.xlsx.writeFile(OUTPUT_FILE);
}

main().catch((err) => {
  console.error(`\n✗ Fatal: ${err.stack || err.message}`);
  process.exitCode = 1;
});
