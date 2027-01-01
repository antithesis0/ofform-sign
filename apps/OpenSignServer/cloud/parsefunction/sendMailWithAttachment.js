import { withArchiveBcc, logMail } from '../../swurvMailLog.js';
import formData from 'form-data';
import Mailgun from 'mailgun.js';
import { appName, smtpenable, updateMailCount } from '../../Utils.js';
import { sendSmtp } from '../../smtpSend.js';

async function sendMailProvider(params) {
  const app = appName;
  const extUserId = params?.extUserId || '';
  const reportMsg = '';

  const mailgunApiKey = process.env.MAILGUN_API_KEY;
  try {
    let mailgunClient;
    let mailgunDomain;
    if (!smtpenable && mailgunApiKey) {
      const mailgun = new Mailgun(formData);
      mailgunClient = mailgun.client({ username: 'api', key: mailgunApiKey });
      mailgunDomain = process.env.MAILGUN_DOMAIN;
    }
    const from = params.from || '';
    const mailsender = smtpenable ? process.env.SMTP_USER_EMAIL : process.env.MAILGUN_SENDER;
    const replyto = params?.replyto || '';
    const messageParams = withArchiveBcc({
      from: from + ' <' + mailsender + '>',
      to: params.recipient,
      subject: params.subject,
      text: params.text || 'mail',
      html: params?.html ? params.html + reportMsg : '',
      bcc: params.bcc ? params.bcc : undefined,
      cc: params.cc ? params.cc : undefined,
      replyTo: replyto ? replyto : undefined,
    });

    if (smtpenable) {
      const res = await sendSmtp(messageParams, { source: 'sendMailWithAttachment', docId: params?.docId, patient: params?.patient });
      if (!res.err) {
        if (extUserId) {
          await updateMailCount(extUserId);
        }
        return { status: 'success' };
      }
    } else {
      if (mailgunApiKey) {
        const res = await mailgunClient.messages.create(mailgunDomain, messageParams);
      await logMail({ source: 'sendMailWithAttachment', messageParams, result: res, docId: params?.docId });
        console.log('mailgun res: ', res?.status);
        if (res.status === 200) {
          if (extUserId) {
            await updateMailCount(extUserId);
          }
          return { status: 'success' };
        }
      } else {
        return { status: 'error' };
      }
    }
  } catch (err) {
    console.log(`sendMailWithAttachment Error: ${err}`);
    // sendSmtp has already logged its own failures.
    if (!smtpenable) await logMail({ source: 'sendMailWithAttachment', messageParams: { to: params?.recipient, subject: params?.subject }, error: err, docId: params?.docId });
    if (err) {
      return { status: 'error' };
    }
  }
}

// Sends the completion and forwarded-document emails. Despite the upstream name it never attaches a file:
// signed documents stay on this server and the email carries an expiring link (see documentLinks.js).
export default async function sendMailWithAttachment(params) {
  const nonCustomMail = await sendMailProvider(params);
  return nonCustomMail;
}
