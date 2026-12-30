// Tasteful motion layer: GSAP scroll reveals, hero parallax, magnetic CTA,
// stat counters. Loaded lazily; skipped entirely for reduced-motion users.
// The hero zoom itself is pure CSS so it costs no JS and pauses offscreen.
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

const hero = document.querySelector<HTMLElement>(".hero");
if (hero && "IntersectionObserver" in window) {
  new IntersectionObserver(
    ([entry]) => hero.classList.toggle("is-paused", !entry.isIntersecting),
    { threshold: 0.02 },
  ).observe(hero);
  document.addEventListener("visibilitychange", () =>
    hero.classList.toggle("is-paused", document.hidden),
  );
}

async function init() {
  if (reduced.matches) return;
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
  ]);
  gsap.registerPlugin(ScrollTrigger);

  // Hero entrance: copy first, panel a beat later. Transform/opacity only.
  if (hero) {
    gsap.from(".hero .eyebrow, .hero h1, .hero .lead, .hero-cta, .hero-meta", {
      y: 22,
      autoAlpha: 0,
      duration: 0.85,
      stagger: 0.09,
      ease: "power3.out",
      clearProps: "transform,opacity,visibility",
    });
    gsap.from(".hero-panel", {
      y: 28,
      autoAlpha: 0,
      duration: 0.9,
      delay: 0.25,
      ease: "power3.out",
      clearProps: "transform,opacity,visibility",
    });
  }

  // Scroll reveals, only for blocks still below the fold at setup so
  // nothing already on screen flashes or jumps.
  const revealTargets = gsap.utils
    .toArray<HTMLElement>(
      ".section-head, .card, .product-feature, .service-row, .step, " +
        ".team-compact, .blog-row, details, .cta",
    )
    .filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
  revealTargets.forEach((el) => {
    gsap.from(el, {
      y: 26,
      autoAlpha: 0,
      duration: 0.75,
      ease: "power3.out",
      clearProps: "transform,opacity,visibility",
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    });
  });

  // Stat counters (real numbers already in the markup; count up to them).
  document.querySelectorAll<HTMLElement>(".stat-val").forEach((el) => {
    const match = el.textContent?.trim().match(/^(\d+)(\+?)$/);
    if (!match) return;
    const target = Number(match[1]);
    const suffix = match[2];
    const state = { value: 0 };
    gsap.to(state, {
      value: target,
      duration: 1.4,
      ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 92%", once: true },
      onUpdate: () => {
        el.textContent = `${Math.round(state.value)}${suffix}`;
      },
      onComplete: () => {
        el.textContent = `${target}${suffix}`;
      },
    });
  });

  if (!finePointer.matches || !hero) return;

  // Hero parallax: background layers drift a few px against the cursor,
  // panel tilts at most 1.5deg. Desktop pointers only.
  // Parallax moves the container; the layers keep their CSS zoom
  // (a CSS animation would override GSAP transforms on the same node).
  const farX = gsap.quickTo(".hero-bg", "x", { duration: 0.9, ease: "power3" });
  const farY = gsap.quickTo(".hero-bg", "y", { duration: 0.9, ease: "power3" });
  const panel = hero.querySelector<HTMLElement>(".hero-panel");
  const tiltX = panel
    ? gsap.quickTo(panel, "rotationY", { duration: 0.6, ease: "power3" })
    : null;
  const tiltY = panel
    ? gsap.quickTo(panel, "rotationX", { duration: 0.6, ease: "power3" })
    : null;
  if (panel) gsap.set(panel, { transformPerspective: 900 });

  hero.addEventListener("pointermove", (event) => {
    const rect = hero.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    farX(nx * -18);
    farY(ny * -12);
    tiltX?.(nx * 3);
    tiltY?.(ny * -3);
  });
  hero.addEventListener("pointerleave", () => {
    farX(0); farY(0); tiltX?.(0); tiltY?.(0);
  });

  // Magnetic primary CTA: follows the cursor by at most 4px.
  const cta = hero.querySelector<HTMLElement>(".hero-cta .btn");
  if (cta) {
    const moveX = gsap.quickTo(cta, "x", { duration: 0.35, ease: "power3" });
    const moveY = gsap.quickTo(cta, "y", { duration: 0.35, ease: "power3" });
    cta.addEventListener("pointermove", (event) => {
      const rect = cta.getBoundingClientRect();
      moveX(((event.clientX - rect.left) / rect.width - 0.5) * 8);
      moveY(((event.clientY - rect.top) / rect.height - 0.5) * 6);
    });
    cta.addEventListener("pointerleave", () => { moveX(0); moveY(0); });
  }
}

if ("requestIdleCallback" in window) {
  requestIdleCallback(() => void init(), { timeout: 1200 });
} else {
  window.addEventListener("load", () => void init(), { once: true });
}
