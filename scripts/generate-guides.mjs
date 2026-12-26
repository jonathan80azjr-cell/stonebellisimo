// Generates the buyer guides (public/guides/<slug>/index.html) and the guides hub (public/guides/index.html),
// using the Hoboken town page's head, nav and footer so they match the rest of the site.
// Prices must match what the service pages publish (scripts/generate-service-pages.mjs).
// Edit GUIDES below, then run: node scripts/generate-guides.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { heroStyle, heroPreload } from './hero-image.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'guides');
const SITE = 'https://stonebellisimollc.com';
const DATE = '2026-12-09';
const a = (path, text) => `<a href="${path}">${text}</a>`;
const table = (head, rows) => `<div class="guide-table-wrap"><table class="guide-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const ul = items => `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const ol = items => `<ol>${items.map(i => `<li>${i}</li>`).join('')}</ol>`;

const GUIDES = [
  {
    slug: 'countertop-cost-nj',
    title: 'How Much Do Countertops Cost in Hudson County, NJ? | Stone Bellisimo',
    headline: 'How much do countertops cost in Hudson County, NJ?',
    h1: 'How much do countertops <em>cost in Hudson County?</em>',
    description: 'Installed countertop prices per square foot for granite, quartz, marble and quartzite in Hudson County, NJ, what changes the price, and how to estimate your kitchen.',
    sub: 'Installed prices per square foot from our Union City shop, what moves the number up or down, and a quick way to estimate your own kitchen.',
    hero: 'portfolio2-1000.jpg',
    body: `
<p>Most stone countertops in Hudson County are priced per square foot, installed. Below are the ranges we quote from our Union City shop, followed by what changes the price and how to estimate your own project before anyone comes out to measure.</p>
<h2>Installed price per square foot</h2>
${table(['Material', 'Installed price', 'Good to know'], [
  [a('/granite-countertops/', 'Granite'), '$45 – $85 / sq ft', 'Natural stone, takes hot pans, needs periodic sealing.'],
  [a('/quartz-countertops/', 'Quartz'), 'From about $50 / sq ft', 'Never needs sealing. Selected quartz is 20% off at the showroom right now.'],
  [a('/marble-quartzite-countertops/', 'Marble'), '$60 – $120 / sq ft', 'Classic veining; softer and can etch.'],
  [a('/marble-quartzite-countertops/', 'Quartzite'), '$65 – $130 / sq ft', 'Marble look, harder than granite.'],
  [a('/soapstone-countertops/', 'Soapstone'), 'Quoted per project', 'Heat proof and non-porous, with a matte patina.'],
  ['Porcelain', 'Quoted per project', 'Thin, large-format slabs that cover big areas with few seams.']
])}
<p>Prices are for fabrication and installation. We confirm the exact number after a free in-home measurement.</p>
<h2>How to estimate your kitchen</h2>
${ol([
  'Measure each run of counter along the wall in inches, and its depth (usually about 25 inches).',
  'Multiply length by depth for each piece, add them up, and divide by 144 to get square feet. Do the same for an island.',
  'Multiply by the price range for the stone you like.'
])}
<p>An average kitchen is 30 to 60 square feet. For example, a 40 square foot kitchen in granite works out to roughly $1,800 to $3,400 installed, depending on the slab. Treat this as a starting point; the in-home measurement is what sets the real price.</p>
<h2>What changes the price</h2>
${ul([
  '<strong>The slab.</strong> Within each material, the specific slab you choose drives most of the price. Rare colors and heavy veining cost more.',
  '<strong>Cutouts.</strong> Sinks, cooktops and faucet holes are cut during fabrication.',
  '<strong>Layout.</strong> Islands, waterfall edges, full-height backsplashes and long runs that need seams add material and labor.',
  '<strong>Edges.</strong> Straight, round and bevel edges are included at no extra charge.'
])}
<h2>What comes with every kitchen</h2>
${ul([
  'Free in-home measurement and templating.',
  'Three edge profiles (straight, round or bevel) at no additional charge.',
  'A free stainless steel sink on kitchens of 40 square feet or more.'
])}
<p>Ready for a real number? ${a('/#wizard-section', 'Request a free estimate')} and Cesar or Cristian will call or text you within one business day.</p>`,
    faqs: [
      ['What is the cheapest stone countertop?', 'Of the stones we fabricate, granite usually has the lowest starting price, at about $45 per square foot installed.'],
      ['How big is an average kitchen countertop?', 'Most kitchens we measure are 30 to 60 square feet, including the island.'],
      ['Is the estimate really free?', 'Yes. The in-home measurement and quote are free, with no obligation.']
    ],
    related: [['/kitchen-countertops/', 'Kitchen countertops'], ['/quartz-countertops/', 'Quartz'], ['/granite-countertops/', 'Granite'], ['/guides/quartz-vs-quartzite/', 'Quartz vs. quartzite']]
  },
  {
    slug: 'quartz-vs-quartzite',
    title: 'Quartz vs. Quartzite Countertops: Differences, Care and Cost | Stone Bellisimo',
    headline: 'Quartz vs. quartzite countertops: which one fits your kitchen?',
    h1: 'Quartz vs. quartzite: <em>which one fits your kitchen?</em>',
    description: 'Quartz and quartzite sound alike but are very different. Compare look, sealing, heat resistance, durability and installed price to pick the right countertop.',
    sub: 'The names sound alike, but one is engineered and one is natural stone. Here is how they compare on looks, care, heat and price.',
    hero: 'material2-800.jpg',
    body: `
<p>Quartz and quartzite are the two materials people mix up most often at our showroom. Both make great kitchen countertops, but they are made differently, and that changes how they look, how you care for them and what they cost.</p>
<h2>The short answer</h2>
${ul([
  '<strong>Choose quartz</strong> if you want a consistent color, zero sealing and the easiest daily care.',
  '<strong>Choose quartzite</strong> if you want real natural stone with marble-like veining, and more heat resistance.'
])}
<h2>Side by side</h2>
${table(['', 'Quartz', 'Quartzite'], [
  ['What it is', 'Engineered: mostly ground quartz bound with resin', 'Natural stone, quarried in slabs'],
  ['Look', 'Uniform; slabs match from one to the next', 'Every slab is different, often with marble-like veining'],
  ['Sealing', 'Never needs sealing', 'Needs periodic sealing'],
  ['Hot pans', 'Avoid: high heat can discolor the resin', 'More heat resistant'],
  ['Scratches', 'Resists everyday scratches', 'Harder than granite'],
  ['Sunlight', 'Can fade in strong sun; not for outdoor kitchens', 'Natural stone holds up better outdoors'],
  ['Installed price', 'From about $50 / sq ft', '$65 – $130 / sq ft']
])}
<h2>When quartz is the better pick</h2>
<p>Quartz is non-porous, so coffee, wine and cooking oil wipe off and it never needs sealing. Because the pattern is consistent, it is easy to match an island to the perimeter counters. It is our most requested material for kitchens and ${a('/bathroom-vanity-tops/', 'bathroom vanities')}. Keep a trivet handy, because a hot pot set directly on quartz can discolor it.</p>
<h2>When quartzite is the better pick</h2>
<p>Quartzite gives you the look of marble without marble's softness. It handles heat and daily wear well, which is why it is one of our most requested stones for busy kitchens. Plan on periodic sealing to keep it stain resistant; we tell you what your slab needs at installation.</p>
<h2>How to tell them apart in a showroom</h2>
<p>Ask whether the slab is engineered or natural. If several slabs of the same color look identical, it is almost certainly quartz. If each slab has its own movement and color shifts, it is natural stone. You can compare both side by side at our showroom at 618 23rd Street in Union City.</p>`,
    faqs: [
      ['Is quartzite the same as quartz?', 'No. Quartzite is natural stone; quartz is engineered from ground quartz and resin. Quartzite is more heat resistant, while quartz never needs sealing.'],
      ['Which is more expensive, quartz or quartzite?', 'Quartzite usually costs more. Our quartz starts at about $50 per square foot installed, and quartzite runs about $65 to $130.'],
      ['Which is better for a kitchen with kids?', 'Quartz is usually easier: it never needs sealing and resists stains. Quartzite is tougher against heat but needs periodic sealing.']
    ],
    related: [['/quartz-countertops/', 'Quartz countertops'], ['/marble-quartzite-countertops/', 'Marble & quartzite'], ['/guides/countertop-cost-nj/', 'Countertop cost guide'], ['/kitchen-countertops/', 'Kitchen countertops']]
  },
  {
    slug: 'countertop-installation-process',
    title: 'How Countertop Templating and Installation Works | Stone Bellisimo',
    headline: 'How countertop templating and installation works, step by step',
    h1: 'How templating and installation <em>work, step by step.</em>',
    description: 'What happens from your first estimate request to the day your stone countertops go in: measuring, templating, fabrication in Union City, installation and care.',
    sub: 'From your first estimate request to the day the stone goes in, here is what to expect and how to get your kitchen ready.',
    hero: 'story2-1200.jpg',
    body: `
<p>A new stone countertop takes a few visits and a few decisions. Here is how a typical project runs with us, from the first call to the finished kitchen, plus a short checklist so nothing holds up your install.</p>
<h2>The steps</h2>
${ol([
  '<strong>Request an estimate.</strong> Use the ' + a('/#wizard-section', 'free estimate form') + ' or call 201.553.1919. Cesar or Cristian will call or text you within one business day.',
  '<strong>Pick your stone.</strong> Visit our showroom at 618 23rd Street in Union City, or we bring samples to you. We walk through how each material handles heat, stains and daily use.',
  '<strong>Free in-home measurement.</strong> We measure your cabinets and walls at no charge and template precisely, so seams land where you want them. You get a clear, itemized quote.',
  '<strong>Fabrication.</strong> Your slab is cut and polished in our Union City shop, including the edge profile and the openings for your sink, cooktop and faucet.',
  '<strong>Installation.</strong> Most projects are installed about one to two weeks after templating. We set the stone, join the seams and clean up.'
])}
<h2>Get ready for templating</h2>
${ul([
  '<strong>Cabinets installed and level.</strong> The stone is cut to your cabinets, so they need to be in their final position.',
  '<strong>Sink, faucet and cooktop chosen.</strong> Openings are cut to the exact models, so have them on site or have the model numbers ready.',
  '<strong>Decide on the details.</strong> Edge profile, backsplash height, overhangs for seating and where you would like seams.',
  '<strong>Ask about the old tops and plumbing.</strong> Let us know at the estimate if old countertops are still in place and who will disconnect and reconnect the sink, so install day runs smoothly.'
])}
<h2>Install day</h2>
<p>Clear the counters and the path from the door to the kitchen. Stone slabs are heavy; in walk-ups we carry them up by hand, and in managed buildings we provide a Certificate of Insurance and coordinate elevator time with management. If a slab can't make a tight turn, we plan the seams ahead so the finished top still looks clean.</p>
<h2>After the install</h2>
<p>Quartz and soapstone never need sealing. Granite, marble and quartzite need periodic sealing to stay stain resistant, and we tell you what your stone needs. Use a trivet for hot pots on quartz, and wipe up acidic spills quickly on marble. If you ever chip an edge or a seam opens up, our ${a('/countertop-repair/', 'countertop repair')} team can fix it.</p>`,
    faqs: [
      ['How long does it take to get new countertops?', 'Most projects are installed about one to two weeks after templating, because we fabricate in our own Union City shop.'],
      ['Do my cabinets need to be installed before templating?', 'Yes. The stone is cut to your cabinets, so they should be installed and level before we template.'],
      ['Do I need to choose my sink before templating?', 'Yes. Sink, faucet and cooktop openings are cut to the exact models, so have them on site or have the model numbers ready.']
    ],
    related: [['/kitchen-countertops/', 'Kitchen countertops'], ['/guides/countertop-cost-nj/', 'Countertop cost guide'], ['/countertop-repair/', 'Countertop repair'], ['/contact-us/', 'Visit the showroom']]
  },
  {
    slug: 'bathroom-vanity-top-sizes',
    title: 'Bathroom Vanity Top Sizes: Widths, Depths and Sink Options | Stone Bellisimo',
    headline: 'Bathroom vanity top sizes: widths, depths and sink options',
    h1: 'Bathroom vanity top sizes, <em>sinks and faucets.</em>',
    description: 'Common bathroom vanity widths and depths, how much a stone top should overhang, single vs. double sinks, and the faucet decisions to make before your top is cut.',
    sub: 'Common widths and depths, how much the stone should overhang, and the sink and faucet decisions to make before your top is cut.',
    hero: 'vanity-1200.jpg',
    body: `
<p>Every stone vanity top we make is cut to the actual cabinet, so you do not need to buy a standard size. It still helps to know the common sizes when you shop for a vanity, and to make a few sink and faucet decisions before we template.</p>
<h2>Common vanity widths</h2>
${table(['Width', 'Typical use'], [
  ['24 in', 'Powder rooms and tight bathrooms'],
  ['30 – 36 in', 'Most single-sink bathrooms'],
  ['48 in', 'Roomy single sink with counter space on both sides'],
  ['60 in', 'The usual starting point for two sinks'],
  ['72 in', 'Double sinks with comfortable space between them']
])}
<h2>Depth, overhang and height</h2>
${ul([
  '<strong>Depth:</strong> standard vanity cabinets are about 21 inches deep; compact models run closer to 18.',
  '<strong>Overhang:</strong> the stone usually runs a little past the cabinet front and any exposed side so drips miss the doors. We set the exact overhang when we template.',
  '<strong>Backsplash:</strong> a matching stone backsplash, and a side splash where the top meets a wall, makes the bathroom look finished.',
  '<strong>Height:</strong> comfort-height vanities have become popular; the top adds its own thickness to whatever cabinet you choose.'
])}
<h2>Sink and faucet decisions</h2>
${ul([
  '<strong>Undermount or vessel sink.</strong> Undermount sinks sit under the stone for an easy-to-wipe edge; vessel sinks sit on top. We cut the opening for either.',
  '<strong>Faucet holes.</strong> Single-hole, centerset and widespread faucets each need different holes, and wall-mount faucets need none. Choose the faucet before templating.',
  '<strong>One sink or two.</strong> Two sinks usually need about 60 inches of width to leave useful counter space.'
])}
<h2>Which stone for a vanity?</h2>
<p>Quartz is the most popular for bathrooms because it never needs sealing and resists toothpaste, makeup and soap stains. Marble gives a classic spa look, and granite and quartzite hold up to heavy daily use. See our ${a('/bathroom-vanity-tops/', 'vanity tops')} page for options, or quote your kitchen and bathrooms in one estimate.</p>`,
    faqs: [
      ['What size vanity do I need for two sinks?', 'Two sinks usually need about 60 inches of width; 72 inches gives more room between them.'],
      ['Do I have to buy a standard-size vanity top?', 'No. We template your vanity and cut the stone to fit it exactly, including the sink and faucet openings.'],
      ['What is the best stone for a bathroom vanity?', 'Quartz is the most popular because it never needs sealing. Marble and quartzite give a high-end look and need periodic sealing.']
    ],
    related: [['/bathroom-vanity-tops/', 'Bathroom vanity tops'], ['/quartz-countertops/', 'Quartz'], ['/marble-quartzite-countertops/', 'Marble & quartzite'], ['/guides/countertop-installation-process/', 'How installation works']]
  },
  {
    slug: 'fireplace-surround-stone',
    title: 'Best Stone for a Fireplace Surround and Hearth | Stone Bellisimo',
    headline: 'The best stone for a fireplace surround and hearth',
    h1: 'The best stone for a fireplace <em>surround and hearth.</em>',
    description: 'Marble, quartzite, granite, soapstone or porcelain? How each stone handles heat around a fireplace, where quartz fits, and what to plan before a stone surround is cut.',
    sub: 'How marble, quartzite, granite, soapstone and porcelain handle heat around a fireplace, and where quartz does and doesn’t belong.',
    hero: 'fireplace-1200.jpg',
    body: `
<p>A stone surround turns a plain fireplace into the focal point of a room. The right stone depends on how close it sits to the heat, the look you want and how much wall you want to cover.</p>
<h2>Stone by stone</h2>
${table(['Stone', 'Near the heat', 'Best for'], [
  ['Granite', 'Handles heat especially well', 'Hearths and surrounds that see a lot of use'],
  ['Soapstone', 'Heat proof', 'Hearths and a warm, matte, traditional look'],
  ['Marble', 'Classic choice for surrounds', 'Elegant surrounds and mantels'],
  ['Quartzite', 'Natural stone with good heat resistance', 'The marble look with more durability'],
  ['Porcelain', 'Large, thin slabs', 'Full-height feature walls with few seams'],
  ['Quartz', 'Not right at the firebox or hearth', 'Areas of the surround away from direct heat']
])}
<h2>Where quartz fits</h2>
<p>Quartz is a great kitchen countertop, but its resin can discolor under high heat. It can work on parts of a surround away from direct heat. Right at the firebox opening and on the hearth, we recommend granite, soapstone, quartzite or marble instead.</p>
<h2>Surround, hearth or feature wall?</h2>
${ul([
  '<strong>Surround:</strong> stone framing the firebox opening, often with matching legs and a header.',
  '<strong>Hearth:</strong> the stone floor in front of the fireplace. Granite and soapstone are strong choices here.',
  '<strong>Feature wall:</strong> stone or porcelain running floor to ceiling. Large-format porcelain keeps seams to a minimum.'
])}
<h2>Before the stone is cut</h2>
${ul([
  'Check your fireplace or insert manufacturer’s clearance requirements and your local code for combustible materials and hearth size.',
  'Decide whether the stone covers only the surround, the hearth, or the whole wall.',
  'Consider matching the fireplace to your kitchen or vanity stone for a consistent look.'
])}
<p>We template around your firebox and wall so the stone sits tight and the seams stay clean. See our ${a('/fireplace-surrounds/', 'fireplace surrounds')} page or book a free in-home estimate.</p>`,
    faqs: [
      ['Can I use quartz around a fireplace?', 'Quartz can work on the surround away from direct heat, but we do not recommend it right at the firebox or hearth, because high heat can discolor it.'],
      ['What is the best stone for a fireplace hearth?', 'Granite and soapstone handle heat especially well, which makes them strong choices for hearths.'],
      ['Can you add stone to an existing fireplace?', 'Yes. We template around your current firebox and wall so the new surround and hearth fit precisely.']
    ],
    related: [['/fireplace-surrounds/', 'Fireplace surrounds'], ['/soapstone-countertops/', 'Soapstone'], ['/granite-countertops/', 'Granite'], ['/marble-quartzite-countertops/', 'Marble & quartzite']]
  }
];

const esc = s => String(s).replace(/&(?!amp;|#\d+;|[a-z]+;)/g, '&amp;').replace(/"/g, '&quot;');
const plain = s => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const BUSINESS = `${SITE}/#business`;

const tpl = (await readFile(join(ROOT, 'public', 'areas-we-serve', 'new-jersey', 'hoboken', 'index.html'), 'utf8'))
  .replaceAll('../../../', '/').replaceAll(' class="active"', '');
const cut = (x, y) => {
  const i = tpl.indexOf(x), j = y ? tpl.indexOf(y, i) : tpl.length;
  if (i < 0 || j < 0) throw new Error(`template marker missing: ${x} / ${y}`);
  return tpl.slice(i, j);
};
const headTop = tpl.slice(0, tpl.indexOf('<title>'));
const headAssets = cut('<link rel="stylesheet" href="/components/bitesites-banner.css', '<style>');
const bodyTop = cut('</head>', '<main>');
const bodyBottom = tpl.slice(tpl.indexOf('</main>') + '</main>'.length);

const CSS = `<style>
.guide-body{max-width:780px;margin:0 auto}
.guide-body h2{font-family:'Cormorant Garamond',serif;font-size:clamp(28px,4vw,36px);font-weight:500;line-height:1.15;color:var(--ink);margin:46px 0 14px}
.guide-body p,.guide-body li{font-size:17px;font-weight:300;line-height:1.8;color:#3d3a34}
.guide-body p{margin:0 0 16px}
.guide-body ul,.guide-body ol{margin:6px 0 18px 22px;display:grid;gap:8px}
.guide-body strong{font-weight:600;color:var(--ink)}
.guide-body a,.guide-card a{color:var(--gold);font-weight:600;text-decoration:none}
.guide-body a:hover,.guide-card a:hover{text-decoration:underline}
.guide-meta{font-size:13px;letter-spacing:.04em;color:var(--muted);margin-bottom:26px}
.guide-table-wrap{overflow-x:auto;margin:18px 0 24px;border:1px solid rgba(179,145,88,.22);border-radius:14px}
.guide-table{width:100%;border-collapse:collapse;font-size:15px}
@media(max-width:600px){.guide-table{font-size:13.5px}.guide-table th,.guide-table td{padding:11px 9px}}
.guide-table th,.guide-table td{padding:13px 14px;text-align:left;vertical-align:top;border-bottom:1px solid rgba(179,145,88,.16);line-height:1.55}
.guide-table thead th{background:var(--sand);font-weight:600;color:var(--ink)}
.guide-table tbody th{font-weight:600;color:var(--ink)}
.guide-table td{font-weight:300;color:#3d3a34}
.guide-table tr:last-child th,.guide-table tr:last-child td{border-bottom:0}
.faq-list{display:grid;gap:14px;margin-top:40px;max-width:900px}
.faq-list details{background:var(--sand);border:1px solid rgba(179,145,88,.18);border-radius:16px;padding:4px 24px}
.faq-list details[open]{border-color:rgba(179,145,88,.4)}
.faq-list summary{list-style:none;cursor:pointer;font-family:'Cormorant Garamond',serif;font-size:23px;font-weight:500;color:var(--ink);padding:20px 0;display:flex;justify-content:space-between;align-items:center;gap:16px}
.faq-list summary::-webkit-details-marker{display:none}
.faq-list summary::after{content:'+';color:var(--gold);font-size:26px;font-weight:300;transition:transform .25s;flex-shrink:0}
.faq-list details[open] summary::after{transform:rotate(45deg)}
.faq-list details p{font-size:15px;font-weight:300;color:var(--muted);line-height:1.8;padding:0 0 22px}
.guide-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px;margin-top:36px}
.guide-card{background:#fff;border:1px solid rgba(179,145,88,.2);border-radius:18px;padding:26px 24px;display:flex;flex-direction:column;gap:12px}
.guide-card h2{font-family:'Cormorant Garamond',serif;font-size:26px;font-weight:500;line-height:1.15;color:var(--ink)}
.guide-card p{font-size:15px;font-weight:300;line-height:1.7;color:var(--muted);flex:1}
</style>`;

function meta(title, description, url, image) {
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${image}">
<meta property="twitter:card" content="summary_large_image">
<meta property="twitter:url" content="${url}">
<meta property="twitter:title" content="${esc(title)}">
<meta property="twitter:description" content="${esc(description)}">
<meta property="twitter:image" content="${image}">
`;
}

const ldjson = obj => `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n</script>\n`;
const crumbs = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });

const hero = (img, crumbHtml, pill, h1, sub) => `<main>
  <header class="area-hero detail-hero">
    <div class="area-hero-bg" style="${heroStyle(`/assets/img/${img}`)}"></div>
    <div class="area-hero-w">
      <nav class="breadcrumbs" aria-label="Breadcrumb">${crumbHtml}</nav>
      <div class="hero-pill"><span class="pill-dot"></span>${pill}</div>
      <h1>${h1}</h1>
      <p class="hero-sub">${sub}</p>
      <div class="hero-actions">
        <a class="btn-gold" href="/#wizard-section">Request a Free Estimate</a>
        <a class="btn-ghost" href="tel:+12015531919">Call 201.553.1919</a>
      </div>
    </div>
  </header>`;

const cta = `
  <section class="cta-full">
    <div class="cta-content">
      <h2>Ready to talk about your project?</h2>
      <p>Visit our Union City showroom at 618 23rd Street or request a free in-home estimate. Cesar or Cristian will get back to you within one business day.</p>
      <div class="hero-actions center">
        <a class="btn-gold" href="/#wizard-section">Request a Free Estimate</a>
        <a class="btn-ghost" href="tel:+12015531919">Call 201.553.1919</a>
      </div>
    </div>
  </section>
</main>`;

function guidePage(g) {
  const url = `${SITE}/guides/${g.slug}/`;
  const image = `${SITE}/assets/img/${g.hero}`;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article', '@id': `${url}#article`, headline: g.headline, description: g.description,
        image, datePublished: DATE, dateModified: DATE, inLanguage: 'en-US', mainEntityOfPage: url,
        author: { '@type': 'Organization', '@id': BUSINESS, name: 'Stone Bellisimo LLC', url: `${SITE}/` },
        publisher: { '@type': 'Organization', '@id': BUSINESS, name: 'Stone Bellisimo LLC', logo: { '@type': 'ImageObject', url: `${SITE}/assets/img/logo-280.png` } }
      },
      { ...crumbs([['Home', `${SITE}/`], ['Guides', `${SITE}/guides/`], [plain(g.h1), url]]), '@id': `${url}#breadcrumb` },
      { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: g.faqs.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(ans) } })) }
    ]
  };
  const faqHtml = g.faqs.map(([q, ans], i) => `        <details${i === 0 ? ' open' : ''}>\n          <summary>${q}</summary>\n          <p>${ans}</p>\n        </details>`).join('\n');
  return headTop + meta(g.title, g.description, url, image) + heroPreload(`/assets/img/${g.hero}`) + '\n' + headAssets + CSS + '\n' + ldjson(schema) + bodyTop
    + hero(g.hero, `<a href="/">Home</a><a href="/guides/">Guides</a><span>${plain(g.h1)}</span>`, 'Countertop Buyer Guide · Stone Bellisimo', g.h1, g.sub)
    + `
  <section class="s">
    <div class="sw">
      <article class="guide-body">
        <p class="guide-meta">By Stone Bellisimo LLC, Union City, NJ · Updated December 2026</p>
${g.body.trim()}
      </article>
    </div>
  </section>

  <section class="s">
    <div class="sw">
      <span class="s-tag">Quick Answers</span>
      <h2 class="s-h">Questions people <em>ask us most.</em></h2>
      <div class="faq-list">
${faqHtml}
      </div>
      <div class="state-link-row" aria-label="Related pages">
${g.related.map(([href, n]) => `        <a href="${href}">${n}</a>`).join('\n')}
        <a href="/guides/">All guides</a>
      </div>
    </div>
  </section>` + cta + bodyBottom;
}

function hubPage() {
  const url = `${SITE}/guides/`;
  const title = 'Countertop Buyer Guides: Cost, Materials & Installation | Stone Bellisimo';
  const description = 'Countertop buyer guides from a Union City, NJ fabricator: prices per square foot, quartz vs. quartzite, how installation works, vanity top sizes and fireplace stone.';
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': `${url}#page`, name: 'Countertop Buyer Guides', description, url, publisher: { '@id': BUSINESS },
        hasPart: GUIDES.map(g => ({ '@type': 'Article', headline: g.headline, url: `${SITE}/guides/${g.slug}/` })) },
      { ...crumbs([['Home', `${SITE}/`], ['Guides', url]]), '@id': `${url}#breadcrumb` }
    ]
  };
  const cards = GUIDES.map(g => `        <article class="guide-card"><h2>${plain(g.headline).replace(/^./, c => c.toUpperCase())}</h2><p>${g.description}</p><a href="/guides/${g.slug}/">Read the guide →</a></article>`).join('\n');
  return headTop + meta(title, description, url, `${SITE}/assets/img/logo-280.png`) + heroPreload('/assets/img/gallery-1600.jpg') + '\n' + headAssets + CSS + '\n' + ldjson(schema) + bodyTop
    + hero('gallery-1600.jpg', '<a href="/">Home</a><span>Guides</span>', 'Countertop Buyer Guides', 'Countertop buyer guides <em>from our Union City shop.</em>', 'Straight answers on price, materials, installation and care, written by the family that cuts and installs the stone.')
    + `
  <section class="s">
    <div class="sw">
      <span class="s-tag">All Guides</span>
      <h2 class="s-h">Plan your countertops <em>with confidence.</em></h2>
      <div class="guide-grid">
${cards}
      </div>
    </div>
  </section>` + cta + bodyBottom;
}

await mkdir(OUT, { recursive: true });
await writeFile(join(OUT, 'index.html'), hubPage());
console.log('wrote guides/index.html');
for (const g of GUIDES) {
  await mkdir(join(OUT, g.slug), { recursive: true });
  await writeFile(join(OUT, g.slug, 'index.html'), guidePage(g));
  console.log('wrote', `guides/${g.slug}/index.html`);
}
