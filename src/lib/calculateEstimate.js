/* ============================================================================
 *  ESTIMATE CALCULATION
 * ----------------------------------------------------------------------------
 *  Pure pricing math. Reads ALL numbers from src/config/pricingConfig.js so
 *  this file never needs editing to change prices.
 *
 *  FORMULA:
 *    home low   = size.sqft × selection level low  $/sq ft   (band per track)
 *    home high  = size.sqft × selection level high $/sq ft
 *
 *    low  = home low  + sum(selected add-on lows)
 *    high = home high + sum(selected add-on highs)
 *
 *  Bands are per track. An add-on's low/high is one number, or { gta, cottage }
 *  when the tracks differ.
 *
 *  Unanswered questions (null) fall back to `estimateDefaults`, so the live
 *  estimate always has a figure. Unknown add-on keys count as $0.
 * ========================================================================== */

import {
  selectionLevels,
  sizeTiers,
  addOns as addOnRanges,
  estimateDefaults,
} from '../config/pricingConfig.js';

/**
 * Calculate the estimate from a set of user selections.
 *
 * @param {Object} selections
 * @param {string|null} selections.track  - 'gta' or 'cottage'
 * @param {string|null} selections.size   - size tier key (e.g. "spacious")
 * @param {string|null} selections.level  - selection level key (e.g. "select")
 * @param {string[]}    selections.addOns - array of add-on keys
 * @returns {{ low:number, high:number, sqft:number, perSqft:[number,number],
 *             homeLow:number, homeHigh:number, addOnsLow:number, addOnsHigh:number }}
 */
/** An add-on amount for a track: a plain number, or a per-track { gta, cottage }. */
function amountFor(value, track) {
  if (value && typeof value === 'object') return value[track] ?? value[estimateDefaults.track] ?? 0;
  return value ?? 0;
}

export function calculateEstimate({ track = null, size = null, level = null, addOns = [] } = {}) {
  const tier = sizeTiers[size] ?? sizeTiers[estimateDefaults.size];
  const tierLevel = selectionLevels[level] ?? selectionLevels[estimateDefaults.level];
  const perSqft = tierLevel.perSqft[track] ?? tierLevel.perSqft[estimateDefaults.track]; // [low, high] $/sq ft

  const sqft = tier.sqft;
  const homeLow = sqft * perSqft[0];
  const homeHigh = sqft * perSqft[1];

  const addOnsLow = addOns.reduce((sum, key) => sum + amountFor(addOnRanges[key]?.low, track), 0);
  const addOnsHigh = addOns.reduce((sum, key) => sum + amountFor(addOnRanges[key]?.high, track), 0);

  return {
    low: homeLow + addOnsLow,
    high: homeHigh + addOnsHigh,
    sqft,
    perSqft,
    homeLow,
    homeHigh,
    addOnsLow,
    addOnsHigh,
  };
}

/**
 * Format a number as a whole-dollar string, e.g. 1042000 -> "$1,042,000".
 * @param {number} value
 * @returns {string}
 */
export function formatCurrency(value) {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Format a low/high pair into a display range, e.g. "$1,042,000 – $1,198,000".
 * @param {number} low
 * @param {number} high
 * @returns {string}
 */
export function formatRange(low, high) {
  return `${formatCurrency(low)} – ${formatCurrency(high)}`;
}

/**
 * Decoy version of formatRange for the BLURRED (locked) estimate. Keeps the
 * same shape and digit count, but every digit is random, so the real figure
 * can't be read by un-blurring the DOM before the lead gate is passed.
 * Call it once per estimate change (e.g. inside useMemo) so the blur only
 * shifts when the user changes an input.
 */
export function formatMaskedRange(low, high) {
  return formatRange(low, high).replace(/\d/g, () =>
    String(Math.floor(Math.random() * 10))
  );
}
