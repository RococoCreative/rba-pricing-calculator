/* ============================================================================
 *  TRACKS, SALES CONTACTS, AND CRM TAGS
 * ----------------------------------------------------------------------------
 *  The "plumbing" config: which market a lead belongs to, who follows up, and
 *  which tags go to the CRM. Nothing here affects pricing.
 * ========================================================================== */

/* ---- Project type (first question) ---- */
export const projectTypes = {
  newHome: {
    label: 'New custom home',
    description: 'A ground-up build, designed around you',
    image: 'images/project/new-home.webp',
    tag: 'interest:custom homes',
  },
  renovation: {
    label: 'Renovation or addition',
    description: 'Transform or extend the home you have',
    image: 'images/project/renovation.webp',
    tag: 'interest:remodel',
  },
};

/* ---- Markets (the two tracks) ---- */
export const markets = {
  gta: {
    label: 'Greater Toronto Area',
    description: 'Toronto and the surrounding GTA',
    image: 'images/markets/gta.webp',
    tag: 'market:gta',
    rep: 'rob',
  },
  cottage: {
    label: 'Cottage Country',
    description: 'Muskoka, Georgian Bay, Simcoe and beyond',
    image: 'images/markets/cottage.webp',
    tag: 'market:cottage',
    rep: 'ryan',
  },
};

/* ---- Sales contacts shown on the renovation exit and sent to the CRM ----
 * Details match the public contact page on rbaprojects.com. */
export const reps = {
  rob: {
    name: 'Rob Allan',
    title: 'Founder, RBA Projects',
    phone: '(416) 722-0025',
    email: 'build@rbaprojects.com',
    photo: 'images/team/rob-allan.webp',
  },
  ryan: {
    name: 'Ryan Robinson',
    title: 'Co-Founder, RBA Projects North',
    phone: '(705) 881-2992',
    email: 'build@rbaprojects.com',
    photo: 'images/team/ryan-robinson.webp',
  },
};

/* ---- Tags added to every lead, alongside the market and interest tags ---- */
export const audienceTag = 'audience:homeowner';
export const sourceTag = 'source:pricing calculator';
