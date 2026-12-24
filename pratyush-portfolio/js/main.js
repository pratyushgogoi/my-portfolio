/* ==========================================================================
   Main UI Interactions
   - Hero staggered letter-by-letter blurred-to-sharp reveal
   - Slim sticky header & mobile menu
   - Active navigation link highlighting
   - Section scroll fade-in reveal
   - Copy Email button with feedback
   ========================================================================== */

(function () {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Hero staggered reveal sequence
  function initHeroReveal() {
    const letters = Array.from(document.querySelectorAll("#hero-name .hero-letter"));
    const subtitle = document.getElementById("hero-subtitle");
    const graphStage = document.querySelector(".graph-stage");

    if (prefersReduced) {
      letters.forEach((el) => el.classList.add("is-revealed"));
      if (subtitle) subtitle.classList.add("is-revealed");
      if (graphStage) graphStage.classList.add("is-revealed");
      return;
    }

    const startDelay = 140;
    const step = 88;

    letters.forEach((letter, idx) => {
      setTimeout(() => {
        letter.classList.add("is-revealed");
      }, startDelay + idx * step);
    });

    const subtitleDelay = startDelay + letters.length * step + 180;
    setTimeout(() => {
      if (subtitle) subtitle.classList.add("is-revealed");
    }, subtitleDelay);

    setTimeout(() => {
      if (graphStage) graphStage.classList.add("is-revealed");
    }, subtitleDelay + 240);
  }

  // 2. Sticky header state + mobile navigation toggle
  function initNavigation() {
    const header = document.getElementById("site-header");
    const toggle = document.getElementById("nav-toggle");
    const nav = document.getElementById("nav-links");
    const navAnchors = nav ? Array.from(nav.querySelectorAll('a[href^="#"]')) : [];

    const onScroll = () => {
      if (!header) return;
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    if (toggle && nav) {
      const closeMenu = () => {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      };

      toggle.addEventListener("click", () => {
        const expanded = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!expanded));
        nav.classList.toggle("is-open", !expanded);
      });

      navAnchors.forEach((link) => {
        link.addEventListener("click", closeMenu);
      });

      document.addEventListener("keydown", (evt) => {
        if (evt.key === "Escape") closeMenu();
      });
    }

    // Active section indicator in nav
    if (navAnchors.length && "IntersectionObserver" in window) {
      const sectionMap = new Map();
      navAnchors.forEach((link) => {
        const target = document.querySelector(link.getAttribute("href"));
        if (target) sectionMap.set(target, link);
      });

      const activeObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const activeLink = sectionMap.get(entry.target);
            if (!activeLink) return;
            navAnchors.forEach((a) => a.classList.toggle("is-active", a === activeLink));
          });
        },
        {
          rootMargin: "-38% 0px -52% 0px",
          threshold: 0
        }
      );

      sectionMap.forEach((_, section) => activeObserver.observe(section));
    }
  }

  // 3. Smooth section scroll reveal
  function initScrollReveal() {
    const items = Array.from(document.querySelectorAll(".reveal"));
    if (!items.length) return;

    if (prefersReduced || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px"
      }
    );

    items.forEach((el) => observer.observe(el));
  }

  // 4. Copy email button
  function initCopyEmail() {
    const btn = document.getElementById("copy-email-btn");
    const label = document.getElementById("copy-email-label");
    if (!btn || !label) return;

    const email = btn.dataset.email || "pratyushprotim@gmail.com";
    let resetTimer = null;

    function showFeedback(text) {
      label.textContent = text;
      btn.classList.add("is-copied");
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        label.textContent = "Copy Email";
        btn.classList.remove("is-copied");
      }, 2000);
    }

    function fallbackCopy(text) {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (err) {
        ok = false;
      }
      document.body.removeChild(textarea);
      return ok;
    }

    btn.addEventListener("click", async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
          showFeedback("Copied");
          return;
        }
      } catch (err) {
        // Fall through to legacy copy
      }

      if (fallbackCopy(email)) {
        showFeedback("Copied");
      } else {
        showFeedback("Copy failed");
      }
    });
  }

  initHeroReveal();
  initNavigation();
  initScrollReveal();
  initCopyEmail();
})();
