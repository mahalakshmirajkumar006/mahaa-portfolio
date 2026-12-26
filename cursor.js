/**
 * Particle cursor inspired by https://www.uixmat.dev/describe
 * - Full-viewport 2D additive-blended canvas
 * - Zero-lag glowing core (4.5px) + outer bloom aura (16px -> 34px on hover)
 * - 22 trailing micro-particles with staggered exponential smoothing
 * - Morphs into a rotating 22-particle ring (16px radius @ 1.1 rad/s) on interactive hover
 * - Contracts on press (45% ring shrink, core 4.5px -> 3.0px)
 * - Subtle magnetic pull (max 5px within 80px) on buttons/links
 * Color graded from cool ice-white (232,238,255) at rest to 93grados crimson (211,41,65) on hover.
 */
export function initParticleCursor() {
  if (typeof window === "undefined") return;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (coarse || reduced) return;

  document.documentElement.setAttribute("data-cursor", "particle");

  const canvas = document.createElement("canvas");
  canvas.id = "particle-cursor-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const DPR_CAP = 2;
  let width = 0;
  let height = 0;
  let dpr = 1;

  function resize() {
    dpr = Math.min(DPR_CAP, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  // Build reusable 64x64 radial-gradient glow sprite
  const spriteSize = 64;
  const spriteBase = document.createElement("canvas");
  spriteBase.width = spriteSize;
  spriteBase.height = spriteSize;
  const sbCtx = spriteBase.getContext("2d");
  const grad = sbCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.58)");
  grad.addColorStop(0.6, "rgba(255,255,255,0.14)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  sbCtx.fillStyle = grad;
  sbCtx.fillRect(0, 0, spriteSize, spriteSize);

  const tintCanvas = document.createElement("canvas");
  tintCanvas.width = spriteSize;
  tintCanvas.height = spriteSize;
  const tCtx = tintCanvas.getContext("2d");

  const PARTICLE_COUNT = 22;
  const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
    x: -200,
    y: -200,
    ease: 26 - (i / PARTICLE_COUNT) * 20,
    speed: 0.6 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
    size: 1.2 + Math.random() * 1.8,
    baseAlpha: 0.22 + 0.35 * (1 - i / PARTICLE_COUNT)
  }));

  let mouseX = -200;
  let mouseY = -200;
  let hasMoved = false;
  let pointerInside = false;
  let isHovering = false;
  let isPressed = false;
  let isTextField = false;

  // Smoothed blend states
  let visibility = 0; // h
  let hoverBlend = 0; // m
  let pressBlend = 0; // f

  // Color endpoints: ice-white -> crimson (#d32941); over light Resume card -> crisp black -> crimson!
  const restColor = [232, 238, 255];
  const restColorDark = [12, 12, 14];
  const hoverColor = [211, 41, 65];
  let lastTintKey = "";
  const resumeModalEl = document.getElementById("resume-modal");
  let overResumeCard = false;

  function updateTintedSprite(r, g, b) {
    const key = `${r},${g},${b}`;
    if (key === lastTintKey) return;
    lastTintKey = key;
    tCtx.clearRect(0, 0, spriteSize, spriteSize);
    tCtx.globalCompositeOperation = "source-over";
    tCtx.drawImage(spriteBase, 0, 0);
    tCtx.globalCompositeOperation = "source-in";
    tCtx.fillStyle = `rgb(${r},${g},${b})`;
    tCtx.fillRect(0, 0, spriteSize, spriteSize);
  }

  const INTERACTIVE_SELECTOR =
    'a, button, [role="button"], label, select, input[type="range"], .fan-card, .carousel-card, [data-magnetic]';

  // Magnetic pull tracking
  let magnetTargets = [];
  function refreshMagnetTargets() {
    magnetTargets = Array.from(
      document.querySelectorAll("a, button, [data-magnetic]")
    ).filter((el) => !el.classList.contains("no-magnet"));
  }
  refreshMagnetTargets();
  const mo = new MutationObserver(refreshMagnetTargets);
  mo.observe(document.body, { childList: true, subtree: true });

  function updateMagnets() {
    for (let i = 0; i < magnetTargets.length; i++) {
      const el = magnetTargets[i];
      if (!el.isConnected) continue;
      // Never magnetize hidden/inactive views or elements with pointer-events disabled
      if (el.closest(".route-view:not(.is-active)") || el.closest(".overlay-modal:not(.is-open)")) {
        if (el.style.translate) el.style.translate = "";
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const clampedX = Math.max(rect.left, Math.min(mouseX, rect.right));
      const clampedY = Math.max(rect.top, Math.min(mouseY, rect.bottom));
      const dx = mouseX - clampedX;
      const dy = mouseY - clampedY;
      const dist = Math.hypot(dx, dy);

      if (pointerInside && dist <= 72 && !isTextField) {
        const vx = mouseX - cx;
        const vy = mouseY - cy;
        const vLen = Math.hypot(vx, vy) || 1;
        const pull = 3.5 * Math.pow(1 - dist / 72, 1.6);
        el.style.translate = `${((vx / vLen) * pull).toFixed(2)}px ${((vy / vLen) * pull).toFixed(2)}px`;
      } else if (el.style.translate) {
        el.style.translate = "";
      }
    }
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      pointerInside = true;
      if (!hasMoved) {
        hasMoved = true;
        for (const p of particles) {
          p.x = mouseX;
          p.y = mouseY;
        }
      }
      const target = e.target;
      isTextField = !!target?.closest?.('input:not([type="range"]), textarea');
      isHovering = !!target?.closest?.(INTERACTIVE_SELECTOR) && !isTextField;
      overResumeCard = !!resumeModalEl?.classList.contains("is-open") && !!target?.closest?.(".resume-preview-card");
    },
    { passive: true }
  );

  document.documentElement.addEventListener("pointerleave", () => {
    pointerInside = false;
    isHovering = false;
    updateMagnets();
  });

  window.addEventListener("pointerdown", () => {
    isPressed = true;
  });
  window.addEventListener("pointerup", () => {
    isPressed = false;
  });
  window.addEventListener("blur", () => {
    pointerInside = false;
    isPressed = false;
  });

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const t = now * 0.001;

    const targetVis = pointerInside && !isTextField ? 1 : 0;
    visibility += (targetVis - visibility) * (1 - Math.exp(-10 * dt));
    hoverBlend += ((isHovering ? 1 : 0) - hoverBlend) * (1 - Math.exp(-9 * dt));
    pressBlend += ((isPressed ? 1 : 0) - pressBlend) * (1 - Math.exp(-18 * dt));

    updateMagnets();

    ctx.clearRect(0, 0, width, height);

    if (visibility > 0.005) {
      const m = hoverBlend;
      const f = pressBlend;
      const h = visibility;

      const resumeOpen = !!resumeModalEl?.classList.contains("is-open");
      const useDark = resumeOpen && overResumeCard;
      const baseRest = useDark ? restColorDark : restColor;
      const r = Math.round(baseRest[0] + (hoverColor[0] - baseRest[0]) * m);
      const g = Math.round(baseRest[1] + (hoverColor[1] - baseRest[1]) * m);
      const b = Math.round(baseRest[2] + (hoverColor[2] - baseRest[2]) * m);
      updateTintedSprite(r, g, b);

      // Use normal source-over blending with black ink over the white resume card;
      // keep additive "lighter" glow everywhere else!
      ctx.globalCompositeOperation = useDark ? "source-over" : "lighter";

      // 1) Outer bloom aura: 16px -> 34px on hover
      const auraRadius = 16 + 18 * m;
      ctx.globalAlpha = (0.14 + 0.3 * m) * h;
      ctx.drawImage(
        tintCanvas,
        mouseX - auraRadius,
        mouseY - auraRadius,
        auraRadius * 2,
        auraRadius * 2
      );

      // 2) 22 trailing / orbiting particles
      const ringRadius = (13 + 3 * m) * (1 - 0.45 * f);
      const jitter = (1 - m) * 3;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];
        const factor = 1 - Math.exp(-dt * (p.ease + 14 * m));

        const angle = (i / PARTICLE_COUNT) * Math.PI * 2 + 1.1 * t;
        const ringX = Math.cos(angle) * ringRadius * m;
        const ringY = Math.sin(angle) * ringRadius * m;
        const wanderX = Math.cos(t * p.speed + p.phase) * jitter;
        const wanderY = Math.sin(t * p.speed * 1.13 + p.phase) * jitter;

        const targetX = mouseX + ringX + wanderX;
        const targetY = mouseY + ringY + wanderY;

        p.x += (targetX - p.x) * factor;
        p.y += (targetY - p.y) * factor;

        const pRadius = p.size * (2.2 + 1.2 * m);
        ctx.globalAlpha = Math.min(1, (p.baseAlpha + 0.25 * m) * h);
        ctx.drawImage(
          tintCanvas,
          p.x - pRadius,
          p.y - pRadius,
          pRadius * 2,
          pRadius * 2
        );
      }

      // 3) Zero-lag core dot: 4.5px -> 3.0px on press
      const coreRadius = 4.5 - 1.5 * f;
      ctx.globalAlpha = 0.96 * h;
      ctx.drawImage(
        tintCanvas,
        mouseX - coreRadius,
        mouseY - coreRadius,
        coreRadius * 2,
        coreRadius * 2
      );

      // Reset composite mode for next frame clear
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
