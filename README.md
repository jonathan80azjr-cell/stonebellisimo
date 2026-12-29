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

The showroom is modeled in Blender from the shop's own video and photos. This branch has the showroom only. **The full version, with the workshop and the street you can walk around, is kept on the branch `website-redesign-with-shop`.**

**The homepage is pictures, not 3D.** `3d/view/` holds the opening view and a small strip with the counter in all 17 stones, so the shuffle starts as soon as the page does and every stone can be tried on any device. The 3D (about 4 MB) comes in behind it on a good connection, or when someone presses Look around, and the picture stays up until it is ready. Phones, slow connections and slow processors don't load it until it is asked for. A device with no 3D at all keeps the pictures.

**Three grades of drawing.** Before the room is shown, `tour.js` times a few frames and picks one (`GRADE`): full, lighter, or plain. It steps down again if the walk ever gets choppy. While someone stands still, only the dust is redrawn.

**The stones are a grid**, six across, on the homepage picture and inside the tour. The last square, More samples, walks to the racks. It becomes one sliding row only where a grid would hide the picture: a phone on its side, or with Bella's whole chat open.

**The counter by the wall** (`st_coffee` in the model) changes with the others. The samples on it are built in `side.js`, not in Blender, so they need no bake: they take their light from the baked picture under them, and each one can be clicked. Pressing that counter walks up to it with the grid open (`toSide` in `tour.js`).

**The tour has two stops, the counter and the samples.** The desk and the full view were taken out. The room is still all there, so W A S D can walk to them.

**Out of the windows** is one wide picture of the block (`3d/outside.webp`), drawn from the full street model, so the street itself never loads. In that model, building outlines come from OpenStreetMap (keep its credit in the footer), brick, sky and other scans are CC0 from Poly Haven, and Street View was only looked at, never copied.

`src/walkthrough/3d/` holds the exported room, the baked light, the pictures and the stone textures. The Blender files and scripts are on the Angel drive, in `20-clients/stone-bellisimo/40-3d-walkthrough/blender/`:

1. `zsh room.sh` rebuilds the room and bakes its light (about 15 minutes), then `python3 pack_room.py <repo>/src/walkthrough/3d` makes the web files. `room.py` writes its scripts from the full version's (`build2.py`, `bake2.py`, `dn.py`): the doorway to the shop is walled up, the front door is shut, and only what can be seen from inside is kept.
2. `node pano.mjs ../renders/web/snap` draws the view out of the windows from the full version (check that branch out in `../full-site` and serve it on 8810), before `pack_room.py`.
3. `node snap.mjs ../renders/web/snap`, then `python3 views.py ../renders/web/snap <repo>`, redraw the homepage pictures. **Run these after any change to how the opening view looks**, or the picture and the 3D won't match.
4. `stones2.py` makes the stones (`3d/stone/`): the counter textures, the small pictures, and the sheet of samples on the racks. Each sample knows its stone, so clicking it changes the counters.
5. The path (`PATH`), the stops and the places people can click (`SPOTS`) are at the top of `src/walkthrough/tour.js`, and the look is in `render.js` (see below). `plan.js` keeps people from walking through walls, using `3d/walk.png`.
6. `SPIN` and `LAND` at the top of `tour.js` say which stones the shuffle runs through. Keep the quick part to light stones only, so it never flashes. It is skipped for visitors who ask for less motion.
7. Scrolling past the last stop carries on down the page, and scrolling up past the counter goes back to the top of it (`tug` in `tour.js`).
8. To freeze a view, add `?t=0.7` to the homepage address (0 to 1 along the route), or `?t=0&at=-3.4,1.4,0,-0.4` to stand anywhere (x, y, turn, tilt). `&s=4` picks a stone and `&q=2` the plainest grade. `perf.mjs` measures downloads, freezes and graphics time, and can pretend to be a slow connection or processor.

**The showroom floor** was measured from the shop's photos: 12 by 24 inch pink marble in a diagonal herringbone, an inlaid border along the walls, and a round green and black medallion. Only the front of the medallion shows (the island stands on the rest), so its star is completed by symmetry. `floor.py` makes the three pictures (`3d/floor.webp`, `medallion.webp`, `border.webp`), and `render.js` lays them.

**What `render.js` works out live:** procedural noise, fine relief, roughness and light passing through each material (`FX` near the top), soft sun shadows (`SUN`, `sunShadow`), contact shading, mirror reflections, light shafts and floating dust, and one tone curve. The bounced light is baked. The sun's direction and strength are in both `render.js` (`SUN`) and `build2.py` (`sunIn`): change them together and bake again. Nothing drifts for visitors who ask for less motion.

Wood, props and other small things are scans from Poly Haven (CC0, free to use).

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

**The guided tour** (`src/assets/bella/tour.json`, written by `lines.py` on the Angel drive). She introduces herself once: if she has already said hello, the tour opens with "Sure, come with me" instead. At the counter the stone shuffles while she talks, then she invites the visitor to pick one. Picking a stone during the tour, on the counter, off the racks or by asking for it, doesn't stop her: she finishes the word, says one thing about that stone, and carries on. Anyone who picks a stone is asked at the end whether to put it in their estimate. Walking off with W A S D pauses her; "keep going" brings her back. The tour stops at the counter and the sample racks, and ends back at the counter.

**Interrupting her.** On a computer she keeps listening while she talks. Her own voice is taken out of the microphone and her own words are ignored, so she stops when a visitor says something, answers it, and goes back to the tour by herself after about eight quiet seconds. Phones can't play and listen at once: there, tap her or "Ask a question".

**On a phone** she leads from a small bar at the bottom (`tuck` in `site.js`, `--tuck` in `site.css`), so the showroom has the screen. The arrow, or a tap on her words, opens the whole chat, and photos or a form open it by themselves. Swiping up or down while she leads pauses her and the walk is theirs, swiping sideways looks around while she talks, and closing her gives them the whole screen. The path is shorter on phones (`.in .len` in `tour.css`), and the first swipe moves.

**How she talks.** Like a person: contractions, no lists, one clear pick when asked what she recommends, then a question about the room (`RECO` and `PAIR` in `guide.js`).

**If you change her words** in `guide.js`, record them again with `record.py` (on the Angel drive, see below). It only pays for lines that changed. A line with no recording shows in the chat but stays silent.

`wave.js` draws her as one orb with soft clouds inside. It swells and stirs with each vowel, timed to the letters she is saying, and takes its colors from the stone the visitor picked.

**On this computer:** add `BELLA_PREVIEW_AGENT=agent_...` to a file named `.env` to reach her test agent. The scripts that set up the agent and record the lines are on the Angel drive, in `20-clients/stone-bellisimo/50-bella-voice/`.

**Before launch:** the live site needs one small endpoint, `POST /api/voice/session`, that answers `{"signedUrl": "..."}` with a one-time ElevenLabs link, with the same per-visitor limits as `/api/chat/session`. Until it exists, the button on the live site tells people to phone her.

## Where the 3D materials come from

No stone company's photos are used.

- Our island's stone and the green slab on the hoist: our own photos and footage.
- The other stones: [ambientCG](https://ambientcg.com) (CC0) and [ShareTextures](https://www.sharetextures.com) (free for commercial use; don't pass the files on as a texture collection). They are similar to what's on our racks, not photos of those products. The names we suggest asking for were read off our own rack labels.
