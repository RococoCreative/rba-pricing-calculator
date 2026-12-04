/* ============================================================================
 *  SELECTION BREAKDOWN
 * ----------------------------------------------------------------------------
 *  Turns the user's internal selections into a readable summary, using the
 *  labels from the config files (single source of truth). Used on the results
 *  page, in the PDF, and for the CRM payload. Returns plain { label, value }.
 * ========================================================================== */

import {
  styles,
  sizeTiers,
  selectionLevels,
  addOns,
  locations,
} from '../config/pricingConfig.js';
import { projectTypes, markets } from '../config/tracks.js';
import { lotStatus, timeline, trackOf } from '../config/questions.js';

/** Readable labels for every answer, keyed by field. Missing answers are ''. */
export function selectionLabels(selections) {
  const size = sizeTiers[selections.size];
  const location = locations[selections.location];
  const typed = (selections.locationOther ?? '').trim();
  return {
    projectType: projectTypes[selections.projectType]?.label ?? '',
    market: markets[trackOf(selections)]?.label ?? '',
    location: location ? (location.freeText && typed ? `Other: ${typed}` : location.label) : '',
    style: styles[selections.style]?.label ?? '',
    size: size ? `${size.label} (${size.range})` : '',
    level: selectionLevels[selections.level]?.label ?? '',
    addOns: (selections.addOns ?? [])
      .map((key) => addOns[key]?.label)
      .filter(Boolean)
      .join(', '),
    lot: lotStatus[selections.lot]?.label ?? '',
    timeline: timeline[selections.timeline]?.label ?? '',
  };
}

/**
 * @param {Object} selections - full selections object
 * @returns {Array<{ label:string, value:string }>}
 */
export function buildBreakdown(selections) {
  const l = selectionLabels(selections);
  return [
    { label: 'Location', value: l.location || '—' },
    { label: 'Home Style', value: l.style || '—' },
    { label: 'Size', value: l.size || '—' },
    { label: 'Selection Level', value: l.level || '—' },
    { label: 'Add-Ons', value: l.addOns || 'None selected' },
    { label: 'Lot', value: l.lot || '—' },
    { label: 'Timeline', value: l.timeline || '—' },
  ];
}

const dollars = (n) => `$${Math.round(n).toLocaleString('en-CA')}`;

/**
 * The $/sq ft math behind an estimate, as display rows.
 * @param {Object} estimate - output of calculateEstimate
 * @param {Object} selections
 * @returns {Array<{ label:string, detail:string, value:string }>}
 */
export function buildMath(estimate, selections) {
  const [low, high] = estimate.perSqft;
  const rows = [
    {
      label: 'Home',
      detail: `About ${estimate.sqft.toLocaleString('en-CA')} sq ft × ${dollars(low)}–${dollars(high)} per sq ft`,
      value: `${dollars(estimate.homeLow)} – ${dollars(estimate.homeHigh)}`,
    },
  ];
  const count = (selections.addOns ?? []).length;
  if (count > 0) {
    rows.push({
      label: 'Add-ons',
      detail: `${count} selected`,
      value: `${dollars(estimate.addOnsLow)} – ${dollars(estimate.addOnsHigh)}`,
    });
  }
  return rows;
}
