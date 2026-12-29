/*
 * Bite Sites — Credit Footer
 *
 * Dependency-free ES module. `render()` builds the strip and starts it;
 * `attach()` starts it against markup you wrote yourself.
 *
 * VENDORED — do not edit. Project overrides live in host.css.
 */

export const BITESITES_URL = 'https://bitesites.org';

const SVG_NS = 'http://www.w3.org/2000/svg';

/*
 * The chevrons as vector, normalised so each arm's bounding box sits at 0,0 and is
 * 146.11 x 188.33. Placing them by transform is what makes the morph a
 * morph: all three lockups use this identical shape at a uniform scale (measured
 * aspect .776/.781/.779), so the arms genuinely travel between states instead of
 * two stills cross-dissolving.
 */
const CHEV_RIGHT = 'M0 188.328L0 167.547L85.484 95.688L0 21.453L0 0L146.109 96.375Z';

/* The two bites out of the left arm's leading edge, in that same local space. */
const CHEV_BITES = [
  [57.465, 43.233],
  [91.602, 18.862],
];
const CHEV_BITE_R = 24.369;

/*
 * The left arm with its bites `size` big: 0 is whole, 1 is the mark as drawn, and
 * a little over 1 is the overshoot of a bite being taken. The bites are cut into
 * the outline itself, not masked out, so there is no mask to lose. Same drawing
 * as bitesites.org (src/site/logo-morph.js).
 */
export function leftArm(size = 1) {
  const [px, py, qx, qy] = [0, 91.953, 146.109, 0];
  const length = Math.hypot(qx - px, qy - py);
  const [ux, uy] = [(qx - px) / length, (qy - py) / length];
  const r = CHEV_BITE_R * size;
  const cuts = CHEV_BITES.map(([x, y]) => {
    const along = (x - px) * ux + (y - py) * uy;
    const off = Math.hypot(x - px - along * ux, y - py - along * uy);
    const half = r > off ? Math.sqrt(r * r - off * off) : 0;
    return half && [along - half, along + half];
  });
  const at = (distance) => `${(px + distance * ux).toFixed(2)} ${(py + distance * uy).toFixed(2)}`;
  const arc = `A${r.toFixed(2)} ${r.toFixed(2)} 0 0 0 `;
  let edge = '';
  const [first, second] = cuts;
  if (first && second && first[1] > second[0]) {
    const [[ax, ay], [bx, by]] = CHEV_BITES;
    const gap = Math.hypot(bx - ax, by - ay);
    const rise = Math.sqrt(Math.max(0, r * r - (gap * gap) / 4));
    const meet = `${((ax + bx) / 2 - (rise * (by - ay)) / gap).toFixed(2)} ${((ay + by) / 2 + (rise * (bx - ax)) / gap).toFixed(2)}`;
    edge = `L${at(first[0])}${arc}${meet}${arc}${at(second[1])}`;
  } else {
    for (const cut of cuts) if (cut) edge += `L${at(cut[0])}${arc}${at(cut[1])}`;
  }
  return `M0 91.95${edge}L146.11 0V20.78L60.63 92.64L146.11 166.88V188.33Z`;
}

/*
 * Keyframes measured off the three lockups, in the shared 500x500 canvas the
 * artwork is drawn in: [full lockup, wordmark, bare mark]. x/y are the arm's
 * top-left, s scales the arm to that state's size. The source art has the
 * wordmark state 4px out of vertical alignment and both the wordmark and mark
 * states a few px off centre — harmless under a dissolve, but a vector morph
 * shows it, so these are squared up about x=250.
 */
export const CHEV_STATES = {
  left: { x: [22.5, 5.5, 14], y: [38.5, 172.5, 136], s: [1.273, 0.77, 1.321] },
  right: { x: [291.5, 382, 293], y: [38.5, 172.5, 136], s: [1.273, 0.77, 1.321] },
};
/*
 * The type block ("BITE || SITES" plus the tagline) rides one transform,
 * expressed as an offset from its own resting centre at 252.5,338.5. Glyphs
 * scale uniformly between states — only tracking differs — so one sprite covers
 * every state and nothing has to cross-dissolve.
 */
export const TYPE_STATES = { x: [0, -2.5, -2.5], y: [0, -97.5, -78.5], s: [1, 0.604, 0.42] };

/* Index into the *_STATES arrays that the markup starts at: the full lockup, so
   a strip whose script never starts still shows a complete mark. */
const REST = 0;

export const DEFAULTS = {
  href: BITESITES_URL,
  label: 'Made by BiteSites — visit bitesites.org',
  /* The caption above the mark. Pass '' or null to ship the mark uncaptioned,
     which is what the agency's own site does. */
  eyebrow: 'Made by',
  copy: `bitesites.org · © ${new Date().getFullYear()} BiteSites. All rights reserved.`,
  sizes: {
    wide: { expanded: 158, collapsed: 62 },
    compact: { expanded: 124, collapsed: 54 },
  },
  compactViewportWidth: 900,
  minTravel: 90,
  endPad: 16,
  settlePad: 12,
  /* Band at the bottom of the viewport the morph should finish above. 'auto'
     measures whatever the host reserved below the strip; a number pins it; 0 is
     the pre-2.1 behaviour. See measureBottomInset. */
  bottomInset: 'auto',
  /* Take the bites out of the mark once it is fully open, crumbs and all. False
     keeps it bitten throughout. Reduced motion does the same. */
  bite: true,
  /* Pause between the mark landing whole and the bite, in ms: long enough to see
     that it was whole. */
  biteDelay: 350,
};

const smoothStep = (start, end, value) => {
  const progress = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return progress * progress * (3 - 2 * progress);
};

const between = (low, high) => low + Math.random() * (high - low);
const mixed = ([low, high], share) => low + (high - low) * share;

/*
 * Drops `count` crumbs from around `points` (screen positions) and fades them as
 * they fall. The motion is bitesites.org's (src/site/bites.js). They are fixed to
 * the screen and live on <body>: the strip clips its overflow, and crumbs falling
 * past the end of the document would otherwise make the page longer.
 */
function scatterCrumbs({ points, colours, count, spread, size, fall }) {
  const edge = document.documentElement.clientWidth - 12;
  const crumbs = [];
  for (let i = 0; i < count; i += 1) {
    const [x, y] = points[i % points.length];
    const width = i % 3 ? between(size[0], mixed(size, 0.55)) : between(mixed(size, 0.45), size[1]);
    const left = Math.min(edge, x + between(-spread, spread));
    const drift = Math.min(edge - left, between(-spread, spread * 1.4));
    const crumb = document.createElement('i');
    crumb.className = 'bitesites-crumb';
    crumb.setAttribute('aria-hidden', 'true');
    Object.assign(crumb.style, {
      left: `${left}px`,
      top: `${y + between(-spread, spread * 0.8)}px`,
      width: `${width}px`,
      height: `${width * between(0.65, 1)}px`,
      background: colours[i % colours.length],
      borderRadius: `${between(20, 60)}% ${between(20, 60)}% ${between(20, 60)}% ${between(20, 60)}%`,
    });
    document.body.append(crumb);
    crumbs.push(crumb);
    const spin = between(-220, 220);
    crumb.animate(
      [
        { transform: 'translate(0,0)', opacity: 1, easing: 'cubic-bezier(.2,.7,.5,1)' },
        {
          transform: `translate(${drift * 0.35}px,${-between(0.2, 0.8) * spread}px) rotate(${spin * 0.25}deg)`,
          opacity: 1,
          offset: 0.16,
          easing: 'cubic-bezier(.4,.12,.85,.75)',
        },
        { opacity: 1, offset: 0.58 },
        { transform: `translate(${drift}px,${between(...fall)}px) rotate(${spin}deg)`, opacity: 0 },
      ],
      { duration: between(1100, 1600), fill: 'forwards' },
    ).onfinish = () => crumb.remove();
  }
  return crumbs;
}

/* The mark's own colour, twice, and a shade off it, so some always show as they fall. */
function crumbColours(node) {
  const colour = getComputedStyle(node).color;
  const [r, g, b] = (colour.match(/[\d.]+/g) ?? [0, 0, 0]).map(Number);
  const shade = [r, g, b].map((value) => Math.round(value + (128 - value) * 0.34));
  return [colour, colour, `rgb(${shade.join(',')})`];
}

/*
 * Catmull-Rom through three keyframes pinned at p = 0, .5 and 1. It passes
 * exactly through each lockup while keeping velocity continuous across the
 * midpoint, so the arms never stall halfway the way easing each half separately
 * would make them.
 */
export const tween3 = ([a, b, c], p) => {
  const first = p < 0.5;
  const u = first ? p * 2 : p * 2 - 1;
  const pa = first ? a : b;
  const pb = first ? b : c;
  const ma = first ? b - a : (c - a) / 2;
  const mb = first ? (c - a) / 2 : c - b;
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * pa +
    (u3 - 2 * u2 + u) * ma +
    (3 * u2 - 2 * u3) * pb +
    (u3 - u2) * mb
  );
};

/*
 * 0 is the full lockup (settled), 1 is the bare mark (away). Progress is tied to
 * the strip's own arrival, never to scrollY over document height — that plays
 * the whole sequence below the fold on any page longer than the one it was
 * written against.
 */
export function creditProgress({
  containerTop,
  containerHeight,
  logoCentre,
  viewportHeight,
  bottomInset = 0,
  expanded,
  collapsed,
  minTravel,
  endPad,
  settlePad,
}) {
  /*
   * Run the morph across the logo's own entrance: it starts as the compact mark
   * clears the fold and ends once the expanded lockup is fully on screen, with
   * scroll left to spare. The floor moves the *start*, not the finish — a footer
   * whose morph wants to finish past the bottom of the document never finishes,
   * and stops part-open.
   */
  const enter = logoCentre - collapsed / 2;
  const settled = Math.min(containerHeight - endPad, logoCentre + expanded / 2 + settlePad);
  const travel = Math.max(minTravel, settled - enter);
  /* Everything is measured to the *usable* bottom edge, not the viewport's, so
     a host that reserves a band down there moves the whole window rather than
     spending it on scroll the morph has already finished. */
  const arrived = viewportHeight - bottomInset - containerTop;
  return 1 - Math.min(1, Math.max(0, (arrived - enter) / travel));
}

/*
 * How much document is left below the strip: the band that is still scrollable
 * once the strip's own bottom edge has arrived.
 *
 * A footer's bottom edge is usually the bottom of the document, which is why the
 * morph could measure straight to the viewport's bottom and be right. Hosts
 * routinely break that: a fixed mobile action bar with the matching
 * `body { padding-bottom }`, a cookie strip, a chat launcher's gutter. That band
 * is dead scroll the morph knows nothing about, so the sequence runs a whole
 * band-height too early — on a phone it plays off the bottom of the screen and
 * finishes behind the very bar the padding was reserved for, and the visitor
 * reaches the bottom of the page to a mark that settled 300px ago.
 *
 * Measuring the tail rather than hard-coding a bar height means the strip
 * follows whatever the host actually reserved, including a bar that only exists
 * under a breakpoint, and collapses to 0 — today's behaviour — when the strip
 * really is the last thing in the document.
 */
export function measureBottomInset(containerRect) {
  const documentHeight = Math.max(
    document.documentElement.scrollHeight,
    document.body ? document.body.scrollHeight : 0,
  );
  return Math.max(0, documentHeight - (window.scrollY + containerRect.bottom));
}

/*
 * Starts the morph on an existing `.bitesites-morph-logo` element. Returns
 * `{ update, destroy }` — call `destroy()` when the element unmounts, or a
 * single-page app leaks a scroll listener per navigation.
 */
export function attach(node, options = {}) {
  const config = { ...DEFAULTS, ...options };
  const container = config.container ?? node.closest('.bitesites-credit');
  const leftArmGroup = node.querySelector('[data-bitesites-arm="left"]');
  const rightArm = node.querySelector('[data-bitesites-arm="right"]');
  const leftPath = leftArmGroup?.querySelector('path');
  const stage = node.querySelector('.bitesites-morph-stage');
  /* Markup from before the bites were animated cuts them with a mask, which would
     leave the arm bitten when it should be whole. Take the drawing over from it. */
  if (leftPath) {
    leftPath.removeAttribute('mask');
    leftPath.setAttribute('d', leftArm());
  }
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let frame = 0;
  let lastProgress = -1;
  let lastCompact = null;
  /*
   * The morph needs the strip's own geometry, which costs two rect reads. Skip
   * them entirely while the strip is nowhere near the viewport — this is what
   * keeps a footer animation off the scroll budget for the whole page above it.
   */
  let inRange = false;

  /*
   * The bite. As the strip opens, the left arm heals until it is whole; when the
   * mark has landed at full size both bites are taken at once, it jolts, and the
   * crumbs fall. Scroll back and it heals, ready to be bitten again.
   */
  let landed = false;
  let bite = 1; // how bitten the arm is once landed
  let drawnBite = 1;
  let biting = 0;
  let biteTimer = 0;
  let crumbs = [];

  const setBite = (size) => {
    if (!leftPath || Math.abs(size - drawnBite) < 0.004) return;
    drawnBite = size;
    leftPath.setAttribute('d', leftArm(size));
  };

  /* Runs `bite` to a new size over `time` ms: past it and back for a bite, straight there for a heal. */
  const chew = (to, time, done) => {
    window.cancelAnimationFrame(biting);
    const start = performance.now();
    const first = bite;
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / time));
      bite = first + (to - first) * t + (to ? Math.sin(Math.PI * t) * 0.22 * t : 0);
      if (t === 1) {
        biting = 0;
        done?.();
      } else biting = window.requestAnimationFrame(step);
      setBite(bite);
    };
    biting = window.requestAnimationFrame(step);
  };

  const shake = (strength) => {
    stage?.animate(
      [0, -1, 0.8, -0.55, 0.3, 0].map((push, i) => ({
        transform: `translate(${push * strength}px,${(i % 2 ? 1 : -0.6) * Math.abs(push) * strength}px) rotate(${push * strength * 0.4}deg)`,
      })),
      { duration: 420, easing: 'ease-out' },
    );
  };

  const takeBite = () => {
    const box = node.getBoundingClientRect();
    chew(1, 240, () => {
      const scale = box.width / 500;
      const arm = { x: CHEV_STATES.left.x[0], y: CHEV_STATES.left.y[0], s: CHEV_STATES.left.s[0] };
      const now = node.getBoundingClientRect();
      const r = CHEV_BITE_R * arm.s * scale;
      crumbs = scatterCrumbs({
        points: CHEV_BITES.map(([x, y]) => [
          now.left + (arm.x + x * arm.s) * scale,
          now.top + (arm.y + y * arm.s) * scale,
        ]),
        colours: crumbColours(node),
        count: 26,
        spread: r * 0.9,
        /* Larger against the bite than on bitesites.org, where the mark fills the
           screen: at this size the same proportions would be specks. */
        size: [r * 0.16, r * 0.5],
        fall: [window.innerHeight * 0.2, window.innerHeight * 0.5],
      });
    });
    shake(box.width * 0.03);
  };

  const clearCrumbs = () => {
    crumbs.forEach((crumb) => crumb.remove());
    crumbs = [];
  };

  /* `quiet` skips the show and leaves the mark bitten. */
  const land = (now, quiet = false) => {
    if (now === landed) return;
    landed = now;
    window.clearTimeout(biteTimer);
    if (quiet) {
      window.cancelAnimationFrame(biting);
      biting = 0;
      bite = 1;
      if (!now) clearCrumbs();
    } else if (now) {
      window.cancelAnimationFrame(biting);
      biting = 0;
      bite = 0;
      biteTimer = window.setTimeout(takeBite, config.biteDelay);
    } else {
      clearCrumbs();
      chew(0, 220, () => {
        lastProgress = -1;
        queueUpdate();
      });
    }
  };

  const writeBite = (open, quiet) => {
    if (!config.bite || motionQuery.matches) {
      land(false, true);
      setBite(1);
      return;
    }
    if (open > 0.97) land(true, quiet);
    else if (open < 0.75) land(false);
    setBite(landed || biting ? bite : 1 - smoothStep(0.05, 0.3, open));
  };

  const write = (progress, compact, quiet = false) => {
    const tier = compact ? config.sizes.compact : config.sizes.wide;
    const size = tier.expanded + (tier.collapsed - tier.expanded) * progress;

    /* The CSS holds the difference between these two as margin, which keeps the
       strip, and so the page, the same height from the first frame to the last. */
    node.style.setProperty('--bitesites-logo-expanded', `${tier.expanded}px`);
    node.style.setProperty('--bitesites-logo-size', `${size}px`);
    /*
     * Arms are SVG transform attributes rather than CSS: they animate in the
     * viewBox's own units, and unlike the frame size they cost nothing to reflow.
     */
    for (const [arm, state] of [
      [leftArmGroup, CHEV_STATES.left],
      [rightArm, CHEV_STATES.right],
    ]) {
      if (!arm) continue;
      const x = tween3(state.x, progress).toFixed(2);
      const y = tween3(state.y, progress).toFixed(2);
      const s = tween3(state.s, progress).toFixed(4);
      arm.setAttribute('transform', `translate(${x} ${y}) scale(${s})`);
    }
    /*
     * Percentages resolve against the stage, which is the 500-unit canvas scaled
     * to the frame size, so the same numbers work at every logo size.
     */
    node.style.setProperty('--bitesites-type-x', `${(tween3(TYPE_STATES.x, progress) / 5).toFixed(3)}%`);
    node.style.setProperty('--bitesites-type-y', `${(tween3(TYPE_STATES.y, progress) / 5).toFixed(3)}%`);
    node.style.setProperty('--bitesites-type-scale', tween3(TYPE_STATES.s, progress).toFixed(4));
    /* Fade windows overlap on purpose: two that merely touch leave one frame empty. */
    node.style.setProperty('--bitesites-type-opacity', String(1 - smoothStep(0.58, 0.9, progress)));
    /*
     * The tagline is 8px tall by the time the mark is compact, so it leaves while
     * it is still legible rather than dissolving into a grey smear.
     */
    node.style.setProperty('--bitesites-tag-opacity', String(1 - smoothStep(0.03, 0.24, progress)));

    const contentOpacity = smoothStep(0.1, 0.6, 1 - progress);
    container?.style.setProperty('--bitesites-credit-content-opacity', String(contentOpacity));
    writeBite(1 - progress, quiet);
    config.onProgress?.(progress, contentOpacity);
  };

  const update = (quiet = false) => {
    frame = 0;
    if (!inRange) return;

    /* Matches the CSS breakpoint where the strip stops having room to spare. */
    const compact = window.innerWidth <= config.compactViewportWidth;
    const tier = compact ? config.sizes.compact : config.sizes.wide;
    const containerRect = container?.getBoundingClientRect();
    const containerTop = containerRect?.top ?? window.innerHeight;
    const containerHeight = containerRect?.height ?? tier.expanded;
    const logoRect = node.getBoundingClientRect();

    /*
     * Clamped, and only ever downwards. The guarantee this rests on is that at
     * maximum scroll the sums cancel to exactly `containerHeight` — which is
     * always more than `settled`, because `settled` is capped at
     * `containerHeight - endPad` — so the morph is certain to finish, with
     * `endPad` of scroll to spare, whatever the viewport height. That holds for
     * any inset at or below the true tail, so clamping down stays safe while
     * clamping up would ask for scroll the page may not have. Half a viewport is
     * the ceiling: past that the settled lockup rides above the middle of the
     * screen and stops reading as the footer arriving.
     */
    const bottomInset = containerRect
      ? Math.min(
          config.bottomInset === 'auto'
            ? measureBottomInset(containerRect)
            : Math.max(0, Number(config.bottomInset) || 0),
          window.innerHeight / 2,
        )
      : 0;

    let progress = creditProgress({
      containerTop,
      containerHeight,
      /* The frame is centred in a fixed-height row, so its centre stays put as it resizes. */
      logoCentre: logoRect.top - containerTop + logoRect.height / 2,
      viewportHeight: window.innerHeight,
      bottomInset,
      expanded: tier.expanded,
      collapsed: tier.collapsed,
      minTravel: config.minTravel,
      endPad: config.endPad,
      settlePad: config.settlePad,
    });

    /*
     * Reduced motion snaps to an end rather than freezing: a visitor who asked
     * for less motion should still get the full lockup at the bottom of the page,
     * in one step instead of across 200px of scroll.
     */
    if (motionQuery.matches) progress = progress > 0.5 ? 1 : 0;
    progress = smoothStep(0, 1, progress);

    /*
     * The frame size is a layout property, so writing it reflows the strip. Past
     * either end the morph is pinned and nothing actually changes, so bail out
     * instead of re-dirtying layout on every remaining scroll frame.
     */
    const quantised = Math.round(progress * 1e3) / 1e3;
    if (quantised === lastProgress && compact === lastCompact) return;
    lastProgress = quantised;
    lastCompact = compact;

    write(progress, compact, quiet === true);
  };

  const queueUpdate = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  /*
   * Set the first pose synchronously, before the observer has fired. Below the
   * fold that is the closed mark. If the strip is already on screen (a short
   * page, a restored scroll position, a script that arrived late) it goes
   * straight to where the scroll has got to, so a finished mark never blinks shut.
   */
  const startRect = container?.getBoundingClientRect();
  if (startRect && startRect.top < window.innerHeight && startRect.bottom > 0) {
    inRange = true;
    update(true);
  } else {
    write(1, window.innerWidth <= config.compactViewportWidth);
  }

  let rangeObserver = null;
  if (container && 'IntersectionObserver' in window) {
    rangeObserver = new IntersectionObserver(
      ([entry]) => {
        inRange = entry.isIntersecting;
        if (inRange) queueUpdate();
      },
      /* About a viewport of lead-in, so the morph is already tracking on arrival. */
      { rootMargin: '100% 0px' },
    );
    rangeObserver.observe(container);
  } else {
    inRange = true;
    update();
  }

  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate);
  motionQuery.addEventListener('change', queueUpdate);

  return {
    update: queueUpdate,
    destroy() {
      rangeObserver?.disconnect();
      window.removeEventListener('scroll', queueUpdate);
      window.removeEventListener('resize', queueUpdate);
      motionQuery.removeEventListener('change', queueUpdate);
      if (frame) window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(biting);
      window.clearTimeout(biteTimer);
      clearCrumbs();
    },
  };
}

/* Builds the mark's inner SVG + type layers into an existing anchor element. */
export function buildLogo(anchor, { logoSrc, label = DEFAULTS.label } = {}) {
  anchor.classList.add('bitesites-morph-logo');
  anchor.setAttribute('aria-label', label);

  const stage = document.createElement('span');
  stage.className = 'bitesites-morph-stage';
  stage.setAttribute('aria-hidden', 'true');

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'bitesites-morph-svg');
  svg.setAttribute('viewBox', '0 0 500 500');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('focusable', 'false');

  for (const [side, d] of [
    ['left', leftArm()],
    ['right', CHEV_RIGHT],
  ]) {
    const state = CHEV_STATES[side];
    const group = document.createElementNS(SVG_NS, 'g');
    group.dataset.bitesitesArm = side;
    group.setAttribute(
      'transform',
      `translate(${state.x[REST]} ${state.y[REST]}) scale(${state.s[REST]})`,
    );
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    group.append(path);
    svg.append(group);
  }
  stage.append(svg);

  /*
   * Both layers are the same full lockup, each clipped to one band of it, so the
   * type keeps its designed letterforms without shipping extra crops.
   */
  const type = document.createElement('span');
  type.className = 'bitesites-morph-type';
  for (const className of ['bitesites-morph-wordline', 'bitesites-morph-tagline']) {
    const img = document.createElement('img');
    img.className = className;
    img.src = logoSrc;
    /* Only the anchor carries an accessible name; three copies of it would be read aloud. */
    img.alt = '';
    img.width = 500;
    img.height = 500;
    type.append(img);
  }
  stage.append(type);
  anchor.append(stage);

  return anchor;
}

/*
 * Builds the whole strip into `mount` and starts it. `logoSrc` is required —
 * the path to bitesites-logo-full.webp as your build serves it.
 */
export function render(mount, options = {}) {
  const config = { ...DEFAULTS, ...options };
  if (!config.logoSrc) throw new Error('bitesites-credit-footer: logoSrc is required');

  const strip = document.createElement('div');
  strip.className = `bitesites-credit${config.onDark ? ' bitesites-credit--on-dark' : ''}`;

  const inner = document.createElement('div');
  inner.className = 'bitesites-credit-inner';

  const anchor = document.createElement('a');
  anchor.href = config.href;
  anchor.target = '_blank';
  /* noopener, deliberately without noreferrer: the opener stays protected while
     normal referral traffic remains visible to bitesites.org analytics. */
  anchor.rel = 'noopener';
  buildLogo(anchor, { logoSrc: config.logoSrc, label: config.label });

  const copy = document.createElement('p');
  copy.className = 'bitesites-credit-copy';
  copy.textContent = config.copy;

  if (config.eyebrow) {
    const eyebrow = document.createElement('p');
    eyebrow.className = 'bitesites-credit-eyebrow';
    eyebrow.textContent = config.eyebrow;
    /* The anchor's label already says "Made by BiteSites"; a screen reader
       should not hear the attribution twice. */
    eyebrow.setAttribute('aria-hidden', 'true');
    inner.append(eyebrow);
  }

  inner.append(anchor, copy);
  strip.append(inner);
  mount.append(strip);

  return { element: strip, ...attach(anchor, { ...config, container: strip }) };
}
