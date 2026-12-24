/* ==========================================================================
   Projects Horizontal Showcase, Filtering & Expanded Modal
   Reads entries from `window.PROJECTS` (data/projects.js).
   Smooth drag/swipe with momentum, snap points, vertical-scroll safety,
   category filtering with sliding indicator, and accessible detail modal.
   ========================================================================== */

(function () {
  "use strict";

  const projectsData = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];

  const viewport = document.getElementById("showcase-viewport");
  const track = document.getElementById("showcase-track");
  const filterWrap = document.getElementById("project-filters");
  const filterIndicator = document.getElementById("filter-indicator");
  const prevBtn = document.getElementById("slider-prev");
  const nextBtn = document.getElementById("slider-next");
  const progressBar = document.getElementById("slider-progress");
  const progressWrap = document.getElementById("slider-progress-wrap");
  const counterEl = document.getElementById("slider-counter");

  // Modal elements
  const modal = document.getElementById("project-modal");
  const modalDialog = document.getElementById("modal-dialog");
  const modalClose = document.getElementById("modal-close");
  const modalImage = document.getElementById("modal-image");
  const modalIndex = document.getElementById("modal-index");
  const modalTags = document.getElementById("modal-tags");
  const modalTitle = document.getElementById("modal-title");
  const modalSubtitle = document.getElementById("modal-subtitle");
  const modalOverview = document.getElementById("modal-overview");
  const modalTools = document.getElementById("modal-tools");
  const modalExploring = document.getElementById("modal-exploring");

  if (!viewport || !track) return;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReduced = reducedMotionQuery.matches;

  let activeFilter = "All";
  let filteredProjects = projectsData.slice();
  let cardEls = [];
  let snapOffsets = [0];
  let currentIndex = 0;

  // Slider physics state (translateX in px, <= 0)
  let currentX = 0;
  let targetX = 0;
  let maxScroll = 0;
  let animRaf = null;

  // Drag state
  let pointerDown = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let dragStartTranslate = 0;
  let lastX = 0;
  let lastTime = 0;
  let velocity = 0;
  let totalDragDist = 0;
  let dragAxis = null; // null | "horizontal" | "vertical"
  let suppressNextClick = false;
  let lastFocusedTrigger = null;

  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function formatNum(num) {
    return String(num).padStart(2, "0");
  }

  // Sliding active tab pill
  function updateFilterIndicator() {
    if (!filterWrap || !filterIndicator) return;
    const activeTab = filterWrap.querySelector(".filter-tab.is-active");
    if (!activeTab) return;
    const left = activeTab.offsetLeft;
    const width = activeTab.offsetWidth;
    filterIndicator.style.width = `${width}px`;
    filterIndicator.style.transform = `translateX(${left}px)`;
  }

  function createCard(project) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "project-card is-entering";
    card.dataset.id = project.id;
    card.setAttribute("aria-label", `View details for ${project.title}`);

    const catsHtml = (project.categories || [])
      .map((cat) => `<span>${escapeHtml(cat)}</span>`)
      .join("");

    card.innerHTML = `
      <div class="project-media">
        <img src="${escapeHtml(project.image)}" alt="${escapeHtml(project.imageAlt || project.title)}" loading="lazy" decoding="async" draggable="false">
        <div class="project-media-overlay" aria-hidden="true"></div>
        <span class="project-index">${escapeHtml(project.index || "")}</span>
      </div>
      <div class="project-body">
        <div class="project-cats">${catsHtml}</div>
        <h3 class="project-title">${escapeHtml(project.title)}</h3>
        <p class="project-subtitle">${escapeHtml(project.subtitle || "")}</p>
        <span class="project-cta" aria-hidden="true">Explore project <span class="cta-arrow">&rarr;</span></span>
      </div>
    `;

    card.addEventListener("click", () => {
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      openModal(project, card);
    });

    return card;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function measureMetrics() {
    if (!cardEls.length) {
      maxScroll = 0;
      snapOffsets = [0];
      return;
    }

    const style = getComputedStyle(track);
    const padLeft = parseFloat(style.paddingLeft) || 0;
    const viewportWidth = viewport.clientWidth;

    maxScroll = Math.max(0, track.scrollWidth - viewportWidth);

    snapOffsets = cardEls.map((card) => {
      const offset = card.offsetLeft - padLeft;
      return clamp(offset, 0, maxScroll);
    });

    // Deduplicate trailing identical snap positions when multiple cards fit on screen
    if (snapOffsets.length > 1) {
      const unique = [snapOffsets[0]];
      for (let i = 1; i < snapOffsets.length; i++) {
        if (Math.abs(snapOffsets[i] - unique[unique.length - 1]) > 4) {
          unique.push(snapOffsets[i]);
        }
      }
      snapOffsets = unique;
    }

    currentIndex = clamp(currentIndex, 0, snapOffsets.length - 1);
    targetX = -snapOffsets[currentIndex];
    currentX = clamp(currentX, -maxScroll, 0);
    updateControls();
  }

  function applyTransform() {
    track.style.transform = `translate3d(${currentX.toFixed(2)}px, 0, 0)`;
    updateProgress();
  }

  function animateSlider() {
    const diff = targetX - currentX;
    if (prefersReduced || Math.abs(diff) < 0.35) {
      currentX = targetX;
      applyTransform();
      animRaf = null;
      return;
    }

    currentX += diff * 0.14;
    applyTransform();
    animRaf = requestAnimationFrame(animateSlider);
  }

  function startAnimation() {
    if (prefersReduced) {
      currentX = targetX;
      applyTransform();
      return;
    }
    if (!animRaf) {
      animRaf = requestAnimationFrame(animateSlider);
    }
  }

  function updateProgress() {
    const count = filteredProjects.length;
    if (progressBar) {
      if (maxScroll <= 2) {
        progressBar.style.width = "100%";
        progressBar.style.transform = "translateX(0%)";
        if (progressWrap) progressWrap.setAttribute("aria-valuenow", "100");
      } else {
        const progress = clamp(-currentX / maxScroll, 0, 1);
        const visibleRatio = clamp(viewport.clientWidth / track.scrollWidth, 0.22, 0.82);
        const thumbWidthPct = visibleRatio * 100;
        const maxShiftPct = (100 - thumbWidthPct) / (thumbWidthPct / 100);
        progressBar.style.width = `${thumbWidthPct.toFixed(2)}%`;
        progressBar.style.transform = `translateX(${(progress * maxShiftPct).toFixed(2)}%)`;
        if (progressWrap) progressWrap.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
      }
    }

    if (counterEl) {
      // Closest card index based on current scroll
      const pos = -currentX;
      let activeSnap = 0;
      let bestDist = Infinity;
      for (let i = 0; i < snapOffsets.length; i++) {
        const d = Math.abs(pos - snapOffsets[i]);
        if (d < bestDist) {
          bestDist = d;
          activeSnap = i;
        }
      }
      const displayIdx = Math.min(count, activeSnap + 1);
      counterEl.textContent = `${formatNum(displayIdx)} / ${formatNum(count)}`;
    }
  }

  function updateControls() {
    const noScroll = maxScroll <= 2 || snapOffsets.length <= 1;
    if (prevBtn) prevBtn.disabled = noScroll || currentIndex <= 0;
    if (nextBtn) nextBtn.disabled = noScroll || currentIndex >= snapOffsets.length - 1;
    updateProgress();
  }

  function goToSnap(index) {
    currentIndex = clamp(index, 0, snapOffsets.length - 1);
    targetX = -snapOffsets[currentIndex];
    updateControls();
    startAnimation();
  }

  function snapFromMomentum() {
    const projectedPos = clamp(-(currentX + velocity * 190), 0, maxScroll);
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < snapOffsets.length; i++) {
      const d = Math.abs(projectedPos - snapOffsets[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    goToSnap(bestIdx);
  }

  function renderProjects(filter) {
    activeFilter = filter;
    filteredProjects =
      filter === "All"
        ? projectsData.slice()
        : projectsData.filter((p) => (p.categories || []).includes(filter));

    track.innerHTML = "";
    cardEls = filteredProjects.map(createCard);
    cardEls.forEach((el) => track.appendChild(el));

    currentIndex = 0;
    currentX = 0;
    targetX = 0;
    track.style.transform = "translate3d(0px, 0, 0)";

    // Measure after layout
    requestAnimationFrame(() => {
      measureMetrics();
      cardEls.forEach((el, idx) => {
        if (prefersReduced) {
          el.classList.remove("is-entering");
        } else {
          setTimeout(() => el.classList.remove("is-entering"), idx * 55);
        }
      });
    });
  }

  // Filter tab clicks
  if (filterWrap) {
    const tabs = Array.from(filterWrap.querySelectorAll(".filter-tab"));
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const nextFilter = tab.dataset.filter;
        if (nextFilter === activeFilter) return;

        tabs.forEach((t) => {
          const isSelected = t === tab;
          t.classList.toggle("is-active", isSelected);
          t.setAttribute("aria-selected", String(isSelected));
        });

        updateFilterIndicator();
        renderProjects(nextFilter);
      });
    });
  }

  // Arrow buttons
  if (prevBtn) {
    prevBtn.addEventListener("click", () => goToSnap(currentIndex - 1));
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => goToSnap(currentIndex + 1));
  }

  // Keyboard navigation on focused slider viewport
  viewport.addEventListener("keydown", (evt) => {
    if (evt.key === "ArrowRight") {
      evt.preventDefault();
      goToSnap(currentIndex + 1);
    } else if (evt.key === "ArrowLeft") {
      evt.preventDefault();
      goToSnap(currentIndex - 1);
    }
  });

  // Pointer drag/swipe with vertical-scroll safety
  viewport.addEventListener("pointerdown", (evt) => {
    if (evt.pointerType === "mouse" && evt.button !== 0) return;
    if (animRaf) {
      cancelAnimationFrame(animRaf);
      animRaf = null;
    }

    pointerDown = true;
    pointerId = evt.pointerId;
    startX = evt.clientX;
    startY = evt.clientY;
    lastX = evt.clientX;
    lastTime = performance.now();
    dragStartTranslate = currentX;
    velocity = 0;
    totalDragDist = 0;
    dragAxis = null;
    suppressNextClick = false;
  });

  window.addEventListener(
    "pointermove",
    (evt) => {
      if (!pointerDown || evt.pointerId !== pointerId) return;

      const dx = evt.clientX - startX;
      const dy = evt.clientY - startY;
      totalDragDist = Math.max(totalDragDist, Math.hypot(dx, dy));

      if (!dragAxis) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.1) {
          dragAxis = "horizontal";
          viewport.classList.add("is-dragging");
        } else {
          // Vertical scroll gesture: release drag immediately so page scrolls naturally
          dragAxis = "vertical";
          pointerDown = false;
          return;
        }
      }

      if (dragAxis === "horizontal") {
        const now = performance.now();
        const dt = Math.max(8, now - lastTime);
        velocity = (evt.clientX - lastX) / dt;
        lastX = evt.clientX;
        lastTime = now;

        let nextX = dragStartTranslate + dx;
        // Soft rubber-band resistance past edges
        if (nextX > 0) {
          nextX = nextX * 0.28;
        } else if (nextX < -maxScroll) {
          nextX = -maxScroll + (nextX + maxScroll) * 0.28;
        }

        currentX = nextX;
        targetX = nextX;
        applyTransform();
      }
    },
    { passive: true }
  );

  function finishDrag(evt) {
    if (!pointerDown || (evt && evt.pointerId !== pointerId)) return;
    pointerDown = false;
    viewport.classList.remove("is-dragging");

    if (dragAxis === "horizontal" && totalDragDist > 8) {
      suppressNextClick = true;
      // Clear flag on next tick so future clicks work cleanly
      setTimeout(() => {
        suppressNextClick = false;
      }, 60);
      snapFromMomentum();
    } else if (dragAxis === "horizontal") {
      snapFromMomentum();
    }
    dragAxis = null;
  }

  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);

  // Horizontal wheel/trackpad scrolling only (vertical wheel scrolls page normally)
  viewport.addEventListener(
    "wheel",
    (evt) => {
      if (Math.abs(evt.deltaX) > Math.abs(evt.deltaY) && Math.abs(evt.deltaX) > 4) {
        evt.preventDefault();
        if (animRaf) {
          cancelAnimationFrame(animRaf);
          animRaf = null;
        }
        currentX = clamp(currentX - evt.deltaX, -maxScroll, 0);
        targetX = currentX;
        applyTransform();

        clearTimeout(viewport._wheelSnap);
        viewport._wheelSnap = setTimeout(() => {
          velocity = 0;
          snapFromMomentum();
        }, 140);
      }
    },
    { passive: false }
  );

  // Expanded View Modal
  function openModal(project, triggerEl) {
    if (!modal) return;
    lastFocusedTrigger = triggerEl || document.activeElement;

    modalImage.src = project.image;
    modalImage.alt = project.imageAlt || project.title;
    modalIndex.textContent = project.index || "";
    modalTitle.textContent = project.title;
    modalSubtitle.textContent = project.subtitle || "";
    modalOverview.textContent = project.overview || "";

    modalTags.innerHTML = (project.categories || [])
      .map((cat) => `<span>${escapeHtml(cat)}</span>`)
      .join("");

    modalTools.innerHTML = (project.tools || [])
      .map((tool) => `<li>${escapeHtml(tool)}</li>`)
      .join("");

    modalExploring.innerHTML = (project.exploring || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    modal.hidden = false;
    document.body.classList.add("modal-open");

    requestAnimationFrame(() => {
      modal.classList.add("is-open");
      if (modalDialog) modalDialog.scrollTop = 0;
      if (modalClose) modalClose.focus({ preventScroll: true });
    });
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.classList.remove("is-open");
    document.body.classList.remove("modal-open");

    const finish = () => {
      modal.hidden = true;
      if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
        lastFocusedTrigger.focus({ preventScroll: true });
      }
    };

    if (prefersReduced) {
      finish();
    } else {
      setTimeout(finish, 260);
    }
  }

  if (modalClose) modalClose.addEventListener("click", closeModal);
  if (modal) {
    modal.addEventListener("click", (evt) => {
      if (evt.target === modal) closeModal();
    });
  }

  document.addEventListener("keydown", (evt) => {
    if (evt.key === "Escape" && modal && !modal.hidden) {
      closeModal();
    }
  });

  // Resize recalculation
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      updateFilterIndicator();
      measureMetrics();
      applyTransform();
    }, 100);
  });

  reducedMotionQuery.addEventListener("change", (evt) => {
    prefersReduced = evt.matches;
  });

  // Initial render
  renderProjects("All");
  // Align sliding indicator after fonts/layout settle
  requestAnimationFrame(updateFilterIndicator);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      updateFilterIndicator();
      measureMetrics();
    });
  }
})();
