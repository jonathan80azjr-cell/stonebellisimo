// Generates the newer NJ town pages (public/areas-we-serve/new-jersey/<slug>/index.html)
// using the Hoboken page's head, nav and footer so they match the existing town pages.
// Edit TOWNS below, then run: node scripts/generate-town-pages.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { heroStyle, heroPreload } from './hero-image.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NJ = join(ROOT, 'public', 'areas-we-serve', 'new-jersey');
const SITE = 'https://stonebellisimollc.com';
const R = '../../../';
const DIRECTIONS = 'https://www.google.com/maps/dir/?api=1&destination=618+23rd+Street%2C+Union+City%2C+NJ+07087';

const link = (slug, text) => `<a href="${R}${slug}/">${text}</a>`;
const PRICE_FAQ = town => [`How much do countertops cost in ${town}?`, 'Installed prices start at about $45 per square foot for granite, with quartz from about $50, marble $60–$120 and quartzite $65–$130 per square foot. We confirm the exact price after a free in-home measurement.'];
const FAST = ['Fast Local Turnaround', 'Template this week, install soon after.', 'Because we fabricate in nearby Union City, most projects are installed about one to two weeks after templating.'];
const REPLY = ['Free, No-Pressure Estimate', 'Know your price before you commit.', 'Request an estimate and Cesar or Cristian will call or text you within one business day with a clear, itemized price.'];
const COI = 'we provide a Certificate of Insurance (COI) naming your building and management company and coordinate elevator time, so your installation is approved without delays.';
const STAIRS = 'narrow stairs with no elevator are routine. We carry slabs up by hand, and when a full slab can’t make the turn we plan seams so the finished top still looks clean.';
const SERVICES = `We install ${link('kitchen-countertops', 'kitchen countertops')} and islands, ${link('bathroom-vanity-tops', 'bathroom vanity tops')}, ${link('fireplace-surrounds', 'fireplace surrounds')} and ${link('countertop-repair', 'countertop repairs')}`;

const TOWNS = [
  {
    slug: 'union-city', name: 'Union City', county: 'Hudson County',
    title: 'Union City, NJ Countertops | Quartz & Granite Showroom | Stone Bellisimo',
    description: 'Countertops fabricated and installed in Union City, NJ: quartz, granite, marble, quartzite and soapstone from our showroom and shop at 618 23rd Street. Free in-home estimates.',
    pill: 'Union City, Hudson County NJ · Our Home Base',
    h1: 'Countertops made and installed <em>in Union City, NJ.</em>',
    sub: 'Our showroom and fabrication shop are at 618 23rd Street, so Union City kitchens get the shortest drive, the fastest templating and a team that is around the corner long after the install.',
    hero: 'portfolio_kitchen_green-800.jpg',
    introTag: 'Your Union City Fabricator', introH2: 'Family-owned in Union City <em>since 2013.</em>',
    intro: [
      'Stone Bellisimo is a family-owned countertop fabricator based right here in Union City. We measure, fabricate and install every countertop ourselves, and because the shop is on 23rd Street, a Union City job never waits on a long drive or an out-of-town crew.',
      `${SERVICES} across the city. Stop by the showroom, or <a href="${R}contact-us/">contact us</a> to book a free in-home estimate.`
    ],
    showroom: true,
    hoods: ['Bergenline Avenue', 'Summit Avenue', 'Palisade Avenue', 'Kennedy Boulevard', 'Park Avenue', 'New York Avenue', '23rd Street', 'Weehawken border', 'West New York border'],
    hoodsNote: 'Every Union City block (ZIP 07087) is a short drive from the shop.',
    housingTag: 'Union City Homes', housingH2: 'Built for walk-ups, multi-family homes <em>and condos.</em>',
    housingIntro: 'Most Union City kitchens fall into one of three situations, and we plan for each one:',
    housing: [
      ['Walk-up apartments', STAIRS],
      ['Two- and three-family homes', 'owners redoing one floor or a whole building can price every unit in one estimate. Quartz is the usual pick for rentals because it never needs sealing.'],
      ['Condo buildings', `for managed buildings along Kennedy Boulevard and Palisade Avenue, ${COI}`]
    ],
    quick: [['Closest Shop to You', 'Template this week, install soon after.', 'Our shop is in Union City, so most projects are installed about one to two weeks after templating.'], REPLY],
    faqs: [
      ['Where is your Union City showroom?', 'Our showroom and fabrication shop are at 618 23rd Street, Union City, NJ 07087. We are open Monday to Friday, 8 AM to 5 PM, and Saturday by appointment. Call 201.553.1919 before a Saturday visit.'],
      PRICE_FAQ('Union City'),
      ['Can you install in a Union City walk-up without an elevator?', 'Yes. We carry slabs up narrow stairs by hand, and if a full slab can’t make the turn we plan discreet seams so the countertop still looks seamless.'],
      ['Do you repair chipped or cracked countertops?', 'Yes. We repair chips, cracks and seams in stone countertops. Contact us with your address and a description of the damage for an estimate.'],
      ['How fast can you install in Union City?', 'Because the shop is in town, templating is quick to schedule, and most projects are installed about one to two weeks after templating.']
    ],
    related: [['north-bergen', 'North Bergen'], ['weehawken', 'Weehawken'], ['west-new-york', 'West New York'], ['hoboken', 'Hoboken'], ['jersey-city', 'Jersey City']],
    ctaH2: 'Ready for new countertops in Union City?',
    ctaP: 'Visit the showroom on 23rd Street, or tell us your address and timeline. We’ll book your free template and get your project moving.'
  },
  {
    slug: 'west-new-york', name: 'West New York', county: 'Hudson County',
    title: 'West New York Countertop Installation | Quartz & Granite | Stone Bellisimo',
    description: 'Countertop installation in West New York, NJ: quartz, granite, marble and quartzite for Boulevard East high-rises, Port Imperial condos and multi-family homes. Union City shop next door. Free estimates.',
    pill: 'West New York, Hudson County NJ',
    h1: 'Countertop installation and stone fabrication in <em>West New York, NJ.</em>',
    sub: 'Stone Bellisimo fabricates and installs quartz, granite, marble and quartzite countertops across West New York, from Boulevard East high-rises to family homes off Bergenline Avenue. Our Union City shop is right next door.',
    hero: 'portfolio_kitchen_peninsula-800.jpg',
    introTag: 'Your Local West New York Fabricator', introH2: 'Next door to West New York, <em>not across the river.</em>',
    intro: [
      'West New York borders Union City, so our shop on 23rd Street is only minutes from your kitchen. That means quick templating, flexible install days and a local team you can still reach after the job is done.',
      `${SERVICES} throughout West New York. Explore all our <a href="../">New Jersey service areas</a> or <a href="${R}contact-us/">contact the showroom</a> to confirm scheduling for your address.`
    ],
    hoods: ['Bergenline Avenue', 'Boulevard East', 'Park Avenue', 'Palisade Avenue', '60th Street', 'Port Imperial', 'The Waterfront', 'Kennedy Boulevard', 'Union City border'],
    hoodsNote: 'Don’t see your block? We cover all of West New York (ZIP 07093) and the rest of Hudson County.',
    housingTag: 'High-Rises and Family Homes', housingH2: 'From skyline condos <em>to Bergenline walk-ups.</em>',
    housingIntro: 'West New York installs usually fall into one of three types, and we are set up for each:',
    housing: [
      ['Boulevard East high-rises', `co-op and condo towers along the Palisades usually ask for paperwork before work starts: ${COI}`],
      ['Port Imperial waterfront condos', 'newer kitchens with large islands, where a waterfall edge or full-height backsplash makes the most of the space. We template precisely so seams stay out of sight.'],
      ['Multi-family homes and walk-ups', STAIRS]
    ],
    quick: [FAST, REPLY],
    faqs: [
      ['Do you provide a Certificate of Insurance for Boulevard East buildings?', 'Yes. We supply a COI naming your building and management company and coordinate elevator time so your installation is approved without delays.'],
      ['How far is your shop from West New York?', 'Our shop and showroom are at 618 23rd Street in Union City, which borders West New York, so we are only minutes away.'],
      ['What countertop works best for a high-rise kitchen with skyline views?', 'Light quartz or quartzite keeps the kitchen bright and lets the view stand out. Quartz never needs sealing; quartzite gives a natural marble look with more durability.'],
      PRICE_FAQ('West New York')
    ],
    related: [['union-city', 'Union City'], ['guttenberg', 'Guttenberg'], ['weehawken', 'Weehawken'], ['north-bergen', 'North Bergen']],
    ctaH2: 'Ready for new countertops in West New York?',
    ctaP: 'Tell us your address, building and timeline. We’ll confirm access requirements, book your template and get your West New York project moving.'
  },
  {
    slug: 'guttenberg', name: 'Guttenberg', county: 'Hudson County',
    title: 'Guttenberg Countertop Installation | Quartz & Granite | Stone Bellisimo',
    description: 'Countertop installation in Guttenberg, NJ: quartz, granite and marble for Galaxy Towers and Boulevard East condos, walk-ups and family homes. Union City shop minutes away. Free estimates.',
    pill: 'Guttenberg, Hudson County NJ',
    h1: 'Countertop installation and stone fabrication in <em>Guttenberg, NJ.</em>',
    sub: 'Guttenberg is small, but its kitchens range from high-rise condos above the Hudson to compact walk-ups off Bergenline Avenue. We fabricate a few minutes south in Union City and handle both.',
    hero: 'kitchen-1200.jpg',
    introTag: 'Your Local Guttenberg Fabricator', introH2: 'A compact town, <em>a close-by shop.</em>',
    intro: [
      'Guttenberg sits between West New York and North Bergen, a short drive from our shop on 23rd Street in Union City. Being this close means fast templating and install days that fit your building’s schedule.',
      `${SERVICES} throughout Guttenberg. Explore all our <a href="../">New Jersey service areas</a> or <a href="${R}contact-us/">contact the showroom</a> to confirm scheduling for your address.`
    ],
    hoods: ['Galaxy Towers', 'Boulevard East', 'Bergenline Avenue', 'Park Avenue', 'The Waterfront', 'West New York border', 'North Bergen border'],
    hoodsNote: 'We cover every block of Guttenberg (ZIP 07093) and the rest of Hudson County.',
    housingTag: 'Towers and Walk-Ups', housingH2: 'Planned around <em>your building.</em>',
    housingIntro: 'Most Guttenberg jobs are one of these, and each needs a slightly different plan:',
    housing: [
      ['High-rise condos on Boulevard East', `buildings like Galaxy Towers usually require paperwork and a booked service elevator: ${COI}`],
      ['Walk-ups and multi-family homes', STAIRS],
      ['Compact kitchens', 'we template precisely and suggest light, low-seam quartz layouts that keep a small kitchen feeling open.']
    ],
    quick: [FAST, REPLY],
    faqs: [
      ['Do you install in Galaxy Towers and other Boulevard East condos?', 'Yes. We provide a Certificate of Insurance naming your building and management company and coordinate service-elevator time so the installation is approved.'],
      ['How far is your shop from Guttenberg?', 'Our shop and showroom are at 618 23rd Street in Union City, a few minutes south of Guttenberg.'],
      ['What countertop is best for a small Guttenberg kitchen?', 'Light quartz with minimal seams is usually the best fit. It never needs sealing and keeps a compact kitchen bright and open.'],
      PRICE_FAQ('Guttenberg')
    ],
    related: [['west-new-york', 'West New York'], ['north-bergen', 'North Bergen'], ['union-city', 'Union City'], ['edgewater', 'Edgewater']],
    ctaH2: 'Ready for new countertops in Guttenberg?',
    ctaP: 'Tell us your address, building and timeline. We’ll confirm access requirements, book your template and get your Guttenberg project moving.'
  },
  {
    slug: 'edgewater', name: 'Edgewater', county: 'Bergen County',
    title: 'Edgewater Countertop Installation | Quartz, Marble & Quartzite | Stone Bellisimo',
    description: 'Countertop installation in Edgewater, NJ: quartz, quartzite, marble and granite for River Road condos, waterfront townhouses and single-family homes. Union City fabricator. Free estimates.',
    pill: 'Edgewater, Bergen County NJ',
    h1: 'Countertop installation and stone fabrication in <em>Edgewater, NJ.</em>',
    sub: 'From waterfront condos along River Road to townhouses and older single-family homes, we fabricate and install stone countertops across Edgewater from our shop in Union City.',
    hero: 'portfolio3-1000.jpg',
    introTag: 'Serving Edgewater', introH2: 'Bergen County waterfront, <em>Hudson County shop.</em>',
    intro: [
      'Edgewater is a short drive north of our shop on 23rd Street in Union City. You get a local fabricator who measures, cuts and installs the stone, not a job passed along to a far-away crew.',
      `${SERVICES} throughout Edgewater. Explore all our <a href="../">New Jersey service areas</a> or <a href="${R}contact-us/">contact the showroom</a> to confirm scheduling for your address.`
    ],
    hoods: ['River Road', 'Old River Road', 'City Place', 'Edgewater Commons area', 'The Waterfront', 'Hudson River Walkway', 'North Bergen border', 'Fort Lee border'],
    hoodsNote: 'We cover all of Edgewater (ZIP 07020) and nearby Bergen County towns.',
    housingTag: 'Waterfront and Hillside Homes', housingH2: 'Condos, townhouses <em>and family homes.</em>',
    housingIntro: 'Edgewater kitchens come in three main types, and we plan each one differently:',
    housing: [
      ['Waterfront condos on River Road', `managed buildings usually ask for paperwork before work starts: ${COI}`],
      ['Townhouses', 'larger kitchens with room for islands, waterfall edges and full-height backsplashes. We template on site so every piece lines up.'],
      ['Older single-family homes', 'walls and cabinets are rarely perfectly square, so we template in person and cut the stone to the real shape of the room.']
    ],
    quick: [['Short Drive North', 'Template this week, install soon after.', 'We fabricate in Union City, a short drive from Edgewater, so most projects are installed about one to two weeks after templating.'], REPLY],
    faqs: [
      ['Do you serve Edgewater even though it’s in Bergen County?', 'Yes. Edgewater is a short drive north of our Union City shop, and we schedule templating and installs there just like any Hudson County job.'],
      ['Do you provide a Certificate of Insurance for River Road condo buildings?', 'Yes. We supply a COI naming your building and management company and coordinate elevator time so your installation is approved without delays.'],
      ['Which stone looks like marble but holds up better?', 'Quartzite. It has natural, marble-like veining but is harder and far less prone to etching. Marble-look quartz is another low-maintenance option.'],
      PRICE_FAQ('Edgewater')
    ],
    related: [['bergen-county', 'Bergen County'], ['north-bergen', 'North Bergen'], ['guttenberg', 'Guttenberg'], ['west-new-york', 'West New York'], ['weehawken', 'Weehawken']],
    ctaH2: 'Ready for new countertops in Edgewater?',
    ctaP: 'Tell us your address, building and timeline. We’ll confirm access requirements, book your template and get your Edgewater project moving.'
  },
  {
    slug: 'bergen-county', name: 'Bergen County', county: 'Bergen County', isCounty: true,
    title: 'Bergen County, NJ Countertops | Kitchens, Vanities, Fireplaces | Stone Bellisimo',
    description: 'Kitchen countertops, bathroom vanity tops and fireplace surrounds for Bergen County, NJ homes. Fabricated in nearby Union City, granite from about $45/sq ft installed. Free in-home estimates.',
    pill: 'Bergen County, New Jersey',
    h1: 'Stone countertops, vanities and fireplaces for <em>Bergen County, NJ.</em>',
    sub: 'We measure in your Bergen County home, cut the stone in our own Union City shop and install it ourselves. Quartz, granite, marble, quartzite, soapstone and porcelain.',
    hero: 'portfolio_kitchen_grey-800.jpg',
    introTag: 'Serving Bergen County', introH2: 'One family shop, <em>from template to install.</em>',
    intro: [
      'Stone Bellisimo is a family-owned fabricator in Union City, just south of the Bergen County line. The people who measure your kitchen are the same people who cut the stone and set it, so nothing gets lost between a showroom, a fabricator and an installer.',
      `Every job starts with a free in-home estimate. Tell us your town when you <a href="${R}contact-us/">contact us</a> and we will confirm scheduling for your address.`
    ],
    jobsTag: 'What We Install', jobsH2: 'Kitchens, bathrooms <em>and fireplaces.</em>',
    jobs: [
      ['Kitchen Countertops', `Counters, islands, waterfall edges and full-height backsplashes. Kitchens of 40 sq ft or more get a free stainless steel sink. ${link('kitchen-countertops', 'Kitchens →')}`],
      ['Bathroom Vanity Tops', `Single and double vanity tops cut to your cabinet, with openings for your sink and faucet and a matching splash. ${link('bathroom-vanity-tops', 'Vanity tops →')}`],
      ['Fireplace Surrounds', `Surrounds, hearths and full-height feature walls, templated on site to your firebox. ${link('fireplace-surrounds', 'Fireplaces →')}`]
    ],
    priceTag: 'Installed Prices', priceH2: 'What it costs <em>per square foot.</em>',
    prices: [['Granite', '$45 – $85'], ['Quartz', 'From about $50'], ['Marble', '$60 – $120'], ['Quartzite', '$65 – $130']],
    hoodsTag: 'Towns Near Our Shop', hoodsH2: 'Bergen County towns <em>close to Union City.</em>',
    hoods: ['Edgewater', 'Cliffside Park', 'Fairview', 'Fort Lee', 'Ridgefield', 'Palisades Park', 'Leonia', 'Englewood', 'Teaneck', 'Hackensack'],
    hoodsNote: 'Don’t see your town? Search the full list on our <a href="../" style="color:var(--gold);font-weight:600;text-decoration:none">New Jersey page</a>.',
    housingTag: 'Planning Your Project', housingH2: 'Condos, family homes <em>and renovations.</em>',
    housingIntro: 'A little planning up front keeps install day simple:',
    housing: [
      ['Condos and managed buildings', COI],
      ['Older homes', 'walls and cabinets are rarely perfectly square, so we template in person and cut the stone to the real shape of the room.'],
      ['Full renovations', 'if you are doing the kitchen and bathrooms together, we price everything in one estimate and can match the stone across rooms.']
    ],
    quick: [['Shop Nearby', 'Template this week, install soon after.', 'We fabricate in Union City, so most projects are installed about one to two weeks after templating.'], REPLY],
    faqs: [
      ['Do you install countertops in Bergen County?', 'Yes. Our shop and showroom are in Union City, just south of Bergen County. We measure, fabricate and install, and we confirm scheduling for your town when you request an estimate.'],
      PRICE_FAQ('Bergen County'),
      ['Do you make bathroom vanity tops for Bergen County homes?', 'Yes. We cut single and double vanity tops in quartz, granite, marble and quartzite, with openings for your sink and faucet, and we can quote them together with a kitchen.'],
      ['Is the in-home estimate free?', 'Yes. We measure at your home at no charge and give you an exact, itemized price.'],
      ['Can I see the stone before I choose?', 'Yes. Visit our showroom at 618 23rd Street in Union City, Monday to Friday 8 AM to 5 PM. Saturday is by appointment, so call 201.553.1919 first.']
    ],
    related: [['edgewater', 'Edgewater'], ['north-bergen', 'North Bergen'], ['guttenberg', 'Guttenberg'], ['union-city', 'Union City']],
    ctaH2: 'Ready to price your Bergen County project?',
    ctaP: 'Tell us your town, the rooms you are doing and your timeline. We’ll book a free in-home measurement and give you an exact price.'
  }
];

const esc = s => String(s).replace(/&(?!amp;|#\d+;|[a-z]+;)/g, '&amp;').replace(/"/g, '&quot;');
const plain = s => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function schema(t) {
  const url = `${SITE}/areas-we-serve/new-jersey/${t.slug}/`;
  const place = t.isCounty ? { '@type': 'AdministrativeArea', name: `${t.county}, New Jersey` } : { '@type': 'City', name: t.name, containedInPlace: { '@type': 'AdministrativeArea', name: `${t.county}, New Jersey` } };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['LocalBusiness', 'HomeAndConstructionBusiness'],
        '@id': `${SITE}/#business`,
        name: 'Stone Bellisimo LLC',
        image: `${SITE}/assets/img/logo-280.png`,
        telephone: '+1-201-553-1919',
        url: `${SITE}/`,
        priceRange: '$$',
        address: { '@type': 'PostalAddress', streetAddress: '618 23rd Street', addressLocality: 'Union City', addressRegion: 'NJ', postalCode: '07087', addressCountry: 'US' },
        areaServed: { '@type': t.isCounty ? 'AdministrativeArea' : 'City', name: t.name }
      },
      {
        '@type': 'Service',
        '@id': `${url}#service`,
        name: `Countertop Installation & Stone Fabrication in ${t.name}, NJ`,
        serviceType: 'Countertop installation, stone fabrication, quartz countertops, granite countertops, marble countertops, quartzite countertops, soapstone countertops, bathroom vanities, countertop repair',
        provider: { '@id': `${SITE}/#business` },
        areaServed: place
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Areas We Serve', item: `${SITE}/areas-we-serve/` },
          { '@type': 'ListItem', position: 3, name: 'New Jersey', item: `${SITE}/areas-we-serve/new-jersey/` },
          { '@type': 'ListItem', position: 4, name: t.name, item: url }
        ]
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: t.faqs.map(([q, a]) => ({ '@type': 'Question', name: plain(q), acceptedAnswer: { '@type': 'Answer', text: plain(a) } }))
      }
    ]
  };
}

function head(t) {
  const url = `${SITE}/areas-we-serve/new-jersey/${t.slug}/`;
  return `<title>${esc(t.title)}</title>
${heroPreload(`${R}assets/img/${t.hero}`)}
<meta name="description" content="${esc(t.description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.description)}">
<meta property="og:image" content="${SITE}/assets/img/logo-280.png">
<meta property="twitter:card" content="summary_large_image">
<meta property="twitter:url" content="${url}">
<meta property="twitter:title" content="${esc(t.title)}">
<meta property="twitter:description" content="${esc(t.description)}">
<meta property="twitter:image" content="${SITE}/assets/img/logo-280.png">
`;
}

const EXTRA_CSS = `<style>
.trust-card a{color:var(--gold);font-weight:600;text-decoration:none}
.trust-card a:hover{text-decoration:underline}
.quick-cta a{color:var(--gold);font-weight:600;text-decoration:none}
.job-band{background:var(--sand)}
.job-band a{color:#7d6232;font-weight:600;text-decoration:none;white-space:nowrap}
.job-band a:hover{text-decoration:underline}
.job-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:36px}
.job-grid article{background:#fff;border:1px solid rgba(179,145,88,.25);border-radius:18px;padding:26px}
.job-grid h3{font-family:'Cormorant Garamond',serif;font-size:25px;font-weight:500;color:var(--ink);margin-bottom:8px}
.job-grid p{font-size:15px;line-height:1.7;color:var(--muted)}
.price-h{margin-top:52px}
.price-row{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin:26px 0 14px;border-top:1px solid rgba(179,145,88,.35)}
.price-row div{padding:18px 16px 4px 0}
.price-row dt{font-size:14px;color:var(--muted)}
.price-row dd{margin:4px 0 0;font-family:'Cormorant Garamond',serif;font-size:27px;font-weight:500;color:var(--ink)}
@media(max-width:860px){.job-grid{grid-template-columns:1fr}.price-row{grid-template-columns:1fr 1fr}}
</style>`;

const materials = t => `
  <section class="s trust-dark">
    <div class="sw">
      <span class="s-tag">Materials We Fabricate</span>
      <h2 class="s-h wh">Quartz, granite, marble, quartzite, soapstone and <em>porcelain.</em></h2>
      <div class="trust-grid">
        <article class="trust-card"><h3>Quartz</h3><p>Non-porous and never needs sealing, the most popular choice for busy ${t.name} kitchens and rentals. ${link('quartz-countertops', 'Quartz countertops →')}</p></article>
        <article class="trust-card"><h3>Granite &amp; Quartzite</h3><p>Natural stone with one-of-a-kind movement and real heat resistance. ${link('granite-countertops', 'Granite →')} ${link('marble-quartzite-countertops', 'Quartzite →')}</p></article>
        <article class="trust-card"><h3>Marble, Soapstone &amp; Porcelain</h3><p>Marble for vanities and feature walls, soapstone for a soft matte finish that takes hot pans, and large-format porcelain for thin, stain-resistant surfaces. ${link('marble-quartzite-countertops', 'Marble →')} ${link('soapstone-countertops', 'Soapstone →')}</p></article>
      </div>
    </div>
  </section>`;

const showroom = () => `
  <section class="s quick-cta">
    <div class="sw quick-grid">
      <article><span class="s-tag">Showroom &amp; Shop</span><h2>618 23rd Street, Union City, NJ 07087</h2><p>See stone samples in person, talk through your layout with our team, and bring photos or measurements of your space. <a href="${DIRECTIONS}" target="_blank" rel="noopener">Get directions →</a></p></article>
      <article><span class="s-tag">Showroom Hours</span><h2>Mon–Fri 8 AM–5 PM · Saturday by appointment</h2><p>Call <a href="tel:+12015531919">201.553.1919</a> before a Saturday visit so someone is at the showroom to meet you.</p></article>
    </div>
  </section>`;

const jobs = t => `
  <section class="s job-band">
    <div class="sw">
      <span class="s-tag">${t.jobsTag}</span>
      <h2 class="s-h">${t.jobsH2}</h2>
      <div class="job-grid">
${t.jobs.map(([h, p]) => `        <article><h3>${h}</h3><p>${p}</p></article>`).join('\n')}
      </div>
      <h2 class="s-h price-h">${t.priceH2}</h2>
      <dl class="price-row">
${t.prices.map(([m, p]) => `        <div><dt>${m}</dt><dd>${p}</dd></div>`).join('\n')}
      </dl>
      <p class="note">Installed price per square foot. We confirm the exact price after a free in-home measurement.</p>
    </div>
  </section>`;

function main(t) {
  const faqHtml = t.faqs.map(([q, a], i) => `        <details${i === 0 ? ' open' : ''}>
          <summary>${q}</summary>
          <p>${a}</p>
        </details>`).join('\n');
  return `<main>
  <header class="area-hero detail-hero">
    <div class="area-hero-bg" style="${heroStyle(`${R}assets/img/${t.hero}`)}"></div>
    <div class="area-hero-w">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="${R}">Home</a><a href="${R}areas-we-serve.html">Areas We Serve</a><a href="../">New Jersey</a><span>${t.name}</span></nav>
      <div class="hero-pill"><span class="pill-dot"></span>${t.pill}</div>
      <h1>${t.h1}</h1>
      <p class="hero-sub">${t.sub}</p>
      <div class="hero-actions">
        <a class="btn-gold" href="${R}#wizard-section">Request a Free Estimate</a>
        <a class="btn-ghost" href="tel:+12015531919">Call 201.553.1919</a>
      </div>
    </div>
  </header>

  <section class="s intro-band">
    <div class="sw split">
      <div>
        <span class="s-tag">${t.introTag}</span>
        <h2 class="s-h">${t.introH2}</h2>
      </div>
      <div class="copy-stack">
${t.intro.map(p => `        <p>${p}</p>`).join('\n')}
      </div>
    </div>
  </section>
${t.showroom ? showroom() : ''}${t.jobs ? jobs(t) : ''}
  <section class="s">
    <div class="sw">
      <span class="s-tag">${t.hoodsTag || 'Neighborhoods We Serve'}</span>
      <h2 class="s-h">${t.hoodsH2 || `Countertop installation across <em>${t.name}.</em>`}</h2>
      <div class="area-neighborhoods" aria-label="${t.name} ${t.isCounty ? 'towns' : 'neighborhoods'} served">
${t.hoods.map(h => `        <span>${h}</span>`).join('\n')}
      </div>
      <p class="note">${t.hoodsNote} <a href="${R}contact-us/" style="color:var(--gold);font-weight:600;text-decoration:none">Contact us</a> to confirm scheduling for your address.</p>
    </div>
  </section>
${materials(t)}

  <section class="s intro-band">
    <div class="sw split">
      <div>
        <span class="s-tag">${t.housingTag}</span>
        <h2 class="s-h">${t.housingH2}</h2>
      </div>
      <div class="copy-stack">
        <p>${t.housingIntro}</p>
${t.housing.map(([k, v]) => `        <p><strong>${k}:</strong> ${v}</p>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="s quick-cta">
    <div class="sw quick-grid">
${t.quick.map(([tag, h, p]) => `      <article><span class="s-tag">${tag}</span><h2>${h}</h2><p>${p}</p></article>`).join('\n')}
    </div>
  </section>

  <section class="s">
    <div class="sw">
      <span class="s-tag">${t.name} FAQs</span>
      <h2 class="s-h">Questions ${t.name} homeowners <em>ask us most.</em></h2>
      <div class="faq-list">
${faqHtml}
      </div>
      <div class="state-link-row" aria-label="Nearby service area pages">
        <a href="../">All New Jersey</a>
${t.related.map(([s, n]) => `        <a href="../${s}/">${n}</a>`).join('\n')}
        <a href="${R}areas-we-serve.html">Areas We Serve</a>
      </div>
    </div>
  </section>

  <section class="cta-full">
    <div class="cta-content">
      <h2>${t.ctaH2}</h2>
      <p>${t.ctaP}</p>
      <div class="hero-actions center">
        <a class="btn-gold" href="${R}#wizard-section">Request a Free Estimate</a>
        <a class="btn-ghost" href="tel:+12015531919">Call 201.553.1919</a>
      </div>
    </div>
  </section>
</main>`;
}

const tpl = await readFile(join(NJ, 'hoboken', 'index.html'), 'utf8');
const cut = (a, b) => {
  const i = tpl.indexOf(a), j = b ? tpl.indexOf(b, i) : tpl.length;
  if (i < 0 || j < 0) throw new Error(`template marker missing: ${a} / ${b}`);
  return tpl.slice(i, j);
};
const headTop = tpl.slice(0, tpl.indexOf('<title>'));
const headAssets = cut('<link rel="stylesheet" href="../../../components/bitesites-banner.css', '<script type="application/ld+json">');
const bodyTop = cut('</head>', '<main>');
const bodyBottom = tpl.slice(tpl.indexOf('</main>') + '</main>'.length);

for (const t of TOWNS) {
  const html = headTop + head(t) + headAssets + EXTRA_CSS + '\n<script type="application/ld+json">\n'
    + JSON.stringify(schema(t), null, 2) + '\n</script>\n' + bodyTop + main(t) + bodyBottom;
  const dir = join(NJ, t.slug);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), html);
  console.log('wrote', `areas-we-serve/new-jersey/${t.slug}/index.html`, html.length);
}
