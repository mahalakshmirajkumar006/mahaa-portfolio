/**
 * Circular-arc Fan Deck (exact motion mechanics from https://www.samuclima.com/en/#about)
 * Runs cleanly inside the dedicated `#view-about` SPA route panel so wheel, drag, click,
 * arrow buttons, and dot pills smoothly fan & cycle all 7 profile cards over the
 * magenta/teal 93grados WebGL curl-noise shell!
 */
export function initFanCards(cardsData) {
  const viewPanel = document.getElementById("view-about");
  const runway = document.getElementById("about-deck-runway");
  const container = document.getElementById("fan-cards-container");
  const dotsContainer = document.getElementById("fan-dots");
  const counterEl = document.getElementById("fan-counter");

  if (!container || !cardsData?.length) return { reset: () => {} };

  const count = cardsData.length;
  const maxIndex = count - 1;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  container.innerHTML = cardsData
    .map((card, i) => {
      const bodyHtml = (card.body || []).map((p) => `<p>${p}</p>`).join("");
      const listHtml = card.list
        ? `<ul class="fan-list">${card.list.map((item) => `<li>${item}</li>`).join("")}</ul>`
        : "";
      const tagsHtml = card.tags
        ? `<div class="fan-tags">${card.tags.map((t) => `<span>${t}</span>`).join("")}</div>`
        : "";
      const metaHtml = card.meta ? `<div class="fan-meta">${card.meta}</div>` : "";
      const subtitleHtml = card.subtitle ? `<div class="fan-subtitle">${card.subtitle}</div>` : "";

      return `
        <article class="fan-card" data-index="${i}" role="button" tabindex="0" aria-label="${card.category}: ${card.title}">
          <div class="fan-card-inner">
            <div class="fan-card-top">
              <span class="fan-index">${card.index}</span>
              <span class="fan-badge">${card.badge}</span>
            </div>
            <div class="fan-card-cat">${card.category}</div>
            <h3 class="fan-title">${card.title}</h3>
            ${subtitleHtml}
            <div class="fan-body">${bodyHtml}${listHtml}</div>
            <div class="fan-footer">
              ${metaHtml}
              ${tagsHtml}
            </div>
          </div>
          <div class="fan-tint" aria-hidden="true"></div>
        </article>
      `;
    })
    .join("");

  if (dotsContainer) {
    dotsContainer.innerHTML = cardsData
      .map(
        (c, i) =>
          `<button class="fan-dot" type="button" data-index="${i}" aria-label="Show ${c.category}">${c.index}</button>`
      )
      .join("");
  }

  const cardEls = Array.from(container.querySelectorAll(".fan-card"));
  const dotEls = dotsContainer ? Array.from(dotsContainer.querySelectorAll(".fan-dot")) : [];

  function readConfig() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w > 900) {
      return {
        angleStep: 5.8,
        baseY: 58,
        liftY: -10,
        activeScale: h >= 820 ? 1.04 : 1.01,
        inactiveScale: 0.86,
        spread: 4,
        maxBlur: 3.8,
        dragStep: 95
      };
    }
    return {
      angleStep: 7.2,
      baseY: 42,
      liftY: -10,
      activeScale: 1.0,
      inactiveScale: 0.84,
      spread: 3.5,
      maxBlur: 2.6,
      dragStep: 64
    };
  }

  let cfg = readConfig();
  window.addEventListener("resize", () => {
    cfg = readConfig();
  });

  let pos = 0;
  let target = 0;
  let activeIndex = 0;
  let isDragging = false;
  let startX = 0;
  let lastX = 0;
  let lastMoveTime = 0;
  let velocity = 0;
  let moved = false;

  function dwell(raw) {
    const fl = Math.floor(raw);
    const frac = raw - fl;
    const t = Math.max(0, Math.min(1, (frac - 0.16) / 0.68));
    return fl + t * t * (3 - 2 * t);
  }

  function goTo(index) {
    const clamped = Math.max(0, Math.min(maxIndex, index));
    if (viewPanel && runway && runway.offsetHeight > viewPanel.clientHeight + 40) {
      const span = Math.max(1, runway.offsetHeight - viewPanel.clientHeight);
      const frac = clamped / maxIndex;
      viewPanel.scrollTo({
        top: frac * span,
        behavior: reducedMotion ? "auto" : "smooth"
      });
    } else {
      target = clamped;
    }
  }

  function syncFromScroll() {
    if (!viewPanel || !runway || !viewPanel.classList.contains("is-active")) return;
    const span = runway.offsetHeight - viewPanel.clientHeight;
    if (span <= 20) return;
    const p = Math.max(0, Math.min(1, viewPanel.scrollTop / span));
    target = Math.max(0, Math.min(maxIndex, dwell(p * maxIndex)));
  }

  // Pointer drag / click
  container.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    isDragging = true;
    moved = false;
    startX = e.clientX;
    lastX = e.clientX;
    lastMoveTime = performance.now();
    velocity = 0;
    container.classList.add("is-grabbing");
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 6) moved = true;

    const now = performance.now();
    const dt = Math.max(8, now - lastMoveTime);
    velocity = (lastX - e.clientX) / dt;
    lastX = e.clientX;
    lastMoveTime = now;

    let next = target + (startX - e.clientX) / cfg.dragStep;
    startX = e.clientX;
    if (next < 0) next = -Math.sqrt(-next) * 0.35;
    if (next > maxIndex) next = maxIndex + Math.sqrt(next - maxIndex) * 0.35;
    target = next;
  });

  window.addEventListener("pointerup", () => {
    if (!isDragging) return;
    isDragging = false;
    container.classList.remove("is-grabbing");
    if (moved) {
      const fling = Math.max(-1.4, Math.min(1.4, velocity * 140));
      target = Math.max(0, Math.min(maxIndex, Math.round(target + fling)));
    }
  });

  cardEls.forEach((el, i) => {
    el.addEventListener("click", () => {
      if (moved) return;
      goTo(i);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        goTo(i);
      }
    });
  });

  dotEls.forEach((dot, i) => {
    dot.addEventListener("click", () => goTo(i));
  });

  document.getElementById("fan-prev")?.addEventListener("click", () => goTo(activeIndex - 1));
  document.getElementById("fan-next")?.addEventListener("click", () => goTo(activeIndex + 1));

  function render() {
    const nearest = Math.max(0, Math.min(maxIndex, Math.round(pos)));
    if (nearest !== activeIndex) activeIndex = nearest;
    if (counterEl) {
      counterEl.textContent = `${String(nearest + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;
    }
    dotEls.forEach((d, idx) => d.classList.toggle("is-active", idx === nearest));

    for (let i = 0; i < count; i++) {
      const el = cardEls[i];
      const offset = i - pos;
      const abs = Math.abs(offset);
      const t = Math.max(0, 1 - abs);
      const f = abs >= 1 ? 0 : t * t * (3 - 2 * t);

      const y = cfg.baseY + cfg.liftY * f;
      const rot = offset * cfg.angleStep * (1 - f);
      const scale = cfg.inactiveScale + (cfg.activeScale - cfg.inactiveScale) * f;
      // Zero CSS blur so ALL About card contents stay razor-sharp & crystal clear!
      const tintDepth = Math.min(0.48, abs * 0.14) * (1 - f);
      const opacity = Math.max(0.92, 1 - abs * 0.02);
      const z = 200 - Math.round(abs * 10);

      // Snap exact scale(1) on active resting card for crispest subpixel text rendering
      const crispScale = Math.abs(offset) < 0.02 ? 1.0 : scale;
      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${crispScale.toFixed(3)})`;
      el.style.filter = "none";
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(z);
      el.style.setProperty("--crimson-depth", tintDepth.toFixed(3));
      el.classList.toggle("is-active", i === nearest);
    }
  }

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!isDragging) syncFromScroll();
    if (reducedMotion) {
      pos = target;
    } else {
      const k = 1 - Math.exp(-dt * 9);
      pos = Math.abs(target - pos) < 0.0005 ? target : pos + (target - pos) * k;
    }
    render();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return {
    reset: () => goTo(0)
  };
}
