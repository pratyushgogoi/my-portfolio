/* ==========================================================================
   Hero Interactive Force-Directed Node-Link Graph
   Pure black & white canvas with elastic spring physics, hover focus,
   touch-safe dragging, off-screen pausing, and reduced-motion support.
   ========================================================================== */

(function () {
  "use strict";

  const canvas = document.getElementById("hero-graph-canvas");
  if (!canvas) return;
  const stage = canvas.closest(".graph-stage");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReduced = reducedMotionQuery.matches;

  const ALL_NODES = [
    { id: "pratyush", label: "Pratyush", central: true, mobile: true, angle: 0, dist: 0, size: 8.5 },
    { id: "electronics", label: "Electronics", mobile: true, angle: -2.45, dist: 0.72, size: 5.5 },
    { id: "arduino", label: "Arduino", mobile: true, angle: -1.65, dist: 0.62, size: 5.5 },
    { id: "embedded", label: "Embedded Systems", mobile: true, angle: -0.78, dist: 0.78, size: 5.5 },
    { id: "robotics", label: "Robotics", mobile: true, angle: 0.12, dist: 0.82, size: 5.5 },
    { id: "aiml", label: "AI/ML", mobile: true, angle: 1.05, dist: 0.72, size: 5.2 },
    { id: "python", label: "Python", mobile: true, angle: 1.98, dist: 0.66, size: 5.0 },
    { id: "cpp", label: "C/C++", mobile: false, angle: -0.15, dist: 0.44, size: 4.8 },
    { id: "webdev", label: "Web Dev", mobile: false, angle: 2.75, dist: 0.84, size: 5.0 },
    { id: "github", label: "GitHub", mobile: false, angle: 2.42, dist: 0.46, size: 4.8 },
    { id: "gaming", label: "Gaming", mobile: false, angle: 3.38, dist: 0.76, size: 4.8 }
  ];

  const ALL_LINKS = [
    // Core connections to Pratyush
    ["pratyush", "electronics", 0.55],
    ["pratyush", "arduino", 0.55],
    ["pratyush", "embedded", 0.55],
    ["pratyush", "robotics", 0.55],
    ["pratyush", "aiml", 0.52],
    ["pratyush", "python", 0.52],
    ["pratyush", "cpp", 0.48],
    ["pratyush", "webdev", 0.45],
    ["pratyush", "github", 0.45],
    ["pratyush", "gaming", 0.45],

    // Related domain connections
    ["electronics", "arduino", 0.85],
    ["electronics", "embedded", 0.85],
    ["arduino", "embedded", 0.8],
    ["arduino", "robotics", 0.78],
    ["embedded", "robotics", 0.82],
    ["embedded", "cpp", 0.85],
    ["arduino", "cpp", 0.7],
    ["robotics", "aiml", 0.78],
    ["robotics", "python", 0.7],
    ["aiml", "python", 0.88],
    ["python", "cpp", 0.65],
    ["python", "webdev", 0.6],
    ["webdev", "github", 0.88],
    ["python", "github", 0.72],
    ["gaming", "aiml", 0.58],
    ["gaming", "cpp", 0.62],
    ["gaming", "webdev", 0.55]
  ];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let isMobile = false;

  let nodes = [];
  let links = [];
  let adjacency = new Map();

  let pointer = { x: -9999, y: -9999, active: false, type: "mouse" };
  let hoveredNode = null;
  let draggedNode = null;
  let dragOffset = { x: 0, y: 0 };
  let activePointerId = null;

  let inView = true;
  let tabVisible = !document.hidden;
  let rafId = null;
  let time = 0;
  let hasInteracted = false;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function markInteracted() {
    if (!hasInteracted && stage) {
      hasInteracted = true;
      stage.classList.add("is-interacted");
    }
  }

  function buildGraph() {
    isMobile = width < 620;
    const prevPositions = new Map(nodes.map((n) => [n.id, { x: n.x, y: n.y }]));

    const specs = ALL_NODES.filter((n) => !isMobile || n.mobile);
    const idSet = new Set(specs.map((s) => s.id));

    const cx = width * 0.5;
    const cy = height * 0.48;
    const rx = isMobile ? width * 0.36 : Math.min(width * 0.42, 410);
    const ry = isMobile ? height * 0.36 : Math.min(height * 0.38, 170);

    nodes = specs.map((spec, idx) => {
      const anchorX = cx + Math.cos(spec.angle) * rx * spec.dist;
      const anchorY = cy + Math.sin(spec.angle) * ry * spec.dist;
      const prev = prevPositions.get(spec.id);

      return {
        id: spec.id,
        label: spec.label,
        central: !!spec.central,
        baseRadius: isMobile ? spec.size * 0.92 : spec.size,
        radius: isMobile ? spec.size * 0.92 : spec.size,
        anchorX,
        anchorY,
        x: prev ? clamp(prev.x, 40, width - 40) : anchorX,
        y: prev ? clamp(prev.y, 34, height - 34) : anchorY,
        vx: 0,
        vy: 0,
        phase: idx * 1.37 + 0.4,
        speed: 0.35 + (idx % 5) * 0.08,
        highlight: 0,
        dim: 0,
        grow: 0
      };
    });

    const nodeById = new Map(nodes.map((n) => [n.id, n]));
    adjacency = new Map(nodes.map((n) => [n.id, new Set()]));

    links = ALL_LINKS.filter(([a, b]) => idSet.has(a) && idSet.has(b)).map(([a, b, strength]) => {
      const source = nodeById.get(a);
      const target = nodeById.get(b);
      adjacency.get(a).add(b);
      adjacency.get(b).add(a);

      const dx = target.anchorX - source.anchorX;
      const dy = target.anchorY - source.anchorY;
      const restLength = Math.max(70, Math.hypot(dx, dy));

      return {
        source,
        target,
        strength,
        restLength,
        isSpoke: source.central || target.central
      };
    });

    // Clear stale references if node was filtered out on resize
    if (hoveredNode && !nodeById.has(hoveredNode.id)) hoveredNode = null;
    if (draggedNode && !nodeById.has(draggedNode.id)) draggedNode = null;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    buildGraph();
    render();
  }

  function findClosestNode(px, py, maxDist) {
    let best = null;
    let bestDist = maxDist;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const d = Math.hypot(px - n.x, py - n.y);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  function updatePhysics(dt) {
    if (!prefersReduced) {
      time += dt;
    }

    const activeNode = draggedNode || hoveredNode;
    const activeNeighbors = activeNode ? adjacency.get(activeNode.id) : null;

    // Reset gentle force accumulators implicitly via direct velocity updates
    const marginX = isMobile ? 54 : 74;
    const marginY = isMobile ? 36 : 44;

    // 1. Anchor pull + idle drift + subtle cursor magnetic shift
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];

      if (n === draggedNode) {
        n.vx = 0;
        n.vy = 0;
        continue;
      }

      const driftX = prefersReduced ? 0 : Math.sin(time * n.speed + n.phase) * 14;
      const driftY = prefersReduced ? 0 : Math.cos(time * n.speed * 0.85 + n.phase * 1.4) * 10;

      const targetX = n.anchorX + driftX;
      const targetY = n.anchorY + driftY;

      const pull = n.central ? 0.045 : 0.018;
      n.vx += (targetX - n.x) * pull;
      n.vy += (targetY - n.y) * pull;

      // Subtle magnetic shift when cursor moves near a node
      if (pointer.active && !draggedNode && pointer.type === "mouse") {
        const dx = pointer.x - n.x;
        const dy = pointer.y - n.y;
        const dist = Math.hypot(dx, dy);
        const reach = isMobile ? 85 : 120;
        if (dist > 1 && dist < reach) {
          const factor = (1 - dist / reach) * 0.55;
          n.vx += (dx / dist) * factor;
          n.vy += (dy / dist) * factor;
        }
      }
    }

    // 2. Elastic springs along links (so neighbors follow dragged nodes smoothly)
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      const a = link.source;
      const b = link.target;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const diff = dist - link.restLength;

      const isDraggingLink = a === draggedNode || b === draggedNode;
      const stiffness = isDraggingLink ? 0.095 * link.strength : 0.022 * link.strength;
      const force = diff * stiffness;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;

      if (a !== draggedNode) {
        a.vx += fx;
        a.vy += fy;
      }
      if (b !== draggedNode) {
        b.vx -= fx;
        b.vy -= fy;
      }
    }

    // 3. Soft pairwise repulsion so labels stay readable
    const minSep = isMobile ? 76 : 108;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        if (dist < minSep) {
          const push = ((minSep - dist) / minSep) * 0.9;
          const fx = (dx / dist) * push;
          const fy = (dy / dist) * push;
          if (a !== draggedNode) {
            a.vx -= fx;
            a.vy -= fy;
          }
          if (b !== draggedNode) {
            b.vx += fx;
            b.vy += fy;
          }
        }
      }
    }

    // 4. Integrate velocity with smooth damping & animate visual states
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];

      if (n !== draggedNode) {
        n.vx *= 0.86;
        n.vy *= 0.86;
        n.x += n.vx;
        n.y += n.vy;

        // Soft boundary keep-in
        if (n.x < marginX) n.vx += (marginX - n.x) * 0.14;
        if (n.x > width - marginX) n.vx += (width - marginX - n.x) * 0.14;
        if (n.y < marginY) n.vy += (marginY - n.y) * 0.14;
        if (n.y > height - marginY) n.vy += (height - marginY - n.y) * 0.14;
      }

      const isActive = n === activeNode;
      const isNeighbor = activeNeighbors ? activeNeighbors.has(n.id) : false;

      const targetHighlight = isActive ? 1 : isNeighbor ? 0.72 : 0;
      const targetDim = activeNode && !isActive && !isNeighbor ? 1 : 0;
      const targetGrow = isActive ? 1 : isNeighbor ? 0.35 : 0;

      const lerpRate = prefersReduced ? 1 : 0.14;
      n.highlight += (targetHighlight - n.highlight) * lerpRate;
      n.dim += (targetDim - n.dim) * lerpRate;
      n.grow += (targetGrow - n.grow) * lerpRate;
      n.radius = n.baseRadius * (1 + n.grow * 0.58);
    }
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    const activeNode = draggedNode || hoveredNode;

    // Draw links
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      const a = link.source;
      const b = link.target;

      const isActiveLink = activeNode && (a === activeNode || b === activeNode);
      let alpha;
      let lineWidth;

      if (activeNode) {
        if (isActiveLink) {
          alpha = link.isSpoke ? 0.78 : 0.92;
          lineWidth = link.isSpoke ? 1.25 : 1.5;
        } else {
          alpha = 0.045;
          lineWidth = 0.75;
        }
      } else {
        alpha = link.isSpoke ? 0.16 : 0.24;
        lineWidth = link.isSpoke ? 0.85 : 1;
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = lineWidth;
      if (isActiveLink) {
        ctx.shadowColor = "rgba(255, 255, 255, 0.55)";
        ctx.shadowBlur = 10;
      }
      ctx.stroke();
      ctx.restore();
    }

    // Draw nodes (non-central first, active/central on top)
    const drawOrder = nodes.slice().sort((a, b) => {
      const scoreA = (a === activeNode ? 4 : 0) + (a.central ? 2 : 0) + a.highlight;
      const scoreB = (b === activeNode ? 4 : 0) + (b.central ? 2 : 0) + b.highlight;
      return scoreA - scoreB;
    });

    for (let i = 0; i < drawOrder.length; i++) {
      const n = drawOrder[i];
      const baseAlpha = n.central ? 1 : 0.86;
      const alpha = clamp(baseAlpha * (1 - n.dim * 0.72) + n.highlight * 0.2, 0.16, 1);

      // Soft radial aura
      const auraRadius = n.radius * (n.central ? 4.4 : 3.2) + n.highlight * 14;
      const auraAlpha = n.central ? 0.22 + n.highlight * 0.22 : 0.08 + n.highlight * 0.28;
      const grad = ctx.createRadialGradient(n.x, n.y, n.radius * 0.3, n.x, n.y, auraRadius);
      grad.addColorStop(0, `rgba(255, 255, 255, ${(auraAlpha * (1 - n.dim * 0.65)).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");

      ctx.beginPath();
      ctx.arc(n.x, n.y, auraRadius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle outer ring for central or active node
      if (n.central || n.highlight > 0.25) {
        const ringRadius = n.radius + 5 + n.highlight * 4;
        const ringAlpha = n.central ? 0.32 * (1 - n.dim * 0.5) + n.highlight * 0.55 : n.highlight * 0.65;
        ctx.beginPath();
        ctx.arc(n.x, n.y, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = n === activeNode ? 1.1 : 0.8;
        ctx.stroke();
      }

      // Node core
      ctx.save();
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      if (n.central || n.highlight > 0.15) {
        ctx.shadowColor = "rgba(255, 255, 255, 0.9)";
        ctx.shadowBlur = n.central ? 16 : 12 + n.highlight * 10;
      }
      ctx.fill();
      ctx.restore();

      // Node label
      const fontSize = n.central
        ? isMobile ? 12 : 13.5
        : isMobile ? 9.5 : 10.5;
      const labelOffsetY = n.radius + (n.central ? 18 : 14);
      const labelAlpha = clamp((n.central ? 0.96 : 0.68) * (1 - n.dim * 0.72) + n.highlight * 0.38, 0.16, 1);

      ctx.save();
      ctx.font = n.central || n === activeNode
        ? `600 ${fontSize}px "Space Grotesk", sans-serif`
        : `400 ${fontSize}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (n === activeNode || n.highlight > 0.5) {
        ctx.shadowColor = "rgba(255, 255, 255, 0.85)";
        ctx.shadowBlur = 10;
      }
      ctx.fillStyle = `rgba(255, 255, 255, ${labelAlpha.toFixed(3)})`;
      ctx.fillText(n.label, n.x, n.y + labelOffsetY);
      ctx.restore();
    }
  }

  function loop() {
    if (!inView || !tabVisible) {
      rafId = null;
      return;
    }

    updatePhysics(0.016);
    render();

    if (prefersReduced && !draggedNode && !hoveredNode) {
      rafId = null;
      return;
    }

    rafId = requestAnimationFrame(loop);
  }

  function ensureRunning() {
    if (!rafId && inView && tabVisible) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function getPointerCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: evt.clientX - rect.left,
      y: evt.clientY - rect.top
    };
  }

  // Pointer Events (touch-safe so vertical page scrolling is never blocked)
  canvas.addEventListener("pointermove", (evt) => {
    const pos = getPointerCoords(evt);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.active = true;
    pointer.type = evt.pointerType || "mouse";

    if (draggedNode && evt.pointerId === activePointerId) {
      const pad = 28;
      draggedNode.x = clamp(pos.x + dragOffset.x, pad, width - pad);
      draggedNode.y = clamp(pos.y + dragOffset.y, pad, height - pad);
      ensureRunning();
      return;
    }

    if (pointer.type === "mouse") {
      const hitRadius = isMobile ? 42 : 52;
      hoveredNode = findClosestNode(pos.x, pos.y, hitRadius);
      canvas.classList.toggle("is-hovering", !!hoveredNode);
      if (hoveredNode) markInteracted();
      ensureRunning();
    }
  });

  canvas.addEventListener("pointerdown", (evt) => {
    const pos = getPointerCoords(evt);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.active = true;
    pointer.type = evt.pointerType || "mouse";

    const hitRadius = evt.pointerType === "touch" ? 34 : 36;
    const hit = findClosestNode(pos.x, pos.y, hitRadius);

    // Only capture pointer if the user actually pressed directly on a node.
    // Touching empty canvas space passes straight through to vertical page scroll.
    if (!hit) {
      hoveredNode = null;
      return;
    }

    draggedNode = hit;
    hoveredNode = hit;
    activePointerId = evt.pointerId;
    dragOffset.x = hit.x - pos.x;
    dragOffset.y = hit.y - pos.y;

    canvas.style.touchAction = "none";
    canvas.classList.add("is-dragging");
    canvas.setPointerCapture(evt.pointerId);
    markInteracted();
    ensureRunning();
  });

  function endDrag(evt) {
    if (evt && activePointerId !== null && evt.pointerId !== activePointerId) return;
    if (draggedNode) {
      if (canvas.hasPointerCapture(activePointerId)) {
        canvas.releasePointerCapture(activePointerId);
      }
      draggedNode = null;
      activePointerId = null;
      canvas.style.touchAction = "pan-y";
      canvas.classList.remove("is-dragging");
      if (pointer.type !== "mouse") {
        hoveredNode = null;
      }
      ensureRunning();
    }
  }

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  canvas.addEventListener("pointerleave", () => {
    if (!draggedNode) {
      pointer.active = false;
      hoveredNode = null;
      canvas.classList.remove("is-hovering");
      ensureRunning();
    }
  });

  // Pause when off-screen
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        if (inView) {
          ensureRunning();
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(canvas);
  }

  // Pause when tab hidden
  document.addEventListener("visibilitychange", () => {
    tabVisible = !document.hidden;
    if (tabVisible) ensureRunning();
  });

  // Respect reduced-motion changes
  reducedMotionQuery.addEventListener("change", (evt) => {
    prefersReduced = evt.matches;
    if (prefersReduced) {
      updatePhysics(0);
      render();
    } else {
      ensureRunning();
    }
  });

  // Debounced resize
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      ensureRunning();
    }, 120);
  });

  resize();
  ensureRunning();
})();
