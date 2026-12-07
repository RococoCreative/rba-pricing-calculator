/* ============================================================================
 *  QUESTION FLOW  —  order, wording, and layout of every question
 * ----------------------------------------------------------------------------
 *  Edit this file to reword, reorder, or remove questions. Prices and photos
 *  live in pricingConfig.js; markets, sales contacts, and tags in tracks.js.
 *
 *  Two paths, chosen by the first question:
 *    New custom home         → location (sets the GTA or cottage track) →
 *                              style → size → selection level → add-ons →
 *                              lot + timeline → lead form → estimate
 *    Renovation or addition  → market → contact screen (no pricing)
 *
 *  Each question:
 *    id        name used for analytics events
 *    field     which selection it sets (must match App.jsx state)
 *    type      'single' (one tap, auto-advances), 'multi' (pick any), or
 *              'pair' (two short single questions on one screen, see `parts`)
 *    layout    'image' photo cards · 'scale' size cards · 'text' simple cards ·
 *              'grouped' text cards under group headings
 *    columns   cards per row on desktop (mobile is always 1–2)
 * ========================================================================== */

import {
  styles,
  sizeTiers,
  selectionLevels,
  addOns,
  addOnsByTrack,
  locations,
  estimateDefaults,
} from './pricingConfig.js';
import { projectTypes, markets } from './tracks.js';

/* ---- Lead qualifiers (no price impact, high value for sales follow-up) ---- */
export const lotStatus = {
  own:       { label: 'I own a lot',        description: 'Ready to build on it' },
  knockdown: { label: 'Knockdown & rebuild', description: 'Replacing my current home' },
  searching: { label: 'Looking for a lot',  description: 'Still searching for the right one' },
  exploring: { label: 'Just exploring',     description: 'Early days, gathering ideas' },
};

export const timeline = {
  soon:   { label: '0–6 months',   description: 'Ready to get started' },
  year:   { label: '6–12 months',  description: 'Planning for next year' },
  later:  { label: '12+ months',   description: 'Thinking ahead' },
  unsure: { label: 'Not sure yet', description: 'Depends on the numbers' },
};

const toOptions = (obj) =>
  Object.entries(obj).map(([key, value]) => ({ key, ...value }));

const dollars = (n) => `$${n.toLocaleString('en-CA')}`;

/** "$550–$700 / sq ft" (or "$700+ / sq ft") for a selection level on a track. */
export function bandLabel(levelKey, track) {
  const level = selectionLevels[levelKey];
  if (!level) return '';
  const [low, high] = level.perSqft[track] ?? level.perSqft[estimateDefaults.track];
  const open = level.openEnded === true || (level.openEnded ?? []).includes?.(track);
  return open ? `${dollars(low)}+` : `${dollars(low)}–${dollars(high)}`;
}

/** The track a set of selections is on: 'gta', 'cottage', or null if unknown. */
export function trackOf(selections) {
  if (selections.projectType === 'renovation') return selections.market ?? null;
  return locations[selections.location]?.track ?? null;
}

/** Ordered questions for the current selections (path and track aware). */
export function getQuestions(selections) {
  const projectType = {
    id: 'project_type',
    field: 'projectType',
    type: 'single',
    layout: 'image',
    columns: 2,
    eyebrow: 'Your Project',
    title: 'What are you planning?',
    options: toOptions(projectTypes),
  };

  if (selections.projectType === 'renovation') {
    return [
      projectType,
      {
        id: 'reno_market',
        field: 'market',
        type: 'single',
        layout: 'image',
        columns: 2,
        eyebrow: 'Location',
        title: 'Where is the home?',
        options: toOptions(markets),
      },
    ];
  }

  const track = trackOf(selections) ?? estimateDefaults.track;
  const locationGroup = (trackKey) => ({
    label: markets[trackKey].label,
    options: toOptions(locations).filter((o) => o.track === trackKey),
  });

  return [
    projectType,
    {
      id: 'location',
      field: 'location',
      textField: 'locationOther', // free-text answer for `freeText` options
      type: 'single',
      layout: 'grouped',
      columns: 3,
      eyebrow: 'Location',
      title: 'Where are you building?',
      groups: [locationGroup('gta'), locationGroup('cottage')],
    },
    {
      id: 'style',
      field: 'style',
      type: 'single',
      layout: 'image',
      columns: 2,
      eyebrow: 'Your Style',
      title: 'Which home feels like yours?',
      subtitle: 'Every photo is a home RBA built.',
      options: toOptions(styles).map((s) => ({ ...s, image: s.image[track] })),
    },
    {
      id: 'size',
      field: 'size',
      type: 'single',
      layout: 'scale',
      columns: 3,
      eyebrow: 'Size',
      title: 'How much room do you need?',
      subtitle: 'A rough feel is all we need.',
      options: toOptions(sizeTiers),
    },
    {
      id: 'selection_level',
      field: 'level',
      type: 'single',
      layout: 'image',
      columns: 3,
      eyebrow: 'Selection Level',
      title: 'How should it feel inside?',
      subtitle: 'This sets the character of every room.',
      options: toOptions(selectionLevels).map((l) => ({
        ...l,
        badge: `${bandLabel(l.key, track)} / sq ft`,
      })),
    },
    {
      id: 'add_ons',
      field: 'addOns',
      type: 'multi',
      layout: 'image',
      columns: 4,
      compact: true,
      eyebrow: 'Add-Ons',
      title: 'What would make it unforgettable?',
      subtitle: 'Pick as many as you like, or skip.',
      options: addOnsByTrack[track].map((key) => {
        const addOn = addOns[key];
        // An add-on photo is one path, or one per track.
        const image = typeof addOn.image === 'object' ? addOn.image[track] : addOn.image;
        return { key, ...addOn, image };
      }),
    },
    {
      id: 'lot_timeline',
      type: 'pair',
      eyebrow: 'Lot & Timing',
      title: 'Two quick ones to finish',
      parts: [
        { field: 'lot', title: 'Where are you with your lot?', columns: 2, options: toOptions(lotStatus) },
        { field: 'timeline', title: 'When would you like to break ground?', columns: 4, options: toOptions(timeline) },
      ],
    },
  ];
}

/** True once a question has everything it needs to move on. */
export function isAnswered(question, selections) {
  if (question.type === 'multi') return true;
  if (question.type === 'pair') return question.parts.every((p) => selections[p.field] != null);
  const value = selections[question.field];
  if (value == null) return false;
  if (needsText(question, value)) return (selections[question.textField] ?? '').trim().length > 0;
  return true;
}

/** True when the chosen option asks for a typed answer (e.g. "Somewhere else"). */
export function needsText(question, value) {
  if (!question.textField) return false;
  const options = question.groups ? question.groups.flatMap((g) => g.options) : question.options;
  return Boolean(options.find((o) => o.key === value)?.freeText);
}
