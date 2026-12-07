# Stone Bellisimo email + WhatsApp lead automation

Production runs on Firebase Functions + Firestore (see [FIREBASE_ANALYTICS.md](./FIREBASE_ANALYTICS.md)). **Resend** sends and receives all email; it replaced Postmark in Nov 2026. **Twilio WhatsApp** pushes every new website inquiry to the owner's phone.

## What happens on a new lead

1. The site posts the estimate form to `/api/contact`; the lead is validated and stored in Firestore `leads`.
2. Resend sends the customer confirmation from `EMAIL_FROM` with reply-to `BUSINESS_REPLY_TO_EMAIL` (idempotency key `immediate_confirmation/<leadId>`).
3. The `notifyNewLead` trigger emails the staff alert (admin allowlist + `BUSINESS_NOTIFICATION_EMAIL`).
4. The same trigger sends a WhatsApp alert to `WHATSAPP_LEAD_ALERT_TO` (default Cesar, `+12012816423`) via Twilio, then queues any consented call/SMS follow-up.
5. The feedback / Google-review request goes out later on the scheduler; replies land on `feedback+<leadId>.<tokenRef>@reply.stonebellisimollc.com`, which Resend receives and posts to `/api/resend/webhook`.

## Resend setup

| Item | Value |
| --- | --- |
| Sending domain | `stonebellisimollc.com` (DKIM `resend._domainkey`, SPF/MX on `send.`) — Cloudflare DNS |
| Receiving domain | `reply.stonebellisimollc.com` — MX to Resend inbound. The root domain's MX stays on Cloudflare Email Routing. |
| Webhook | `https://stonebellisimollc.com/api/resend/webhook` — events `email.received`, `email.bounced`, `email.complained`, `email.suppressed`, `email.failed`, `email.delivered`, `email.delivery_delayed` |
| Secrets (Secret Manager) | `RESEND_API_KEY` (full access — the received-email lookup needs more than sending access), `RESEND_WEBHOOK_SECRET` (`whsec_…` from the webhook page) |
| Env (`functions/.env.<project>`) | `EMAIL_FROM`, `FEEDBACK_REPLY_DOMAIN` |

The webhook is verified with the Svix signature headers against the raw body (5-minute tolerance). Received emails only carry metadata, so the handler fetches the body from `GET /emails/receiving/{id}`; if that lookup fails it returns 502 so Resend redelivers. Quoted text under the customer's reply is stripped before a 1–5 rating is parsed.

Delivery events are stored in `postmark_delivery_events` and inbound replies in `postmark_inbound_events` — the collection names are kept so history and the existing triggers keep working. Resend events are mapped to `Bounce` (with `bounceType`), `SpamComplaint`, `Suppressed`, `Failed`, `Delivery`, `DeliveryDelayed`.

## WhatsApp lead alerts (Twilio)

Business-initiated WhatsApp messages need a Meta-approved template, so production uses a Twilio Content template:

| Setting | Purpose |
| --- | --- |
| `WHATSAPP_LEAD_ALERTS_ENABLED` | `true` to send |
| `WHATSAPP_LEAD_ALERT_TO` | Comma-separated E.164 numbers; default `+12012816423` |
| `TWILIO_WHATSAPP_FROM` | The WhatsApp-enabled Twilio sender number (or set `TWILIO_WHATSAPP_MESSAGING_SERVICE_SID`) |
| `TWILIO_WHATSAPP_LEAD_TEMPLATE_SID` | Approved `HX…` Content SID. Without it a plain body is sent, which only works on the Twilio sandbox. |
| Secrets | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` (shared with the call/SMS follow-up) |

Template variables: `{{1}}` name, `{{2}}` phone, `{{3}}` email, `{{4}}` project / material, `{{5}}` preferred follow-up, `{{6}}` message. Values are flattened to one line, capped, and never empty (`-`).

Each recipient claims a slot in `admin_notification_state` before sending, and the outcome is written to `whatsapp_alerts/whatsapp_lead_<leadId>_<digits>`. Failed or uncertain sends are logged, not retried, so a redelivered trigger never messages twice. Test submissions (`trafficClass: test`) are skipped.

## Staff notifications

| Alert | Trigger | Rate limit |
| --- | --- | --- |
| New lead (email + WhatsApp) | `leads/{leadId}` created | Once per lead |
| AI-call transcript | Consented Twilio call transcript saved | Once per call |
| Inbound SMS | `twilio_sms_events/{messageSid}` created | Once per message |
| Twilio follow-up failure | Call/text failed, unanswered or uncertain | Once per failure state |
| Unanswered reply | Inbound reply `unmatched`, `invalid_reference` or `expired_reference` | Once per event |
| Delivery problem | Hard bounce, spam complaint, suppressed or failed send | Once per event |
| Email send failure | `email_events` with status `failed` | One per hour |
| No leads | Daily 09:00 ET watchdog | Once per day |
| Weekly digest | Mondays 08:00 ET | Once per week |

`ADMIN_NOTIFICATIONS_ENABLED=false` mutes staff email; `SB_NOTIFY_EMAILS` replaces the default recipients.

## Testing

```sh
npm test                       # unit tests, incl. tests/resend-whatsapp.test.mjs
npm run email:preview          # writes .data/email-previews/*
npm run email:test             # live Resend send to EMAIL_TEST_TO (needs RESEND_API_KEY in .env)
npm run email:test:admin       # live staff alert to EMAIL_TEST_TO
```

Local development keeps `EMAIL_MOCK_MODE=true`, which logs sends instead of calling Resend.
