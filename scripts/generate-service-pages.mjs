// Generates the material / service landing pages (public/<slug>/index.html).
// Edit the PAGES data below, then run: node scripts/generate-service-pages.mjs
// Each page links to the home-page estimate wizard with ?estimate=<source> so
// leads show up in the dashboard as "Website Wizard - Service Page: <name>".
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { heroStyle, heroPreload } from './hero-image.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://stonebellisimollc.com';
const PHONE = { display: '201.553.1919', tel: '+12015531919', schema: '+1-201-553-1919' };
const TOWNS = ['Union City', 'West New York', 'North Bergen', 'Weehawken', 'Hoboken', 'Jersey City', 'Bayonne', 'Secaucus', 'Guttenberg'];

const KITCHEN_PERKS = [
  ['Free in-home templating', 'We measure at your home at no charge and template precisely, so seams land where you want them.'],
  ['Three edge profiles included', 'Straight, round or bevel edges at no additional charge.'],
  ['Free sink on larger kitchens', 'Kitchens of 40 sq ft or more get a stainless steel sink at no cost.']
];
const ROOM_PERKS = [
  ['Free in-home templating', 'We measure at your home at no charge and template every piece to fit your space.'],
  ['Three edge profiles included', 'Straight, round or bevel edges at no additional charge.'],
  ['Local Union City shop', 'Family-owned since 2013 at 618 23rd Street, minutes from anywhere in Hudson County.']
];
const FAST = ['Local Shop, Fast Turnaround', 'Template this week, install soon after.', 'We fabricate in Union City, so most projects are installed about one to two weeks after templating.'];
const REPLY = ['Fast Reply', 'Hear back within one business day.', 'Request an estimate and Cesar or Cristian will call or text you within one business day.'];

const PAGES = [
  {
    slug: 'kitchen-countertops',
    name: 'Kitchen Countertops',
    title: 'Kitchen Countertops in Union City & Hudson County, NJ | Stone Bellisimo',
    description: 'Quartz, granite, marble, quartzite, porcelain and soapstone kitchen countertops and islands, fabricated in Union City, NJ. From about $45/sq ft installed. Free in-home estimate.',
    pill: 'Kitchen Countertops · Union City, NJ',
    h1: 'Kitchen countertops and islands, <em>made in Union City.</em>',
    sub: 'Countertops, islands, waterfall edges and full-height backsplashes in the stone you choose, measured in your home and fabricated in our Union City shop.',
    hero: 'portfolio_kitchen2-1440.jpg',
    estimate: { src: 'Service Page: Kitchen', project: 'Kitchen Countertops' },
    introTag: 'Kitchen Countertops',
    introH2: 'The stone your kitchen <em>is built around.</em>',
    intro: [
      'We fabricate and install kitchen countertops, islands, waterfall edges and full-height backsplashes in quartz, granite, marble, quartzite, porcelain and soapstone. Every job starts with a free in-home measurement, so the stone is cut to your cabinets, not to a guess.',
      'Not sure which stone fits how you cook? Quartz never needs sealing, granite and soapstone take hot pans, and quartzite gives you the marble look with more durability. We will walk you through the trade-offs at the estimate or at our Union City showroom.',
      'Kitchens of 40 sq ft or more get a free stainless steel sink, and selected quartz is 20% off right now.'
    ],
    price: { label: 'Installed pricing', value: 'From about $45 / sq ft', note: 'Granite $45–$85, quartz from about $50 (20% off selected slabs), marble $60–$120, quartzite $65–$130 per sq ft installed. Exact price after a free in-home measurement.' },
    perksTag: 'Included With Every Kitchen', perksH2: 'What comes with <em>your kitchen.</em>', perks: KITCHEN_PERKS,
    gallery: [['portfolio2-1000.jpg', 'White veined L-shaped kitchen countertop with undermount sink'], ['gallery-1600.jpg', 'Polished stone kitchen countertop with island sink'], ['kitchen-1200.jpg', 'White kitchen countertop with breakfast bar seating']],
    quick: [FAST, REPLY],
    faqs: [
      ['How much do kitchen countertops cost?', 'Installed prices run from about $45 per square foot for granite to about $130 for premium quartzite, with quartz from about $50. An average kitchen is 30 to 60 square feet. We confirm the exact price after a free in-home measurement.'],
      ['Which countertop is best for a kitchen?', 'Quartz is the easiest to live with because it never needs sealing. Granite and soapstone handle hot pans best. Quartzite gives the marble look with more durability. Marble is beautiful but etches.'],
      ['Do you make islands and waterfall edges?', 'Yes. We fabricate islands, waterfall edges and full-height backsplashes, templated to your cabinets so the seams land where you want them.'],
      ['How long does a kitchen countertop installation take?', 'Because we fabricate in Union City, most kitchens are installed about one to two weeks after templating.'],
      ['Is there a free sink?', 'Yes. Kitchens of 40 square feet or more get a stainless steel sink at no cost.']
    ],
    related: ['quartz-countertops', 'granite-countertops', 'marble-quartzite-countertops', 'soapstone-countertops']
  },
  {
    slug: 'quartz-countertops',
    name: 'Quartz Countertops',
    title: 'Quartz Countertops in Union City & Hudson County, NJ | Stone Bellisimo',
    description: 'Quartz countertops fabricated and installed from our Union City, NJ shop. 20% off selected quartz, from about $50/sq ft installed. Free in-home estimate and templating.',
    pill: 'Quartz · Union City, NJ',
    h1: 'Quartz countertops, cut and installed in <em>Hudson County.</em>',
    sub: 'Non-porous, low-maintenance quartz for kitchens, islands and vanities, fabricated in our Union City shop. Selected quartz is 20% off at the showroom right now.',
    hero: 'material2-800.jpg',
    estimate: { src: 'Service Page: Quartz', project: 'Kitchen Countertops', material: 'Quartz' },
    introTag: 'Why Quartz',
    introH2: 'The easy-care choice for <em>busy kitchens.</em>',
    intro: [
      'Quartz is engineered stone made mostly from ground quartz bound with resin. It is non-porous, so it never needs sealing and shrugs off coffee, wine and cooking oil. Color and pattern stay consistent from slab to slab, which matters when an island and the perimeter counters need to match.',
      'It is the most requested material in our showroom for kitchens and bathroom vanities. One thing to know: quartz handles warm dishes, but direct contact with a hot pot can discolor the resin, so keep a trivet handy. For outdoor kitchens or spots in strong sun, we usually point people to granite instead.',
      'Stop by 618 23rd Street in Union City to see the current slabs, or book a free in-home estimate and we will bring samples to you.'
    ],
    price: { label: 'Quartz pricing', value: 'From about $50 / sq ft installed', note: '20% off selected quartz at the Union City showroom. Exact price after a free in-home measurement.' },
    perksTag: 'Included With Every Kitchen', perksH2: 'What comes with <em>your quartz.</em>', perks: KITCHEN_PERKS,
    gallery: [['portfolio2-1000.jpg', 'White veined L-shaped kitchen countertop with undermount sink'], ['portfolio_kitchen2-1440.jpg', 'White veined waterfall island'], ['kitchen-1200.jpg', 'White kitchen countertop with breakfast bar seating']],
    quick: [FAST, REPLY],
    faqs: [
      ['How much do quartz countertops cost in Hudson County?', 'Our quartz starts at about $50 per square foot installed, and selected quartz is 20% off at the Union City showroom right now. The final price depends on the slab, edge, cutouts and layout, and we confirm it after a free in-home measurement.'],
      ['Does quartz need to be sealed?', 'No. Quartz is non-porous, so it never needs sealing and resists stains. Warm water and mild soap are all it needs.'],
      ['Can I put hot pans on quartz?', 'Avoid it. Quartz handles warm dishes, but a hot pot set directly on it can discolor the resin. Use a trivet, or choose granite or soapstone if you want a surface that takes hot pans.'],
      ['What is the difference between quartz and quartzite?', 'Quartz is engineered and uniform and never needs sealing. Quartzite is natural stone: harder and more heat resistant, but every slab is different and it needs periodic sealing.'],
      ['How long does a quartz installation take?', 'Because we fabricate in Union City, most kitchens are installed about one to two weeks after templating.']
    ],
    related: ['granite-countertops', 'marble-quartzite-countertops', 'bathroom-vanity-tops', 'fireplace-surrounds']
  },
  {
    slug: 'granite-countertops',
    name: 'Granite Countertops',
    title: 'Granite Countertops in Union City & Jersey City, NJ | Stone Bellisimo',
    description: 'Granite countertops from $45 to $85 per sq ft installed. Fabricated in Union City, NJ and installed across Hudson County. Free in-home estimate and templating.',
    pill: 'Granite · Hudson County, NJ',
    h1: 'Granite countertops with <em>one-of-a-kind slabs.</em>',
    sub: 'Natural granite for kitchens, islands, vanities and outdoor spaces. Heat and scratch resistant, built to last for decades, and fabricated in our Union City shop.',
    hero: 'material1-800.jpg',
    estimate: { src: 'Service Page: Granite', project: 'Kitchen Countertops', material: 'Granite' },
    introTag: 'Why Granite',
    introH2: 'Natural stone that <em>takes a beating.</em>',
    intro: [
      'Granite is quarried natural stone, so every slab has its own color and movement. It is one of the hardest countertop materials there is: it resists scratches, takes hot pans and holds up to heavy daily cooking for decades.',
      'Because it is natural, granite has some porosity and needs periodic sealing to stay stain resistant. We will tell you what your slab needs at the estimate. It is also a strong pick for outdoor kitchens and steps, where engineered quartz can fade in the sun.',
      'Come see full slabs at our Union City showroom, or book a free in-home estimate.'
    ],
    price: { label: 'Granite pricing', value: '$45 – $85 / sq ft installed', note: 'Depends on the slab, edge and cutouts. Exact price after a free in-home measurement.' },
    perksTag: 'Included With Every Kitchen', perksH2: 'What comes with <em>your granite.</em>', perks: KITCHEN_PERKS,
    gallery: [['portfolio3-1000.jpg', 'Dark granite outdoor steps'], ['portfolio_vanity2-768.jpg', 'Brown natural stone vanity top with vessel sink'], ['portfolio4-1000.jpg', 'Stone slab delivered on the Stone Bellisimo truck']],
    quick: [FAST, REPLY],
    faqs: [
      ['How much do granite countertops cost?', 'Our granite runs about $45 to $85 per square foot installed, depending on the slab, edge profile and cutouts. We confirm the exact price after a free in-home measurement.'],
      ['Can I put hot pans on granite?', 'Yes. Granite is highly heat resistant. A trivet is still a good habit near seams.'],
      ['Does granite need to be sealed?', 'Yes, periodically. Sealing keeps it stain resistant, and how often depends on the stone. We will tell you what your slab needs.'],
      ['Should I choose granite or quartz?', 'Choose granite for natural, one-of-a-kind patterns and heat resistance. Choose quartz for a uniform look that never needs sealing. You can compare both at our showroom.']
    ],
    related: ['quartz-countertops', 'marble-quartzite-countertops', 'soapstone-countertops', 'countertop-repair']
  },
  {
    slug: 'marble-quartzite-countertops',
    name: 'Marble & Quartzite Countertops',
    title: 'Marble & Quartzite Countertops in Hudson County, NJ | Stone Bellisimo',
    description: 'Marble from $60 to $120 and quartzite from $65 to $130 per sq ft installed. Fabricated in Union City, NJ. Free in-home estimate and templating across Hudson County.',
    pill: 'Marble & Quartzite · Hudson County, NJ',
    h1: 'Marble and quartzite for kitchens <em>that turn heads.</em>',
    sub: 'Classic marble for vanities, islands and feature walls, and quartzite for the marble look with far more durability. Both fabricated in our Union City shop.',
    hero: 'material3-800.jpg',
    estimate: { src: 'Service Page: Marble & Quartzite', project: 'Kitchen Countertops' },
    introTag: 'Marble vs. Quartzite',
    introH2: 'Same elegance, <em>different strengths.</em>',
    intro: [
      'Marble is natural stone known for its veining. It stays cool, which bakers love, and it adds real value to a home. It is softer than other stones, though, and acidic things like lemon juice or wine can etch the surface. It suits people who like a lived-in patina, or lower-traffic spots like vanities and fireplaces.',
      'Quartzite is natural stone that often looks like marble but is harder than granite. It resists heat and scratches, and it is one of our most requested materials for kitchens.',
      'Both need periodic sealing to resist stains, and we handle that for you.'
    ],
    price: { label: 'Installed pricing', value: 'Marble $60 – $120 / sq ft<br>Quartzite $65 – $130 / sq ft', note: 'The slab you choose drives most of the price. Exact price after a free in-home measurement.' },
    perksTag: 'Included With Every Kitchen', perksH2: 'What comes with <em>your stone.</em>', perks: KITCHEN_PERKS,
    gallery: [['portfolio_marble_backsplash-800.jpg', 'Marble countertop with full-height marble backsplash'], ['portfolio_saddles-1049.jpg', 'Marble door surround and saddle'], ['vanity-1200.jpg', 'Bathroom vanity with marble walls']],
    quick: [FAST, REPLY],
    faqs: [
      ['How much do marble and quartzite countertops cost?', 'Marble runs about $60 to $120 and quartzite about $65 to $130 per square foot installed. The slab drives most of the price, and we confirm it after a free in-home measurement.'],
      ['Is marble a good kitchen countertop?', 'It can be, if you are comfortable with etching and patina over time. For a busy kitchen with the marble look, quartzite is usually the better fit.'],
      ['Is quartzite the same as quartz?', 'No. Quartzite is natural stone; quartz is engineered from ground quartz and resin. Quartzite is more heat resistant, while quartz never needs sealing.'],
      ['Do marble and quartzite need sealing?', 'Yes. Both need periodic sealing to resist stains, and we handle that for you.']
    ],
    related: ['quartz-countertops', 'granite-countertops', 'soapstone-countertops', 'bathroom-vanity-tops']
  },
  {
    slug: 'soapstone-countertops',
    name: 'Soapstone Countertops',
    title: 'Soapstone Countertops in Union City & Hudson County, NJ | Stone Bellisimo',
    description: 'Soapstone countertops fabricated and installed from our Union City, NJ shop. Heat proof, non-porous and easy to refresh. Free in-home estimate and templating.',
    pill: 'Soapstone · Union City, NJ',
    h1: 'Soapstone countertops with <em>a soft, matte finish.</em>',
    sub: 'Dense, heat proof and naturally non-porous, with a smooth matte look that deepens into a rich patina over time. Fabricated and installed from our Union City shop.',
    hero: 'portfolio4-1000.jpg',
    estimate: { src: 'Service Page: Soapstone', project: 'Kitchen Countertops' },
    introTag: 'Why Soapstone',
    introH2: 'A countertop that <em>ages well.</em>',
    intro: [
      'Soapstone is natural stone with a high talc content, which gives it a smooth, velvety feel. It is dense and non-porous, so it does not need sealing and will not stain from oils or acids the way marble can. You can set a hot pan right on it.',
      'It is softer than granite, so it can scratch or nick. The upside: light scratches can usually be sanded out, and many owners rub on mineral oil to darken the color evenly. Soapstone fits farmhouse kitchens, islands and fireplace hearths.',
      'Ask about current soapstone slabs at the showroom or during your free in-home estimate.'
    ],
    price: { label: 'Soapstone pricing', value: 'Quoted per project', note: 'Depends on the slab and the size of your project. Exact price after a free in-home measurement.' },
    perksTag: 'Included With Every Kitchen', perksH2: 'What comes with <em>your soapstone.</em>', perks: KITCHEN_PERKS,
    gallery: [['story2-1200.jpg', 'Stone Bellisimo installation crew'], ['portfolio_kitchen2-1440.jpg', 'Stone waterfall island installed by Stone Bellisimo'], ['portfolio_vanity2-768.jpg', 'Natural stone vanity top with vessel sink']],
    quick: [FAST, REPLY],
    faqs: [
      ['Is soapstone good for kitchen countertops?', 'Yes, if you like a matte, natural look that changes over time. It is heat proof and non-porous, but softer than granite, so expect some patina.'],
      ['Does soapstone need to be sealed?', 'No. It is non-porous. Many owners apply mineral oil to darken it evenly, but that is for looks, not protection.'],
      ['Can scratches in soapstone be fixed?', 'Light scratches can usually be sanded out. For deeper damage, our countertop repair service can help.'],
      ['How much do soapstone countertops cost?', 'It depends on the slab and the size of your project. Book a free in-home estimate and we will give you an exact price.']
    ],
    related: ['granite-countertops', 'marble-quartzite-countertops', 'fireplace-surrounds', 'countertop-repair']
  },
  {
    slug: 'bathroom-vanity-tops',
    name: 'Bathroom Vanity Tops',
    title: 'Bathroom Vanity Tops in North Jersey | Quartz, Marble, Granite | Stone Bellisimo',
    description: 'Quartz, granite, marble and quartzite bathroom vanity tops, cut and installed across North Jersey from our Union City shop. Single or double sinks. Free in-home estimate.',
    pill: 'Vanity Tops · Union City, NJ',
    h1: 'Bathroom vanity tops, cut and installed across <em>North Jersey.</em>',
    sub: 'Custom quartz, granite, marble and quartzite vanity tops cut to your vanity, with sink and faucet cutouts and matching splashes. Fabricated in our Union City shop.',
    hero: 'vanity-1200.jpg',
    estimate: { src: 'Service Page: Vanity Tops', project: 'Bathroom Vanity' },
    introTag: 'Custom Vanity Tops',
    introH2: 'Cut to fit your vanity, <em>not the other way around.</em>',
    intro: [
      'We template your existing or new vanity, then cut the top to size with openings for undermount or vessel sinks and your faucet. Add a matching backsplash or side splash so the whole bathroom looks finished.',
      'Quartz is the most popular choice for bathrooms because it never needs sealing. Marble gives a classic spa look, and granite and quartzite hold up to heavy daily use. Double vanities, powder rooms and multi-bathroom projects are all welcome.',
      'We install vanity tops across Hudson County and <a href="../areas-we-serve/new-jersey/bergen-county/">Bergen County</a>. Not sure what size you need? See our <a href="../guides/bathroom-vanity-top-sizes/">vanity top size guide</a>. Doing the kitchen too? We can quote both in one estimate.'
    ],
    price: { label: 'Vanity top pricing', value: 'Priced by stone and size', note: 'For reference, our installed stone runs from about $45 / sq ft (granite) to $130 / sq ft (quartzite). Exact price after a free in-home measurement.' },
    perksTag: 'Included With Every Vanity', perksH2: 'What comes with <em>your vanity top.</em>', perks: ROOM_PERKS,
    gallery: [['portfolio_vanity-2-1440.jpg', 'Double vanity with white stone top'], ['portfolio_vanity2-768.jpg', 'Natural stone vanity top with vessel sink'], ['material5-800.jpg', 'Veined vanity top with sink cutout and brass faucet']],
    quick: [FAST, REPLY],
    faqs: [
      ['What is the best stone for a bathroom vanity?', 'Quartz is the most popular because it never needs sealing and resists toothpaste, makeup and soap stains. Marble and quartzite give a high-end look and need periodic sealing.'],
      ['Can you cut the top for my sink and faucet?', 'Yes. We cut openings for undermount and vessel sinks and for your faucet during fabrication.'],
      ['Do you do double vanities and multiple bathrooms?', 'Yes. Double vanities, powder rooms and multi-bathroom projects are all welcome, and we can quote your kitchen in the same estimate.'],
      ['How much does a stone vanity top cost?', 'Installed stone starts at about $45 per square foot for granite and about $50 for quartz, with marble $60 to $120 and quartzite $65 to $130. The size, sink cutouts and edge set the final price, which we confirm after a free in-home measurement.'],
      ['How long does a vanity top take?', 'Because we fabricate in Union City, most projects are installed about one to two weeks after templating.'],
      ['Undermount or vessel sink: which should I choose?', 'An undermount sink makes the top easy to wipe clean and leaves more counter space. A vessel sink sits on top, so it adds height and usually needs a taller faucet. We cut the opening for either one.'],
      ['Which areas do you install vanity tops in?', 'We install across Hudson County and Bergen County and take projects throughout North Jersey. Tell us your town and we will confirm scheduling.']
    ],
    related: ['quartz-countertops', 'marble-quartzite-countertops', 'granite-countertops', 'countertop-repair']
  },
  {
    slug: 'fireplace-surrounds',
    name: 'Fireplace Surrounds',
    title: 'Stone Fireplace Surrounds & Hearths in Hudson County, NJ | Stone Bellisimo',
    description: 'Marble, granite, quartzite, soapstone and porcelain fireplace surrounds and hearths, fabricated in Union City, NJ. Free in-home estimate across Hudson County.',
    pill: 'Fireplaces · Hudson County, NJ',
    h1: 'Stone fireplace surrounds <em>and hearths.</em>',
    sub: 'Turn a plain fireplace into the focal point of the room with a custom stone surround, hearth or full-height feature wall, cut and installed by our Union City team.',
    hero: 'fireplace-1200.jpg',
    estimate: { src: 'Service Page: Fireplace', project: 'Fireplace Surround' },
    introTag: 'Custom Fireplace Stone',
    introH2: 'The focal point of <em>the room.</em>',
    intro: [
      'We fabricate fireplace surrounds, hearths and full-height feature walls in marble, granite, quartzite, soapstone and large-format porcelain. Every piece is templated to your firebox and wall, so the stone sits tight and the seams stay clean.',
      'Marble and quartzite give a classic look. Granite and soapstone handle heat especially well, which makes them strong choices for hearths. Porcelain comes in thin, large-format slabs that can cover a whole wall with few seams.',
      'Pair it with matching kitchen or vanity stone, or keep it a standalone project.'
    ],
    price: { label: 'Fireplace pricing', value: 'Quoted per project', note: 'Depends on the stone and the size of the surround and hearth. Exact price after a free in-home measurement.' },
    perksTag: 'Included With Every Fireplace', perksH2: 'What comes with <em>your fireplace stone.</em>', perks: ROOM_PERKS,
    gallery: [['fireplace-1200.jpg', 'White stone fireplace surround and hearth'], ['gallery-1600.jpg', 'Polished stone kitchen countertop'], ['portfolio_marble_backsplash-800.jpg', 'Marble countertop with full-height marble backsplash']],
    quick: [FAST, REPLY],
    faqs: [
      ['Which stone is best for a fireplace surround?', 'Marble and quartzite for a classic look, granite and soapstone for heat resistance near the firebox, and porcelain for a large feature wall with few seams.'],
      ['Can you add stone to my existing fireplace?', 'Yes. We template around your current firebox and wall so the new surround and hearth fit precisely.'],
      ['Can I use quartz for a fireplace?', 'Quartz can work on the surround away from direct heat, but we do not recommend it right at the firebox or hearth, because high heat can discolor it.'],
      ['How much does a stone fireplace surround cost?', 'It depends on the stone and the size. We give an exact price after a free in-home measurement.']
    ],
    related: ['marble-quartzite-countertops', 'granite-countertops', 'soapstone-countertops', 'quartz-countertops']
  },
  {
    slug: 'countertop-repair',
    name: 'Countertop Repair',
    title: 'Countertop Repair in Union City & Hudson County, NJ | Stone Bellisimo',
    description: 'Stone countertop repair in Hudson County, NJ: chips, cracks, seams and dull spots on granite, quartz, marble, quartzite and soapstone. From the Union City shop that cuts them.',
    pill: 'Countertop Repair · Union City, NJ',
    h1: 'Countertop repair for <em>chips, cracks and seams.</em>',
    sub: 'Chipped edge, cracked seam or a dull spot that will not come clean? Our fabricators repair granite, quartz, marble, quartzite and soapstone countertops across Hudson County.',
    hero: 'story2-1200.jpg',
    estimate: { src: 'Service Page: Repair', project: 'Repair', hideSize: true, h2: 'Tell us <em>what happened.</em>', lead: 'Pick the stone, leave your name and number, and describe the damage in a line or two. No email needed.', notes: 'What is damaged? e.g. chipped edge by the sink, open seam on the island' },
    introTag: 'Stone Repair',
    introH2: 'Fixed by the people who <em>cut the stone.</em>',
    intro: [
      'Common repairs include chipped edges and corners, cracks, open or uneven seams, and spots that have lost their polish or need resealing.',
      'Because we fabricate stone every day, we can match color and finish closely, and we will tell you honestly whether a repair or a new piece makes more sense.',
      'Send a request with a short description of the damage and we will follow up within one business day.'
    ],
    price: { label: 'Repair pricing', value: 'Quoted per repair', note: 'Depends on the stone and the damage. Tell us what happened and we will follow up within one business day.' },
    perksTag: 'What We Repair', perksH2: 'Common <em>stone repairs.</em>',
    perks: [
      ['Chips & cracks', 'Edge chips, corner breaks and cracks filled and polished to blend in.'],
      ['Seams', 'Open, uneven or discolored seams cleaned out and rejoined.'],
      ['Polish & sealing', 'Dull or stained spots restored, and resealed where the stone needs it.']
    ],
    gallery: [['portfolio4-1000.jpg', 'Stone slab delivered on the Stone Bellisimo truck'], ['portfolio_kitchen2-1440.jpg', 'Stone waterfall island'], ['portfolio1-1000.jpg', 'Stone bar top in a commercial space']],
    quick: [['Repair or Replace?', 'We will tell you straight.', 'If a repair will not hold up, we will say so and quote a matching replacement piece instead.'], REPLY],
    faqs: [
      ['Can a chipped granite or quartz countertop be repaired?', 'Usually, yes. Most chips on edges and corners can be filled and polished so they are hard to spot. We confirm after seeing the damage.'],
      ['Can you fix a countertop seam that is separating?', 'In most cases, yes. We clean out the old seam, realign the pieces where possible and refill it with color-matched adhesive.'],
      ['Should I repair or replace my countertop?', 'Small chips, cracks and seam problems are usually worth repairing. If the damage is extensive, we will quote a matching replacement piece instead.'],
      ['How much does countertop repair cost?', 'It depends on the stone and the damage. Send a request and we will follow up within one business day with next steps.']
    ],
    related: ['granite-countertops', 'quartz-countertops', 'marble-quartzite-countertops', 'soapstone-countertops']
  }
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = s => String(s).replace(/<br\s*\/?>/g, ' · ').replace(/<[^>]+>/g, '');
const bySlug = Object.fromEntries(PAGES.map(p => [p.slug, p]));

// Every estimate button on a service page scrolls to that page's own form,
// which is already filled in with the page's project and material.
function estimateHref() {
  return '#estimate';
}

function schema(p) {
  const url = `${SITE}/${p.slug}/`;
  const graph = [
    {
      '@type': ['LocalBusiness', 'HomeAndConstructionBusiness'],
      '@id': `${SITE}/#business`,
      name: 'Stone Bellisimo LLC',
      image: `${SITE}/assets/img/logo-280.png`,
      telephone: PHONE.schema,
      url: `${SITE}/`,
      priceRange: '$$',
      address: { '@type': 'PostalAddress', streetAddress: '618 23rd Street', addressLocality: 'Union City', addressRegion: 'NJ', postalCode: '07087', addressCountry: 'US' }
    },
    {
      '@type': 'Service',
      '@id': `${url}#service`,
      name: `${p.name} in Union City & Hudson County, NJ`,
      serviceType: p.name,
      url,
      provider: { '@id': `${SITE}/#business` },
      areaServed: TOWNS.map(name => ({ '@type': 'City', name, containedInPlace: { '@type': 'AdministrativeArea', name: 'Hudson County, New Jersey' } }))
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: p.name, item: url }
      ]
    },
    {
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: p.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
    }
  ];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
}

const PAGE_CSS = `.faq-list{display:grid;gap:14px;margin-top:48px;max-width:900px}
.faq-list details{background:var(--sand);border:1px solid rgba(179,145,88,.18);border-radius:16px;padding:4px 24px;transition:border-color .2s}
.faq-list details[open]{border-color:rgba(179,145,88,.4)}
.faq-list summary{list-style:none;cursor:pointer;font-family:'Cormorant Garamond',serif;font-size:23px;font-weight:500;color:var(--ink);padding:20px 0;display:flex;justify-content:space-between;align-items:center;gap:16px}
.faq-list summary::-webkit-details-marker{display:none}
.faq-list summary::after{content:'+';color:var(--gold);font-size:26px;font-weight:300;transition:transform .25s;flex-shrink:0}
.faq-list details[open] summary::after{transform:rotate(45deg)}
.faq-list details p{font-size:15px;font-weight:300;color:var(--muted);line-height:1.8;padding:0 0 22px}
.price-card{background:#fff;border:1px solid rgba(179,145,88,.3);border-radius:18px;padding:28px 30px;box-shadow:0 14px 42px rgba(65,48,21,.06);margin-top:6px}
.price-card .pc-label{font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--gold)}
.price-card .pc-value{font-family:'Cormorant Garamond',serif;font-size:clamp(28px,3.4vw,36px);font-weight:500;color:var(--ink);line-height:1.2;margin:10px 0 8px}
.price-card .pc-note{font-size:14px;font-weight:300;color:var(--muted);line-height:1.7;margin-bottom:20px}
.svc-gallery{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:48px}
.svc-gallery img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:16px;display:block;background:var(--gold-pale)}
.estimate-band{background:var(--cream)}
.estimate-card{background:var(--sand);border:1px solid rgba(179,145,88,.25);border-radius:20px;padding:30px;box-shadow:0 14px 42px rgba(65,48,21,.06)}
@media(max-width:860px){.svc-gallery{grid-template-columns:1fr}.estimate-card{padding:22px 18px}}`;

const NAV_LINKS = [['#products', 'Products'], ['#materials', 'Materials'], ['about/', 'About'], ['areas-we-serve.html', 'Areas We Serve'], ['#process', 'Process'], ['#reviews', 'Reviews'], ['contact-us/', 'Contact']];
const navItems = () => NAV_LINKS.map(([h, t]) => `<li><a href="../${h}">${t}</a></li>`).join('\n      ');

function renderTop(p) {
  const url = `${SITE}/${p.slug}/`;
  const est = estimateHref(p.estimate);
  const call = `<a class="btn-ghost" href="tel:${PHONE.tel}">Call ${PHONE.display}</a>`;
  const ogImg = `${SITE}/assets/img/${p.hero}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com https://www.googletagmanager.com https://www.google.com https://www.gstatic.com; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https:; connect-src 'self' https://cloudflareinsights.com https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com https://www.google.com https://firebaseappcheck.googleapis.com; frame-src https://www.google.com https://maps.google.com; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<script src="../assets/js/analytics.js" defer></script>
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:image" content="${ogImg}">
<meta property="twitter:card" content="summary_large_image">
<meta property="twitter:title" content="${esc(p.title)}">
<meta property="twitter:description" content="${esc(p.description)}">
<meta property="twitter:image" content="${ogImg}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="icon" href="../assets/img/stone-bellisimo-favicon.svg" type="image/svg+xml">
<link rel="alternate icon" href="../assets/img/stone-bellisimo-favicon.png" type="image/png">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<noscript><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="../assets/css/service-areas.css?v=3">
${heroPreload(`../assets/img/${p.hero}`)}
<style>
${PAGE_CSS}
</style>
<script type="application/ld+json">
${schema(p)}
</script>
</head>
<body>

<div id="mob-menu">
  <a href="../">Home</a>
  <a href="../#products">Products</a>
  <a href="../#materials">Materials</a>
  <a href="../about/">About</a>
  <a href="../areas-we-serve.html">Areas We Serve</a>
  <a href="../#reviews">Reviews</a>
  <a href="../contact-us/">Contact</a>
  <div class="mob-cta-wrap"><a href="${est}">Get Free Estimate</a></div>
</div>
<nav id="nav">
  <div class="nav-w">
    <a href="../" class="n-logo"><img src="../assets/img/logo-280.png" alt="Stone Bellisimo LLC - Custom Countertops logo" width="140" height="54" decoding="async"></a>
    <ul class="nl">
      ${navItems()}
    </ul>
    <a href="${est}" class="n-cta" data-analytics-type="estimate" data-analytics-placement="navigation">Free Estimate</a>
    <button class="n-ham" id="ham" onclick="toggleMenu()" aria-label="Open menu"><span></span><span></span><span></span></button>
  </div>
</nav>
<main>
  <header class="area-hero detail-hero">
    <div class="area-hero-bg" style="${heroStyle(`../assets/img/${p.hero}`)}"></div>
    <div class="area-hero-w">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="../">Home</a><span>${esc(p.name)}</span></nav>
      <div class="hero-pill"><span class="pill-dot"></span>${esc(p.pill)}</div>
      <h1>${p.h1}</h1>
      <p class="hero-sub">${esc(p.sub)}</p>
      <div class="hero-actions">
        <a class="btn-gold" href="${est}" data-analytics-type="estimate">Get a Free Estimate</a>
        ${call}
      </div>
    </div>
  </header>
`;
}

function renderBody(p) {
  const est = estimateHref(p.estimate);
  const call = `<a class="btn-ghost" href="tel:${PHONE.tel}">Call ${PHONE.display}</a>`;
  const related = p.related.map(s => `<a href="../${s}/">${esc(bySlug[s].name)}</a>`).join('\n        ');
  return `
  <section class="s intro-band">
    <div class="sw split">
      <div>
        <span class="s-tag">${esc(p.introTag)}</span>
        <h2 class="s-h">${p.introH2}</h2>
        <div class="price-card">
          <div class="pc-label">${esc(p.price.label)}</div>
          <div class="pc-value">${p.price.value}</div>
          <p class="pc-note">${esc(p.price.note)}</p>
          <a class="btn-gold" href="${est}" data-analytics-type="estimate" data-analytics-placement="price-card">Get My Exact Price</a>
        </div>
      </div>
      <div class="copy-stack">
        ${p.intro.map(t => `<p>${t.includes('<a ') ? t : esc(t)}</p>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="s estimate-band" id="estimate">
    <div class="sw split">
      <div>
        <span class="s-tag">Free Estimate</span>
        <h2 class="s-h">${p.estimate.h2 || 'Get your <em>exact price.</em>'}</h2>
        <div class="copy-stack" style="margin-top:22px">
          <p>${esc(p.estimate.lead || 'Tap a few options, leave your name and number, and we will book a free in-home measurement. No email needed.')}</p>
          <p><strong>What happens next:</strong> Cesar or Cristian calls or texts you within one business day, measures at your home for free, and gives you an exact, itemized price.</p>
        </div>
      </div>
      <div class="estimate-card" data-estimate-form data-source="${esc(p.estimate.src)}" data-project="${esc(p.estimate.project || '')}" data-material="${esc(p.estimate.material || '')}"${p.estimate.hideSize ? ' data-hide-size="1"' : ''}${p.estimate.notes ? ` data-notes="${esc(p.estimate.notes)}"` : ''}></div>
    </div>
  </section>

  <section class="s trust-dark">
    <div class="sw">
      <span class="s-tag">${esc(p.perksTag)}</span>
      <h2 class="s-h wh">${p.perksH2}</h2>
      <div class="trust-grid">
        ${p.perks.map(([h, t]) => `<article class="trust-card"><h3>${esc(h)}</h3><p>${esc(t)}</p></article>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="s">
    <div class="sw">
      <span class="s-tag">Recent Work</span>
      <h2 class="s-h">From our <em>Union City shop.</em></h2>
      <div class="svc-gallery">
        ${p.gallery.map(([img, alt]) => `<img src="../assets/img/${img}" alt="${esc(alt)}" loading="lazy" decoding="async" width="800" height="600">`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="s quick-cta">
    <div class="sw quick-grid">
      ${p.quick.map(([tag, h, t]) => `<article><span class="s-tag">${esc(tag)}</span><h2>${esc(h)}</h2><p>${esc(t)}</p></article>`).join('\n      ')}
    </div>
  </section>

  <section class="s">
    <div class="sw">
      <span class="s-tag">${esc(p.name)} FAQs</span>
      <h2 class="s-h">Questions we <em>hear most.</em></h2>
      <div class="faq-list">
        ${p.faqs.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}>
          <summary>${esc(q)}</summary>
          <p>${esc(a)}</p>
        </details>`).join('\n        ')}
      </div>
      <div class="state-link-row" aria-label="Related services">
        ${related}
        <a href="../areas-we-serve.html">Areas We Serve</a>
      </div>
    </div>
  </section>

  <section class="cta-full">
    <div class="cta-content">
      <h2>Ready to get your exact price?</h2>
      <p>Tell us about your project and we will book a free in-home measurement. Cesar or Cristian will call or text you within one business day.</p>
      <div class="hero-actions center">
        <a class="btn-gold" href="${est}" data-analytics-type="estimate" data-analytics-placement="cta-full">Request a Free Estimate</a>
        ${call}
      </div>
    </div>
  </section>
</main>
`;
}

function renderFooter() {
  return `
<footer>
  <div class="foot-w">
    <div class="foot-top">
      <a href="../" class="foot-logo"><img src="../assets/img/logo-280.png" alt="Stone Bellisimo LLC - Custom Countertops logo" width="93" height="36" loading="lazy" decoding="async"></a>
      <ul class="foot-nav">
        ${PAGES.map(s => `<li><a href="../${s.slug}/">${esc(s.name)}</a></li>`).join('\n        ')}
      </ul>
      <div class="foot-social">
        <a href="https://www.instagram.com/stonebellisimollc/" class="soc" target="_blank" rel="noopener" title="Instagram">IG</a>
        <a href="https://www.facebook.com/StoneBellisimoLLC" class="soc" target="_blank" rel="noopener" title="Facebook">FB</a>
        <a href="https://x.com/Stonebellisimo" class="soc" target="_blank" rel="noopener" title="X">X</a>
        <a href="https://www.pinterest.com/stonebellisimollc/" class="soc" target="_blank" rel="noopener" title="Pinterest">PT</a>
        <a href="https://www.houzz.com/pro/webuser-799389841/stone-bellisimo-llc" class="soc" target="_blank" rel="noopener" title="Houzz">HZ</a>
      </div>
    </div>
    <hr class="foot-divider">
    <div class="foot-bottom">
      <span class="foot-copy">(c) 2026 Stone Bellisimo LLC - 618 23rd Street, Union City, NJ 07087 - <a href="tel:${PHONE.tel}">${PHONE.display}</a><br>Mon–Fri 8 AM–5 PM · Saturday by appointment</span>
    </div>
  </div>
</footer>
<script src="../assets/js/service-area-search.js?v=1" defer></script>
<script src="../assets/js/estimate-form.js?v=2" defer></script>
<script src="../assets/js/chat-widget.js?v=2" defer></script>
<script>
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-estimate-form]').forEach(el => window.StoneEstimateForm?.mount(el, {
    source: el.dataset.source, project: el.dataset.project, material: el.dataset.material,
    hideSize: el.dataset.hideSize === '1', notesPlaceholder: el.dataset.notes
  }));
});
</script>
<script src="../performance.js?v=5" defer></script>
</body>
</html>
`;
}

for (const p of PAGES) {
  const dir = join(ROOT, 'public', p.slug);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), renderTop(p) + renderBody(p) + renderFooter());
  console.log(`wrote public/${p.slug}/index.html`);
}
