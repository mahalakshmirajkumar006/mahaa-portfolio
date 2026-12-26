/**
 * Webisoft Services-style sticky stacked-card controller:
 * - Pure CSS `position: sticky` drives the exact +76px header-strip layer-by-layer cascade
 * - Cards remain 100% TRANSPARENT (zero opaque boxes!) so the moving WebGL dot sphere glows behind all text
 * - Smoothly fades out a card's lower body/badge as the next sticky card rises over it,
 *   preventing overlapping text bleed-through while keeping its crisp header tab visible!
 * - Drives Webisoft text-scramble micro-animation on entry and card/CTA hover
 */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*";

export function scrambleText(el, finalText, durationMs = 420) {
  if (!el || !finalText) return;
  const start = performance.now();
  function frame(now) {
    const p = Math.min(1, (now - start) / durationMs);
    const resolved = Math.floor(p * finalText.length);
    let out = "";
    for (let i = 0; i < finalText.length; i++) {
      const ch = finalText[i];
      if (ch === " " || ch === "/" || ch === "·" || i < resolved) out += ch;
      else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    }
    el.textContent = out;
    if (p < 1) requestAnimationFrame(frame);
    else el.textContent = finalText;
  }
  requestAnimationFrame(frame);
}

export function initWebisoftScramble() {
  document.querySelectorAll(".ws-card").forEach((card) => {
    const code = card.querySelector(".ws-code");
    if (!code) return;
    const original = code.dataset.scramble || code.textContent.trim();
    code.dataset.scramble = original;
    card.addEventListener("pointerenter", () => scrambleText(code, original, 360));
  });

  document.querySelectorAll(".ws-cta").forEach((btn) => {
    const label = btn.querySelector("span");
    if (!label) return;
    const original = btn.dataset.scramble || label.textContent.trim();
    btn.addEventListener("pointerenter", () => scrambleText(label, original, 360));
  });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const code = entry.target.querySelector(".ws-code");
            if (code && !code.dataset.scrambledOnce) {
              code.dataset.scrambledOnce = "1";
              scrambleText(code, code.dataset.scramble || code.textContent.trim(), 500);
            }
          }
        });
      },
      { threshold: 0.25 }
    );
    document.querySelectorAll(".ws-card").forEach((c) => io.observe(c));
  }

  // Smooth transparent body-fade sync: when card[i+1] rises over card[i],
  // card[i]'s lower body & badge fade cleanly to 0 while its header strip stays pinned!
  const lists = Array.from(document.querySelectorAll(".ws-stack-list")).map((ul) => ({
    viewEl: ul.closest(".route-view"),
    items: Array.from(ul.querySelectorAll(".ws-item")).map((li) => ({
      li,
      sub: li.querySelector(".ws-card-sub"),
      body: li.querySelector(".ws-col-body"),
      badge: li.querySelector(".ws-col-badge")
    }))
  }));

  function updateStackOpacity() {
    for (const group of lists) {
      if (!group.viewEl || !group.viewEl.classList.contains("is-active")) continue;
      const items = group.items;
      for (let i = 0; i < items.length; i++) {
        const cur = items[i];
        const next = items[i + 1];
        let bodyOp = 1;
        if (next) {
          const curRect = cur.li.getBoundingClientRect();
          const nextRect = next.li.getBoundingClientRect();
          const overlapStart = curRect.top + 320;
          const overlapEnd = curRect.top + 96;
          const raw = (nextRect.top - overlapEnd) / Math.max(1, overlapStart - overlapEnd);
          bodyOp = Math.max(0, Math.min(1, raw));
        }
        if (cur.body) {
          cur.body.style.opacity = bodyOp.toFixed(3);
          cur.body.style.pointerEvents = bodyOp > 0.85 ? "auto" : "none";
          cur.body.style.visibility = bodyOp < 0.04 ? "hidden" : "visible";
        }
        if (cur.sub) cur.sub.style.opacity = bodyOp.toFixed(3);
        if (cur.badge) {
          cur.badge.style.opacity = bodyOp.toFixed(3);
          cur.badge.style.visibility = bodyOp < 0.04 ? "hidden" : "visible";
        }
      }
    }
    requestAnimationFrame(updateStackOpacity);
  }
  requestAnimationFrame(updateStackOpacity);
}
