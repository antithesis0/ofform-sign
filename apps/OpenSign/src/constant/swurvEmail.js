/**
 * ofform-branded email shell (frontend copy).
 *
 * Mirrors apps/OpenSignServer/swurvEmail.js. They are separate bundles and cannot
 * share a module, so the two must be kept in sync by hand -- see NOTICE-swurv.md.
 *
 * Every outbound template in this server used the same layout: #f5f5f5 page, white
 * card, OpenSign logo, teal #47a3ad title band. This replaces that with the ofform
 * brand (see NOTICE-swurv.md).
 *
 * Deliberately LIGHT, not a dark canvas: HTML email is the one place a
 * dark background misbehaves. Outlook ignores much of it and Gmail/Apple dark-mode
 * auto-inversion produces a broken-looking hybrid. This uses the same "brand on
 * light" language as the app's opensigncss theme: ink band, ultraviolet CTA. The old /email-logo.png stays
 * in public/ because emails already sent load it.
 *
 * Email-client constraints honoured here:
 *   - tables, not flexbox (the old templates used display:flex, dead in Outlook)
 *   - a bulletproof table button, not <button> inside <a> (which Outlook drops)
 *   - inline styles only; no <style> block, no CSS variables
 *   - 600px max width; logo served from this deployment over https
 */

const INK = '#111111';
const UV = '#B49AFF';
const ON_UV = '#111111'; // the brand guide puts ink on ultraviolet
const TEXT = '#111111';
const MUTED = '#5F5F5F';
const LINE = '#E4E2DE';
const PAGE = '#F5F4F0';
const FONT = "'Geist',Arial,'Helvetica Neue',sans-serif";

// Self-hosted, NOT hotlinked from swurv.tax -- that site's /images/ copies are stale.
// Served out of this app's public/ by the same container that renders the UI.
const LOGO =
  (typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://sign.ofform.app') + '/ofform-email-logo.png';

const esc = v =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/** Label/value rows, replacing the old nested <table> with inconsistent styling. */
export const swurvDetailRows = (rows = []) => {
  const body = rows
    .filter(r => r && r.value !== undefined && r.value !== null && String(r.value).trim() !== '')
    .map(
      r =>
        `<tr>` +
        `<td style="padding:6px 16px 6px 0;font-family:${FONT};font-size:14px;color:${MUTED};white-space:nowrap;vertical-align:top">${esc(r.label)}</td>` +
        `<td style="padding:6px 0;font-family:${FONT};font-size:14px;color:${TEXT};font-weight:600">${esc(r.value)}</td>` +
        `</tr>`
    )
    .join('');
  if (!body) return '';
  return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin:18px 0 4px 0">${body}</table>`;
};

/**
 * @param {object}  o
 * @param {string}  o.title       ink band heading
 * @param {string}  o.bodyHtml    already-escaped/trusted HTML for the message body
 * @param {object} [o.cta]        { text, url }
 * @param {string} [o.footerHtml] small print under the card
 */
export const swurvEmailShell = ({ title, bodyHtml, cta, footerHtml }) => {
  const button = cta?.url
    ? `<table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin:26px 0 6px 0">
         <tr><td align="center" bgcolor="${UV}" style="border-radius:8px">
           <a href="${cta.url}" target="_blank" rel="noopener noreferrer"
              style="display:inline-block;padding:13px 30px;font-family:${FONT};font-size:15px;font-weight:700;color:${ON_UV};text-decoration:none;border-radius:8px">${esc(cta.text || 'Open')}</a>
         </td></tr>
       </table>`
    : '';

  return `<!DOCTYPE html><html><head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><meta name="color-scheme" content="light only" /><meta name="supported-color-schemes" content="light only" /><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background-color:${PAGE};">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:${PAGE};padding:24px 12px">
  <tr><td align="center">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid ${LINE};border-radius:8px">
      <tr><td style="padding:22px 24px 16px 24px">
        <img src="${LOGO}" alt="ofform" height="36" style="height:36px;width:auto;display:block;border:0" />
      </td></tr>
      <tr><td bgcolor="${INK}" style="background-color:${INK};padding:13px 24px">
        <span style="font-family:${FONT};font-size:17px;font-weight:600;color:#FFFFFF">${esc(title)}</span>
      </td></tr>
      <tr><td style="padding:22px 24px 26px 24px;font-family:${FONT};font-size:15px;line-height:1.6;color:${TEXT}">
        ${bodyHtml}
        ${button}
      </td></tr>
    </table>
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="max-width:600px;width:100%">
      <tr><td style="padding:16px 24px;font-family:${FONT};font-size:12px;line-height:1.5;color:${MUTED}">
        ${footerHtml ? footerHtml + '<br /><br />' : ''}ofform is Swurv&#39;s e-signature service.
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
};

export default swurvEmailShell;
