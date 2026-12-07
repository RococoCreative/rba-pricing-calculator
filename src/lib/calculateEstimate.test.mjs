/* Quick verification of the pricing math, question flow, and CRM payload.
 * Run with:  npm run calc:test
 * This is a manual sanity check (no test framework needed). */

import fs from 'node:fs';
import { calculateEstimate, formatRange } from './calculateEstimate.js';
import {
  selectionLevels,
  sizeTiers,
  styles,
  addOns,
  addOnsByTrack,
  locations,
  estimateDefaults,
} from '../config/pricingConfig.js';
import { buildLeadPayload, buildTags } from './buildLeadPayload.js';
import { buildMath } from './buildBreakdown.js';
import { getQuestions, isAnswered, trackOf, bandLabel } from '../config/questions.js';
import { projectTypes, markets, reps } from '../config/tracks.js';

let failures = 0;
function check(name, condition, detail = '') {
  const status = condition ? 'PASS' : 'FAIL';
  if (!condition) failures++;
  console.log(`[${status}] ${name}${detail ? '  — ' + detail : ''}`);
}

console.log('\n=== Pricing calculator verification ===\n');

// ---------------------------------------------------------------------------
// Case 1: home only = sqft × $/sq ft band
// ---------------------------------------------------------------------------
const c1 = calculateEstimate({ track: 'gta', size: 'spacious', level: 'select', addOns: [] });
const [l1, h1] = selectionLevels.select.perSqft.gta;
console.log('Case 1 (home only):', formatRange(c1.low, c1.high));
check('Case 1 low = sqft × band low', c1.low === sizeTiers.spacious.sqft * l1, `${c1.low}`);
check('Case 1 high = sqft × band high', c1.high === sizeTiers.spacious.sqft * h1, `${c1.high}`);
check('Case 1 no add-ons', c1.addOnsLow === 0 && c1.addOnsHigh === 0);

// ---------------------------------------------------------------------------
// Case 2: cottage build with add-ons, hand-computed
// ---------------------------------------------------------------------------
const sel2 = { track: 'cottage', size: 'estate', level: 'luxury', addOns: ['bunkie', 'boathouse', 'dock'] };
const c2 = calculateEstimate(sel2);
const [l2, h2] = selectionLevels.luxury.perSqft.cottage;
const lowAdd = addOns.bunkie.low + addOns.boathouse.low + addOns.dock.low;
const highAdd = addOns.bunkie.high + addOns.boathouse.high + addOns.dock.high;
console.log('\nCase 2 (cottage + add-ons):', formatRange(c2.low, c2.high));
check('Case 2 low matches hand math', c2.low === sizeTiers.estate.sqft * l2 + lowAdd, `${c2.low}`);
check('Case 2 high matches hand math', c2.high === sizeTiers.estate.sqft * h2 + highAdd, `${c2.high}`);
check('Case 2 low < high', c2.low < c2.high);

// ---------------------------------------------------------------------------
// Case 3: unanswered questions use estimateDefaults; unknown keys are safe
// ---------------------------------------------------------------------------
const c3 = calculateEstimate({ track: null, size: null, level: null, addOns: [] });
const c3expected = calculateEstimate({ ...estimateDefaults, addOns: [] });
check('Case 3 nulls fall back to estimateDefaults', c3.low === c3expected.low && c3.high === c3expected.high);
const c3b = calculateEstimate({ track: 'NOPE', size: 'NOPE', level: 'NOPE', addOns: ['NOPE'] });
check('Case 3 unknown keys do not crash', c3b.low === c3expected.low);

// ---------------------------------------------------------------------------
// Case 4: the launch test from the brief (was "too wide" on the old engine)
// Transitional, Comfortable, top tier, four add-ons, GTA core
// ---------------------------------------------------------------------------
const sel4 = {
  projectType: 'newHome', location: 'torontoCore', locationOther: '', style: 'transitional',
  size: 'comfortable', level: 'luxury', addOns: ['outdoorKitchen', 'landscaping', 'poolCabana', 'smartHome'],
  lot: 'own', timeline: 'soon',
};
const c4 = calculateEstimate({ ...sel4, track: trackOf(sel4) });
const mid4 = (c4.low + c4.high) / 2;
console.log('\nCase 4 (brief launch test):', formatRange(c4.low, c4.high),
  `= midpoint ±${(((c4.high - mid4) / mid4) * 100).toFixed(1)}%`);
console.log('  math:', buildMath(c4, sel4));
check('Case 4 is on the GTA track', trackOf(sel4) === 'gta');

// ---------------------------------------------------------------------------
// Case 5: config integrity
// ---------------------------------------------------------------------------
check('estimateDefaults keys exist',
  !!sizeTiers[estimateDefaults.size] && !!selectionLevels[estimateDefaults.level] && !!markets[estimateDefaults.track]);
check('every level has a band for both tracks',
  Object.values(selectionLevels).every((l) => ['gta', 'cottage'].every((t) => l.perSqft[t]?.[0] < l.perSqft[t]?.[1])));
const amt = (v, tr) => (typeof v === 'object' ? v[tr] : v);
check('every track add-on exists with low <= high',
  Object.entries(addOnsByTrack).every(([tr, keys]) =>
    keys.every((k) => addOns[k] && amt(addOns[k].low, tr) > 0 && amt(addOns[k].low, tr) <= amt(addOns[k].high, tr))));
check('every add-on is used on a track',
  Object.keys(addOns).every((k) => Object.values(addOnsByTrack).flat().includes(k)));
check('every location has a valid track', Object.values(locations).every((l) => !!markets[l.track]));
check('every market has a sales rep', Object.values(markets).every((m) => !!reps[m.rep]));
const images = [
  ...Object.values(styles).flatMap((s) => Object.values(s.image)),
  ...Object.values(selectionLevels).map((l) => l.image),
  ...Object.values(addOns).flatMap((a) => (typeof a.image === 'object' ? Object.values(a.image) : [a.image])).filter(Boolean),
  ...Object.values(projectTypes).map((p) => p.image),
  ...Object.values(markets).map((m) => m.image),
  ...Object.values(reps).map((r) => r.photo),
  'images/hero.webp',
];
const missing = images.filter((p) => !fs.existsSync(new URL(`../../public/${p}`, import.meta.url)));
check('every configured image file exists', missing.length === 0, missing.join(', '));
check('GTA bands match the rates sheet (500 / 650 / 900 / 1,130)',
  bandLabel('premium', 'gta') === '$500–$650' && bandLabel('select', 'gta') === '$650–$900' &&
  bandLabel('luxury', 'gta') === '$900–$1,130',
  `${bandLabel('premium', 'gta')} / ${bandLabel('select', 'gta')} / ${bandLabel('luxury', 'gta')}`);
check('cottage bands are NOT the rates sheet numbers (still placeholders)',
  bandLabel('premium', 'cottage') === '$450–$550' && bandLabel('select', 'cottage') === '$550–$700' &&
  bandLabel('luxury', 'cottage') === '$700+',
  `${bandLabel('premium', 'cottage')} / ${bandLabel('select', 'cottage')} / ${bandLabel('luxury', 'cottage')}`);
const land = (tr) => calculateEstimate({ track: tr, size: 'spacious', level: 'select', addOns: ['landscaping'] });
check('landscaping uses the rates sheet allowance on the GTA track only',
  land('gta').addOnsLow === 15000 && land('gta').addOnsHigh === 75000 &&
  land('cottage').addOnsLow === 60000 && land('cottage').addOnsHigh === 120000);

// ---------------------------------------------------------------------------
// Case 6: question flow and track branching
// ---------------------------------------------------------------------------
const homeFlow = getQuestions({ projectType: 'newHome', location: 'muskoka' }).map((q) => q.id);
const renoFlow = getQuestions({ projectType: 'renovation' }).map((q) => q.id);
console.log('\nHome flow:', homeFlow.join(' → '));
console.log('Reno flow:', renoFlow.join(' → '));
check('custom-home flow has 7 screens', homeFlow.length === 7);
check('renovation flow has 2 screens and no pricing questions', renoFlow.join() === 'project_type,reno_market');
check('track comes from location, not style',
  trackOf({ projectType: 'newHome', location: 'muskoka', style: 'transitional' }) === 'cottage' &&
  trackOf({ projectType: 'newHome', location: 'torontoCore', style: 'cottageChalet' }) === 'gta');
const addOnsFor = (location) =>
  getQuestions({ projectType: 'newHome', location }).find((q) => q.id === 'add_ons').options.map((o) => o.key);
check('GTA add-ons exclude boathouse and dock',
  !addOnsFor('torontoCore').includes('boathouse') && !addOnsFor('torontoCore').includes('dock'));
check('cottage add-ons include bunkie, boathouse, dock, landscaping (no inclinator)',
  ['bunkie', 'boathouse', 'dock', 'landscaping'].every((k) => addOnsFor('muskoka').includes(k)) &&
  !addOnsFor('muskoka').includes('inclinator'));
const landscapingTile = (location) =>
  getQuestions({ projectType: 'newHome', location }).find((q) => q.id === 'add_ons').options.find((o) => o.key === 'landscaping');
check('landscaping is on both tracks with its own photo',
  landscapingTile('torontoCore').label === 'Hard/Soft Landscaping' &&
  typeof landscapingTile('muskoka').image === 'string' &&
  landscapingTile('torontoCore').image !== landscapingTile('muskoka').image);
check('each track shows eight add-ons', addOnsFor('torontoCore').length === 8 && addOnsFor('muskoka').length === 8);
const styleImg = (location) =>
  getQuestions({ projectType: 'newHome', location }).find((q) => q.id === 'style').options[0].image;
check('style photos differ by track', styleImg('torontoCore') !== styleImg('muskoka'));
const locationQ = getQuestions({ projectType: 'newHome' }).find((q) => q.id === 'location');
check('"somewhere else" needs typed text',
  !isAnswered(locationQ, { location: 'other', locationOther: ' ' }) &&
  isAnswered(locationQ, { location: 'other', locationOther: 'Kawartha Lakes' }));
const pairQ = getQuestions({ projectType: 'newHome' }).find((q) => q.type === 'pair');
check('lot + timeline screen needs both answers',
  !isAnswered(pairQ, { lot: 'own', timeline: null }) && isAnswered(pairQ, { lot: 'own', timeline: 'soon' }));

// ---------------------------------------------------------------------------
// Case 7: CRM payload and tags
// ---------------------------------------------------------------------------
const contact = { firstName: ' Jane ', lastName: 'Doe', email: 'jane@example.com', phone: '', message: ' Kitchen ' };
const p1 = buildLeadPayload({ contact, selections: sel4, estimate: c4 });
console.log('\nCustom-home payload:', p1);
check('GTA custom-home tags',
  p1.tags.join('|') === 'audience:homeowner|market:gta|interest:custom homes|source:pricing calculator');
check('payload uses labels', p1.homeStyle === 'Transitional' && p1.selectionLevel === 'Luxury' && p1.location === 'Toronto Core');
check('payload addOns is a comma string', typeof p1.addOns === 'string' && p1.addOns.split(', ').length === 4);
check('payload trims names and names the GTA rep', p1.firstName === 'Jane' && p1.salesRep === 'Rob Allan');

const selOther = { ...sel4, location: 'other', locationOther: 'Kawartha Lakes', addOns: [] };
const p2 = buildLeadPayload({ contact, selections: selOther, estimate: calculateEstimate({ ...selOther, track: 'cottage' }) });
check('typed location is sent and routes to cottage', p2.location === 'Other: Kawartha Lakes' && p2.tags.includes('market:cottage'));

const selReno = { projectType: 'renovation', market: 'cottage', addOns: [] };
const p3 = buildLeadPayload({ contact, selections: selReno });
console.log('\nRenovation payload:', p3);
check('renovation tags',
  buildTags(selReno).join('|') === 'audience:homeowner|market:cottage|interest:remodel|source:pricing calculator');
check('renovation payload has no pricing and names the cottage rep',
  !('estimateRange' in p3) && p3.salesRep === 'Ryan Robinson' && p3.message === 'Kitchen');

console.log(`\n=== ${failures === 0 ? 'ALL CHECKS PASSED' : failures + ' CHECK(S) FAILED'} ===\n`);
process.exit(failures === 0 ? 0 : 1);
