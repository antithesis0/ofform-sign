// Download links for the completion and forwarded-document emails.
//
// Signed documents are never attached to an email. Attachments leave copies in every mail server and
// mailbox on the way, and those cannot be withdrawn. The email carries a link to the file on this server
// instead, and the link stops working after LINK_DAYS.
import { getSignedLocalUrl } from './cloud/parsefunction/getSignedUrl.js';

export const LINK_DAYS = 30;

function expiringLink(url) {
  if (!url?.includes('/files/')) return '';
  // Documents stored under an older host are served on the current one too, so link to the current one.
  const file = new URL(url.split('?')[0]);
  const base = new URL(process.env.SERVER_URL).origin;
  return getSignedLocalUrl(base + file.pathname, LINK_DAYS * 24 * 60 * 60);
}

/** @returns {{ cta?: {text: string, url: string}, linksHtml: string, linksText: string, linksOnlyText: string, certificateUrl: string }} */
export function documentLinks({ signedUrl, certificateUrl }) {
  const doc = expiringLink(signedUrl);
  if (!doc) throw new Error('no signed file to link to');
  const certificate = expiringLink(certificateUrl);
  const certificateHtml = certificate
    ? `<p style="margin:14px 0 0 0"><a href="${certificate}" target="_blank" rel="noopener noreferrer" ` +
      `style="color:#111111">Download the completion certificate</a></p>`
    : '';
  const note =
    `<p style="margin:14px 0 0 0">The links work for ${LINK_DAYS} days. Anyone with this email can use them, ` +
    `so save your copy and don't forward the email.</p>`;
  const linksOnlyText =
    `Download the document: ${doc}\n` +
    (certificate ? `Download the completion certificate: ${certificate}\n` : '');
  const linksText =
    linksOnlyText +
    `\nThe links work for ${LINK_DAYS} days. Anyone with this email can use them.`;
  return {
    cta: { text: 'Download document', url: doc },
    linksText,
    linksOnlyText,
    certificateUrl: certificate,
    linksHtml: certificateHtml + note,
  };
}
