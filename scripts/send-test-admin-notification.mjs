// Sends one real staff notification email so the branded internal alert and the
// Resend credentials can be verified end to end. Like scripts/send-test-email.mjs
// this always performs a live send and ignores EMAIL_MOCK_MODE. To avoid
// paging the three real admins on the allowlist, it delivers to EMAIL_TEST_TO
// only and prefixes the subject with [Test].
import dotenv from 'dotenv';
import { buildNewLeadAlert } from '../src/admin-notifications.mjs';
import { sendResendEmail } from '../src/lead-automation.mjs';

dotenv.config();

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

async function sendTestAdminNotification() {
  requiredEnv('RESEND_API_KEY');
  const to = requiredEnv('EMAIL_TEST_TO');

  const alert = buildNewLeadAlert({
    id: `test_${Date.now()}`,
    customerName: 'Test Customer',
    phone: '201.553.1919',
    email: 'test.customer@example.com',
    projectType: 'Kitchen Countertops',
    material: 'Quartz',
    message: 'This is a test staff notification from send-test-admin-notification.mjs.',
    submittedAt: new Date().toISOString(),
    source: 'Website Contact Form',
    attribution: { landingPage: '/', utmSource: 'test', deviceCategory: 'desktop' }
  }, process.env);

  const result = await sendResendEmail({ ...process.env, ENVIRONMENT: 'production', EMAIL_MOCK_MODE: 'false' }, {
    to,
    subject: `[Test] ${alert.subject}`,
    html: alert.html,
    text: alert.text,
    metadata: { email_type: 'admin_new_lead_test', source: 'npm_run_email_test_admin' }
  });

  console.log(`Sent test admin notification to ${to}`);
  if (result.messageId) console.log(`Message ID: ${result.messageId}`);
}

sendTestAdminNotification().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
