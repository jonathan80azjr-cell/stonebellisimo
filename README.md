# Stone Bellisimo website redesign

The new homepage, portfolio and all 34 service, area, guide, about and contact pages, still in design. **This is not the live website.** Nothing here publishes anywhere.

- Branch: `website-redesign`
- Project folder: `stonebellisimo-website-redesign`

## First time on a computer

You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 18 or newer. There is nothing else to install.

```
git clone --single-branch --branch website-redesign https://github.com/jonathan80azjr-cell/stonebellisimo.git stonebellisimo-website-redesign
cd stonebellisimo-website-redesign
npm run dev
```

Then open http://localhost:8802/. Stop it with Ctrl+C.

## Every time you work

1. `git pull` before you start.
2. Make changes and check them at http://localhost:8802/ (desktop and phone width).
3. `git add -A`, `git commit -m "What changed"`, `git push`.

## Where things are

| What | File |
| --- | --- |
| Homepage words, sections and form | `src/index.html` |
| Colors, spacing and layout for every page | `src/assets/site.css`, plus `src/assets/pages.css` for the service, area, guide, about and contact pages |
| Words on every page except the homepage and portfolio | `dev/content/pages.json` |
| Google reviews | `dev/content/reviews.json` |
| Which photo goes on which page, and the page layouts | `dev/inner.mjs` |
| Photos on those pages | `src/assets/pages/` (`name.webp` and a smaller `name-s.webp`) |
| Estimate form on every page | `src/assets/estimate.js` |
| Town and ZIP search on the area pages | `src/assets/find.js` and `src/assets/areas/` |
| Carousel, chat, reviews, phone menu, scrolling | `src/assets/site.js` |
| Bella's guide: the tour she leads, her answers, and filling in the form | `src/assets/guide.js` |
| Portfolio photos: captions, what each one shows, search words, Spanish | `src/assets/gallery.json` |
| Portfolio photos | `src/assets/work/` (`name.webp` full size, `name-s.webp` 640 px high for the carousel) |
| Photos that turn as you scroll "How it works" | `src/assets/slab/` |
| The showroom on the homepage (opens at the stone counter) and the 3D tour behind it | `src/walkthrough/` (http://localhost:8802/#tour opens it straight away) |
| Sign lettering traced from the storefront: logo files and a font | `src/assets/sign/` |

Every page except the homepage is generated, and so are the homepage's carousel and reviews. Do not edit those by hand: change `src/assets/gallery.json`, `dev/content/` or `dev/inner.mjs`, then run `npm run pages`. Run it too after changing the header, footer, offer bar, form or chat in `src/index.html`, so every page picks up the change. It stops with a message if a page links to one that doesn't exist.

**Reviews.** `reviews.json` holds real five-star Google reviews, word for word, with the reviewer's last name shortened (`m` is the age in months, `y` in years, counted from `as_of`; `t` says what the job was, so the quartz page shows quartz jobs first). The score, the total and any newer five-star reviews come from the live site's public feed when it answers. Never write or reword one.

## What is switched off in the preview

- **Estimate form:** it shows the thank-you message but sends nothing.
- **Bella's chat service:** switched off. Her guide still works, because it runs in the browser: the tour, prices, photos, common questions and filling in the form. Anything it doesn't know goes to the chat service, which only answers on the live site.
- **Google reviews:** these are real. On your own computer the score and newest ones are read from the live site's public feed; the shared preview link shows the saved ones.

## The 3D walkthrough

The shop and showroom are modeled in Blender from the shop's own video and photos. The street outside is modeled too: building outlines come from OpenStreetMap (keep its credit in the footer), brick, sky and other scans are CC0 from Poly Haven, and Street View was only looked at, never copied. `scene.glb` is the shop, `street.glb` is the block and loads after it. `src/walkthrough/3d/` holds the exported model, the baked light and the stone textures. The Blender file and scripts are on the Angel drive, in `20-clients/stone-bellisimo/40-3d-walkthrough/blender/`:

1. `zsh full.sh` rebuilds everything: the scene (`build2.py`), the baked light (`bake2.py`), the denoise (`dn.py`) and the web files (`pack2.py`). `prep.py` makes the material pictures.
2. `stones2.py` makes the stones (`3d/stone/`): the counter textures, the small pictures, and the sheet of samples on the racks. Each sample knows its stone, so clicking it changes the counters.
3. The path (`PATH`), the stops and the places people can click (`SPOTS`) are at the top of `src/walkthrough/tour.js`, and the look is in `render.js` (see below). `plan.js` keeps people from walking through walls, using `3d/walk.png`, a floor plan that `build2.py` draws.
4. The homepage opens inside the showroom, facing the counter, where the stone shuffles through a few choices and settles on one. The row of stones works right there; "Look around", a click or drag on the picture, or W A S D opens the full-screen tour. `SPIN` and `LAND` at the top of `tour.js` say which. Keep the quick part to light stones only, so it never flashes. It is skipped for visitors who ask for less motion.
5. The garage door is shut. The shop is entered through the door in the showroom.
6. To freeze a view, add `?t=0.7` to the homepage address (0 to 1 along the route), or `?t=0&at=-3.4,1.4,0,-0.4` to stand anywhere (x, y, turn, tilt). `&s=4` picks a stone.

**The showroom floor** was measured from the shop's photos: 12 by 24 inch pink marble in a diagonal herringbone, an inlaid border along the walls, and a round green and black medallion. Only the front of the medallion shows (the island stands on the rest), so its star is completed by symmetry. `floor.py` makes the three pictures (`3d/floor.webp`, `medallion.webp`, `border.webp`), and `render.js` lays them.

**What `render.js` works out live:** procedural noise, fine relief, roughness and light passing through each material (`FX` near the top), soft sun shadows (`SUN`, `sunShadow`), contact shading, mirror reflections, standing water and the light it throws on the walls (`POOL`), dusty air with light shafts, floating dust, and one tone curve for every room. The bounced light is baked. The sun's direction and strength are in both `render.js` (`SUN`) and `build2.py` (`sunIn`): change them together and bake again. Phones get lighter versions of the same effects, and nothing drifts for visitors who ask for less motion.

Bricks, concrete, wood, tools and small props are scans from Poly Haven (CC0, free to use). The view through the showroom windows is from our own footage.

## Bella's guide

On every page, `guide.js` answers in the visitor's browser, so it is instant and costs nothing per visit. It works in English and Spanish. Every fact in it is already on the website: change a price or an offer in `src/index.html` and in the lists near the top of `guide.js` together. It types into the estimate form but never sends it. Names and numbers typed to it stay on the page until the visitor presses the button.

The same abilities are listed in `SBGuide.tools` (`open_place`, `guided_tour`, `show_stone`, `show_section`, `find_photos`, `fill_form`). The chat service or a voice agent can call one by returning `{"action":{"type":"guide","tool":"show_stone","args":{"stone":"black"}}}`.

## Talking to Bella

There are two ways to call her, and both are in the chat panel and the footer:

- **Here in the page.** She can lead the tour, change the stone, show photos and fill in the form while she talks. The visitor still sends the form.
- **By phone:** 551.313.9438, her own line. That is a separate agent and nothing here changes it.

**How it stays cheap.** The voice service charges for every minute a line is open, even when nobody is talking. So the page only opens one when it has to:

1. `talk.js` listens with the browser's own speech recognition, which is free. (In Chrome the audio goes to Google for this, so mention it in the privacy policy before launch.)
2. `guide.js` answers what it knows, using lines recorded once in her voice (`src/assets/bella/say/`).
3. Only a question it doesn't know opens the paid line. `call.js` asks that one question, plays the answer and hangs up: about 13 to 19 seconds, or 2 to 2.5 cents.

Browsers without speech recognition, such as Firefox, use the paid line for the whole conversation.

**The guided tour** (`src/assets/bella/tour.json`, written by `lines.py` on the Angel drive). She introduces herself once: if she has already said hello, the tour opens with "Sure, come with me" instead. At the counter the stone shuffles while she talks, then she invites the visitor to pick one. Picking a stone during the tour, on the counter, off the racks or by asking for it, doesn't stop her: she finishes the word, says one thing about that stone, and carries on. Anyone who picks a stone is asked at the end whether to put it in their estimate. Walking off with W A S D pauses her; "keep going" brings her back.

**If you change her words** in `guide.js`, record them again with `record.py` (on the Angel drive, see below). It only pays for lines that changed. A line with no recording shows in the chat but stays silent.

`wave.js` draws her as one orb with soft clouds inside. It swells and stirs with each vowel, timed to the letters she is saying, and takes its colors from the stone the visitor picked.

**On this computer:** add `BELLA_PREVIEW_AGENT=agent_...` to a file named `.env` to reach her test agent. The scripts that set up the agent and record the lines are on the Angel drive, in `20-clients/stone-bellisimo/50-bella-voice/`.

**Before launch:** the live site needs one small endpoint, `POST /api/voice/session`, that answers `{"signedUrl": "..."}` with a one-time ElevenLabs link, with the same per-visitor limits as `/api/chat/session`. Until it exists, the button on the live site tells people to phone her.

## Where the 3D materials come from

No stone company's photos are used.

- Our island's stone and the green slab on the hoist: our own photos and footage.
- The other stones: [ambientCG](https://ambientcg.com) (CC0) and [ShareTextures](https://www.sharetextures.com) (free for commercial use; don't pass the files on as a texture collection). They are similar to what's on our racks, not photos of those products. The names we suggest asking for were read off our own rack labels.
- Pickup truck: model by [Daniel Zhabotinsky](https://sketchfab.com/3d-models/6c48c94be8974dc7a5932f697c0ba68f), CC BY 4.0, changed by us. Keep the credit in the footer.
