# Bella three-way Group MMS: staged only, not active

Existing voice intake, staff notifications and Resend stay unchanged. Future group = Bella (Stone-owned +1 551-313-9438), consenting caller, one to three named consenting staff members. No participant configured, no number purchased, no campaign submitted, no live route, key, tool or message. Do not offer consent to callers before approval.

## Launch gates (all required)

- Owner selects and confirms each named team participant, +1 mobile number, and explicit agreement to receive project inquiries and share their number with the customer. All group participants see each other's numbers; adding/replacing staff requires fresh approval and roster-bound caller consent. US/Canada +1 long codes only; no toll-free or short codes; carrier/handset eligibility varies.
- Verify existing Stone Twilio number is MMS-capable, supported native Group MMS in dedicated Conversations (classic) service, dedicated Messaging Service, A2P brand/campaign approved for this exact consented project/customer-care use case, and exact phone number's registration status REGISTERED (not merely brand/campaign approval). Owner must approve registration and any fees; no estimated cost guessed. Use Twilio Console number registration CSV report or verified registration events and record time from same account/MG/number. Code additionally reads current service-number binding/MMS capability and campaign VERIFIED status; the 24h registration-check timestamp requires fresh actual operator evidence. Don't change the voice webhook.
- Twilio approval of the exact consent method: its verbal examples include recorded calls and full disclosures. Bella is no-recording/zero-retention; KEEP this and never imply recordings exist. Current minimal consent evidence is not assurance Twilio accepts non-recorded verbal consent. Obtain Twilio-approved truthful non-recorded flow or separate approved written enrollment before activating. Verify actual Stone Terms and Privacy URLs, policy wording and approvals before use. No policy changes or invented URLs here.
- Configure Advanced Opt-Out STOP and HELP responses including Spanish with verified provider handling. Add and verify signed Twilio webhook for relevant opt-out/HELP and Conversation events before activate. No raw body, message text, audio, transcript or caller IDs logged. Provider blocks business A2P to opted-out recipient; signed webhook stores global HMAC-based suppression and group status; do not send or re-enroll automatically. HELP provider or staff follow-up, not another Bella automation. Peer-to-peer native group messages may bypass Twilio; staff must honor STOP/withdrawal and stop contacting the caller, remove participant if appropriate. Cannot promise deletion/termination of handset group or control peer messages. No automatic additional messages/follow-ups/promos.
- Scope future Twilio API key to Stone subaccount with service number/campaign read, conversation/participant create/read and message create only; no account-wide privileges, calls, buying numbers or campaign writes. Twilio subaccount token needed solely for incoming signature verification; no secret creation or transfer now. Use secret manager, never source or chat. Ledger uses stable high-entropy secret pepper for HMAC suppression; rotation requires explicit migration. Gemini/ElevenLabs does not receive credentials.
- Wire staged module as dedicated Firebase HTTPS function only once approved. Use existing Bella shared-secret header for tool requests, never browser route/credentials. Expose bounded form-urlencoded Twilio webhook using exact external configured HTTPS URL (not forwarded host), signature and groupWebhookConfig independent of send flag (STOP still honored while feature disabled/registration stale), handleGroupOptOut, service/account matching. Establish receipt handling and verify actual delivery by provider log, no claims API acceptance means delivery. Configure tools only on Bella phone agent after signed webhook tested. Main-first Firebase release, disabled first; no live test until registration/consenting controlled recipient approval.

## Ignored future production configuration (disabled now)
BELLA_GROUP_MMS_ENABLED=false
BELLA_GROUP_MMS_TEAM_JSON=[]
BELLA_GROUP_MMS_A2P_REGISTERED=false
BELLA_GROUP_MMS_REGISTRATION_CHECKED_AT= (actual fresh REGISTERED proof, expires 24h)
BELLA_GROUP_MMS_CONSENT_APPROVED=false
BELLA_GROUP_MMS_OPTOUT_WEBHOOK_VERIFIED=false
BELLA_GROUP_MMS_ACCOUNT_SID= (AC)
BELLA_GROUP_MMS_SERVICE_SID= (IS)
BELLA_GROUP_MMS_MESSAGING_SERVICE_SID= (MG)
BELLA_GROUP_MMS_PHONE_SID= (PN)
BELLA_GROUP_MMS_CAMPAIGN_SID= (Twilio fixed US compliance resource QE2c6890da8086d771620e9b13fadeba0b scoped to approved MG)
BELLA_GROUP_MMS_TERMS_URL= (verified Stone HTTPS page)
BELLA_GROUP_MMS_PRIVACY_URL= (verified Stone HTTPS page)

Only after actual approval set roster to one to three distinct objects with name, phone, approved:true. Required gates and configuration are not fake IDs or placeholders; don't enable until actual values and policies known.

## Tools and copy (prepared, not configured)
POST /offer, x-bella-voice-key, JSON agentId from system__agent_id, conversationId from system__conversation_id, language en or es, and facts (restricted schema below). Checks config and current provider capability/campaign; response available:false or a consentVersion/rosterVersion/summaryVersion, named team, exact project summary and script. Speak script only after approved route live and caller's actual voice lead already saved.

“May Bella start a group MMS text with [all named Stone team members]? Your phone number and all team members’ phone numbers will be visible; I'll share your name and this summary: [exact confirmed summary]. Are those details correct and may I share them? This is only for your request; message frequency varies by inquiry and message and data rates may apply. Terms and privacy: [verified URLs]. It's optional; reply STOP to stop Bella's messages or HELP for help. Is that okay?”

Separate explicit yes after disclosure, phone confirmed by caller, not implicit callback permission. If declined continue voice support; no pressure. POST /handoff body agentId:system__agent_id, conversationId:system__conversation_id, consent:true, phoneConfirmed:true, shareProjectAndNumber:true, consentVersion, rosterVersion and summaryVersion returned by offer, detailsConfirmed:true, language and identical normalized facts. Server uses original saved voice lead (normal dashboard source/status), fixed number and approved roster. Caller cannot add participants or arbitrary text. One intro:

“Hi, Bella here, Stone Bellisimo's AI assistant. [Caller], meet [team] from our team for your [project] ([material]) inquiry. You can coordinate details here or in our showroom. Reply STOP to stop Bella's messages or HELP for help. Frequency varies by inquiry; message/data rates may apply.”

Spanish supported. No pretending to be caller; no sharing private notes, email, address, transcript or recording. Enrollment confirmation is this single consented intro, with sender identification and STOP/HELP; confirm with Twilio when approving flow.

## Safety and state
Deterministic saved lead ID; atomic claim per lead AND group participant set prevents duplicates across repeated calls. Create conversation with three to five participant objects in one REST call, wait briefly for active, verify exact participants and projected sender, transactionally claim sole intro before POST. If uncertain send/partial initialization/timeout, needs_review permanently blocks auto retry. Staff reconcile provider conversation/message IDs manually; no automatic fallback, repeat messages, replay or alternate sender. API accepted is not delivered. Private Firestore collections record minimal roster version, named recipient, HMAC phone references, consent timestamp and scope, group/message IDs and status. Existing default-deny rules cover collections. Signed form webhook validates fixed URL HMAC-SHA1, rejects duplicate form keys and wrong scope; STOP suppression remains even while outbound flags disabled. Require actual testing of webhook signatures/Advanced Opt-Out before launch. No production service, secret or webhook binding currently exists; library functions and mock tests are ready for later wiring.

Official docs:
- https://www.twilio.com/docs/conversations-classic/group-texting
- https://www.twilio.com/docs/conversations-classic/api/conversation-with-participants-resource
- https://www.twilio.com/docs/conversations-classic/conversations-webhooks
- https://www.twilio.com/docs/messaging/api/phonenumber-resource
- https://www.twilio.com/docs/messaging/api/usapptoperson-resource
- https://www.twilio.com/docs/usage/security#validating-requests
- https://help.twilio.com/articles/56973896059035
- https://help.twilio.com/articles/4418081745179-How-do-I-check-that-I-have-completed-US-A2P-10DLC-registration
- https://help.twilio.com/articles/11847054539547-A2P-10DLC-Registration-Requirements-for-US-Messaging
- https://help.twilio.com/articles/31560110671259-How-to-Track-Opt-Out-Opt-In-and-Help-Messages-Using-the-OptOutType-Parameter

Tests: node --test tests/bella-group-mms.test.mjs; npm test; npm run check. Mock provider/storage only, no real sends.

## Structured caller request summary (version 2)
The tool accepts facts as an object with requests array of up to 5 distinct strings from sample_delivery, showroom_visit, measurement_estimate, material_advice, installation_timeline; optional integer projectSqFt (1–100000); optional sampleCount 3 or 4 only when sample_delivery requested; optional areaZip exactly five digits. Ask the caller their project size and general ZIP area if relevant; never request or include a street address in group enrollment. If caller supplies only a city or other unstructured note, keep it for human callback in the dashboard only if appropriately consented; do not guess ZIP. Project/material categories from the saved lead are mapped to a bounded allowlist; unknowns become a generic stone project. No raw notes, arbitrary customer message, email, URLs, full addresses, transcript, pricing or sensitive information in this tool.
For sample delivery, explain that the team can discuss delivery of three or four samples for projects of at least 100 sq ft, but ask actual area and quantity; do not infer eligibility, guarantee shipment, promise availability, quote price or arrival time. Group intro explicitly labels reported size, requested samples and that staff will confirm eligibility/arrangements. Requests can still be passed for review if size is unknown or lower; never claim they qualify.
Read the exact offer script/summary and named roster to caller; ask for explicit yes to both sharing those details and starting this group. Handoff supplies identical structured facts, detailsConfirmed=true and offer summaryVersion. HMAC binds the current saved lead/name/phone, roster, language and normalized details. Changed details require a fresh offer and consent. Original summary evidence is timestamp, scope, consent/roster version, HMAC summaryVersion, normalized approved facts and bounded shared summary (not raw notes). Actual sender remains disabled until registration/privacy/opt-out approvals. See bella-a2p-submission-pack.md.
