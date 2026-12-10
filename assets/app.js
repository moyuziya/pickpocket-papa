/* Pickpocket Papa Flagship Official Website Interactive Controller
   - Strict 5-language resolution (?lang= -> manual localStorage -> navigator.languages -> en, zero storage pollution on auto-detect!)
   - Default-muted opt-in OST switcher (auto-pauses whenever hero video unmutes!)
   - Interactive 6-Skin Tailor Wardrobe, 8-Purby Voice Audition Bench + Brass Dinner Bell Wave, Lightbox, Planned-Channel Popovers & Candlelit Dust Canvas */
(function () {
  const I18N = window.PP_I18N;
  const STORAGE_KEY = "pp_site_lang_manual";
  const prefix = document.body.dataset.rootPrefix || "";

  function normalizeLang(raw) {
    if (!raw) return null;
    const s = String(raw).trim().toLowerCase().replace(/_/g, "-");
    if (!s) return null;
    if (s === "hant" || s === "tw" || s === "hk" || s === "mo") return "zh-Hant";
    if (s === "hans" || s === "cn" || s === "sg") return "zh-Hans";
    if (s === "jp") return "ja";
    if (s === "kr") return "ko";
    if (s === "zh" || s.startsWith("zh-")) {
      const parts = s.split("-");
      if (parts.includes("hant") || parts.includes("tw") || parts.includes("hk") || parts.includes("mo")) return "zh-Hant";
      return "zh-Hans";
    }
    if (s === "ko" || s.startsWith("ko-")) return "ko";
    if (s === "ja" || s.startsWith("ja-")) return "ja";
    if (s === "en" || s.startsWith("en-")) return "en";
    return null;
  }

  function hasExplicitLangOverride() {
    const params = new URLSearchParams(window.location.search);
    if (normalizeLang(params.get("lang"))) return true;
    try {
      if (normalizeLang(localStorage.getItem(STORAGE_KEY))) return true;
    } catch (_) {}
    return false;
  }

  function detectNavigatorLang() {
    const navs = Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language];
    for (const n of navs) {
      const m = normalizeLang(n);
      if (m) return m;
    }
    return "en";
  }

  function detectInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const q = normalizeLang(params.get("lang"));
    if (q) return q;
    try {
      const saved = normalizeLang(localStorage.getItem(STORAGE_KEY));
      if (saved) return saved;
    } catch (_) {}
    return detectNavigatorLang();
  }

  let currentLang = detectInitialLang();
  let activeSkinIdx = 0;

  // Audio state (Strictly default-muted / opt-in!)
  let ostAudio = null;
  let ostPlaying = false;
  let ostKey = "ost_title";
  const sfxCache = {};

  function playSfx(file) {
    try {
      const url = prefix + "assets/audio/" + file;
      if (!sfxCache[url]) sfxCache[url] = new Audio(url);
      const a = sfxCache[url].cloneNode();
      a.volume = 0.52;
      a.play().catch(() => {});
    } catch (_) {}
  }

  function setOstState(playing) {
    const btn = document.getElementById("audio-toggle");
    if (!ostAudio) {
      ostAudio = new Audio(prefix + "assets/audio/" + ostKey + ".m4a");
      ostAudio.loop = true;
      ostAudio.volume = 0.36;
    }
    if (playing) {
      const vid = document.getElementById("hero-video");
      if (vid && !vid.muted) {
        vid.muted = true;
        updateVideoMuteBtn();
      }
      ostAudio.play().then(() => {
        ostPlaying = true;
        if (btn) {
          btn.classList.add("playing");
          btn.setAttribute("aria-pressed", "true");
          updateAudioBtnLabel();
        }
      }).catch(() => {});
    } else {
      ostAudio.pause();
      ostPlaying = false;
      if (btn) {
        btn.classList.remove("playing");
        btn.setAttribute("aria-pressed", "false");
        updateAudioBtnLabel();
      }
    }
  }

  function switchOstTrack(newKey) {
    ostKey = newKey;
    const wasPlaying = ostPlaying;
    if (ostAudio) {
      ostAudio.pause();
      ostAudio = new Audio(prefix + "assets/audio/" + ostKey + ".m4a");
      ostAudio.loop = true;
      ostAudio.volume = 0.36;
      if (wasPlaying) setOstState(true);
    }
  }

  function updateAudioBtnLabel() {
    const lbl = document.getElementById("audio-toggle-label");
    if (!lbl) return;
    const dict = I18N.data[currentLang] || I18N.data.en;
    lbl.textContent = ostPlaying ? dict.audio_on : dict.audio_off;
  }

  function updateVideoMuteBtn() {
    const vid = document.getElementById("hero-video");
    const btn = document.getElementById("video-mute-btn");
    if (!vid || !btn) return;
    const dict = I18N.data[currentLang] || I18N.data.en;
    btn.textContent = vid.muted ? dict.video_unmute : dict.video_mute;
  }

  function syncHeroVideoLocale() {
    const vid = document.getElementById("hero-video");
    if (!vid) return;
    const isZH = currentLang === "zh-Hans" || currentLang === "zh-Hant";
    const wantSrc = prefix + (isZH ? "assets/preview_trailer_zh.mp4" : "assets/preview_trailer.mp4");
    const srcEl = vid.querySelector("source");
    const curSrc = srcEl ? srcEl.getAttribute("src") : vid.getAttribute("src");
    if (curSrc !== wantSrc) {
      if (srcEl) srcEl.setAttribute("src", wantSrc);
      else vid.setAttribute("src", wantSrc);
      vid.load();
      vid.play().catch(() => {});
    }
  }

  function applyLanguage(lang, isManual) {
    currentLang = I18N.supported.includes(lang) ? lang : "en";
    if (isManual) {
      try { localStorage.setItem(STORAGE_KEY, currentLang); } catch (_) {}
      const url = new URL(window.location.href);
      url.searchParams.set("lang", currentLang);
      window.history.replaceState({}, "", url.toString());
    }
    const dict = I18N.data[currentLang] || I18N.data.en;
    document.documentElement.lang = currentLang;
    if (document.body.dataset.page === "home") {
      document.title = dict.page_title;
      const md = document.querySelector('meta[name="description"]');
      if (md) md.setAttribute("content", dict.meta_desc);
    }
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (dict[k] !== undefined) el.textContent = dict[k];
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const k = el.getAttribute("data-i18n-aria");
      if (dict[k] !== undefined) el.setAttribute("aria-label", dict[k]);
    });
    document.querySelectorAll(".social-copy-pill.copied").forEach((btn) => {
      btn.classList.remove("copied");
    });
    document.querySelectorAll(".lang-btn").forEach((b) => {
      const on = b.dataset.lang === currentLang;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    // Propagate ?lang= to internal route links cleanly if manual or explicit query
    const explicit = hasExplicitLangOverride();
    document.querySelectorAll("a[data-route-link]").forEach((a) => {
      const baseHref = a.getAttribute("data-base-href") || a.getAttribute("href");
      a.setAttribute("data-base-href", baseHref);
      a.setAttribute("href", explicit ? (baseHref + "?lang=" + encodeURIComponent(currentLang)) : baseHref);
    });
    updateAudioBtnLabel();
    updateVideoMuteBtn();
    syncHeroVideoLocale();
    renderWardrobe();
    renderPurbies();
    renderGallery();
    window.dispatchEvent(new CustomEvent("studio-portfolio:lang", { detail: currentLang }));
  }

  function renderWardrobe() {
    const list = document.getElementById("skin-list");
    const img = document.getElementById("skin-preview-img");
    const nameEl = document.getElementById("skin-preview-name");
    const descEl = document.getElementById("skin-preview-desc");
    const unlockEl = document.getElementById("skin-preview-unlock");
    if (!list || !img) return;
    const sk = I18N.skins[activeSkinIdx];
    img.src = prefix + sk.img;
    img.alt = sk.name[currentLang] || sk.name.en;
    nameEl.textContent = sk.name[currentLang] || sk.name.en;
    descEl.textContent = sk.desc[currentLang] || sk.desc.en;
    unlockEl.textContent = sk.unlock[currentLang] || sk.unlock.en;

    list.innerHTML = "";
    I18N.skins.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "skin-btn" + (idx === activeSkinIdx ? " active" : "");
      btn.innerHTML = "<strong></strong><span></span>";
      btn.querySelector("strong").textContent = item.name[currentLang] || item.name.en;
      btn.querySelector("span").textContent = item.unlock[currentLang] || item.unlock.en;
      btn.addEventListener("click", () => {
        activeSkinIdx = idx;
        playSfx("sfx_click.m4a");
        renderWardrobe();
        img.classList.remove("pop");
        void img.offsetWidth;
        img.classList.add("pop");
      });
      list.appendChild(btn);
    });
  }

  function renderPurbies() {
    const grid = document.getElementById("purby-grid");
    if (!grid) return;
    grid.innerHTML = "";
    I18N.purbies.forEach((p) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "purby-card";
      card.dataset.purby = p.id;
      const im = document.createElement("img");
      im.src = prefix + "assets/purbies/" + p.id + ".png";
      im.alt = p.name[currentLang] || p.name.en;
      im.loading = "lazy";
      const st = document.createElement("strong");
      st.textContent = p.name[currentLang] || p.name.en;
      const sm = document.createElement("small");
      sm.textContent = p.perk[currentLang] || p.perk.en;
      card.append(im, st, sm);
      card.addEventListener("click", () => {
        playSfx("chirp_" + p.id + ".m4a");
        card.classList.remove("hop");
        void card.offsetWidth;
        card.classList.add("hop");
        setTimeout(() => card.classList.remove("hop"), 360);
      });
      grid.appendChild(card);
    });
  }

  function renderGallery() {
    const grid = document.getElementById("gallery-grid");
    if (!grid) return;
    grid.innerHTML = "";
    I18N.shots.forEach((sh) => {
      const fig = document.createElement("figure");
      fig.className = "shot-card";
      fig.tabIndex = 0;
      const im = document.createElement("img");
      im.src = prefix + sh.img;
      im.alt = sh.title[currentLang] || sh.title.en;
      im.loading = "lazy";
      const fc = document.createElement("figcaption");
      const st = document.createElement("strong");
      st.textContent = sh.title[currentLang] || sh.title.en;
      const sp = document.createElement("span");
      sp.textContent = sh.cap[currentLang] || sh.cap.en;
      fc.append(st, sp);
      fig.append(im, fc);
      const openLb = () => {
        playSfx("sfx_click.m4a");
        const lb = document.getElementById("lightbox");
        if (!lb) return;
        document.getElementById("lb-img").src = prefix + sh.img;
        document.getElementById("lb-cap").textContent = (sh.title[currentLang] || sh.title.en) + " — " + (sh.cap[currentLang] || sh.cap.en);
        lb.classList.add("open");
      };
      fig.addEventListener("click", openLb);
      fig.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLb(); } });
      grid.appendChild(fig);
    });
  }

  function initMoteCanvas() {
    const canvas = document.getElementById("mote-canvas");
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0;
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    const motes = Array.from({ length: 34 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.2 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.15 - Math.random() * 0.30,
      a: 0.25 + Math.random() * 0.55,
    }));
    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -8) { m.y = h + 8; m.x = Math.random() * w; }
        if (m.x < -8) m.x = w + 8;
        if (m.x > w + 8) m.x = -8;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(246, 213, 127, ${m.a})`;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Wire 5-language switcher buttons
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("sfx_click.m4a");
        applyLanguage(btn.dataset.lang, true);
      });
    });

    // Wire Opt-In OST toggle & selector
    const audioBtn = document.getElementById("audio-toggle");
    if (audioBtn) audioBtn.addEventListener("click", () => setOstState(!ostPlaying));
    const ostSel = document.getElementById("ost-select");
    if (ostSel) ostSel.addEventListener("change", (e) => switchOstTrack(e.target.value));

    // Wire Hero Video Unmute (automatically pauses site BGM so audio streams NEVER clash!)
    const vid = document.getElementById("hero-video");
    const vmBtn = document.getElementById("video-mute-btn");
    if (vid && vmBtn) {
      vmBtn.addEventListener("click", () => {
        vid.muted = !vid.muted;
        if (!vid.muted && ostPlaying) setOstState(false);
        vid.play().catch(() => {});
        updateVideoMuteBtn();
      });
      vid.addEventListener("volumechange", () => {
        if (!vid.muted && ostPlaying) setOstState(false);
        updateVideoMuteBtn();
      });
    }

    // Wire Planned-Channel Tap/Click Popovers
    document.querySelectorAll(".channel-wrap").forEach((wrap) => {
      const btn = wrap.querySelector(".cta-planned");
      if (!btn) return;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        playSfx("sfx_click.m4a");
        const wasOpen = wrap.classList.contains("open");
        document.querySelectorAll(".channel-wrap.open").forEach((w) => w.classList.remove("open"));
        if (!wasOpen) wrap.classList.add("open");
      });
    });
    document.addEventListener("click", () => {
      document.querySelectorAll(".channel-wrap.open").forEach((w) => w.classList.remove("open"));
    });

    // Wire Brass Dinner Bell Domino Cheer Wave!
    const bellBtn = document.getElementById("dinner-bell-btn");
    if (bellBtn) {
      bellBtn.addEventListener("click", () => {
        playSfx("sfx_bell.m4a");
        const cards = Array.from(document.querySelectorAll(".purby-card"));
        cards.forEach((c, idx) => {
          setTimeout(() => {
            c.classList.remove("hop");
            void c.offsetWidth;
            c.classList.add("hop");
            if (idx % 2 === 0) playSfx("chirp_" + c.dataset.purby + ".m4a");
            setTimeout(() => c.classList.remove("hop"), 380);
          }, idx * 85);
        });
      });
    }

    // Wire Lightbox dismiss
    const lb = document.getElementById("lightbox");
    if (lb) {
      lb.addEventListener("click", (e) => { if (e.target === lb) lb.classList.remove("open"); });
      const closeBtn = document.getElementById("lb-close");
      if (closeBtn) closeBtn.addEventListener("click", () => lb.classList.remove("open"));
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (lb) lb.classList.remove("open");
        document.querySelectorAll(".channel-wrap.open").forEach((w) => w.classList.remove("open"));
      }
    });

    // Wire 1-click copy social chips (e.g., Douyin ID)
    document.querySelectorAll(".social-copy-pill[data-copy-text]").forEach((btn) => {
      let resetTimer = null;
      btn.addEventListener("click", () => {
        const text = btn.getAttribute("data-copy-text") || "";
        if (!text) return;
        playSfx("sfx_click.m4a");
        const finishCopy = () => {
          const dict = I18N.data[currentLang] || I18N.data.en;
          const lbl = btn.querySelector("[data-i18n]") || btn;
          const i18nKey = lbl.getAttribute("data-i18n") || "social_douyin";
          lbl.textContent = dict[i18nKey + "_copied"] || ("Copied: " + text);
          btn.classList.add("copied");
          if (resetTimer) clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            const curDict = I18N.data[currentLang] || I18N.data.en;
            lbl.textContent = curDict[i18nKey] || text;
            btn.classList.remove("copied");
          }, 2200);
        };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(text).then(finishCopy).catch(() => {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand("copy"); } catch (_) {}
            document.body.removeChild(ta);
            finishCopy();
          });
        } else {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch (_) {}
          document.body.removeChild(ta);
          finishCopy();
        }
      });
    });

    // React live to OS/browser language changes when neither ?lang= nor manual localStorage is set
    window.addEventListener("languagechange", () => {
      if (hasExplicitLangOverride()) return;
      const next = detectNavigatorLang();
      if (next !== currentLang) applyLanguage(next, false);
    });

    applyLanguage(currentLang, false);
    initMoteCanvas();
  });
})();
