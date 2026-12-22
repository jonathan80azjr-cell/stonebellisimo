# Bella phone lead intake and live-transfer availability

Dedicated HTTPS Firebase function `bellaVoiceApi`. It does not change the existing public siteApi, its App Check or Firebase Auth rules, or the Resend provider. The function is server-to-server only and rejects all unauthenticated calls. No test or real lead should be submitted to production before approved cutover.

## Configuration and release

1. Owner approves creation of a new high-entropy random secret (minimum 32 characters) named `BELLA_VOICE_WEBHOOK_SECRET` in the Stone production project's Secret Manager. Place the identical value in an ElevenLabs workspace **Secret** header, never an LLM prompt, repository, task log, or URL. Do not reuse Twilio, ElevenLabs, Firebase, Postmark, or Resend tokens.
2. Push tested code to GitHub main before deploying only `functions:bellaVoiceApi` to `stone-bellisimo-dashboard`, from the main-synchronized deploy checkout retaining its existing ignored production configuration. Firebase CLI should bind the new secret only to this function; no other service or existing secret binding should change.
3. The expected base URL is `https://us-east1-stone-bellisimo-dashboard.cloudfunctions.net/bellaVoiceApi`. Verify it from deployment output. Run authenticated read-only availability and unauthorized lead-route probes; do not create fake live leads. Existing `notifyNewLead` Firestore trigger sends the team's standard Resend notification when a genuine lead document is created. No new frontend or security rule is needed.
4. Attach both webhook tools **only** to the existing Stone Bella phone agent after verification. Use `Content-Type: application/json`, `x-bella-voice-key` as the secret header. The `agentId` must come from the preconfigured system variable `system__agent_id`, and `conversationId` from `system__conversation_id`. Never let the model invent either. Keep the key inaccessible to the model.

Official references: [ElevenLabs webhook tools](https://elevenlabs.io/docs/eleven-agents/customization/tools/webhook-tools), [dynamic variables](https://elevenlabs.io/docs/eleven-agents/customization/personalization/dynamic-variables), [Firestore atomic writes](https://firebase.google.com/docs/firestore/manage-data/transactions).

## Lead tool (save_voice_lead)

POST `/lead`. JSON schema:

| Key | Type | Requirement |
| --- | --- | --- |
| agentId | string | system__agent_id, exactly Bella's approved phone agent |
| conversationId | string | system__conversation_id, format conv_…; immutable within caller session |
| consent | boolean | true only after caller agrees to storage and a human callback about their request |
| fullName | string | required, up to 80 characters |
| phone | string | required, confirmed by caller; normalize US numbers to E.164 |
| email | string | optional, valid if supplied; no automatic email |
| projectType | string | optional, max 120 |
| material | string | optional, max 80 |
| postalCode | string | optional, US ZIP |
| message | string | optional, max 500; concise project facts not transcript or sensitive information |

Ask: “May I save your name and phone number with the details of this project so a Stone Bellisimo team member can call you back about your request?” / “¿Me autorizas a guardar tu nombre y teléfono con los datos de este proyecto para que el equipo de Stone Bellisimo pueda llamarte sobre tu solicitud?” Do not save or collect further details if no consent. Confirm phone and spelling, ask email only optionally, no SMS consent. Caller-ID number is not sufficient unless caller confirms it. If a caller declines, continue answering and direct them to the showroom; do not send a lead. If consent is withdrawn before save, don't call the tool. Explain any later correction/withdrawal request to staff; do not promise an unimplemented delete feature.

Only send once when details are confirmed and immediately before transfer or ending. Successful response `{ "success": true, "leadId": "lead_bella_..." }` means durable write; do not claim success otherwise. Retry same exact body once if transient failure; conflicting retry returns 409. Firestore lead ID derives from SHA-256 of the stable conversation identifier, not raw caller PII; atomic creation and existing notification trigger avoid duplicate leads/alerts. No raw conversation ID, transcript, recording, AI-generated full dialogue, incoming caller-ID, IP, or provider credentials stored. Existing dashboard fields are populated as a new lead, sourced as “Bella AI Voice - Phone”. Website attribution is not fabricated. Consent fields are specifically voice callback consent; broader marketing/SMS consent remains not_requested. No automatic customer email; any human reply remains separate. Existing staff team notification is triggered on document creation.

## Live transfer availability

POST `/availability` with only `{ "agentId": "<system__agent_id>" }` and the same secret header. The server uses its own clock in America/New_York; never submit caller-provided time. Availability is 08:00 inclusive–17:00 exclusive Monday–Friday, no Saturday appointments used as transfer hours. Conservative policy blocks US federal holidays and their observed days (including Dec 25 / Jan 1), not a claim that the store itself is closed. The operator can further restrict availability with ignored production Functions dotenv config `BELLA_TRANSFER_CLOSED_DATES=YYYY-MM-DD,YYYY-MM-DD` or `BELLA_TRANSFER_FORCE_CLOSED=true`. Redeploy only bellaVoiceApi to activate changed closure config. Invalid override input fails closed. Do not configure forced-open overrides.

Response `{ "available": true, "reason": "regular_transfer_window", "expiresAt": "<UTC ISO>" }` is valid only briefly (at most 30 seconds, never past 17:00). Closed response `{ "available": false, "reason": "outside_hours" }`, `holiday_policy`, `manual_closure`, or `unavailable`. Immediately call this before a transfer, only if customer requests a human or questions need human expertise. On closed/error/expired, offer callback and showroom; never transfer. Do not assume this API proves someone is present to answer; the actual transfer can still go unanswered. Native transfer target and hours require owner confirmation, fixed allowlisted target and no arbitrary caller-supplied number. If provider cannot enforce transfer precondition, keep native transfer disabled until enforcement is verified.

## Verification

Run `node --test tests/bella-voice.test.mjs` and `npm test`, `npm run check`. Mock store tests cover authorized durable writes, same-ID retries including concurrent create, invalid consent/agents/fields/phone/email, bounded JSON, error privacy, DST, holiday/observed holiday, weekend and exact opening/closing boundaries, manual closure and server-controlled time. No production writes or customer emails in those tests.
