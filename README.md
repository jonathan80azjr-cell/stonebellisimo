# Stone Bellisimo website redesign

The new homepage and portfolio page, still in design. **This is not the live website.** Nothing here publishes anywhere.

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
| Colors, spacing and layout for both pages | `src/assets/site.css` |
| Carousel, chat, reviews, phone menu, scrolling | `src/assets/site.js` |
| List of portfolio photos and captions | `dev/pages.mjs` |
| Portfolio photos | `src/assets/work/` (`name.webp` full size, `name-s.webp` 640 px high for the carousel) |
| Photos that turn as you scroll "How it works" | `src/assets/slab/` |

`src/portfolio/index.html` and the homepage carousel are generated. Do not edit them by hand: change `dev/pages.mjs`, then run `npm run portfolio`. Run it too after changing the header, footer, offer bar or chat in `src/index.html`, so the portfolio page picks up the change.

## What is switched off in the preview

- **Estimate form:** it shows the thank-you message but sends nothing.
- **Bella's chat:** it says it is a preview. The real one only answers on the live site.
- **Google reviews:** these are real, read from the live site's public feed.
