/* ============================================================================
 *  PRICING CONFIG  —  THE ONE FILE YOU EDIT TO CHANGE PRICING
 * ============================================================================
 *
 *  👋  NON-TECHNICAL EDITOR? START HERE.
 *
 *  Every dollar value, label, and photo that drives the estimate lives in THIS
 *  file. You do NOT need to touch any other file to change prices.
 *
 *  HOW TO EDIT SAFELY:
 *    • Only change the numbers and the text inside 'quotes'.
 *    • Do NOT remove commas, colons, curly braces { } or square brackets [ ].
 *    • Keep the internal "key" (the word before the colon, e.g. `modern:`) the
 *      same. Change the `label` text freely; that is what the user and your
 *      CRM actually see.
 *    • `image` is a path inside the /public folder. To swap a photo, drop a new
 *      file in public/images/... and update the path (landscape, ~1000px wide).
 *    • Save the file. The estimate recalculates automatically.
 *
 *  TRACKS:
 *    Every custom-home visitor is on one of two tracks, set by the location
 *    they pick: `gta` or `cottage`. Anything written as { gta: ..., cottage: ... }
 *    can differ between the two.
 *
 *  THE FORMULA (implemented in src/lib/calculateEstimate.js):
 *
 *    home low   = size.sqft × selection level low  $/sq ft
 *    home high  = size.sqft × selection level high $/sq ft
 *
 *    low  = home low  + sum(selected add-on lows)
 *    high = home high + sum(selected add-on highs)
 *
 *  SOURCE: "RBA Calculator Rates and Allowances" (Paul H, Dec 2026), applied
 *  to the GTA track ONLY. All figures are CAD before HST.
 *  ⚠️  PLACEHOLDER = still waiting on real numbers from RBA. That includes
 *      every cottage-track price.
 * ========================================================================== */

/* ----------------------------------------------------------------------------
 *  1. SELECTION LEVEL  ($ per square foot band, per track)
 *  [low, high] in $/sq ft. The band is shown on each card and drives the math.
 *
 *  GTA: from the rates sheet, "Custom home" row (new above-grade floor area):
 *    Low from 500 · Low / medium 650 · Medium / high 900 · High to 1,130
 *  Those four breakpoints make the three GTA bands below.
 *
 *  ⚠️  PLACEHOLDER: cottage bands are the figures floated on the Dec 1 call
 *      (the Luxury high of 900 is a guess). RBA has not confirmed cottage rates.
 *
 *  Optional `openEnded` shows a card as "$700+" instead of a band (the high is
 *  still used in the math): `true` for both tracks, or a list like ['cottage'].
 * -------------------------------------------------------------------------- */
export const selectionLevels = {
  premium: {
    label: 'Premium',
    description: 'Quality finishes, custom millwork, designer fixtures',
    image: 'images/levels/premium.webp',
    perSqft: { gta: [500, 650], cottage: [450, 550] }, // $/sq ft, cottage PLACEHOLDER
  },
  select: {
    label: 'Select',
    description: 'Natural stone, integrated smart systems, bespoke cabinetry',
    image: 'images/levels/select.webp',
    perSqft: { gta: [650, 900], cottage: [550, 700] }, // $/sq ft, cottage PLACEHOLDER
  },
  luxury: {
    label: 'Luxury',
    description: 'Fully custom, architect-led, no-compromise detailing',
    image: 'images/levels/luxury.webp',
    perSqft: { gta: [900, 1130], cottage: [700, 900] }, // $/sq ft, cottage PLACEHOLDER
    openEnded: ['cottage'],
  },
};

/* ----------------------------------------------------------------------------
 *  2. HOME SIZE
 *  Users pick a size band. `sqft` is the representative square footage used in
 *  the math and shown in the results ("about 3,500 sq ft"). The rates apply to
 *  new above-grade floor area.
 *
 *  ⚠️  PLACEHOLDER: representative sqft values are assumptions. Confirm.
 * -------------------------------------------------------------------------- */
export const sizeTiers = {
  comfortable: { label: 'Comfortable', range: 'Under 2,000 sq ft', hint: '2–3 bedrooms', sqft: 1800 },
  spacious:    { label: 'Spacious',    range: '2,000–5,000 sq ft', hint: '3–5 bedrooms', sqft: 3500 },
  estate:      { label: 'Estate',      range: '5,000+ sq ft',      hint: '5+ bedrooms',  sqft: 6000 },
};

/* ----------------------------------------------------------------------------
 *  3. HOME STYLE
 *  No price impact. Same four options on both tracks, with a city photo for
 *  the GTA track and a cottage photo for the cottage track.
 * -------------------------------------------------------------------------- */
export const styles = {
  modern: {
    label: 'Modern / Contemporary',
    description: 'Clean lines, big glass, warm light',
    image: { gta: 'images/styles/gta/modern.webp', cottage: 'images/styles/cottage/modern.webp' },
  },
  transitional: {
    label: 'Transitional',
    description: 'Modern comfort, classic proportions',
    image: { gta: 'images/styles/gta/transitional.webp', cottage: 'images/styles/cottage/transitional.webp' },
  },
  traditional: {
    label: 'Traditional',
    description: 'Stone, brick, and timeless detail',
    image: { gta: 'images/styles/gta/traditional.webp', cottage: 'images/styles/cottage/traditional.webp' },
  },
  cottageChalet: {
    label: 'Cottage / Chalet',
    description: 'Timber, steep gables, natural materials',
    image: { gta: 'images/styles/gta/cottage-chalet.webp', cottage: 'images/styles/cottage/cottage-chalet.webp' },
  },
};

/* ----------------------------------------------------------------------------
 *  4. ADD-ONS (optional, multi-select)
 *  Each adds a low/high dollar range. Ranges are NOT shown on the tiles; they
 *  only feed the math. `label` is shown on the tile AND sent to the CRM.
 *  `image`, `low`, and `high` are each one value, or { gta, cottage } when the
 *  two tracks differ.
 *  A tile with no `image` shows its `icon` on a plain card until a photo exists.
 *
 *  GTA landscaping uses the rates sheet's "Drainage, landscaping, deck or
 *  driveway" allowance: limited scope ($15k) as the low, extensive ($75k) as
 *  the high.
 *  ⚠️  PLACEHOLDER: every other low/high below still needs a real range from RBA.
 * -------------------------------------------------------------------------- */
export const addOns = {
  // --- shared ---
  poolCabana:     { label: 'Pool & Cabana',            image: 'images/features/pool-cabana.webp',     low: 125000, high: 175000 }, // $ PLACEHOLDER
  sauna:          { label: 'Sauna',                    image: 'images/features/sauna.webp',           low: 30000,  high: 40000 },  // $ PLACEHOLDER
  landscaping: {
    label: 'Hard/Soft Landscaping',
    image: { gta: 'images/features/landscaping.webp', cottage: 'images/features/landscaping-cottage.webp' },
    low: { gta: 15000, cottage: 60000 }, // $ GTA: rates sheet, limited scope. Cottage PLACEHOLDER
    high: { gta: 75000, cottage: 120000 }, // $ GTA: rates sheet, extensive scope. Cottage PLACEHOLDER
  },
  // --- GTA track ---
  outdoorKitchen: { label: 'Outdoor Kitchen & Terrace', image: 'images/features/outdoor-kitchen.webp', low: 75000,  high: 125000 }, // $ PLACEHOLDER
  homeGym:        { label: 'Home Gym',                 icon: 'gym',                                   low: 40000,  high: 70000 },  // $ PLACEHOLDER (needs photo)
  smartHome:      { label: 'Smart Home',               image: 'images/features/smart-home.webp',      low: 50000,  high: 70000 },  // $ PLACEHOLDER
  spaEnsuite:     { label: 'Spa Ensuite',              image: 'images/features/spa-ensuite.webp',     low: 45000,  high: 65000 },  // $ PLACEHOLDER
  wineBar:        { label: 'Wine Wall & Bar',          image: 'images/features/wine-bar.webp',        low: 30000,  high: 50000 },  // $ PLACEHOLDER
  // --- Cottage track ---
  bunkie:         { label: 'Bunkie',                   image: 'images/features/bunkie.webp',          low: 120000, high: 200000 }, // $ PLACEHOLDER
  boathouse:      { label: 'Boathouse',                image: 'images/features/boathouse.webp',       low: 200000, high: 300000 }, // $ PLACEHOLDER
  dock:           { label: 'Dock',                     image: 'images/features/dock.webp',            low: 40000,  high: 80000 },  // $ PLACEHOLDER
  gymYoga:        { label: 'Gym / Yoga Studio',        icon: 'gym',                                   low: 60000,  high: 110000 }, // $ PLACEHOLDER (needs photo)
  outdoorLiving:  { label: 'Outdoor Living',           image: 'images/features/outdoor-living.webp',  low: 70000,  high: 100000 }, // $ PLACEHOLDER
};

/* Which add-ons appear on each track, in display order (aim for eight). */
export const addOnsByTrack = {
  gta: ['outdoorKitchen', 'landscaping', 'poolCabana', 'homeGym', 'sauna', 'smartHome', 'spaEnsuite', 'wineBar'],
  cottage: ['bunkie', 'boathouse', 'dock', 'outdoorLiving', 'landscaping', 'poolCabana', 'sauna', 'gymYoga'],
};

/* ----------------------------------------------------------------------------
 *  5. LOCATIONS
 *  No price multiplier. The location's `track` decides which photos, add-ons,
 *  tags, and sales contact the visitor gets. `freeText: true` asks the visitor
 *  to type their area.
 *
 *  ⚠️  PLACEHOLDER: GTA sub-areas pending Rob's list.
 * -------------------------------------------------------------------------- */
export const locations = {
  torontoCore:   { label: 'Toronto Core',  track: 'gta' },
  innerSuburbs:  { label: 'Inner Suburbs', track: 'gta' },
  outerGta:      { label: 'Outer GTA',     track: 'gta' },
  muskoka:       { label: 'Muskoka',       track: 'cottage' },
  georgianBay:   { label: 'Georgian Bay',  track: 'cottage' },
  collingwood:   { label: 'Collingwood',   track: 'cottage' },
  barrie:        { label: 'Barrie',        track: 'cottage' },
  lakeSimcoe:    { label: 'Lake Simcoe',   track: 'cottage' },
  other:         { label: 'Somewhere else', track: 'cottage', freeText: true },
};

/* ----------------------------------------------------------------------------
 *  6. LIVE-ESTIMATE DEFAULTS
 *  Used for the blurred live estimate before the user has answered every
 *  question. Each value must be a key from the matching section above.
 * -------------------------------------------------------------------------- */
export const estimateDefaults = {
  track: 'gta',
  size: 'spacious',
  level: 'select',
};
