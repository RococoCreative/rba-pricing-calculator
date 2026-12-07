# Custom Home Build — Pricing Calculator

An embeddable, photo-driven pricing calculator and **lead-generation tool** for
a luxury custom-home builder. Visitors pick a project type, then:

- **New custom home:** 7 quick, mostly one-tap screens on cards that show real
  RBA projects. The location they pick puts them on the **GTA** or **cottage**
  track, which sets the photos, add-ons, CRM tags, and sales contact. They
  enter their details to unlock an estimated cost range.
- **Renovation or addition:** no pricing. They pick GTA or cottage country and
  land on a contact screen for Rob (GTA) or Ryan (cottage).

Every lead is POSTed to a serverless relay that forwards it to a Make webhook,
which creates the tagged contact in GoHighLevel.

Built with **Vite + React + Tailwind CSS**, plus one Vercel function
(`api/lead.js`) for lead delivery.

---

## 1. Running locally

```bash
npm install
npm run dev      # start the dev server (Vite prints the local URL)
npm run build    # production build → dist/
npm run preview  # preview the production build
npm run calc:test# run the pricing-math sanity checks
```

Requires Node 18+ (works on Node 22).

---

## 2. Editing the calculator  ⭐ (no coding needed)

Three files control everything a visitor sees:

| File | What it controls |
|---|---|
| [`src/config/pricingConfig.js`](src/config/pricingConfig.js) | Every price, label, and photo |
| [`src/config/questions.js`](src/config/questions.js) | Question order and wording, plus the lot and timeline answers |
| [`src/config/tracks.js`](src/config/tracks.js) | Project types, the two markets, sales contacts, and CRM tags |

### The flow

**New custom home**

| # | Screen | GTA track | Cottage track | Affects price |
|---|---|---|---|---|
| 1 | Project type | New custom home / Renovation or addition | Same | Routes the path |
| 2 | Where are you building? | Toronto Core, Inner Suburbs, Outer GTA | Muskoka, Georgian Bay, Collingwood, Barrie, Lake Simcoe, Somewhere else (typed) | Sets the track |
| 3 | Style | 4 styles, city photos | Same 4 styles, cottage photos | No |
| 4 | Size | Comfortable / Spacious / Estate | Same | Yes (sq ft) |
| 5 | Selection level | Premium / Select / Luxury, $/sq ft band on each card | Same (own band set if needed) | Yes ($/sq ft) |
| 6 | Add-ons (pick any) | 8 city tiles | 8 cottage tiles | Yes ($ range) |
| 7 | Lot status + timeline | One screen, two questions | Same | No (sales qualifiers) |

Then the lead form (with the blurred estimate) and the results page, which
shows the range and the $/sq ft math behind it.

**Renovation or addition:** project type → GTA or cottage country → contact
screen with the right person and a short enquiry form. No pricing.

The track is set by **location, not style**, so a Transitional build in Muskoka
still gets cottage photos, cottage add-ons, and Ryan as the contact.
"Somewhere else" is treated as the cottage track.

### Pricing sections

| Section | What it controls | Unit |
|---|---|---|
| `selectionLevels` | Premium / Select / Luxury, with a `[low, high]` band per track | $/sq ft |
| `sizeTiers` | Size bands and the representative sq ft used in the math | sq ft |
| `styles` | Style cards, with one photo per track | no price |
| `addOns` | Add-on tiles and their `low` / `high` range (never shown on tiles). Each can be one number or `{ gta, cottage }` | $ |
| `addOnsByTrack` | Which add-ons show on each track, in order | keys |
| `locations` | Location options and which track each belongs to | no price |
| `estimateDefaults` | Answers assumed for the live estimate before questions are answered | keys |

**Editing rules:** only change numbers and the text inside `'quotes'`. Keep the
internal *key* (the word before the colon, e.g. `modern:`) the same. Change the
`label` text freely, since that is what visitors and your CRM see.

**Where the numbers come from.** RBA's "Calculator Rates and Allowances" sheet
(Dec 2026) is applied to the **GTA track only**. All figures are CAD before HST.

| Sheet figure | Used for (GTA track) |
|---|---|
| Custom home: 500 / 650 / 900 / 1,130 per sq ft | Premium $500–$650, Select $650–$900, Luxury $900–$1,130 |
| Drainage, landscaping, deck or driveway: $15k limited to $75k extensive | Hard/Soft Landscaping add-on, low and high |

> ⚠️ Everything still marked `PLACEHOLDER` in `pricingConfig.js` is waiting on
> real numbers from RBA: **every cottage-track price** (bands and landscaping),
> every other add-on range, the representative square footage per size band,
> and the GTA sub-area list.

### Photos

Every card photo is a real RBA project, exported from the RBA Webflow site and
stored in [`public/images/`](public/images). To swap one, drop a landscape
image (about 1000px wide, `.webp` or `.jpg`) into that folder and update its
`image` path in the config. An add-on with no `image` shows an icon on a plain
tile until a photo is added (currently Home Gym and Gym / Yoga Studio). An
add-on's `image` can also be `{ gta, cottage }` to show a different photo per
track, as Hard/Soft Landscaping does.

### The formula

```
home low   = size.sqft × selection level low  $/sq ft
home high  = size.sqft × selection level high $/sq ft

low  = home low  + sum(selected add-on lows)
high = home high + sum(selected add-on highs)
```

The width of the range comes straight from the bands and add-on ranges, so
tighter numbers from RBA give a tighter estimate. The math lives in
[`src/lib/calculateEstimate.js`](src/lib/calculateEstimate.js) and is verified
by `npm run calc:test`, which also checks the question flow, track branching,
CRM tags, and that every configured photo exists.

---

## 3. Lead destination (Make → GoHighLevel)

On submit, the calculator POSTs the lead to **`/api/lead`**, a Vercel function
in [`api/lead.js`](api/lead.js). The function forwards it server-side to the
Make webhook in **`LEAD_WEBHOOK_URL`** ("Pricing Calculator Leads"), and the
Make scenario creates or updates the contact in GoHighLevel.

Why the relay: the request stays same-origin (no browser CORS failures) and
the webhook URL never ships in the public JavaScript.

| Env var | Where | Required | Purpose |
|---|---|---|---|
| `LEAD_WEBHOOK_URL` | Vercel (server) | Yes | Make custom webhook URL for "Pricing Calculator Leads" |
| `VITE_DISCOVERY_CALL_URL` | Vercel (build) | No | Link for "Schedule a Discovery Call"; button hidden if unset |
| `VITE_LEAD_WEBHOOK_URL` | Vercel (build) | No | Bypass the relay and POST straight from the browser to another webhook |

`GHL_WEBHOOK_URL` is still read as a fallback for older deployments.

`npm run dev` does not run `/api/lead`, so submissions in local dev show the
soft "couldn't save" notice. Test lead delivery on a Vercel deployment.

### Tags

Every lead carries a `tags` array, ready to map onto the GHL contact:

| Tag | Set by |
|---|---|
| `audience:homeowner` | Always |
| `market:gta` or `market:cottage` | Location (custom home) or market (renovation) |
| `interest:custom homes` or `interest:remodel` | Project type |
| `source:pricing calculator` | Always |

The GHL drip workflow triggers on `source:pricing calculator` and picks the
sender by market: Rob for `market:gta`, Ryan for `market:cottage`. The payload
also names the contact in `salesRep`.

### Make scenario (summary)

1. **Trigger:** Custom webhook. Copy its URL into `LEAD_WEBHOOK_URL`.
2. **GoHighLevel: Create/Update Contact.** Map name, email, phone, the `tags`
   array, and custom fields for the answers below.
3. Submit one test lead per path so Make learns both payload shapes.

### Lead payload shape

Custom home:

```json
{
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "phone": "(555) 123-4567",
  "projectType": "New custom home",
  "market": "Greater Toronto Area",
  "salesRep": "Rob Allan",
  "tags": ["audience:homeowner", "market:gta", "interest:custom homes", "source:pricing calculator"],
  "location": "Toronto Core",
  "homeStyle": "Transitional",
  "homeSize": "Comfortable (Under 2,000 sq ft)",
  "squareFootage": 1800,
  "selectionLevel": "Luxury",
  "pricePerSqFt": "$900–$1,130",
  "addOns": "Outdoor Kitchen & Terrace, Hard/Soft Landscaping, Pool & Cabana, Smart Home",
  "lotStatus": "I own a lot",
  "timeline": "0–6 months",
  "estimateLow": 1885000,
  "estimateHigh": 2479000,
  "estimateRange": "$1,885,000 – $2,479,000"
}
```

Renovation or addition (no pricing fields):

```json
{
  "firstName": "Sam",
  "lastName": "Lee",
  "email": "sam@example.com",
  "phone": "",
  "projectType": "Renovation or addition",
  "market": "Cottage Country",
  "salesRep": "Ryan Robinson",
  "tags": ["audience:homeowner", "market:cottage", "interest:remodel", "source:pricing calculator"],
  "message": "Kitchen and rear addition"
}
```

> `tags` is an **array**, `addOns` is a **comma-separated string**, every
> answer is sent as its **human-readable label**, and `estimateRange` is
> pre-formatted for emails. A typed location arrives as
> `"Other: Kawartha Lakes"`. All of this mapping lives in
> [`src/lib/buildLeadPayload.js`](src/lib/buildLeadPayload.js).

If the relay or Make fails, the user still sees their estimate and a soft notice
is shown. Failures are logged in Vercel → Project → Logs.

### Tracking (Google Tag Manager)

GTM container `GTM-NL9KCSVD` is installed in `index.html`. The app pushes these
events to the `dataLayer` (no personal details are ever sent):

| Event | When | Parameters |
|---|---|---|
| `calculator_step` | Every screen view | `step_name`, `step_number`, `project_type`, `market` |
| `calculator_lead` | A lead form was delivered | `project_type`, `market` |
| `calculator_lead_error` | A lead form was submitted but delivery failed | `project_type`, `market` |

`step_name` values: `welcome`, `project_type`, `location`, `style`, `size`,
`selection_level`, `add_ons`, `lot_timeline`, `details`, `results`,
`reno_market`, `reno_contact`, `reno_submitted`.

To see drop-off, add a GTM **Custom Event** trigger for `calculator_step`, send
it to GA4 with `step_name` as a parameter, and build a funnel on that parameter.

---

## 4. Deploying on Vercel

1. Push this repo to GitHub and import it into Vercel.
2. Framework preset: **Vite**. Build command `npm run build`, output `dist`.
3. Add the `LEAD_WEBHOOK_URL` environment variable (see above), plus
   `VITE_DISCOVERY_CALL_URL` if you want the discovery-call button.
4. Add the deployment's domain to the Adobe Fonts project (see
   [Brand fonts](#8-brand-fonts-adobe-fonts)). Skip this and the site renders in
   Helvetica/Arial with no error.
5. Deploy.

---

## 5. Embedding on a website

The build uses a relative `base`, so it works from any path.

**Iframe (simplest):**

```html
<iframe
  src="https://your-deployment.vercel.app/"
  style="width:100%;min-height:760px;border:0;"
  title="Custom Home Build Estimate"
  loading="lazy"
></iframe>
```

**Script/div mount:** host the built `dist/` and include the generated JS/CSS
from `dist/index.html` into a page that contains a `<div id="root"></div>`.
Also copy the Adobe Fonts `<link>` tags from `index.html` into the host page's
`<head>`, and add the host site's domain to the Adobe Fonts project. Without
both, the calculator renders in Helvetica/Arial.

For most builder websites (Webflow, WordPress, Squarespace) the iframe embed is
recommended.

---

## 6. Project structure

```
api/
  lead.js                   ← Vercel function: relays leads to the Make webhook
public/images/              ← RBA project photos (styles are split by track)
src/
  config/
    pricingConfig.js        ← ⭐ prices, labels, photos (edit this)
    questions.js            ← ⭐ question order + wording (edit this)
    tracks.js               ← project types, markets, sales contacts, CRM tags
  lib/
    calculateEstimate.js    ← pricing formula
    calculateEstimate.test.mjs
    buildLeadPayload.js     ← key→label mapping, tags, webhook POST
    buildBreakdown.js       ← readable summary + the $/sq ft math rows
    generateEstimatePdf.js  ← print-to-PDF of the estimate
    analytics.js            ← GTM dataLayer events
  components/
    QuestionStep.jsx        ← renders any question from questions.js
    ContactFields.jsx       ← name / email / phone inputs shared by both forms
    Stepper.jsx
    ui.jsx                  ← buttons, photo/size/text option cards
    steps/
      Welcome.jsx  LeadGate.jsx  Results.jsx  RenoContact.jsx
  App.jsx                   ← flow + state orchestration
  main.jsx
```

## 7. Theming

Brand colors are CSS variables in [`src/index.css`](src/index.css)
(`--color-base`, `--color-accent`, etc.) and mapped to Tailwind tokens in
`tailwind.config.js`. Swap the RGB values to re-skin the whole calculator.

**Contrast rules (WCAG AA).** The brand blue is too dark for small text on the
dark background, so it is split into three tokens:

| Token | Hex | Use for |
|---|---|---|
| `accent` | `#1c6ef4` | Button fills, borders, progress bar, large figures (24px+ bold) |
| `accent-strong` | `#1558c8` | Button hover fill |
| `accent-ink` | `#6fa3f8` | Small accent text: eyebrows, prices, labels, hover text |

Button labels use `on-accent` (pure white, 4.6:1 on the blue).

**Radius.** Controls (buttons, inputs, selects) use `rounded` (4px). Cards and
panels use `rounded-xl2` (8px).

**PDF.** The downloadable estimate is a separate print document with its own
colors, set at the top of
[`src/lib/generateEstimatePdf.js`](src/lib/generateEstimatePdf.js). Update it
whenever the brand palette changes.

---

## 8. Brand fonts (Adobe Fonts)

Fonts load from Adobe Fonts kit `nsv4wzr` (linked in `index.html`):

- **Headings:** Proxima Nova (`font-display`), weights 400 and 700
- **Body:** Helvetica Neue LT Pro (`font-sans`), weights 300, 400, 500, 700

The kit has no 600 weight, so the code uses `font-medium` / `font-bold`, never
`font-semibold`. If you add weights to the kit, update the comment in
`tailwind.config.js`.

**Allowed domains.** Adobe only serves the fonts to domains listed in the web
project (fonts.adobe.com → Web Projects → this project → Domains). Add:

- the production Vercel URL (e.g. `rba-pricing-calculator.vercel.app`)
- any custom domain the calculator runs on
- the domain of any site that embeds it with the script/div mount (iframes only
  need the calculator's own domain)
- `localhost` if you want brand type during local development

Vercel preview URLs change per deploy and won't be listed, so previews show
Helvetica/Arial. Judge typography on production.

**Recommended kit setting:** set the project's font-display to **swap** in the
Adobe Fonts project settings. The default (`auto`) hides text until the fonts
arrive, which can mean a few blank seconds on slow mobile connections.
