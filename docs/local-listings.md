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

## Bing Places profile (as live on 2026-12-09)

| Field | Live value | Website truth | Status |
|---|---|---|---|
| Name | Stone Bellisimo | Stone Bellisimo (LLC on site) | OK |
| Address | 618 23rd St, Union City, NJ 07087 | same | OK |
| Phone | (201) 553-1919 | +1-201-553-1919 | OK |
| Hours | Mon–Fri 8 AM–5 PM, Sat–Sun closed | same | OK |
| Website | `http://www.stonebellisimollc.com` | `https://stonebellisimollc.com/` | **Fix** — use tracked URL below |
| Category | Home service | Countertop / stone fabricator | **Fix** — primary: Countertop Store; add Kitchen Remodeler, Granite Supplier, Marble Contractor |
| Description | "New York State countertop installation service areas for…" | NJ shop, Hudson/Bergen | **Fix** — wrong state, no CTA |
| Service areas | North Arlington, Jersey City, Union City, Manhattan | Hudson + Bergen counties | **Fix** — add Hoboken, West New York, Weehawken, North Bergen, Secaucus, Bayonne, Fort Lee, Hackensack, Fair Lawn |
| Services | Countertop Installation/Repair/Refinishing, Emergency Services, **Drip Irrigation Installation** | quartz, granite, marble, soapstone, fabrication, repairs, vanities, commercial | **Fix** — remove Drip Irrigation + Emergency Services; add stone services (no Dekton) |
| Reviews shown | Facebook 5.0 (11) only | Google 4.9 (130+) | **Fix** — sync from Google Business Profile so Google reviews show |
| Photos | 5 (lead photo is a charcuterie board on a counter) | — | **Fix** — lead with a finished kitchen; add logo + 10+ install photos |
| Action buttons | Directions, Contact us | estimate form | Check where "Contact us" routes |

### Tracked website URL for Bing

```
https://stonebellisimollc.com/?utm_source=bing&utm_medium=organic&utm_campaign=bing_places
```

The site's analytics already capture UTM fields (`AI_ANALYTICS_ROI_HANDOFF.md`), so
Bing Places clicks then show as their own source in the Firebase dashboard instead of
blending into organic/referral. Do not use the reserved test values (`qa`, `test`…).

### Suggested description (≤ 750 chars)

> Stone Bellisimo is a Union City, NJ stone fabrication shop for kitchen and bathroom
> countertops — quartz, granite, marble and soapstone — plus vanities, commercial
> stonework and countertop repairs. We measure, fabricate and install across Hudson
> and Bergen County. Visit our showroom at 618 23rd Street (Mon–Fri, 8–5) or request
> a free estimate online.
