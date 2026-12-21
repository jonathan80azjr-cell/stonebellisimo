# Local listings — Stone Bellisimo

Index of the business profiles that point at this site. Website truth (NAP, hours,
canonical URL) is `public/index.html` JSON-LD and `public/contact-us/`. Every
listing must match it. Name rule: keep the listing name **Stone Bellisimo** — do not
add `LLC` without signage/owner confirmation (see
`ops/growth-automation/stone-bellisimo/access-authorization-intake.md`).

| Platform | Status | Public URL / lookup | Owner login |
|---|---|---|---|
| Google Business Profile | Live, verified (4.9★, 132 reviews at 2026-08 baseline) | Search "Stone Bellisimo Union City" | client Google account |
| Bing Places for Business | **Live 2026-12-09** (Microsoft "Your business is live on Bing" email) | <https://www.bing.com/maps?q=Stone+Bellisimo+618+23rd+Street+Union+City+NJ> | <https://www.bingplaces.com> — Microsoft account that claimed it (not yet recorded) |
| Bing Webmaster Tools | See `FIREBASE_ANALYTICS.md` → Bing Webmaster Tools | — | — |

## Bing Places profile

Dashboard: <https://www.bing.com/forbusiness/singleEntity?bizid=cadae69c-34cb-4c24-bdcd-6c884870b522>
(signed in through the Jensy Jimenez account; same dashboard also holds DG NY Contractors,
BiteSites and Clifton Ave Animal Hospital).

The listing is **synced with Google Business Profile**. Name, address, phone, website,
categories and service areas are locked in Bing and only change by editing GBP and then
pressing **Sync** in Bing Places. Description, services, UTM, email and photos are editable
in Bing directly.

### Changes made 2026-12-09 (Bing-only fields)

| Field | Now |
|---|---|
| Website UTM | Bing-specific UTM on: `utm_source=bing&utm_medium=organic&utm_campaign=bing_places` |
| Description | "Stone Bellisimo is a Union City, NJ countertop fabricator with 25+ years of experience in quartz, granite, marble and soapstone. We design, cut, polish and install kitchen and bathroom countertops, vanities, fireplaces and commercial stonework in our own shop, and we repair existing countertops. Serving Hudson and Bergen County. Visit our showroom at 618 23rd Street (Mon-Fri, 8-5) or request a free estimate at stonebellisimollc.com." (old one was 528/500 chars) |
| Services (21, see below) | Stone slab, kitchen (install/repair/replace), bathroom, granite (install/repair), quartz, marble countertops; marble vanity; stone fabrication; stone installation; countertop design; commercial marble; fireplace facade |

The site's analytics capture UTM fields (`AI_ANALYTICS_ROI_HANDOFF.md`), so Bing Places
clicks show as their own source in the Firebase dashboard.

### Google Business Profile changes 2026-12-09

- Website: `http://www.stonebellisimollc.com/` changed to `https://stonebellisimollc.com/` (approved).
- Description: same text as Bing, ending "request a free estimate online" because Google
  rejects URLs in descriptions (submitted, pending Google review).
- Category and service areas were already right in GBP (primary Countertop store; Hoboken,
  Secaucus, Jersey City, North Bergen, Weehawken, Guttenberg, Union City, West New York,
  Manhattan, Montclair, Bernardsville, Basking Ridge). Bing had a 3-week-old copy.

Bing was then synced (website now https). **The sync wiped the Bing-only description and
services**, so both were re-applied right after. The UTM survived.

**Bing's Google sync does not import services.** GBP already had 4 services when Bing synced,
and Bing came back with none. So services live in two places and must be kept separately:

- **GBP (source for Google Search/Maps):** 21 services under Countertop store, each with a
  description checked against the site. **No prices on any service** (owner decision), no
  brand names, no URLs. Added 2026-12-09; description and website approved. Services: countertop installation, kitchen countertop installation, bathroom
  countertop installation, kitchen granite countertop, quartz, granite, marble, quartzite,
  soapstone and porcelain countertops, kitchen island countertops, waterfall edge countertops,
  bathroom vanity tops, stone backsplashes, fireplace surrounds and hearths, countertop repair,
  commercial stone fabrication, custom stone fabrication, free in-home estimate and templating,
  sink and faucet cutouts, countertop edge profiles.
- **Bing (Bing-only field):** 21 preset services: the 15 listed above plus Countertops,
  Custom Marble Fabrication, Marble Fireplace Contractor, Marble Kitchens, Marble Bathrooms and
  Consultation (Bing's match for the free estimate). Bing rejects custom per-material services
  (soapstone, porcelain, quartzite) as duplicates of its "Countertops" preset. **After every Bing Sync,
  re-check Services provided and the description**; a sync can wipe both.

Bing shows the primary category as "Home service" because it has no "Countertop store"
category to map Google's to. That is not editable on a Google-synced listing.

### Hours (owner decision, 2026-12-21)

**Monday to Friday 8 AM to 5 PM, Saturday by appointment, Sunday closed.** Same wording on every listing.

- GBP: main hours were already right. "Online service hours" listed Saturday 12-5 PM, which Google's AI repeated; Saturday removed. Description now ends "(Mon-Fri 8-5, Saturday by appointment)". Both submitted for Google review 2026-12-21.
- Bing: description still says "(Mon-Fri, 8-5)". Edit it in Bing directly; do not press Sync (it wipes the description and services).
- Yelp: **still shows Saturday 9 AM to 3 PM** (checked 2026-12-21). Needs the owner's Yelp login.
- Houzz: no hours shown (checked 2026-12-21). CountertopLocator: Saturday not listed (early December 2026).

### Public Bing Maps card

On 2026-12-09 the public card still showed Bing's own web-crawled data: a "New York State"
description, "Drip Irrigation Installation" and "Emergency Services", a food photo as the
lead image and Facebook reviews only. The listing data above should replace it once Bing
reprocesses. Bing Places has no setting to show Google reviews or pick the lead photo.

## Houzz, Yelp, Angi and Thumbtack (checked 2026-12-21)

| Platform | What is there | To do |
|---|---|---|
| Yelp | <https://www.yelp.com/biz/stone-bellisimo-union-city-4>. Claimed, 41 photos, 0 recommended reviews, office phone correct. Not in the Archive Studios Yelp account. | Find who claimed it. Saturday to closed, with "Saturday by appointment" in the description. Services list only granite. Confirm "Accepts cryptocurrency". |
| Houzz | <https://www.houzz.com/professionals/kitchen-and-bath-remodelers/stone-bellisimo-llc-pfvwus-pf~1137251458>. 22 projects, 1 review (5.0), shows the owner's cell (201) 281-6423. | Owner login. Change phone to (201) 553-1919. Add a countertop category if Houzz offers it (now three remodeler categories). |
| Angi | No profile found by search. | Create after owner OK. |
| Thumbtack | No profile found by search. | Create after owner OK. |

Do not ask customers for Yelp reviews (Yelp's rules). Send review requests to Google.

### Details to paste

- Name: Stone Bellisimo
- Address: 618 23rd St, Union City, NJ 07087
- Phone: (201) 553-1919
- Website: https://stonebellisimollc.com
- Hours: Monday to Friday 8 AM to 5 PM. Saturday by appointment. Sunday closed.
- Main category: Countertop installation
- Description: Stone Bellisimo is a family-owned countertop fabricator in Union City, NJ. We design, cut, polish and install quartz, granite, marble, quartzite, soapstone and porcelain in our own shop: kitchen countertops, islands, bathroom vanities, backsplashes and fireplaces. We also repair countertops and take on commercial stonework. Free in-home estimates. Showroom open Monday to Friday 8 to 5, Saturday by appointment.
- Services: kitchen countertops, kitchen islands, waterfall edges, bathroom vanity tops, backsplashes, fireplace surrounds, countertop repair, commercial stone fabrication
- Needed from the owner: license number and insurance (if the site asks), a login email, someone to receive the verification code
