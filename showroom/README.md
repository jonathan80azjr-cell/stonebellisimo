# Stone Bellisimo homepage: shop walkthrough version

A new homepage built from real footage of the shop at 618 23rd Street. The video opens the page, and scrolling walks the visitor from the street, under the sign and in to the cutting tables.

**Status:** finished for review. Not live. It sits outside `public/`, so a hosting deploy from this repo does not include it.

## See it

```bash
node showroom/dev/serve.mjs
```

Then open http://localhost:8801. There is nothing to install.

## What is here

| Path | What it is |
| --- | --- |
| `site/index.html` | The whole page: markup, styles and script |
| `site/assets/walk/d`, `walk/m` | The walk as numbered frames, for desktop and phone |
| `site/assets/*.mp4` | Three short silent clips: hero, slab hoist, cutting tables |
| `site/assets/fonts`, `vendor` | Fonts, GSAP and Lenis, stored here so the page needs no outside servers |
| `tools/steady-footage.swift` | Steadies handheld footage on a Mac (used for the walk) |
| `docs/BLENDER-SHOWROOM.md` | Handoff for the digital showroom. No Blender work has started |

## Estimate form

It posts to `/api/contact` with the same fields as the current site. Name and phone are required. Choosing Porcelain opens the consultation note first.

On a local preview there is no `/api/contact`, so sending shows the "didn't go through" message. That is expected. Do not test it against the live site: every request alerts the shop.

## Replacing the footage

Better camera footage can replace the current clips without a redesign. Film one slow, unbroken walk from the street to the tables. Upright 9:16 fits the page as it is; the filming list is in `docs/BLENDER-SHOWROOM.md`. Keep the file names and update the frame counts in `index.html` if they change.

## Before this goes live

- [ ] Crew members are fine with appearing on the site
- [ ] The offers are still running (20% off selected quartz, free sink over 40 sq ft, free edge)
- [ ] Tested on a real iPhone and a real Android phone
- [ ] `noindex` and the "Preview by Archive Studios" tag removed
- [ ] Links added to the existing service and area pages, so they keep their search traffic
- [ ] Chat, map and structured data carried over from the current homepage
- [ ] One real test request sent, with the shop told in advance
