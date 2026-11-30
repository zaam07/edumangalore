document.documentElement.classList.add("has-js");
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const hoverCapableQuery = window.matchMedia("(hover: hover)");

// Ensure page reload/initial load starts at the Hero section (top of page) unless an anchor hash is present
if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}
if (!window.location.hash) {
  window.scrollTo(0, 0);
}
window.addEventListener("pageshow", () => {
  if (!window.location.hash) {
    window.scrollTo(0, 0);
  }
});

/* ==========================================================================
   1. Responsive Navigation Controller (Navbar + Popover + Anchor Fallback)
   ========================================================================== */
function initNavbar() {
  const header = document.getElementById("site-header");
  const inner = header.querySelector(".header-inner");
  const siteMenu = document.getElementById("site-menu");
  const menuButton = header.querySelector(".menu-button");
  const dropdownItems = Array.from(header.querySelectorAll(".nav-dropdown"));

  if (!header || !siteMenu || !menuButton) return;

  let lastMeasuredWidth = 0;

  function syncMenuExpanded() {
    const isOpen = siteMenu.matches(":popover-open") || siteMenu.classList.contains(":popover-open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
  }

  siteMenu.addEventListener("toggle", syncMenuExpanded);

  function positionFallbackDropdown(trigger, submenu) {
    if (CSS.supports("position-area", "block-end")) return;
    const tRect = trigger.getBoundingClientRect();
    const sRect = submenu.getBoundingClientRect();
    const gap = 8;

    let top = tRect.bottom + gap;
    if (top + sRect.height > window.innerHeight - 12 && tRect.top - sRect.height - gap > 12) {
      top = tRect.top - sRect.height - gap;
    }
    const left = Math.max(12, Math.min(tRect.left, window.innerWidth - sRect.width - 12));
    submenu.style.top = `${top}px`;
    submenu.style.left = `${left}px`;
  }

  function syncDropdowns(wide) {
    for (const item of dropdownItems) {
      const trigger = item.querySelector(".dropdown-trigger");
      const submenu = item.querySelector(".dropdown-list");

      if (wide) {
        submenu.setAttribute("popover", "auto");
        submenu.hidden = false;
      } else {
        if (submenu.matches(":popover-open") || submenu.classList.contains(":popover-open")) {
          submenu.hidePopover?.();
        }
        submenu.removeAttribute("popover");
        submenu.style.top = "";
        submenu.style.left = "";
        submenu.hidden = true;
      }
      trigger.setAttribute("aria-expanded", "false");
    }
  }

  function syncNavLayout(forceMeasure = false) {
    const currentWidth = header.clientWidth;
    const currentlyWide = header.classList.contains("is-wide");

    if (!currentlyWide && !forceMeasure && currentWidth <= lastMeasuredWidth) {
      return;
    }

    const wasMenuOpen =
      siteMenu.matches(":popover-open") || siteMenu.classList.contains(":popover-open");

    header.classList.add("is-measuring", "is-wide");
    if (siteMenu.hasAttribute("popover")) {
      if (wasMenuOpen) siteMenu.hidePopover?.();
      siteMenu.removeAttribute("popover");
    }

    const fitsWide = inner.scrollWidth <= inner.clientWidth + 1;

    if (fitsWide) {
      header.classList.add("is-wide");
      syncDropdowns(true);
    } else {
      header.classList.remove("is-wide");
      siteMenu.setAttribute("popover", "auto");
      syncDropdowns(false);
      if (wasMenuOpen) {
        siteMenu.showPopover?.();
      }
    }

    lastMeasuredWidth = currentWidth;
    requestAnimationFrame(() => {
      header.classList.remove("is-measuring");
    });
  }

  for (const item of dropdownItems) {
    const trigger = item.querySelector(".dropdown-trigger");
    const submenu = item.querySelector(".dropdown-list");
    let isHoverPreview = false;

    submenu.addEventListener("toggle", (event) => {
      const open = event.newState === "open";
      trigger.setAttribute("aria-expanded", String(open));
      if (!open) {
        isHoverPreview = false;
      } else if (header.classList.contains("is-wide")) {
        positionFallbackDropdown(trigger, submenu);
      }
    });

    trigger.addEventListener("click", (event) => {
      if (header.classList.contains("is-wide")) {
        if (isHoverPreview) {
          event.preventDefault();
          isHoverPreview = false;
        }
        return;
      }
      const willOpen = submenu.hidden;
      submenu.hidden = !willOpen;
      trigger.setAttribute("aria-expanded", String(willOpen));
    });

    item.addEventListener("pointerenter", (event) => {
      if (!header.classList.contains("is-wide")) return;
      if (!hoverCapableQuery.matches || event.pointerType === "touch") return;
      if (!submenu.matches(":popover-open") && !submenu.classList.contains(":popover-open")) {
        isHoverPreview = true;
        try {
          submenu.showPopover({ source: trigger });
        } catch {
          submenu.showPopover?.();
        }
      }
    });

    item.addEventListener("pointerleave", () => {
      if (!header.classList.contains("is-wide")) return;
      if (isHoverPreview) {
        isHoverPreview = false;
        submenu.hidePopover?.();
      }
    });

    item.addEventListener("focusout", (event) => {
      if (!header.classList.contains("is-wide")) return;
      if (event.relatedTarget && !item.contains(event.relatedTarget)) {
        isHoverPreview = false;
        submenu.hidePopover?.();
      }
    });
  }

  // Notifications popover aria-expanded sync
  const notifyBtn = document.getElementById("notifications-btn");
  const notifyPanel = document.getElementById("notifications-panel");
  if (notifyBtn && notifyPanel) {
    notifyPanel.addEventListener("toggle", (event) => {
      notifyBtn.setAttribute("aria-expanded", String(event.newState === "open"));
    });
  }

  // Close mobile popover when a nav link is clicked
  siteMenu.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link && !header.classList.contains("is-wide")) {
      siteMenu.hidePopover?.();
    }
  });

  const ro = new ResizeObserver(() => syncNavLayout());
  ro.observe(header);
  ro.observe(siteMenu);

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => syncNavLayout(true));
  }
  syncNavLayout(true);
}

/* ==========================================================================
   2. Interactive Dotted / Grid MANGALORE Watermark Canvas
   ========================================================================== */
function initWatermarkCanvas() {
  const hero = document.getElementById("hero") || document.querySelector(".hero-section") || document.querySelector(".hero");
  const stage = document.querySelector(".watermark-stage");
  const canvas = document.getElementById("watermark-canvas") || document.getElementById("mangalore-canvas");
  if (!hero || !stage || !canvas) return;

  const ctx = canvas.getContext("2d");
  let particles = [];
  let cols = 0;
  let rows = 0;
  let gridIndexMap = new Int32Array(0);
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const pointer = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    active: false,
  };

  let rafId = null;

  function buildParticles() {
    const rect = stage.getBoundingClientRect();
    width = Math.max(300, Math.floor(rect.width));
    height = Math.max(100, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Offscreen mask for "MANGALORE"
    const off = document.createElement("canvas");
    off.width = width;
    off.height = height;
    const octx = off.getContext("2d");

    // Fit "MANGALORE" boldly across ~94% of the hero width
    const fontFamily = '"Plus Jakarta Sans", "Inter", system-ui, sans-serif';
    let fontSize = Math.floor(width * 0.148);
    octx.font = `800 ${fontSize}px ${fontFamily}`;
    const targetWidth = width * 0.92;
    const measured = octx.measureText("MANGALORE").width;
    if (measured > 0) {
      fontSize = Math.floor(fontSize * (targetWidth / measured));
    }
    fontSize = Math.min(fontSize, Math.floor(height * 0.88));

    octx.font = `800 ${fontSize}px ${fontFamily}`;
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.fillStyle = "#000000";
    octx.fillText("MANGALORE", width / 2, height * 0.52);

    const imgData = octx.getImageData(0, 0, width, height).data;

    // Grid spacing adapts cleanly across mobile & desktop
    const step = width < 640 ? 4 : width < 1024 ? 6 : 7;
    cols = Math.ceil(width / step);
    rows = Math.ceil(height / step);
    gridIndexMap = new Int32Array(cols * rows).fill(-1);
    particles = [];

    for (let r = 0; r < rows; r++) {
      const y = r * step + step * 0.5;
      const iy = Math.min(height - 1, Math.floor(y));
      for (let c = 0; c < cols; c++) {
        const x = c * step + step * 0.5;
        const ix = Math.min(width - 1, Math.floor(x));
        const alpha = imgData[(iy * width + ix) * 4 + 3];
        if (alpha > 90) {
          // Atmospheric fade toward left/right & bottom edges matching design
          const nx = Math.abs(x / width - 0.5) * 2;
          const ny = y / height;
          const fade = Math.max(0.32, 1 - nx * 0.32 - ny * 0.22);

          const idx = particles.length;
          gridIndexMap[r * cols + c] = idx;
          particles.push({
            hx: x,
            hy: y,
            x,
            y,
            vx: 0,
            vy: 0,
            col: c,
            row: r,
            baseRadius: width < 640 ? 1.2 : 1.5,
            baseAlpha: fade * (width < 640 ? 0.46 : 0.38),
            hoverGlow: 0,
          });
        }
      }
    }

    drawFrame(true);
  }

  function drawFrame(staticOnly = false) {
    ctx.clearRect(0, 0, width, height);

    const isReduced = reducedMotionQuery.matches;
    const interactRadius = width < 640 ? 95 : 155;
    const interactRadiusSq = interactRadius * interactRadius;
    let needsMoreFrames = false;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (!staticOnly && !isReduced && pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;

        if (distSq < interactRadiusSq && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - dist / interactRadius;
          const eased = falloff * falloff;

          // Smooth outward radial push + subtle swirl wave
          const inv = 1 / dist;
          const nx = dx * inv;
          const ny = dy * inv;
          const pushForce = eased * 18;
          const swirlForce = eased * 7;

          p.vx += (nx * pushForce - ny * swirlForce + pointer.vx * 0.08 * eased) * 0.16;
          p.vy += (ny * pushForce + nx * swirlForce + pointer.vy * 0.08 * eased) * 0.16;
          p.hoverGlow = Math.min(1, p.hoverGlow + eased * 0.35);
        }
      }

      // Spring back smoothly to home grid position
      const homeDx = p.hx - p.x;
      const homeDy = p.hy - p.y;

      p.vx = (p.vx + homeDx * 0.075) * 0.82;
      p.vy = (p.vy + homeDy * 0.075) * 0.82;
      p.x += p.vx;
      p.y += p.vy;
      p.hoverGlow *= 0.92;

      if (
        Math.abs(p.vx) > 0.02 ||
        Math.abs(p.vy) > 0.02 ||
        Math.abs(homeDx) > 0.05 ||
        Math.abs(homeDy) > 0.05 ||
        p.hoverGlow > 0.02
      ) {
        needsMoreFrames = true;
      }
    }

    // Draw subtle architectural grid lines between neighboring dots (signature look)
    ctx.lineWidth = 0.65;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const lineAlpha = Math.min(0.24, p.baseAlpha * 0.45 + p.hoverGlow * 0.12);
      ctx.strokeStyle = `rgba(74, 134, 232, ${lineAlpha.toFixed(3)})`;

      if (p.col + 1 < cols) {
        const rightIdx = gridIndexMap[p.row * cols + (p.col + 1)];
        if (rightIdx !== -1) {
          const rP = particles[rightIdx];
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(rP.x, rP.y);
          ctx.stroke();
        }
      }
      if (p.row + 1 < rows) {
        const downIdx = gridIndexMap[(p.row + 1) * cols + p.col];
        if (downIdx !== -1) {
          const dP = particles[downIdx];
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(dP.x, dP.y);
          ctx.stroke();
        }
      }
    }

    // Draw crisp dots on top of grid intersections
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const radius = p.baseRadius + p.hoverGlow * 1.1;
      const dotAlpha = Math.min(0.82, p.baseAlpha + p.hoverGlow * 0.48);

      ctx.fillStyle = `rgba(47, 114, 234, ${dotAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if ((pointer.active || needsMoreFrames) && !isReduced) {
      rafId = requestAnimationFrame(() => drawFrame(false));
    } else {
      rafId = null;
    }
  }

  function kickAnimation() {
    if (reducedMotionQuery.matches) return;
    if (!rafId) {
      rafId = requestAnimationFrame(() => drawFrame(false));
    }
  }

  hero.addEventListener("pointermove", (event) => {
    const rect = stage.getBoundingClientRect();
    const nx = event.clientX - rect.left;
    const ny = event.clientY - rect.top;

    pointer.vx = Math.max(-30, Math.min(30, nx - pointer.x));
    pointer.vy = Math.max(-30, Math.min(30, ny - pointer.y));
    pointer.x = nx;
    pointer.y = ny;
    pointer.active = true;
    kickAnimation();
  });

  hero.addEventListener("pointerleave", () => {
    pointer.active = false;
    pointer.vx = 0;
    pointer.vy = 0;
    kickAnimation();
  });

  const ro = new ResizeObserver(() => buildParticles());
  ro.observe(stage);

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => buildParticles());
  }
  buildParticles();
}

/* ==========================================================================
   3. Dynamic Changing Hero Headline Text Animation
   ========================================================================== */
function initDynamicHeadline() {
  const container = document.getElementById("dynamic-headline");
  const toggleBtn = document.getElementById("motion-toggle-btn");
  if (!container || !toggleBtn) return;

  const phrases = [
    "in Mangalore",
    "for Your Future",
    "for Top Careers",
    "with Aid & Grants",
  ];

  const pauseIcon = toggleBtn.querySelector(".pause-icon");
  const playIcon = toggleBtn.querySelector(".play-icon");
  const labelSpan = toggleBtn.querySelector(".visually-hidden");

  let index = 0;
  let userPaused = false;
  let timerId = null;

  function updateToggleUI(paused) {
    pauseIcon.hidden = paused;
    playIcon.hidden = !paused;
    toggleBtn.setAttribute(
      "aria-label",
      paused ? "Resume headline text animation" : "Pause headline text animation"
    );
    if (labelSpan) labelSpan.textContent = paused ? "Play" : "Pause";
  }

  function cyclePhrase() {
    if (userPaused || reducedMotionQuery.matches) return;

    const currentEl = container.querySelector(".dynamic-word.is-active");
    index = (index + 1) % phrases.length;

    const nextEl = document.createElement("span");
    nextEl.className = "dynamic-word";
    nextEl.textContent = phrases[index];
    container.appendChild(nextEl);

    // Trigger reflow so the entry transition runs from initial offset
    void nextEl.offsetWidth;

    if (currentEl) {
      currentEl.classList.remove("is-active");
      currentEl.classList.add("is-leaving");
      setTimeout(() => currentEl.remove(), 550);
    }

    nextEl.classList.add("is-active");
  }

  function startTimer() {
    stopTimer();
    if (!userPaused && !reducedMotionQuery.matches) {
      timerId = setInterval(cyclePhrase, 3000);
    }
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  toggleBtn.addEventListener("click", () => {
    userPaused = !userPaused;
    updateToggleUI(userPaused);
    if (userPaused) {
      stopTimer();
    } else {
      cyclePhrase();
      startTimer();
    }
  });

  if (reducedMotionQuery.matches) {
    userPaused = true;
    updateToggleUI(true);
  } else {
    startTimer();
  }

  reducedMotionQuery.addEventListener("change", (event) => {
    if (event.matches) {
      stopTimer();
      updateToggleUI(true);
    } else if (!userPaused) {
      updateToggleUI(false);
      startTimer();
    }
  });
}

/* ==========================================================================
   4. Animated Search Bar (Typewriter Placeholder + Live Suggestions)
   ========================================================================== */
function initAnimatedSearch() {
  const input = document.getElementById("hero-search-input");
  const placeholderOverlay = document.getElementById("animated-placeholder");
  const suggestionsBox = document.getElementById("search-suggestions");
  const suggestionsList = document.getElementById("suggestions-list");
  const suggestionsLabel = document.getElementById("suggestions-label");
  const searchWrapper = document.getElementById("search-wrapper");
  const form = document.getElementById("hero-search-form");
  const headerSearchBtn = document.getElementById("header-search-btn");

  if (!input || !placeholderOverlay || !suggestionsBox || !suggestionsList) return;

  const prompts = [
    "Search colleges, courses or programs...",
    "Try MBBS at Kasturba Medical College...",
    "Explore B.Tech at NITK Surathkal...",
    "Find scholarships & MBA admissions...",
  ];

  const catalog = [
    { name: "Kasturba Medical College (KMC)", tag: "MBBS" },
    { name: "NITK Surathkal", tag: "B.Tech" },
    { name: "Father Muller Medical College", tag: "Medical" },
    { name: "St. Aloysius (Deemed University)", tag: "UG / PG" },
    { name: "Yenepoya Medical College", tag: "Allied Health" },
    { name: "Mangalore Merit Scholarships 2026", tag: "Scholarship" },
  ];

  let promptIdx = 0;
  let charIdx = prompts[0].length;
  let deleting = true;
  let typingTimer = null;

  function syncPlaceholderVisibility() {
    const showAnimated =
      !reducedMotionQuery.matches &&
      document.activeElement !== input &&
      input.value.trim() === "";
    input.classList.toggle("has-animated-placeholder", showAnimated);
    placeholderOverlay.classList.toggle("is-hidden", !showAnimated);
  }

  function stepTypewriter() {
    if (reducedMotionQuery.matches || document.activeElement === input || input.value !== "") {
      typingTimer = setTimeout(stepTypewriter, 500);
      return;
    }

    const currentText = prompts[promptIdx];

    if (deleting) {
      charIdx--;
      placeholderOverlay.textContent = currentText.slice(0, Math.max(0, charIdx));
      if (charIdx <= 0) {
        deleting = false;
        promptIdx = (promptIdx + 1) % prompts.length;
        typingTimer = setTimeout(stepTypewriter, 320);
        return;
      }
      typingTimer = setTimeout(stepTypewriter, 24);
    } else {
      charIdx++;
      placeholderOverlay.textContent = currentText.slice(0, charIdx);
      if (charIdx >= currentText.length) {
        deleting = true;
        typingTimer = setTimeout(stepTypewriter, 2100);
        return;
      }
      typingTimer = setTimeout(stepTypewriter, 46);
    }
  }

  function renderSuggestions(query) {
    const q = query.trim().toLowerCase();
    const matches = q
      ? catalog.filter(
          (item) => item.name.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q)
        )
      : catalog.slice(0, 4);

    suggestionsLabel.textContent = q
      ? matches.length
        ? "Matching Results"
        : "No direct matches — try another keyword"
      : "Popular in Mangalore";

    suggestionsList.innerHTML = "";
    for (const item of matches) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "suggestion-item-btn";
      btn.innerHTML = `<span>${item.name}</span><span class="suggestion-tag">${item.tag}</span>`;
      btn.addEventListener("click", () => {
        input.value = item.name;
        hideSuggestions();
        syncPlaceholderVisibility();
      });
      li.appendChild(btn);
      suggestionsList.appendChild(li);
    }
  }

  function showSuggestions() {
    renderSuggestions(input.value);
    suggestionsBox.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function hideSuggestions() {
    suggestionsBox.hidden = true;
    input.setAttribute("aria-expanded", "false");
  }

  input.addEventListener("focus", () => {
    syncPlaceholderVisibility();
    showSuggestions();
  });

  input.addEventListener("blur", () => {
    syncPlaceholderVisibility();
  });

  input.addEventListener("input", () => {
    syncPlaceholderVisibility();
    showSuggestions();
  });

  document.addEventListener("click", (event) => {
    if (!searchWrapper.contains(event.target)) {
      hideSuggestions();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !suggestionsBox.hidden) {
      hideSuggestions();
      input.focus();
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    showSuggestions();
  });

  if (headerSearchBtn) {
    headerSearchBtn.addEventListener("click", () => {
      input.scrollIntoView({ behavior: reducedMotionQuery.matches ? "auto" : "smooth", block: "center" });
      setTimeout(() => input.focus(), 180);
    });
  }

  placeholderOverlay.textContent = prompts[0];
  syncPlaceholderVisibility();
  if (!reducedMotionQuery.matches) {
    typingTimer = setTimeout(stepTypewriter, 2000);
  }
}

/* ==========================================================================
   5. Enquiry Modal Dialog
   ========================================================================== */
function initEnquiryDialog() {
  const dialog = document.getElementById("enquiry-dialog");
  const openButtons = [
    document.getElementById("open-enquiry-btn"),
    document.getElementById("strip-apply-now-btn")
  ].filter(Boolean);
  const closeBtn = document.getElementById("close-enquiry-btn");
  const form = document.getElementById("enquiry-form");
  const statusEl = document.getElementById("enquiry-status");

  if (!dialog || openButtons.length === 0 || !closeBtn || !form) return;

  openButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (statusEl) statusEl.textContent = "";
      dialog.showModal();
    });
  });

  closeBtn.addEventListener("click", () => {
    dialog.close();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = new FormData(form).get("name");
    statusEl.textContent = `Thank you, ${name}! An admissions counselor will contact you shortly.`;
    form.reset();
  });
}

/* ==========================================================================
   6. Popular Courses Section (Entrance Stagger, Carousel & Center Border)
   ========================================================================== */
function initCoursesSection() {
  const section = document.querySelector(".courses-section");
  const grid = document.getElementById("courses-stagger-grid");
  const track = document.getElementById("courses-scroll-track");
  const prevBtn = document.getElementById("courses-prev-btn");
  const nextBtn = document.getElementById("courses-next-btn");
  if (!section || !grid) return;

  const cards = Array.from(grid.querySelectorAll(".course-card"));

  // Real-time Center-Card Detection: Highlight card with border line when in middle
  function updateCenterCard() {
    if (!track) return;
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;

    let closestCard = null;
    let closestDist = Infinity;

    cards.forEach((card) => {
      const cardRect = card.getBoundingClientRect();
      const cardCenter = cardRect.left + cardRect.width / 2;
      const dist = Math.abs(trackCenter - cardCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestCard = card;
      }
    });

    cards.forEach((card) => {
      if (card === closestCard) {
        card.classList.add("is-center");
      } else {
        card.classList.remove("is-center");
      }
    });
  }

  // Scroll event for center detection
  let scrollTicking = false;
  if (track) {
    track.addEventListener(
      "scroll",
      () => {
        if (!scrollTicking) {
          requestAnimationFrame(() => {
            updateCenterCard();
            scrollTicking = false;
          });
          scrollTicking = true;
        }
      },
      { passive: true }
    );

    // Helper to center a card horizontally inside track without scrolling the vertical window/page
    const scrollCardToCenter = (card, behavior = "smooth") => {
      if (!card || !track) return;
      const trackRect = track.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const currentScrollLeft = track.scrollLeft;
      const targetScrollLeft = currentScrollLeft + (cardRect.left - trackRect.left) - (track.clientWidth - card.clientWidth) / 2;
      track.scrollTo({ left: targetScrollLeft, behavior });
    };

    // Initial load: center card index 2 (Management) inside horizontal track without moving page scroll
    requestAnimationFrame(() => {
      const centerTarget = cards[2] || cards[Math.floor(cards.length / 2)];
      if (centerTarget) {
        scrollCardToCenter(centerTarget, "auto");
        updateCenterCard();
      }
    });

    // Carousel Prev / Next Arrow Controls
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        const currentIdx = cards.findIndex((c) => c.classList.contains("is-center"));
        const targetIdx = Math.max(0, (currentIdx === -1 ? 2 : currentIdx) - 1);
        scrollCardToCenter(cards[targetIdx], "smooth");
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        const currentIdx = cards.findIndex((c) => c.classList.contains("is-center"));
        const targetIdx = Math.min(cards.length - 1, (currentIdx === -1 ? 2 : currentIdx) + 1);
        scrollCardToCenter(cards[targetIdx], "smooth");
      });
    }

    // Mouse Drag-to-Scroll support
    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;

    track.addEventListener("mousedown", (e) => {
      isDown = true;
      track.classList.add("is-dragging");
      startX = e.pageX - track.offsetLeft;
      scrollLeft = track.scrollLeft;
    });

    window.addEventListener("mouseup", () => {
      if (isDown) {
        isDown = false;
        track.classList.remove("is-dragging");
        updateCenterCard();
      }
    });

    track.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - track.offsetLeft;
      const walk = (x - startX) * 1.4;
      track.scrollLeft = scrollLeft - walk;
    });

    // Keyboard Arrow Keys
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevBtn?.click();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        nextBtn?.click();
      }
    });
  }

  if (!CSS.supports("animation-delay: calc(sibling-index() * 0.1s)")) {
    [...grid.children].forEach((el, index) => {
      el.style.setProperty("--sibling-index", String(index + 1));
    });
  }

  // Interactive 3D Card Hover Physics & Directional Shadow
  if (!reducedMotionQuery.matches && hoverCapableQuery.matches) {
    grid.classList.add("is-3d");
    const EASE = 0.1;
    const TILT = 0;

    cards.forEach((card) => {
      // current (c) and target (t) state: nx/ny = cursor -1..1, h = hover 0..1
      const c = { nx: 0, ny: 0, h: 0 };
      const t = { nx: 0, ny: 0, h: 0 };
      let raf = 0;

      function render() {
        c.nx += (t.nx - c.nx) * EASE;
        c.ny += (t.ny - c.ny) * EASE;
        c.h += (t.h - c.h) * EASE;

        const s = card.style;
        s.setProperty("--hover", c.h.toFixed(4));
        s.setProperty("--tilt-x", `${(-c.ny * TILT * c.h).toFixed(3)}deg`);
        s.setProperty("--tilt-y", `${(c.nx * TILT * c.h).toFixed(3)}deg`);
        // Image drifts opposite the cursor for parallax depth
        s.setProperty("--img-x", `${(-c.nx * 10 * c.h).toFixed(2)}px`);
        s.setProperty("--img-y", `${(-c.ny * 8 * c.h).toFixed(2)}px`);
        // Wall shadow: light from top-left, grows and drifts as the card lifts/tilts
        s.setProperty("--shadow-x", `${(6 + 16 * c.h - c.nx * 10 * c.h).toFixed(2)}px`);
        s.setProperty("--shadow-y", `${(10 + 20 * c.h - c.ny * 10 * c.h).toFixed(2)}px`);
        s.setProperty("--sh-op", (0.16 + 0.16 * c.h).toFixed(3));
        s.setProperty("--sh-blur", `${(16 + 16 * c.h).toFixed(1)}px`);
        s.setProperty("--mouse-x", `${Math.round((c.nx + 1) * 50)}%`);
        s.setProperty("--mouse-y", `${Math.round((c.ny + 1) * 50)}%`);

        const settled =
          Math.abs(t.nx - c.nx) < 0.001 &&
          Math.abs(t.ny - c.ny) < 0.001 &&
          Math.abs(t.h - c.h) < 0.001;
        raf = settled ? 0 : requestAnimationFrame(render);
      }

      function kick() {
        if (!raf) raf = requestAnimationFrame(render);
      }

      function onMove(e) {
        const rect = card.getBoundingClientRect();
        t.nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
        t.ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
        kick();
      }

      card.addEventListener("pointerenter", (e) => {
        t.h = 1;
        onMove(e);
      });
      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerleave", () => {
        t.h = 0;
        t.nx = 0;
        t.ny = 0;
        kick();
      });
      card.addEventListener("focusin", () => {
        t.h = 1;
        kick();
      });
      card.addEventListener("focusout", () => {
        t.h = 0;
        kick();
      });
    });
  }

  if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
    section.classList.add("is-visible");
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          section.classList.add("is-visible");
          observer.disconnect();
          break;
        }
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  observer.observe(section);
}

/* ==========================================================================
   7. Featured Colleges Section (Entrance Observer, Carousel & Favorites)
   ========================================================================== */
function initFeaturedCollegesSection() {
  const section = document.getElementById("colleges") || document.querySelector(".colleges-section");
  if (!section) return;

  // 1. Entrance Observer
  if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
    section.classList.add("is-visible");
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            section.classList.add("is-visible");
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(section);
  }

  // 2. Carousel Controls & Dots
  const track = document.getElementById("colleges-scroll-track");
  const prevBtn = document.getElementById("colleges-prev-btn");
  const nextBtn = document.getElementById("colleges-next-btn");
  const dots = document.querySelectorAll("#colleges-dots .colleges-dot");
  const cards = Array.from(section.querySelectorAll(".college-card"));

  if (track) {
    const getCardWidth = () => {
      const card = cards[0];
      if (!card) return 300;
      const gap = parseFloat(getComputedStyle(track).gap) || 20;
      return card.offsetWidth + gap;
    };

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        track.scrollBy({ left: -getCardWidth(), behavior: "smooth" });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        track.scrollBy({ left: getCardWidth(), behavior: "smooth" });
      });
    }

    dots.forEach((dot, index) => {
      dot.addEventListener("click", () => {
        const card = cards[index];
        if (card && track) {
          const trackRect = track.getBoundingClientRect();
          const cardRect = card.getBoundingClientRect();
          const targetLeft = track.scrollLeft + (cardRect.left - trackRect.left);
          track.scrollTo({ left: targetLeft, behavior: "smooth" });
        }
      });
    });

    // Update active dot and active card on scroll
    let scrollTimeout;
    track.addEventListener("scroll", () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        const trackLeft = track.getBoundingClientRect().left;
        let closestIndex = 0;
        let minDiff = Infinity;

        cards.forEach((card, idx) => {
          const diff = Math.abs(card.getBoundingClientRect().left - trackLeft);
          if (diff < minDiff) {
            minDiff = diff;
            closestIndex = idx;
          }
        });

        dots.forEach((dot, idx) => {
          const isActive = idx === closestIndex;
          dot.classList.toggle("is-active", isActive);
          dot.setAttribute("aria-selected", String(isActive));
        });

        cards.forEach((card, idx) => {
          card.classList.toggle("is-active", idx === closestIndex);
        });
      }, 50);
    }, { passive: true });
  }

  // 3. Favorite Heart Button Toggle
  const favBtns = section.querySelectorAll(".college-fav-btn");
  favBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isLiked = btn.classList.toggle("is-liked");
      btn.setAttribute("aria-pressed", String(isLiked));
    });
  });

  // 4. College Card Arrow buttons and "View All Colleges" trigger enquiry modal
  const enquiryDialog = document.getElementById("enquiry-dialog");
  const detailButtons = section.querySelectorAll(".college-arrow-btn, #view-all-colleges-btn");
  detailButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      if (enquiryDialog) {
        e.preventDefault();
        enquiryDialog.showModal();
      }
    });
  });
}

initNavbar();
initWatermarkCanvas();
initDynamicHeadline();
initAnimatedSearch();
initEnquiryDialog();
initCoursesSection();
initFeaturedCollegesSection();

/* ==========================================================================
   8. Why Choose Us, Animated Stats Counter & Newsletter
   ========================================================================== */
function initWhyChooseSection() {
  const section = document.getElementById("why-choose") || document.querySelector(".why-choose-section");
  if (!section) return;

  // 1. Entrance Observer
  if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
    section.classList.add("is-visible");
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            section.classList.add("is-visible");
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(section);
  }

  // 2. Animated Counter Numbers
  const statsStrip = document.getElementById("stats-counter-strip");
  const statNumbers = section.querySelectorAll(".stat-number");

  if (statsStrip && statNumbers.length > 0) {
    let animated = false;
    const animateCount = () => {
      if (animated) return;
      animated = true;

      statNumbers.forEach((el) => {
        const target = parseInt(el.getAttribute("data-target"), 10) || 0;
        const isPercent = el.textContent.includes("%");
        const hasPlus = el.textContent.includes("+");
        const duration = 1600;
        const startTime = performance.now();

        const update = (now) => {
          const progress = Math.min((now - startTime) / duration, 1);
          const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
          const current = Math.floor(ease * target);

          let display = current.toLocaleString();
          if (hasPlus) display += "+";
          if (isPercent) display += "%";
          el.textContent = display;

          if (progress < 1) {
            requestAnimationFrame(update);
          } else {
            let finalStr = target.toLocaleString();
            if (hasPlus) finalStr += "+";
            if (isPercent) finalStr += "%";
            el.textContent = finalStr;
          }
        };

        requestAnimationFrame(update);
      });
    };

    if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
      animateCount();
    } else {
      const statsObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              animateCount();
              statsObserver.disconnect();
              break;
            }
          }
        },
        { threshold: 0.25 }
      );
      statsObserver.observe(statsStrip);
    }
  }

  // 3. Newsletter Form
  const newsletterForm = document.getElementById("newsletter-form");
  const feedback = document.getElementById("newsletter-feedback");
  if (newsletterForm && feedback) {
    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = newsletterForm.querySelector(".newsletter-input");
      const email = input ? input.value : "";
      feedback.textContent = `✓ You're subscribed! We'll send updates to ${email}.`;
      newsletterForm.reset();
      setTimeout(() => {
        feedback.textContent = "";
      }, 5000);
    });
  }
}

initWhyChooseSection();

/* ==========================================================================
   Back to Top & Floating Action Buttons
   ========================================================================== */
function initFloatingActions() {
  const backToTopBtn = document.getElementById("back-to-top-btn");
  if (!backToTopBtn) return;

  const toggleBackToTop = () => {
    if (window.scrollY > 350) {
      backToTopBtn.classList.add("is-visible");
    } else {
      backToTopBtn.classList.remove("is-visible");
    }
  };

  window.addEventListener("scroll", toggleBackToTop, { passive: true });
  toggleBackToTop();

  backToTopBtn.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotionQuery.matches ? "auto" : "smooth",
    });
  });
}

initFloatingActions();

/* ==========================================================================
   Hero Student Dual-State Switcher (Admission -> Graduation)
   Hover & Auto-Timer Alternation
   ========================================================================== */
function initHeroStudentSwitcher() {
  const wrapper = document.getElementById("hero-student-wrapper");
  if (!wrapper) return;

  let isGrad = false;
  let autoTimer = null;
  let isHovered = false;
  const intervalMs = 4000; // Alternates every 4 seconds

  function setGradState(showGrad) {
    isGrad = showGrad;
    wrapper.classList.toggle("show-grad", isGrad);
  }

  function tick() {
    if (isHovered) return;
    setGradState(!isGrad);
  }

  function startTimer() {
    stopTimer();
    autoTimer = setInterval(tick, intervalMs);
  }

  function stopTimer() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  // Hover triggers transition to graduate student and pauses timer
  wrapper.addEventListener("pointerenter", () => {
    isHovered = true;
    stopTimer();
  });

  wrapper.addEventListener("pointerleave", () => {
    isHovered = false;
    startTimer();
  });

  // Tap / click toggle for touch devices
  wrapper.addEventListener("click", () => {
    setGradState(!isGrad);
    startTimer();
  });

  wrapper.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setGradState(!isGrad);
      startTimer();
    }
  });

  // Visibility handling (pause when tab hidden)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopTimer();
    } else if (!isHovered) {
      startTimer();
    }
  });

  // Start auto timer
  startTimer();
}

initHeroStudentSwitcher();

/* ==========================================================================
   Section Entrance Observers (Admission Strip & Site Footer)
   ========================================================================== */
function initSectionEntranceObservers() {
  const sectionsToObserve = [
    document.getElementById("admissions") || document.querySelector(".admission-strip-section"),
    document.getElementById("site-footer") || document.querySelector(".site-footer"),
  ].filter(Boolean);

  if (!sectionsToObserve.length) return;

  if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
    sectionsToObserve.forEach((sec) => sec.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
  );

  sectionsToObserve.forEach((sec) => observer.observe(sec));
}

initSectionEntranceObservers();
