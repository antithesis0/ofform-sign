import { withArchiveBcc, logMail } from '../../swurvMailLog.js';
import formData from 'form-data';
import Mailgun from 'mailgun.js';
import { appName, smtpenable, smtpsecure, updateMailCount } from '../../Utils.js';
import { createTransport } from 'nodemailer';

async function sendMailProvider(params) {
  const app = appName;
  const extUserId = params?.extUserId || '';
  const reportMsg = '';

  const mailgunApiKey = process.env.MAILGUN_API_KEY;
  let transporterSMTP;
  try {
    let mailgunClient;
    let mailgunDomain;
    if (smtpenable) {
      let transporterConfig = {
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 465,
        secure: smtpsecure,
      };

      // ✅ Add auth only if BOTH username & password exist
      const smtpUser = process.env.SMTP_USERNAME;
      const smtpPass = process.env.SMTP_PASS;

      if (smtpUser && smtpPass) {
        transporterConfig.auth = {
          user: process.env.SMTP_USERNAME ? process.env.SMTP_USERNAME : process.env.SMTP_USER_EMAIL,
          pass: smtpPass,
        };
      }
      transporterSMTP = createTransport(transporterConfig);
    } else {
      if (mailgunApiKey) {
        const mailgun = new Mailgun(formData);
        mailgunClient = mailgun.client({ username: 'api', key: mailgunApiKey });
        mailgunDomain = process.env.MAILGUN_DOMAIN;
      }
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

    if (transporterSMTP) {
      const res = await transporterSMTP.sendMail(messageParams);
      await logMail({ source: 'sendMailWithAttachment', messageParams, result: res, docId: params?.docId });
      console.log('smtp transporter res: ', res?.response);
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
    await logMail({ source: 'sendMailWithAttachment', messageParams: { to: params?.recipient, subject: params?.subject }, error: err, docId: params?.docId });
    if (err) {
      return { status: 'error' };
    }
  } finally {
    if (transporterSMTP) {
      transporterSMTP?.close?.();
    }
  }
}

// Sends the completion and forwarded-document emails. Despite the upstream name it never attaches a file:
// signed documents stay on this server and the email carries an expiring link (see documentLinks.js).
export default async function sendMailWithAttachment(params) {
  const nonCustomMail = await sendMailProvider(params);
  return nonCustomMail;
}
