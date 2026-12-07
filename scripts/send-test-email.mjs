import dotenv from 'dotenv';
import { renderImmediateConfirmationEmail } from '../src/email/render.mjs';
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

async function sendResendTestEmail() {
  requiredEnv('RESEND_API_KEY');
  const to = requiredEnv('EMAIL_TEST_TO');
  const replyTo = optionalEnv('BUSINESS_REPLY_TO_EMAIL', 'cesaryunda@hotmail.com');

  const email = renderImmediateConfirmationEmail({
    lead: {
      id: `test_${Date.now()}`,
      firstName: 'Test',
      lastName: 'Customer',
      customerName: 'Test Customer',
      email: to,
      phone: '201.553.1919',
      projectType: 'Kitchen Countertops',
      material: 'Quartz',
      message: 'This is a development test email from the Stone Bellisimo email automation command.'
    }
  });

  const result = await sendResendEmail({ ...process.env, ENVIRONMENT: 'production', EMAIL_MOCK_MODE: 'false' }, {
    to,
    replyTo,
    subject: `[Test] ${email.subject}`,
    html: email.html,
    text: email.text,
    metadata: { email_type: 'development_test', source: 'npm_run_email_test' }
  });

  console.log(`Sent Resend test email to ${to}`);
  if (result.messageId) console.log(`Message ID: ${result.messageId}`);
}

sendResendTestEmail().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
