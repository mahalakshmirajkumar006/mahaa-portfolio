import { renderProjectVisual } from "./project-visuals.js";

/**
 * Continuous 3D Orbital "Earth-Style" Work Carousel (93grados.com/work style)
 * - ZERO prev/next/inspect buttons!
 * - All projects orbit continuously around a 3D globe/cylinder like Earth rotating in space
 * - Driven smoothly by vertical mouse-wheel scrolling, pointer drag, AND gentle idle auto-rotation
 * - Front-facing project is full brightness/scale & crisp color; flanking/back projects turn
 *   warm muted grayscale and curve seamlessly behind the sphere
 * - Click any project directly to open its freestyle case-study overlay
 */
export function initWorkCarousel(items) {
  const viewWork = document.getElementById("view-work");
  const track = document.getElementById("work-carousel-track");
  const titleEl = document.getElementById("work-active-title");
  const labelEl = document.getElementById("work-active-label");
  const subEl = document.getElementById("work-active-sub");
  const countEl = document.getElementById("work-active-count");
  const filterBtns = Array.from(document.querySelectorAll(".work-filter-btn"));
  const modal = document.getElementById("project-modal");
  const modalBody = document.getElementById("project-modal-body");

  if (!track || !items?.length) return { getActiveAccentRgb: () => [211, 41, 65] };

  let filtered = [...items];
  // Continuous orbital angle in "item index" units (wraps infinitely!)
  let anglePos = 0;
  let targetAngle = 0;
  let activeIndex = 0;
  let isDragging = false;
  let isHoveringStage = false;
  let dragStartX = 0;
  let lastDragTime = 0;
  let velocity = 0;
  let moved = false;

  const paletteCycle = ["#d32941", "#e8dcc8", "#b91c1c", "#d32941", "#c8b99e"];

  function wrapIndex(i, len) {
    return ((i % len) + len) % len;
  }

  function renderTrack() {
    track.innerHTML = filtered
      .map(
        (item, idx) => `
          <article class="orbit-card" data-index="${idx}" data-id="${item.id}" role="button" tabindex="0" aria-label="Open ${item.title}">
            <div class="orbit-card-media">
              ${renderProjectVisual(item.id, paletteCycle[idx % paletteCycle.length])}
            </div>
            <div class="orbit-card-index">${item.code} · ${item.year}</div>
          </article>
        `
      )
      .join("");

    const cards = Array.from(track.querySelectorAll(".orbit-card"));
    cards.forEach((card, idx) => {
      card.addEventListener("click", () => {
        if (moved) return;
        openDetailModal(filtered[idx], idx);
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openDetailModal(filtered[idx], idx);
        }
      });
    });
  }

  function updateOverlayMeta(idx) {
    const item = filtered[idx];
    if (!item) return;
    if (titleEl) {
      titleEl.textContent = item.shortTitle;
      titleEl.classList.remove("title-swap");
      void titleEl.offsetWidth;
      titleEl.classList.add("title-swap");
    }
    if (labelEl) labelEl.textContent = item.label;
    if (subEl) subEl.textContent = item.subtitle;
    if (countEl) {
      countEl.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(filtered.length).padStart(2, "0")}`;
    }
  }

  function openDetailModal(item, idx) {
    if (!modal || !modalBody || !item) return;
    const nextIdx = (idx + 1) % filtered.length;
    const nextItem = filtered[nextIdx];

    modalBody.innerHTML = `
      <div class="pm-top-bar">
        <span class="pm-kicker">${item.label}</span>
        <button type="button" class="pm-close" id="pm-close-btn" aria-label="Close project details">
          <span>CLOSE</span>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M2 2L14 14M14 2L2 14" stroke="currentColor" stroke-width="1.6"/></svg>
        </button>
      </div>

      <h2 class="pm-title">${item.title}</h2>
      <p class="pm-subtitle">${item.subtitle}</p>

      <div class="pm-hero-visual">
        ${renderProjectVisual(item.id, "#d32941")}
      </div>

      <div class="pm-grid">
        <div class="pm-col-main">
          <div class="pm-section-label">OVERVIEW</div>
          <p class="pm-summary">${item.summary}</p>
          <div class="pm-section-label" style="margin-top:2rem;">${item.highlightsHeading.toUpperCase()}</div>
          <ul class="pm-highlights">
            ${item.highlights.map((h) => `<li>${h}</li>`).join("")}
          </ul>
        </div>
        <aside class="pm-col-side">
          <div class="pm-section-label">CLASSIFICATION</div>
          <div class="pm-side-val">${item.year}</div>
          <div class="pm-section-label" style="margin-top:1.75rem;">DOMAIN / TECHNOLOGIES</div>
          <div class="pm-domain-list">
            ${item.domain
              .map(
                (d, i) =>
                  `<span style="opacity:${Math.max(0.4, 1 - i * 0.14).toFixed(2)}">${d}</span>`
              )
              .join("")}
          </div>
        </aside>
      </div>

      <button type="button" class="pm-next" id="pm-next-btn">
        <span class="pm-next-kicker">NEXT IN ORBIT</span>
        <span class="pm-next-row">
          <span class="pm-next-title">${nextItem.shortTitle}</span>
          <span class="pm-next-arrow">↗</span>
        </span>
      </button>
    `;

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    modalBody.scrollTop = 0;
    document.getElementById("pm-close-btn")?.addEventListener("click", closeDetailModal);
    document.getElementById("pm-next-btn")?.addEventListener("click", () => {
      targetAngle += 1;
      openDetailModal(nextItem, nextIdx);
    });
  }

  function closeDetailModal() {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeDetailModal();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal?.classList.contains("is-open")) closeDetailModal();
  });

  // Filter toggles
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      filtered = mode === "patents" ? items.filter((it) => it.type === "patent-project") : [...items];
      anglePos = 0;
      targetAngle = 0;
      activeIndex = 0;
      renderTrack();
      updateOverlayMeta(0);
    });
  });

  // Hover pauses gentle auto-orbit so clicking is effortless
  const stage = track.parentElement;
  stage?.addEventListener("pointerenter", () => { isHoveringStage = true; });
  stage?.addEventListener("pointerleave", () => { isHoveringStage = false; });

  // Vertical wheel scrolling rotates the Earth-style orbital ring while inside the stage area!
  stage?.addEventListener(
    "wheel",
    (e) => {
      if (!viewWork?.classList.contains("is-active")) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        targetAngle += e.deltaX * 0.0022;
      } else {
        targetAngle += e.deltaY * 0.002;
      }
      velocity = 0;
    },
    { passive: true }
  );

  // Horizontal pointer drag across the orbital globe
  stage?.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    isDragging = true;
    moved = false;
    dragStartX = e.clientX;
    lastDragTime = performance.now();
    velocity = 0;
    stage.classList.add("is-grabbing");
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 5) moved = true;
    const now = performance.now();
    const dt = Math.max(8, now - lastDragTime);
    const deltaAngle = -dx / (window.innerWidth < 768 ? 180 : 300);
    targetAngle += deltaAngle;
    velocity = deltaAngle / (dt / 1000);
    dragStartX = e.clientX;
    lastDragTime = now;
  });

  window.addEventListener("pointerup", () => {
    if (!isDragging) return;
    isDragging = false;
    stage?.classList.remove("is-grabbing");
    if (Math.abs(velocity) > 0.25) {
      targetAngle += velocity * 0.22;
    }
  });

  renderTrack();
  updateOverlayMeta(0);

  // Continuous 3D Earth-style orbital ring loop
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = performance.now();
  function animate(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    // Gentle continuous Earth-like rotation when user is viewing Work & not dragging/hovering
    if (
      !reducedMotion &&
      viewWork?.classList.contains("is-active") &&
      !isDragging &&
      !isHoveringStage &&
      !modal?.classList.contains("is-open")
    ) {
      targetAngle += dt * 0.22;
    }

    const ease = 1 - Math.exp(-6.8 * dt);
    anglePos += (targetAngle - anglePos) * ease;

    const len = filtered.length;
    const nearest = wrapIndex(Math.round(anglePos), len);
    if (nearest !== activeIndex) {
      activeIndex = nearest;
      updateOverlayMeta(activeIndex);
    }

    const cardEls = Array.from(track.querySelectorAll(".orbit-card"));
    const radiusX = window.innerWidth < 640 ? 195 : window.innerWidth < 1024 ? 310 : 455;
    const radiusZ = window.innerWidth < 640 ? 160 : window.innerWidth < 1024 ? 250 : 360;

    for (let i = 0; i < cardEls.length; i++) {
      const el = cardEls[i];
      // Circular orbital angle around Y axis (0 = front center facing user!)
      const theta = ((i - anglePos) / len) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta); // 1 = front, -1 = back

      const x = sinT * radiusX;
      const y = -sinT * 18 + (1 - cosT) * 14; // slight Earth axial tilt!
      const z = (cosT - 0.15) * radiusZ;
      const rotY = (theta * 180) / Math.PI;
      const normFront = (cosT + 1) * 0.5; // 0 = far back, 1 = dead front

      const scale = 0.58 + normFront * 0.48;
      const op = 0.16 + Math.pow(normFront, 1.35) * 0.84;
      const gray = 1 - Math.pow(normFront, 2.2);
      const bright = 0.42 + normFront * 0.62;

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      el.style.opacity = op.toFixed(3);
      el.style.filter = `grayscale(${gray.toFixed(3)}) brightness(${bright.toFixed(3)})`;
      el.style.zIndex = String(Math.round(normFront * 100));
      el.classList.toggle("is-front", i === activeIndex);
    }

    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  return {
    getActiveAccentRgb: () => [211, 41, 65]
  };
}
