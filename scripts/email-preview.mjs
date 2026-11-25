import dotenv from 'dotenv';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  renderFeedbackRequestEmail,
  renderFollowUpStatusEmail,
  renderImmediateConfirmationEmail
} from '../src/email/render.mjs';
import { sendResendEmail } from '../src/lead-automation.mjs';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const previewDir = path.join(repoRoot, '.data', 'email-previews');

function argValue(name, fallback = '') {
  const prefix = `${name}=`;
  const match = process.argv.find(arg => arg === name || arg.startsWith(prefix));
  if (!match) return fallback;
  if (match === name) return 'true';
  return match.slice(prefix.length);
}

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required. Add it to your .env file.`);
  }
  return value;
}

function optionalEnv(name, fallback) {
  return process.env[name] || fallback;
}

function sampleLead(to) {
  return {
    id: `preview_${Date.now()}`,
    firstName: 'Test',
    lastName: 'Customer',
    customerName: 'Test Customer',
    email: to || 'test.customer@example.com',
    phone: '201.553.1919',
    projectType: 'Kitchen Countertops',
    material: 'Quartz',
    source: 'Email preview script',
    message: 'This is a safe preview of the Stone Bellisimo email automation.'
  };
}

async function writePreview(name, email) {
  await mkdir(previewDir, { recursive: true });
  const htmlPath = path.join(previewDir, `${name}.html`);
  const textPath = path.join(previewDir, `${name}.txt`);
  await writeFile(htmlPath, email.html, 'utf8');
  await writeFile(textPath, email.text, 'utf8');
  return { htmlPath, textPath };
}

async function sendTestEmail(email, { to, tag }) {
  requiredEnv('RESEND_API_KEY');
  return sendResendEmail({ ...process.env, ENVIRONMENT: 'production', EMAIL_MOCK_MODE: 'false' }, {
    to,
    replyTo: optionalEnv('BUSINESS_REPLY_TO_EMAIL', 'cesaryunda@hotmail.com'),
    subject: `[Test] ${email.subject}`,
    html: email.html,
    text: email.text,
    metadata: { email_type: tag, source: 'email_preview_script' }
  });
}

async function main() {
  const type = argValue('--type', 'both');
  const shouldSend = process.argv.includes('--send');
  const to = process.env.EMAIL_TEST_TO || '';
  const lead = sampleLead(to);
  const baseUrl = optionalEnv('PUBLIC_SITE_URL', optionalEnv('APP_BASE_URL', 'https://stonebellisimollc.com'));

  const emails = {
    confirmation: renderImmediateConfirmationEmail({ lead }),
    follow_up_status: renderFollowUpStatusEmail({ lead }),
    feedback: renderFeedbackRequestEmail({
      lead,
      token: 'preview-token-only-links-will-not-submit',
      baseUrl
    })
  };

  const selected = type === 'both' ? Object.entries(emails) : [[type, emails[type]]];
  if (selected.some(([, email]) => !email)) {
    throw new Error('--type must be confirmation, follow_up_status, feedback, or both.');
  }

  for (const [name, email] of selected) {
    const paths = await writePreview(name, email);
    console.log(`${name}: ${email.subject}`);
    console.log(`HTML preview: ${paths.htmlPath}`);
    console.log(`Text preview: ${paths.textPath}`);

    if (shouldSend) {
      const recipient = requiredEnv('EMAIL_TEST_TO');
      const result = await sendTestEmail(email, {
        to: recipient,
        tag: name === 'feedback' ? 'feedback_request_test' : name === 'follow_up_status' ? 'follow_up_status_test' : 'immediate_confirmation_test'
      });
      console.log(`Sent ${name} test email to ${recipient}`);
      if (result?.messageId) console.log(`Message ID: ${result.messageId}`);
    }
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
