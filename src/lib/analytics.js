/* ============================================================================
 *  ANALYTICS  (Google Tag Manager dataLayer)
 * ----------------------------------------------------------------------------
 *  GTM is installed in index.html. These helpers push events to its dataLayer
 *  so drop-off can be measured per screen. No personal details are ever sent.
 *
 *  Events:
 *    calculator_step   every screen view: step_name, step_number, project_type, market
 *    calculator_lead   lead form delivered: project_type, market
 *    calculator_lead_error  lead form submitted but delivery failed
 * ========================================================================== */

export function track(event, params = {}) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}
