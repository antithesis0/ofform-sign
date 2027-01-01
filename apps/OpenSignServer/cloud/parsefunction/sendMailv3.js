import { withArchiveBcc, logMail } from '../../swurvMailLog.js';
import formData from 'form-data';
import Mailgun from 'mailgun.js';
import { appName, smtpenable, updateMailCount } from '../../Utils.js';
import { sendSmtp } from '../../smtpSend.js';
async function sendMailProvider(req) {
  const app = appName;
  const extUserId = req.params?.extUserId || '';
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

    const from = req.params.from || '';
    const mailsender = smtpenable ? process.env.SMTP_USER_EMAIL : process.env.MAILGUN_SENDER;
    const replyto = req.params?.replyto || '';
    const messageParams = withArchiveBcc({
      from: from + ' <' + mailsender + '>',
      to: req.params.recipient,
      subject: req.params.subject,
      text: req.params.text || 'mail',
      html: req.params?.html ? req.params.html + reportMsg : '',
      bcc: req.params.bcc ? req.params.bcc : undefined,
      cc: req.params.cc ? req.params.cc : undefined,
      replyTo: replyto ? replyto : undefined,
    });

    if (smtpenable) {
      const res = await sendSmtp(messageParams, { source: 'sendmailv3' });
      if (!res.err) {
        if (extUserId) {
          await updateMailCount(extUserId);
        }
        return { status: 'success' };
      }
    } else {
      if (mailgunApiKey) {
        const res = await mailgunClient.messages.create(mailgunDomain, messageParams);
        await logMail({ source: 'sendmailv3', messageParams, result: res });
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
    console.log(`sendmailv3 Error: ${err}`);
    // sendSmtp has already logged its own failures.
    if (!smtpenable) await logMail({ source: 'sendmailv3', messageParams: { to: req.params?.recipient, subject: req.params?.subject, html: req.params?.html }, error: err });
    if (err) {
      return { status: 'error' };
    }
  }
}

async function sendmailv3(req) {
  const nonCustomMail = await sendMailProvider(req);
  return nonCustomMail;
}

export default sendmailv3;
