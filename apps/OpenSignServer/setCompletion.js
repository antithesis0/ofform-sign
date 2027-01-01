// One completed email for a set of documents sent together.
//
// The sending script gives each document of a set the same SetId and the number of documents as SetSize. The
// per-document completed email is then skipped, and one email with every link goes out when each document is
// signed or declined. If the set is never finished, the signed documents are sent once the last one expires.
//
// Everything runs through one queue and SetMailedAt is saved before sending, so a document is never emailed
// twice. Retries are in smtpSend.js; mail-failure-alert.sh reports a send that fails for good.
import { appName } from './Utils.js';
import { swurvEmailShell } from './swurvEmail.js';
import { documentLinks, LINK_DAYS } from './documentLinks.js';
import sendMailWithAttachment from './cloud/parsefunction/sendMailWithAttachment.js';

const SWEEP_MS = 10 * 60 * 1000;
const esc = v =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Who gets the completed email of one document: every signer, the owner, and any Cc and Bcc. */
export function completionRecipients(doc) {
  const owner = doc.ExtUserPtr;
  const to = (doc?.Signers || []).map(x => x?.Email).filter(Boolean);
  if (!to.includes(owner.Email)) to.push(owner.Email);
  const cc = (doc?.Cc || []).map(x => x.Email).filter(Boolean);
  const bcc = (doc?.Bcc || []).map(x => x.Email).filter(Boolean);
  if (doc?.SenderMail) bcc.push(doc.SenderMail);
  return { to, cc, bcc };
}

const recipientKey = doc => {
  const { to, cc, bcc } = completionRecipients(doc);
  return JSON.stringify([to, cc, bcc].map(list => list.map(e => e.toLowerCase()).sort()));
};

export function planSet(docs, now = Date.now()) {
  const size = Math.max(docs.length, ...docs.map(d => Number(d.SetSize) || 0));
  const settled = docs.filter(d => d.IsDeclined || (d.IsCompleted && d.CertificateUrl));
  const lastExpiry = Math.max(...docs.map(d => new Date(d.ExpiryDate?.iso || 0).getTime()));
  const expired = lastExpiry > 0 && lastExpiry < now;
  if (settled.length < size && !expired) return [];

  const due = docs.filter(d => d.IsCompleted && !d.IsDeclined && !d.SetMailedAt && d.IsSendMail !== false);
  // A person only ever gets links to documents they are a party to, so split by who receives them.
  const groups = new Map();
  for (const d of due) {
    const key = recipientKey(d);
    if (!groups.has(key)) groups.set(key, { signed: [], unsigned: [] });
    groups.get(key).signed.push(d);
  }
  for (const d of docs.filter(x => x.IsDeclined || !x.IsCompleted)) {
    groups.get(recipientKey(d))?.unsigned.push(d);
  }
  return [...groups.values()];
}

export function buildSetEmail({ signed, unsigned }) {
  const first = signed[0];
  const one = signed.length === 1;
  const items = signed.map(d => ({
    name: d.Name,
    ...documentLinks({ signedUrl: d.SignedUrl, certificateUrl: d.CertificateUrl }),
  }));
  const link = (url, text) =>
    `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#111111">${text}</a>`;
  const rows = items
    .map(
      i =>
        `<p style="margin:16px 0 0 0"><strong style="color:#111111">${esc(i.name)}</strong><br />` +
        link(i.cta.url, 'Download document') +
        (i.certificateUrl ? ` &nbsp;|&nbsp; ${link(i.certificateUrl, 'Completion certificate')}` : '') +
        `</p>`
    )
    .join('');
  const notSigned = unsigned.length ? `Not signed: ${unsigned.map(d => d.Name).join(', ')}.` : '';
  const intro = one ? 'This document has been signed.' : `These ${signed.length} documents have been signed.`;
  const { to, cc, bcc } = completionRecipients(first);
  return {
    extUserId: first.ExtUserPtr.objectId,
    docId: signed.map(d => d.objectId).join(','),
    from: first.SenderName || appName,
    replyto: first.SenderMail || first.ExtUserPtr.Email || '',
    recipient: to.join(','),
    cc: cc.length ? cc : '',
    bcc: bcc.length ? bcc : '',
    subject: one ? `Document "${first.Name}" has been signed` : `Your ${signed.length} documents have been signed`,
    text:
      `${intro}\n\n` +
      items.map(i => `${i.name}\n${i.linksOnlyText}`).join('\n') +
      (notSigned ? `\n${notSigned}\n` : '') +
      `\nThe links work for ${LINK_DAYS} days. Anyone with this email can use them.`,
    html: swurvEmailShell({
      title: one ? 'Document signed' : 'Documents signed',
      bodyHtml:
        `<p style="margin:0">${intro} Download your ${one ? 'copy' : 'copies'} below.</p>${rows}` +
        (notSigned ? `<p style="margin:16px 0 0 0">${esc(notSigned)}</p>` : '') +
        `<p style="margin:16px 0 0 0">The links work for ${LINK_DAYS} days. Anyone with this email can use them, ` +
        `so save your ${one ? 'copy' : 'copies'} and don't forward the email.</p>`,
      footerHtml:
        `This is an automated email from ${appName}. For any questions about this email, ` +
        `please contact hello@ofform.app directly.`,
    }),
  };
}

async function sendSet(setId) {
  const query = new Parse.Query('contracts_Document');
  query.equalTo('SetId', setId);
  query.notEqualTo('IsArchive', true);
  query.include('ExtUserPtr,Signers,Bcc,Cc');
  query.ascending('SetPosition');
  query.addAscending('createdAt');
  const rows = await query.find({ useMasterKey: true });
  if (!rows.length) return;
  for (const group of planSet(rows.map(r => r.toJSON()))) {
    const email = buildSetEmail(group);
    const marks = group.signed.map(d => {
      const mark = new Parse.Object('contracts_Document');
      mark.id = d.objectId;
      mark.set('SetMailedAt', new Date());
      return mark;
    });
    await Parse.Object.saveAll(marks, { useMasterKey: true });
    // Not awaited: a retry can take 20 minutes and must not hold up other sets. It logs its own failures.
    sendMailWithAttachment({ ...email, patient: true });
  }
}

let queue = Promise.resolve();
export function completeSet(setId) {
  queue = queue
    .then(() => sendSet(setId))
    .catch(err => console.log('set completion email failed', err?.message || err));
  return queue;
}

// Finds sets that ended without a signature being the last event: declined, expired, or a restart in between.
async function sweep() {
  try {
    const query = new Parse.Query('contracts_Document');
    query.exists('SetId');
    query.equalTo('IsCompleted', true);
    query.doesNotExist('SetMailedAt');
    query.notEqualTo('IsArchive', true);
    query.select('SetId');
    query.limit(1000);
    const rows = await query.find({ useMasterKey: true });
    for (const id of new Set(rows.map(r => r.get('SetId')))) await completeSet(id);
  } catch (err) {
    console.log('set sweep failed', err?.message || err);
  }
}

export function startSetSweep() {
  setTimeout(sweep, 60 * 1000).unref();
  setInterval(sweep, SWEEP_MS).unref();
}
