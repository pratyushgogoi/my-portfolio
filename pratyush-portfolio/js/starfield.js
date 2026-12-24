/* ==========================================================================
   Starfield Background (Education & Career + Technical Interests)
   Twinkling white stars of varying sizes with slow drift, subtle scroll and
   mouse parallax, fewer stars on phones, off-screen pausing & reduced motion.
   ========================================================================== */

(function () {
  "use strict";

  const region = document.getElementById("starfield-region");
  const canvas = document.getElementById("starfield-canvas");
  if (!region || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReduced = reducedMotionQuery.matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];

  let inView = false;
  let tabVisible = !document.hidden;
  let rafId = null;
  let time = 0;

  let mouseTarget = { x: 0, y: 0 };
  let mouseCurrent = { x: 0, y: 0 };
  let scrollProgress = 0;

  function createStars() {
    const isPhone = window.innerWidth < 640;
    const areaFactor = (width * height) / 100000;
    const count = isPhone
      ? Math.max(38, Math.min(68, Math.round(areaFactor * 7.5)))
      : Math.max(95, Math.min(180, Math.round(areaFactor * 11)));

    stars = [];
    for (let i = 0; i < count; i++) {
      const tier = Math.random();
      let radius;
      let baseAlpha;
      let glow;
      let depth;

      if (tier < 0.68) {
        // Distant crisp dust stars
        radius = 0.55 + Math.random() * 0.7;
        baseAlpha = 0.28 + Math.random() * 0.35;
        glow = false;
        depth = 0.3 + Math.random() * 0.35;
      } else if (tier < 0.92) {
        // Mid stars
        radius = 1.05 + Math.random() * 0.7;
        baseAlpha = 0.5 + Math.random() * 0.35;
        glow = true;
        depth = 0.6 + Math.random() * 0.4;
      } else {
        // Larger bright twinkling stars
        radius = 1.7 + Math.random() * 0.95;
        baseAlpha = 0.72 + Math.random() * 0.28;
        glow = true;
        depth = 0.9 + Math.random() * 0.55;
      }

      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius,
        baseAlpha,
        glow,
        depth,
        twinkleSpeed: 0.6 + Math.random() * 1.8,
        twinklePhase: Math.random() * Math.PI * 2,
        vx: (Math.random() - 0.5) * 0.06 * depth,
        vy: -(0.04 + Math.random() * 0.08) * depth
      });
    }
  }

  function resize() {
    const rect = region.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    createStars();
    updateScrollOffset();
    render();
  }

  function updateScrollOffset() {
    const rect = region.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    // Maps region traversal through viewport to roughly [-1, 1]
    const centerDelta = rect.top + rect.height * 0.5 - vh * 0.5;
    scrollProgress = Math.max(-1.2, Math.min(1.2, centerDelta / (vh + rect.height * 0.5)));
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    if (!prefersReduced) {
      mouseCurrent.x += (mouseTarget.x - mouseCurrent.x) * 0.06;
      mouseCurrent.y += (mouseTarget.y - mouseCurrent.y) * 0.06;
    } else {
      mouseCurrent.x = 0;
      mouseCurrent.y = 0;
    }

    const scrollParallaxMax = 38;
    const mouseParallaxMax = 18;

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];

      if (!prefersReduced) {
        s.x += s.vx;
        s.y += s.vy;

        if (s.x < -10) s.x = width + 10;
        if (s.x > width + 10) s.x = -10;
        if (s.y < -10) s.y = height + 10;
        if (s.y > height + 10) s.y = -10;
      }

      const twinkle = prefersReduced
        ? 1
        : 0.62 + 0.38 * Math.sin(time * s.twinkleSpeed + s.twinklePhase);
      const alpha = Math.min(1, s.baseAlpha * twinkle);

      const px = s.x + mouseCurrent.x * mouseParallaxMax * s.depth;
      const py = s.y + scrollProgress * scrollParallaxMax * s.depth + mouseCurrent.y * mouseParallaxMax * s.depth;

      if (px < -16 || px > width + 16 || py < -16 || py > height + 16) continue;

      if (s.glow) {
        const haloR = s.radius * 4.4;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, haloR);
        grad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.55).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(255, 255, 255, ${(alpha * 0.14).toFixed(3)})`);
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(px, py, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.fill();
    }
  }

  function loop() {
    if (!inView || !tabVisible || prefersReduced) {
      rafId = null;
      return;
    }

    time += 0.016;
    render();
    rafId = requestAnimationFrame(loop);
  }

  function ensureRunning() {
    if (!rafId && inView && tabVisible && !prefersReduced) {
      rafId = requestAnimationFrame(loop);
    }
  }

  // Slight mouse parallax
  window.addEventListener(
    "pointermove",
    (evt) => {
      if (evt.pointerType !== "mouse" || prefersReduced) return;
      mouseTarget.x = (evt.clientX / window.innerWidth - 0.5) * 2;
      mouseTarget.y = (evt.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true }
  );

  // Slight scroll parallax
  window.addEventListener(
    "scroll",
    () => {
      if (!inView) return;
      updateScrollOffset();
      if (prefersReduced) render();
    },
    { passive: true }
  );

  // Pause when off-screen
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        if (inView) {
          updateScrollOffset();
          render();
          ensureRunning();
        }
      },
      { threshold: 0, rootMargin: "120px 0px" }
    );
    observer.observe(region);
  } else {
    inView = true;
  }

  document.addEventListener("visibilitychange", () => {
    tabVisible = !document.hidden;
    if (tabVisible) ensureRunning();
  });

  reducedMotionQuery.addEventListener("change", (evt) => {
    prefersReduced = evt.matches;
    if (prefersReduced) {
      render();
    } else {
      ensureRunning();
    }
  });

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      ensureRunning();
    }, 150);
  });

  resize();
})();
