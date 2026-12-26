import { PORTFOLIO_DATA } from "./data.js";
import { initWebGLBackground } from "./webgl-bg.js";
import { initParticleCursor } from "./cursor.js";
import { initFanCards } from "./fan-cards.js";
import { initWorkCarousel } from "./work-carousel.js";
import { initWebisoftScramble } from "./webisoft-stack.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildHeroWordmark() {
  const container = document.getElementById("logo-hero-glyphs");
  if (!container) return [];
  const text = PORTFOLIO_DATA.introWordmark; // "Mahaa R"
  container.innerHTML = Array.from(text)
    .map((ch, idx) => {
      if (ch === " ") {
        return `<span class="hero-glyph hero-glyph-space" data-idx="${idx}" aria-hidden="true">&nbsp;</span>`;
      }
      return `<span class="hero-glyph" data-idx="${idx}">${escapeHtml(ch)}</span>`;
    })
    .join("");
  return Array.from(container.querySelectorAll(".hero-glyph"));
}

function populateDynamicSections() {
  // Webisoft sticky stacked-card deck: HANDS-ON TRAINING (E/001 .. E/004)
  const expEl = document.getElementById("experience-list");
  if (expEl) {
    expEl.innerHTML = PORTFOLIO_DATA.experiences
      .map(
        (exp, i) => `
        <li class="ws-item" style="--stack-idx:${i};">
          <article class="ws-card">
            <div class="ws-col-idx">
              <span class="ws-code" data-scramble="E/00${i + 1}">E/00${i + 1}</span>
            </div>
            <div class="ws-col-title">
              <h4 class="ws-card-title">${exp.company}</h4>
              <div class="ws-card-sub">${exp.role}</div>
            </div>
            <div class="ws-col-body">
              <p class="ws-desc">
                <strong>${exp.status}</strong> &nbsp;·&nbsp; ${exp.dates} &nbsp;·&nbsp; ${exp.mode} (${exp.duration})
              </p>
              <ul class="ws-bullets">
                ${exp.activities.map((a) => `<li>${a}</li>`).join("")}
              </ul>
            </div>
            <div class="ws-col-badge">
              <span class="ws-media-label">${exp.domain.toUpperCase()}</span>
            </div>
          </article>
        </li>
      `
      )
      .join("");
  }

  // Webisoft sticky stacked-card deck: TECHNICAL EXPERTISE (S/001 .. S/004)
  const skillsEl = document.getElementById("skills-grid");
  if (skillsEl) {
    skillsEl.innerHTML = PORTFOLIO_DATA.skills
      .map(
        (group, i) => `
        <li class="ws-item" style="--stack-idx:${i};">
          <article class="ws-card">
            <div class="ws-col-idx">
              <span class="ws-code" data-scramble="S/00${i + 1}">S/00${i + 1}</span>
            </div>
            <div class="ws-col-title">
              <h3 class="ws-card-title">${group.category}</h3>
            </div>
            <div class="ws-col-body">
              <div class="ws-skills-inline">
                ${group.items
                  .map(
                    (item, idx) =>
                      `<span class="skill-word">${item}</span>${
                        idx < group.items.length - 1 ? `<span class="skill-sep">/</span>` : ""
                      }`
                  )
                  .join("")}
              </div>
            </div>
            <div class="ws-col-badge">
              <span class="ws-media-label">${String(group.items.length).padStart(2, "0")}<br />SKILLS</span>
            </div>
          </article>
        </li>
      `
      )
      .join("");
  }

  // Webisoft sticky stacked-card deck: CERTIFICATIONS (C/001 .. C/006)
  const certsEl = document.getElementById("certifications-list");
  if (certsEl) {
    certsEl.innerHTML = PORTFOLIO_DATA.certifications
      .map(
        (cert, i) => `
        <li class="ws-item" style="--stack-idx:${i};">
          <article class="ws-card">
            <div class="ws-col-idx">
              <span class="ws-code" data-scramble="C/00${i + 1}">C/00${i + 1}</span>
            </div>
            <div class="ws-col-title">
              <h4 class="ws-card-title">${cert.title}</h4>
              <div class="ws-card-sub">${cert.group}</div>
            </div>
            <div class="ws-col-body">
              <p class="ws-desc">${cert.issuer} &nbsp;·&nbsp; ${cert.date}</p>
              <div class="cert-layer-score">
                <span class="cert-score-label">${cert.scoreLabel}</span>
                <div class="cert-bar-track">
                  <div class="cert-bar-fill" style="--score-width:${cert.score}%"></div>
                </div>
              </div>
            </div>
            <div class="ws-col-badge">
              <span class="ws-media-label">${cert.scoreLabel}</span>
            </div>
          </article>
        </li>
      `
      )
      .join("");
  }

  // Inline Career Interests inside Contact stack
  const ciEl = document.getElementById("contact-interests");
  if (ciEl) {
    ciEl.innerHTML = PORTFOLIO_DATA.contact.interests
      .map((item, idx) => `<span>${item}</span>${idx < PORTFOLIO_DATA.contact.interests.length - 1 ? `<i>/</i>` : ""}`)
      .join("");
  }
}

function initResumeActions() {
  const modal = document.getElementById("resume-modal");
  const openBtn = document.getElementById("btn-download-resume");
  const closeBtn = document.getElementById("rm-close-btn");
  const downloadBtn = document.getElementById("rm-download-html");
  const printBtn = document.getElementById("rm-print-pdf");
  const previewEl = document.getElementById("resume-preview-content");

  const resumeMarkup = `
    <div class="res-header">
      <h2>${PORTFOLIO_DATA.fullName}</h2>
      <p class="res-role">${PORTFOLIO_DATA.role}</p>
      <p class="res-contact">${PORTFOLIO_DATA.contact.email} · ${PORTFOLIO_DATA.contact.location}</p>
    </div>
    <div class="res-block">
      <h3>PROFILE</h3>
      <p>${PORTFOLIO_DATA.heroBio}</p>
    </div>
    <div class="res-block">
      <h3>EDUCATION</h3>
      <p><strong>Bachelor of Engineering (B.E.) — Electronics &amp; Communication Engineering</strong><br/>K. Ramakrishnan College of Technology, Tiruchirappalli, Tamil Nadu, India (Third Year)</p>
    </div>
    <div class="res-block">
      <h3>PATENTS &amp; INNOVATIONS</h3>
      <ul>
        <li><strong>MOTOSURE AI</strong> — Sensorless Predictive Maintenance for VFD Motors</li>
        <li><strong>Hand-Free Cleaning Tissue</strong> — Three-Layer Innovative Hygiene and Cleaning Tissue</li>
        <li><strong>CORTIQ COMB</strong> — Integrated Scalp Sweat Biosensing</li>
      </ul>
    </div>
    <div class="res-block">
      <h3>EXPERIENCE</h3>
      <ul>
        ${PORTFOLIO_DATA.experiences
          .map((e) => `<li><strong>${e.company}</strong> — ${e.role} (${e.dates})</li>`)
          .join("")}
      </ul>
    </div>
    <div class="res-block">
      <h3>TECHNICAL EXPERTISE</h3>
      <p><strong>Languages:</strong> Python, C, Java, MATLAB<br/>
      <strong>VLSI &amp; Tools:</strong> Xilinx Vivado, Cadence Virtuoso, MATLAB / Simulink</p>
    </div>
    <div class="res-block">
      <h3>CERTIFICATIONS</h3>
      <ul>
        ${PORTFOLIO_DATA.certifications
          .map((c) => `<li><strong>${c.title}</strong> — ${c.issuer} (${c.scoreLabel})</li>`)
          .join("")}
      </ul>
    </div>
  `;

  if (previewEl) previewEl.innerHTML = resumeMarkup;

  openBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    modal?.classList.add("is-open");
    modal?.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  });

  function closeModal() {
    modal?.classList.remove("is-open");
    modal?.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  closeBtn?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  printBtn?.addEventListener("click", () => {
    const win = window.open("", "_blank", "width=820,height=980");
    if (!win) return;
    win.document.write(`<!doctype html><html><head><title>Mahalakshmi R — Resume</title><style>
      body{font-family:Helvetica,Arial,sans-serif;color:#111;background:#f5efe4;padding:42px;line-height:1.5;max-width:780px;margin:auto}
      h2{margin:0;font-size:28px;letter-spacing:1px} .res-role{margin:4px 0;color:#d32941;font-weight:600}
      .res-contact{margin:0 0 24px;color:#444;font-size:13px}
      h3{font-size:12px;letter-spacing:2px;border-bottom:1px solid #111;padding-bottom:4px;margin:20px 0 8px}
      ul{margin:6px 0;padding-left:18px} li{margin-bottom:4px}
    </style></head><body>${resumeMarkup}</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  });

  downloadBtn?.addEventListener("click", () => {
    const doc = `<!doctype html><html><head><meta charset="utf-8"><title>Mahalakshmi R — Resume</title><style>
      body{font-family:Helvetica,Arial,sans-serif;color:#111;background:#f5efe4;padding:48px;line-height:1.55;max-width:800px;margin:auto}
      h2{margin:0;font-size:30px;letter-spacing:1px} .res-role{margin:6px 0;color:#d32941;font-weight:600}
      .res-contact{margin:0 0 28px;color:#555;font-size:13px}
      h3{font-size:12px;letter-spacing:2.4px;border-bottom:1px solid #111;padding-bottom:4px;margin:22px 0 10px}
      ul{margin:6px 0;padding-left:18px} li{margin-bottom:5px}
    </style></head><body>${resumeMarkup}</body></html>`;
    const blob = new Blob([doc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Mahalakshmi_R_VLSI_Resume.html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

function initClock() {
  const el = document.getElementById("header-clock");
  if (!el) return;
  function update() {
    try {
      const ist = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }).format(new Date());
      el.textContent = `IST ${ist}`;
    } catch {
      el.textContent = `IST ${new Date().toTimeString().slice(0, 8)}`;
    }
  }
  update();
  setInterval(update, 1000);
}

function initDontTouch() {
  const btn = document.getElementById("dont-touch-btn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const broken = document.documentElement.getAttribute("data-broken") === "true";
    document.documentElement.setAttribute("data-broken", broken ? "false" : "true");
    btn.classList.toggle("is-active", !broken);
    btn.textContent = broken ? "DON'T TOUCH" : "FIX REALITY";
    if (broken) btn.blur();
  });
}

function initCopyEmail() {
  const btn = document.getElementById("copy-email-btn");
  const hint = document.getElementById("copy-email-hint");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(PORTFOLIO_DATA.contact.email);
      if (hint) {
        hint.textContent = "COPIED TO CLIPBOARD!";
        hint.classList.add("is-copied");
        setTimeout(() => {
          hint.textContent = PORTFOLIO_DATA.contact.email;
          hint.classList.remove("is-copied");
        }, 2000);
      }
    } catch {
      window.location.href = `mailto:${PORTFOLIO_DATA.contact.email}`;
    }
  });
}

function initMeterBars() {
  const container = document.getElementById("footer-meter-bars");
  if (!container) return;
  container.innerHTML = Array.from({ length: 10 }, () => `<span class="meter-bar"></span>`).join("");
}

function boot() {
  populateDynamicSections();
  initMeterBars();
  const glyphs = buildHeroWordmark();
  const webgl = initWebGLBackground();
  initParticleCursor();
  const fanCtrl = initFanCards(PORTFOLIO_DATA.aboutCards);

  let currentRoute = "home";
  let isTransitioning = false;
  let portalProgress = 0;

  initWorkCarousel(PORTFOLIO_DATA.workItems);
  initWebisoftScramble();
  initResumeActions();
  initClock();
  initDontTouch();
  initCopyEmail();

  const homeView = document.getElementById("view-home");
  const homeRunway = document.getElementById("home-scroll-runway");
  const logoHero = document.getElementById("logo-hero");
  const heroMeta = document.getElementById("hero-intro-meta");
  const heroLayer = document.getElementById("hero-layer");
  const portalCamera = document.getElementById("portal-camera");
  const portalRow = document.getElementById("portal-row");
  const portalHint = document.getElementById("portal-hint");
  const portalCards = Array.from(document.querySelectorAll(".portal-card"));
  const headerLogo = document.getElementById("header-center-logo");
  const backBtn = document.getElementById("header-back-btn");
  const statusWrap = document.getElementById("header-status-wrap");
  const progressFill = document.getElementById("js-progress-fill");
  const meterDeg = document.getElementById("footer-meter-deg");
  const meterBars = Array.from(document.querySelectorAll(".meter-bar"));
  const navLinks = Array.from(document.querySelectorAll(".top-nav-link"));

  const views = {
    home: homeView,
    about: document.getElementById("view-about"),
    work: document.getElementById("view-work"),
    skills: document.getElementById("view-skills"),
    contact: document.getElementById("view-contact")
  };

  // ZERO-GLITCH PORTAL HOVER: hitbox <button> stays 100% stationary while inner `.portal-card-visual` tilts & pops!
  portalCards.forEach((card, idx) => {
    const visual = card.querySelector(".portal-card-visual");
    card.addEventListener("pointerenter", () => {
      if (isTransitioning) return;
      portalRow?.classList.add("has-hover");
      portalCards.forEach((c, i) => {
        c.classList.toggle("is-hovered", i === idx);
        c.classList.toggle("is-dimmed", i !== idx);
      });
      webgl.setState({ dim: 1.15, scale: 1.2 });
    });

    card.addEventListener("pointermove", (e) => {
      if (isTransitioning || !visual) return;
      const r = card.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      visual.style.setProperty("--tilt-x", `${(-ny * 11).toFixed(2)}deg`);
      visual.style.setProperty("--tilt-y", `${(nx * 13).toFixed(2)}deg`);
    });

    card.addEventListener("pointerleave", () => {
      if (visual) {
        visual.style.setProperty("--tilt-x", "0deg");
        visual.style.setProperty("--tilt-y", "0deg");
      }
      portalRow?.classList.remove("has-hover");
      portalCards.forEach((c) => c.classList.remove("is-hovered", "is-dimmed"));
      if (currentRoute === "home" && !isTransitioning) {
        webgl.setState({ dim: 1.0 - portalProgress * 0.08, scale: 1.12 + portalProgress * 0.04 });
      }
    });
  });

  function updateProgressUI(norm) {
    const p = Math.max(0, Math.min(1, norm));
    if (progressFill) progressFill.style.transform = `scaleX(${p.toFixed(4)})`;
    if (meterDeg) meterDeg.textContent = `${String(Math.round(p * 93)).padStart(2, "0")}°`;
    meterBars.forEach((b, i) => b.classList.toggle("is-lit", i < Math.ceil(p * 10)));
  }

  function showRouteInstant(route) {
    currentRoute = route;
    document.body.setAttribute("data-route", route);

    Object.entries(views).forEach(([key, el]) => {
      if (!el) return;
      const active = key === route;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-hidden", active ? "false" : "true");
      if (active && key !== "home") el.scrollTop = 0;
    });

    const isSub = route !== "home";
    backBtn?.classList.toggle("is-visible", isSub);
    statusWrap?.classList.toggle("is-hidden", isSub);
    headerLogo?.classList.toggle("is-visible", isSub || portalProgress > 0.45);

    navLinks.forEach((lnk) => lnk.classList.toggle("is-active", lnk.dataset.routeTarget === route));

    if (route === "about") fanCtrl?.reset?.();
    if (isSub) updateProgressUI(0);
  }

  function navigateToRoute(targetRoute) {
    if (isTransitioning || targetRoute === currentRoute || !views[targetRoute]) return;
    isTransitioning = true;

    if (targetRoute === "home") {
      webgl.triggerVortex("home");
      webgl.setRoutePalette("home");
      webgl.setState({ zoom: 0.58, disperse: 0.66, scale: 1.1, dim: 0.95 });

      views[currentRoute]?.classList.add("is-exiting");
      setTimeout(() => {
        views[currentRoute]?.classList.remove("is-exiting");
        portalRow.style.transform = "";
        portalRow?.classList.remove("is-zooming", "has-hover");
        portalCards.forEach((c) => c.classList.remove("is-selected", "is-sibling", "is-hovered", "is-dimmed"));
        showRouteInstant("home");
        if (homeRunway && homeView) {
          homeView.scrollTop = Math.max(0, homeRunway.offsetHeight - window.innerHeight);
        }
        webgl.setState({ zoom: 0, disperse: 0.66, scale: 1.12, dim: 0.92 });
        setTimeout(() => { isTransitioning = false; }, 320);
      }, 420);
      return;
    }

    const cardIdx = portalCards.findIndex((c) => c.dataset.routeTarget === targetRoute);
    const comingFromHome = currentRoute === "home";
    // Exact center of each card in the 4-column horizontal row so we zoom STRAIGHT into the clicked card!
    const origins = ["12.5% 50%", "37.5% 50%", "62.5% 50%", "87.5% 50%"];
    const centerShift = ["37.5%", "12.5%", "-12.5%", "-37.5%"];
    const origin = origins[cardIdx] || "50% 50%";
    const shiftX = centerShift[cardIdx] || "0%";

    if (comingFromHome) {
      heroLayer?.classList.add("is-fading");
      portalHint?.classList.add("is-hidden");
      // Fade ALL sibling cards OUT completely immediately so NO other section name ever flashes!
      portalCards.forEach((c, i) => {
        c.classList.remove("is-hovered", "is-dimmed");
        c.classList.toggle("is-selected", i === cardIdx);
        c.classList.toggle("is-sibling", i !== cardIdx);
      });

      if (portalRow) {
        portalRow.style.transformOrigin = origin;
      }

      // Stage 2: Smooth silky zoom STRAIGHT into the clicked card toward the camera!
      requestAnimationFrame(() => {
        portalRow?.classList.add("is-zooming");
        if (portalRow) {
          portalRow.style.transform = `translate3d(${shiftX}, 0, 120px) scale(2.15)`;
        }
        webgl.setState({ zoom: 1.05, disperse: 0.72, scale: 1.24, dim: 0.95 });
      });
    } else {
      views[currentRoute]?.classList.add("is-exiting");
      webgl.setState({ zoom: 0.75, scale: 1.16, dim: 0.8 });
    }

    // Stage 3: Smooth curved dot vortex morph into destination section
    setTimeout(() => {
      webgl.triggerVortex(targetRoute);
      webgl.setRoutePalette(targetRoute);
    }, comingFromHome ? 280 : 120);

    // Stage 4: Reveal destination view smoothly with crisp high-contrast dimming on sphere
    setTimeout(() => {
      views[currentRoute]?.classList.remove("is-exiting");
      heroLayer?.classList.remove("is-fading");
      portalHint?.classList.remove("is-hidden");
      portalRow?.classList.remove("is-zooming", "has-hover");
      if (portalRow) {
        portalRow.style.transform = "";
        portalRow.style.transformOrigin = "";
      }
      portalCards.forEach((c) => c.classList.remove("is-selected", "is-sibling"));

      showRouteInstant(targetRoute);
      const destScale = targetRoute === "about" ? 0.96 : targetRoute === "work" ? 1.04 : targetRoute === "contact" ? 1.08 : 0.98;
      // Clean subtle dim so ALL text inside every section reads razor-sharp over vibrant dots!
      const destDim = targetRoute === "about" ? 0.44 : targetRoute === "work" ? 0.46 : targetRoute === "skills" ? 0.42 : 0.5;
      webgl.setState({ disperse: 0.0, zoom: 0.0, scale: destScale, dim: destDim });

      setTimeout(() => { isTransitioning = false; }, 280);
    }, comingFromHome ? 680 : 420);
  }

  document.querySelectorAll("[data-route-target]").forEach((el) => {
    el.addEventListener("click", () => {
      const target = el.dataset.routeTarget;
      if (target) navigateToRoute(target);
    });
  });
  document.querySelectorAll("[data-portal-jump]").forEach((el) => {
    el.addEventListener("click", () => {
      const target = el.dataset.portalJump;
      if (target) navigateToRoute(target);
    });
  });
  backBtn?.addEventListener("click", () => navigateToRoute("home"));
  headerLogo?.addEventListener("click", () => {
    if (currentRoute !== "home") navigateToRoute("home");
    else homeView?.scrollTo({ top: 0, behavior: "smooth" });
  });

  // One-by-one background dot color transitions on scroll!
  const SCROLL_COLOR_STOPS = {
    home: [
      [224, 0, 27],   // Crimson Red
      [236, 38, 114], // Hot Pink / Magenta
      [34, 197, 94]   // Emerald Green
    ],
    work: [
      [34, 197, 94],  // Emerald Green
      [6, 182, 212],  // Cyan / Teal
      [139, 92, 246], // Royal Violet
      [245, 158, 11]  // Amber Gold
    ],
    skills: [
      [244, 63, 94],  // Rose Crimson
      [99, 102, 241], // Deep Indigo
      [234, 179, 8]   // Warm Gold
    ],
    about: [
      [232, 38, 122], // Magenta
      [20, 184, 166]  // Teal
    ],
    contact: [
      [211, 41, 65],  // Crimson
      [232, 195, 145] // Warm Beige Gold
    ]
  };

  function sampleStopColor(stops, norm) {
    if (!stops?.length) return [224, 0, 27];
    const t = Math.max(0, Math.min(1, norm)) * (stops.length - 1);
    const i0 = Math.floor(t);
    const i1 = Math.min(stops.length - 1, i0 + 1);
    const f = t - i0;
    return [
      Math.round(stops[i0][0] + (stops[i1][0] - stops[i0][0]) * f),
      Math.round(stops[i0][1] + (stops[i1][1] - stops[i0][1]) * f),
      Math.round(stops[i0][2] + (stops[i1][2] - stops[i0][2]) * f)
    ];
  }

  Object.entries(views).forEach(([key, el]) => {
    if (!el || key === "home") return;
    el.addEventListener(
      "scroll",
      () => {
        if (currentRoute !== key) return;
        const max = Math.max(1, el.scrollHeight - el.clientHeight);
        const norm = el.scrollTop / max;
        updateProgressUI(norm);
        webgl.setColor(sampleStopColor(SCROLL_COLOR_STOPS[key], norm));
      },
      { passive: true }
    );
  });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  window.addEventListener(
    "pointermove",
    (e) => {
      tmx = (e.clientX / window.innerWidth - 0.5) * 2;
      tmy = (e.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true }
  );
  document.documentElement.addEventListener("pointerleave", () => {
    tmx = 0;
    tmy = 0;
  });

  const aboutDeckEl = document.querySelector(".about-deck-screen");
  const workOrbitEl = document.querySelector(".work-orbit-stage");
  const portalVisuals = portalCards.map((c) => c.querySelector(".portal-card-visual")).filter(Boolean);

  // Per-glyph multi-direction intro assembly state (flies from different directions & joins into "Mahaa R"!)
  const ASSEMBLY_VECTORS = [
    { x: -340, y: -260, r: -28 }, // M: top-left
    { x: -90,  y:  320, r:  22 }, // a: bottom
    { x:  40,  y: -310, r: -16 }, // h: top
    { x:  190, y:  290, r:  20 }, // a: bottom-right
    { x: -180, y:  240, r: -22 }, // a: bottom-left
    { x:  0,   y:    0, r:   0 }, // (space)
    { x:  360, y: -230, r:  26 }  // R: top-right
  ];
  const introStart = performance.now();
  const introDone = reducedMotion;

  // Per-glyph propagande.studio localized cursor-touch dissolve fade & auto-recovery trail!
  const glyphFade = glyphs.map(() => 0); // 0 = solid, 1 = faded/dissolved
  let cursorClientX = -9999;
  let cursorClientY = -9999;
  let lastCursorX = -9999;
  let lastCursorY = -9999;
  let cursorSpeed = 0;

  window.addEventListener(
    "pointermove",
    (e) => {
      cursorClientX = e.clientX;
      cursorClientY = e.clientY;
      if (lastCursorX > -5000) {
        const moveDist = Math.hypot(cursorClientX - lastCursorX, cursorClientY - lastCursorY);
        cursorSpeed = Math.min(1, cursorSpeed + moveDist * 0.04);
      }
      lastCursorX = cursorClientX;
      lastCursorY = cursorClientY;
    },
    { passive: true }
  );

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const swayEase = 1 - Math.exp(-3.4 * dt);
    mx += (tmx - mx) * swayEase;
    my += (tmy - my) * swayEase;
    cursorSpeed = Math.max(0, cursorSpeed - dt * 1.9);

    // Intro entrance progress (0 -> 1 over ~1.35s)
    const elapsedIntro = (now - introStart) / 1000;
    const introActive = !introDone && elapsedIntro < 1.85;

    // Strong dramatic 93grados damped cursor sway across the whole portfolio!
    if (!reducedMotion) {
      document.documentElement.style.setProperty("--sway-x", `${(-mx * 24).toFixed(1)}px`);
      document.documentElement.style.setProperty("--sway-y", `${(-my * 14).toFixed(1)}px`);
      document.documentElement.style.setProperty("--sway-roll", `${(my * 3.2).toFixed(2)}deg`);
    }

    if (currentRoute === "home" && !isTransitioning && homeView && homeRunway) {
      const maxScroll = Math.max(1, homeRunway.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, homeView.scrollTop / maxScroll));
      portalProgress = p;
      updateProgressUI(p);

      // Straight "Mahaa R" at rest (center cursor -> 0deg), strong 93grados ±9.3° roll & sway on move!
      if (logoHero) {
        const upY = -p * 240;
        const rotX = reducedMotion ? 0 : p * 48;
        const scale = 1 - p * 0.14;
        const swayX = reducedMotion ? 0 : -mx * 34 * (1 - p * 0.35);
        const swayY = reducedMotion ? 0 : -my * 20 * (1 - p * 0.35);
        const swayRoll = reducedMotion ? 0 : my * 9.3 * (1 - p * 0.65);
        logoHero.style.transform = `translate3d(calc(-50% + ${swayX.toFixed(1)}px), calc(-50% + ${upY.toFixed(1)}px + ${swayY.toFixed(1)}px), 0) perspective(760px) rotateX(${rotX.toFixed(2)}deg) rotateZ(${swayRoll.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        logoHero.style.opacity = p > 0.88 ? "0" : "1";
      }

      const total = glyphs.length;
      glyphs.forEach((g, idx) => {
        // 1) Multi-direction fly-in assembly on initial load
        let inX = 0, inY = 0, inR = 0, inOp = 1;
        if (introActive) {
          const delay = idx * 0.085;
          const localIn = Math.max(0, Math.min(1, (elapsedIntro - delay) / 0.98));
          // Silky expo-out easing so letters decelerate smoothly and lock together!
          const easeOut = 1 - Math.pow(1 - localIn, 4);
          const rem = 1 - easeOut;
          const vec = ASSEMBLY_VECTORS[idx % ASSEMBLY_VECTORS.length];
          inX = vec.x * rem;
          inY = vec.y * rem;
          inR = vec.r * rem;
          inOp = Math.min(1, localIn * 2.2);
        }

        // 2) Propagande.studio localized cursor-touch fade & automatic ~1.3s recovery trail!
        if (!reducedMotion && p < 0.18 && !introActive) {
          const gr = g.getBoundingClientRect();
          const gx = gr.left + gr.width * 0.5;
          const gy = gr.top + gr.height * 0.5;
          const dist = Math.hypot(cursorClientX - gx, cursorClientY - gy);
          const radius = Math.max(90, gr.width * 1.45);
          if (dist < radius) {
            const prox = 1 - dist / radius;
            const impulse = prox * (0.55 + cursorSpeed * 0.55);
            glyphFade[idx] = Math.min(1, Math.max(glyphFade[idx], impulse));
          }
        }
        // Automatic smooth recovery back to crisp solid warm beige (~1.3s!)
        glyphFade[idx] = Math.max(0, glyphFade[idx] - dt * 0.88);
        const touchFadeOp = 1 - glyphFade[idx] * 0.86;
        // Grainy dither-inspired stipple mask intensity via subtle contrast drop + letter dissolve
        g.classList.toggle("is-dissolving", glyphFade[idx] > 0.18);
        g.style.setProperty("--dissolve", glyphFade[idx].toFixed(3));

        // 3) Existing 93grados staggered scroll-up dissolve
        const revIdx = total - 1 - idx;
        const start = 0.05 + revIdx * 0.06;
        const span = 0.34;
        const local = Math.max(0, Math.min(1, (p - start) / span));
        const eased = local * local * (3 - 2 * local);
        const gy = -eased * 125;
        const gRot = reducedMotion ? 0 : eased * 58;

        g.style.transform = `translate3d(${inX.toFixed(1)}px, calc(${inY.toFixed(1)}px + ${gy.toFixed(1)}%), 0) rotateX(${gRot.toFixed(1)}deg) rotateZ(${inR.toFixed(2)}deg)`;
        g.style.opacity = Math.max(0, inOp * (1 - eased) * touchFadeOp).toFixed(3);
      });

      if (heroMeta) {
        const metaIntro = introDone ? 1 : Math.max(0, Math.min(1, (elapsedIntro - 0.72) / 0.6));
        const metaIntroEase = 1 - Math.pow(1 - metaIntro, 3);
        const metaScrollOp = Math.max(0, 1 - Math.max(0, (p - 0.03) / 0.24));
        const metaSwayX = reducedMotion ? 0 : -mx * 24;
        const metaSwayY = reducedMotion ? 0 : -my * 12;
        heroMeta.style.opacity = (metaIntroEase * metaScrollOp).toFixed(3);
        heroMeta.style.transform = `translate3d(calc(-50% + ${metaSwayX.toFixed(1)}px), ${(-p * 95 + metaSwayY + (1 - metaIntroEase) * 28).toFixed(1)}px, 0) rotateZ(${(reducedMotion ? 0 : my * 2.8).toFixed(2)}deg)`;
        heroMeta.style.pointerEvents = metaIntroEase * metaScrollOp < 0.1 ? "none" : "auto";
      }

      headerLogo?.classList.toggle("is-visible", p > 0.45);

      // Keep `<button>` hitboxes 100% stationary while swaying inner `.portal-card-visual` strongly!
      if (portalCamera) {
        const cardP = Math.max(0, Math.min(1, (p - 0.34) / 0.48));
        const easedCard = cardP * cardP * (3 - 2 * cardP);
        portalCamera.style.opacity = easedCard.toFixed(3);
        portalCamera.style.transform = `translate3d(0, ${((1 - easedCard) * 75).toFixed(1)}px, 0)`;
        portalCamera.style.pointerEvents = easedCard > 0.4 ? "auto" : "none";
      }
      if (!reducedMotion) {
        portalVisuals.forEach((v) => {
          v.style.setProperty("--sway-x", `${(-mx * 28).toFixed(1)}px`);
          v.style.setProperty("--sway-y", `${(-my * 16).toFixed(1)}px`);
          v.style.setProperty("--sway-roll", `${(my * 6.4).toFixed(2)}deg`);
        });
      }

      if (!portalRow?.classList.contains("has-hover")) {
        webgl.setState({
          disperse: Math.min(0.66, p * 0.7),
          scale: 1.12 + p * 0.04,
          dim: 1.0 - p * 0.08,
          zoom: 0
        });
        webgl.setColor(sampleStopColor(SCROLL_COLOR_STOPS.home, p));
      }
    } else if (!reducedMotion && !isTransitioning) {
      // Vivid cursor sway on ABOUT fan deck & WORK Earth orbit!
      if (currentRoute === "about" && aboutDeckEl) {
        aboutDeckEl.style.transform = `translate3d(${(-mx * 30).toFixed(1)}px, ${(-my * 18).toFixed(1)}px, 0) rotateZ(${(my * 4.2).toFixed(2)}deg)`;
      }
      if (currentRoute === "work" && workOrbitEl) {
        workOrbitEl.style.transform = `translate3d(${(-mx * 28).toFixed(1)}px, ${(-my * 16).toFixed(1)}px, 0) rotateZ(${(my * 3.8).toFixed(2)}deg)`;
      }
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  showRouteInstant("home");
  webgl.setRoutePalette("home");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
