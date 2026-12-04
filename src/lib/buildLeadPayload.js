/* ============================================================================
 *  LEAD PAYLOAD ASSEMBLY  +  WEBHOOK POST
 * ----------------------------------------------------------------------------
 *  This is the ONE place that maps internal config keys -> human-readable
 *  labels and shapes the JSON we POST to the lead webhook.
 *
 *  Default destination: /api/lead (api/lead.js), a same-origin relay that
 *  forwards to the Make webhook in LEAD_WEBHOOK_URL ("Pricing Calculator
 *  Leads"), which creates the contact in GoHighLevel. Set
 *  VITE_LEAD_WEBHOOK_URL only to POST somewhere else directly.
 *
 *  ⚠️  CRM FORMAT NOTE — read before changing:
 *        • `tags`   is an ARRAY of strings, ready for GHL's tags field.
 *        • `addOns` is a comma-separated STRING ("Bunkie, Dock"), not an array.
 *        • Every answer is sent as its readable LABEL, not the internal key.
 *      If the CRM field format ever changes, adjust it HERE only.
 * ========================================================================== */

import { formatRange } from './calculateEstimate.js';
import { selectionLabels } from './buildBreakdown.js';
import { projectTypes, markets, reps, audienceTag, sourceTag } from '../config/tracks.js';
import { trackOf, bandLabel } from '../config/questions.js';

/** CRM tags for a lead: audience, market (from location), interest, source. */
export function buildTags(selections) {
  return [
    audienceTag,
    markets[trackOf(selections)]?.tag,
    projectTypes[selections.projectType]?.tag,
    sourceTag,
  ].filter(Boolean);
}

/**
 * Build the exact JSON body to POST to the webhook. Works for both paths:
 * a custom-home lead (with `estimate`) and a renovation enquiry (without).
 *
 * @param {Object} args
 * @param {Object} args.contact    - { firstName, lastName, email, phone, message? }
 * @param {Object} args.selections - full selections object from App.jsx
 * @param {Object} [args.estimate] - output of calculateEstimate (custom homes only)
 * @returns {Object} payload ready to JSON.stringify
 */
export function buildLeadPayload({ contact, selections, estimate = null }) {
  const labels = selectionLabels(selections);
  const track = trackOf(selections);

  const payload = {
    firstName: contact.firstName.trim(),
    lastName: contact.lastName.trim(),
    email: contact.email.trim(),
    phone: (contact.phone ?? '').trim(), // optional
    projectType: labels.projectType, // "New custom home" | "Renovation or addition"
    market: labels.market, // "Greater Toronto Area" | "Cottage Country"
    salesRep: reps[markets[track]?.rep]?.name ?? '', // who follows up, by market
    tags: buildTags(selections), // ARRAY, e.g. ["audience:homeowner", "market:gta", ...]
  };

  if (selections.projectType === 'renovation') {
    return { ...payload, message: (contact.message ?? '').trim() };
  }

  return {
    ...payload,
    location: labels.location, // e.g. "Toronto Core" or "Other: Kawartha Lakes"
    homeStyle: labels.style, // e.g. "Transitional"
    homeSize: labels.size, // e.g. "Spacious (2,000–5,000 sq ft)"
    squareFootage: estimate?.sqft ?? null, // representative sqft used in the math
    selectionLevel: labels.level, // e.g. "Select"
    pricePerSqFt: selections.level ? bandLabel(selections.level, track) : '', // e.g. "$550–$700"
    addOns: labels.addOns, // comma-joined STRING (never an array)
    lotStatus: labels.lot, // e.g. "Knockdown & rebuild"
    timeline: labels.timeline, // e.g. "0–6 months"
    estimateLow: estimate?.low ?? null, // number
    estimateHigh: estimate?.high ?? null, // number
    estimateRange: estimate ? formatRange(estimate.low, estimate.high) : '', // ready for emails
  };
}

/**
 * POST the lead payload to the configured webhook.
 * Throws on network error or non-2xx so the caller can show an error state
 * (the caller still reveals the estimate so the user isn't blocked).
 *
 * @param {Object} payload - output of buildLeadPayload
 * @returns {Promise<void>}
 */
export async function postLead(payload) {
  // Relay by default; an explicit override POSTs straight to that URL.
  const url = import.meta.env.VITE_LEAD_WEBHOOK_URL || '/api/lead';

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Webhook responded with status ${res.status}`);
  }
}
