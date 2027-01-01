// One way to send over SMTP, with retries.
//
// A send is tried again only when the mail server cannot have accepted the message: no connection, no greeting,
// or a temporary (4xx) refusal. If the connection drops after DATA was sent, the message may already be on its
// way, so it is not repeated. A permanent (5xx) refusal is not repeated either.
import { createTransport } from 'nodemailer';
import { smtpsecure } from './Utils.js';
import { logMail } from './swurvMailLog.js';

const SECOND = 1000;
// Someone is waiting for the answer: about 40 seconds at worst.
const QUICK = [3, 10];
// Nobody is waiting (completed emails): about 20 minutes.
const PATIENT = [3, 10, 60, 300, 900];
const scale = Number(process.env.SMTP_RETRY_SCALE) || 1; // tests only
const wait = seconds => new Promise(r => setTimeout(r, seconds * SECOND * scale));

export function smtpOptions() {
  const options = {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 465,
    secure: smtpsecure,
    dnsTimeout: 10 * SECOND,
    connectionTimeout: 10 * SECOND,
    greetingTimeout: 10 * SECOND,
    socketTimeout: 60 * SECOND,
  };
  const pass = process.env.SMTP_PASS;
  if (process.env.SMTP_USERNAME && pass) options.auth = { user: process.env.SMTP_USERNAME, pass };
  return options;
}

// Nodemailer reports a drop before and after DATA the same way, so watch the commands it sends.
async function attempt(message) {
  let sentData = false;
  const quiet = () => {};
  const debug = (entry, text) => {
    if (entry?.tnx === 'client' && /^DATA\b/.test(String(text))) sentData = true;
  };
  const logger = { level: quiet, trace: quiet, debug, info: quiet, warn: quiet, error: quiet, fatal: quiet };
  const transport = createTransport({ ...smtpOptions(), logger, transactionLog: true });
  try {
    return await transport.sendMail(message);
  } catch (err) {
    err.canRetry = err.responseCode ? err.responseCode >= 400 && err.responseCode < 500 : !sentData;
    throw err;
  } finally {
    transport.close();
  }
}

/** Sends and logs one message. Returns Nodemailer's result, or throws the last error once it is logged. */
export async function sendSmtp(message, { source, docId, archived, patient = false }) {
  const delays = patient ? PATIENT : QUICK;
  const log = { source, messageParams: message, docId, archived };
  let entry;
  for (let i = 0; ; i++) {
    try {
      const result = await attempt(message);
      await logMail({ ...log, result, entry });
      console.log('smtp transporter res: ', result?.response, i ? `(attempt ${i + 1})` : '');
      return result;
    } catch (err) {
      const again = err.canRetry && i < delays.length;
      console.log(`${source} attempt ${i + 1} failed: ${err.message}${again ? `, next try in ${delays[i]} s` : ''}`);
      if (!again) {
        await logMail({ ...log, error: err, entry });
        throw err;
      }
      // On record before a long wait, so a restart in between is noticed (see failInterruptedSends).
      if (delays[i] >= 60) entry = await logMail({ ...log, error: err, entry, retrying: true });
      await wait(delays[i]);
    }
  }
}
