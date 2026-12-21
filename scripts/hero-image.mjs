// Fast hero backgrounds: a small AVIF, the original JPG as fallback, and a tiny blurred
// placeholder that shows at once. AVIFs live in public/assets/img/hero/ (images are cached for a
// year, so give a changed image a new file name). Placeholders: scripts/hero-placeholders.json.
import { readFileSync } from 'node:fs';
const PLACEHOLDERS = JSON.parse(readFileSync(new URL('./hero-placeholders.json', import.meta.url)));
const split = url => { const m = /^(.*\/)?([^/]+)\.jpg$/.exec(url); if (!m || !PLACEHOLDERS[m[2]]) throw new Error(`No fast hero image for ${url}. Add the AVIF and placeholder first.`); return [m[1] || '', m[2]]; };
export const heroStyle = url => { const [dir, name] = split(url); return `background-image:url('${url}');background-image:image-set(url('${dir}hero/${name}.avif') type('image/avif'),url('${url}') type('image/jpeg')),url('${PLACEHOLDERS[name]}')`; };
export const heroPreload = url => { const [dir, name] = split(url); return `<link rel="preload" as="image" type="image/avif" href="${dir}hero/${name}.avif" fetchpriority="high">`; };
