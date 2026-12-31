// =========================================================================
// 1. SUPABASE CONFIGURATION
// The vault password is verified server-side by the Supabase function
// public.verify_vault_passphrase (see supabase/vault-password.sql).
// =========================================================================
const SUPABASE_URL = "https://ynutnrpcleetfeizmneo.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_pYgVSZav5LqForKOuR2v_w_48Qzri32";
const BUCKET_NAME = "shared-gallery";

const PBKDF2_ITERATIONS = 150000;
const MAX_CLOUD_FILE_BYTES = 48 * 1024 * 1024;
const MAX_QUOTA_BYTES = 1024 * 1024 * 1024;
const FOLDER_MARKER_NAME = "__FOLDER_MARKER__";
const FOLDER_MARKER_MIME = "application/x-folder";

(() => {
  const $ = (id) => document.getElementById(id);
  const topHeader = $("top-header"), sggBtn = $("sgg-btn"), sggFullname = $("sgg-fullname");
  const weatherBtns = Array.from(document.querySelectorAll(".w-btn"));
  const weatherCanvas = $("weather-canvas"), sunnyOrb = $("sunny-orb");
  const wCtx = weatherCanvas ? weatherCanvas.getContext("2d") : null;

  const pageDotsWrap = $("page-dots"), pageDots = Array.from(document.querySelectorAll(".p-dot"));
  const scrollUpBtn = $("scroll-up-btn"), scrollDownBtn = $("scroll-down-btn");
  const decoyView = $("decoy-view"), vSections = Array.from(document.querySelectorAll(".v-section"));
  const tfSlides = Array.from(document.querySelectorAll(".p2-tf-slide"));

  const clockHmEl = $("clock-hm"), clockSecEl = $("clock-sec"), clockAmpmEl = $("clock-ampm");
  const clockMsEl = $("clock-ms"), clockDateEl = $("clock-date");
  const engineStartBtn = $("engine-start-btn"), engineBtnState = $("engine-btn-state"), vaultKey = $("vault-key");

  const unlockModal = $("unlock-modal"), unlockClose = $("unlock-close"), unlockForm = $("unlock-form");
  const passphraseInput = $("passphrase-input"), unlockBtn = $("unlock-btn"), unlockEnvNote = $("unlock-env-note");

  const galleryView = $("gallery-view"), driveSidebar = $("drive-sidebar"), driveDrawerBg = $("drive-drawer-bg");
  const driveMenuBtn = $("drive-menu-btn"), driveNewBtn = $("drive-new-btn"), driveNewMenu = $("drive-new-menu");
  const driveNavBtns = Array.from(document.querySelectorAll(".d-nav-btn"));
  const sidebarAddFolderBtn = $("sidebar-add-folder-btn"), driveFolderTree = $("drive-folder-tree");
  const driveStorageText = $("drive-storage-text"), driveStorageFill = $("drive-storage-fill");

  const setupBanner = $("setup-banner"), syncBadge = $("sync-badge"), searchInput = $("search-input");
  const refreshBtn = $("refresh-btn"), downloadAllBtn = $("download-all-btn"), lockBtn = $("lock-btn");
  const breadcrumbsEl = $("breadcrumbs"), sortSelect = $("sort-select"), viewToggleBtn = $("view-toggle-btn");
  const newSubfolderBtn = $("new-subfolder-btn"), uploadCurrentBtn = $("upload-current-btn");
  const currentUploadTargetEl = $("current-upload-target"), driveContent = $("drive-content");

  const bulkBar = $("bulk-bar"), bulkCountEl = $("bulk-count"), bulkSelectAllBtn = $("bulk-select-all");
  const bulkMoveBtn = $("bulk-move"), bulkDownloadBtn = $("bulk-download"), bulkDeleteBtn = $("bulk-delete"), bulkClearBtn = $("bulk-clear");

  const cameraInput = $("camera-input"), photoInput = $("photo-input"), videoInput = $("video-input"), audioInput = $("audio-input"), anyInput = $("any-input");
  const addPhotoBtn = $("add-photo-btn"), addVideoBtn = $("add-video-btn"), addAudioBtn = $("add-audio-btn");

  const photoSourceModal = $("photo-source-modal"), psClose = $("ps-close"), psFolderLabel = $("ps-folder-label");
  const psCameraBtn = $("ps-camera-btn"), psMediaBtn = $("ps-media-btn");
  const webcamModal = $("webcam-modal"), wcClose = $("wc-close"), wcVideo = $("wc-video"), wcSnapBtn = $("wc-snap-btn"), wcFallbackBtn = $("wc-fallback-btn");

  const folderModal = $("folder-modal"), folderModalClose = $("folder-modal-close");
  const folderModalTitle = $("folder-modal-title"), folderModalBody = $("folder-modal-body");
  const folderModalForm = $("folder-modal-form"), folderModalSubmit = $("folder-modal-submit");

  const lightbox = $("lightbox"), lbStage = $("lb-stage"), lbCounter = $("lb-counter"), lbFilename = $("lb-filename");
  const lbAutoplay = $("lb-autoplay"), lbDownload = $("lb-download"), lbClose = $("lb-close"), lbPrev = $("lb-prev"), lbNext = $("lb-next");
  const lbImg = $("lb-img"), lbVideo = $("lb-video"), lbAudioBox = $("lb-audio-box"), lbAudioTitle = $("lb-audio-title"), lbAudio = $("lb-audio");

  const uploadPanel = $("upload-panel"), upLabel = $("up-label"), upPct = $("up-pct"), upFill = $("up-fill"), toastStack = $("toast-stack");

  let isLocked = true, currentPageIdx = 0, sb = null, vaultId = null, sessionKey = null, realtimeChannel = null;
  let allCloudFiles = [], folderSet = new Set(["My Drive"]), currentPath = "My Drive", driveFilter = "drive", layoutMode = "grid";
  let pendingUploadPath = null, displayedFiles = [], selectedIds = new Set(), starredSet = new Set();
  let lbIndex = 0, autoplayTimer = null, lastTapTime = 0, clockRaf = null, lastDateStr = "", wcStream = null, modalSubmitHandler = null;

  let audioCtx = null, engineRunning = false, entrySoundPlayed = false, activeRaceNodes = [];

  function ensureAudio() {
    if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function stopContinuousRaceSound() { activeRaceNodes.forEach((n) => { try { n.stop(); } catch {} }); activeRaceNodes = []; }
  function playContinuousRacingSound(variant = "race") {
    const ctx = ensureAudio(); if (!ctx || ctx.state !== "running") return false;
    stopContinuousRaceSound();
    const now = ctx.currentTime, totalDur = 6.5, base = variant === "start" ? 50 : 62;
    const oscWarm = ctx.createOscillator(), oscSub = ctx.createOscillator(), oscTurbo = ctx.createOscillator();
    const filter = ctx.createBiquadFilter(), masterGain = ctx.createGain(), turboGain = ctx.createGain();
    oscWarm.type = "triangle"; oscSub.type = "sine"; oscTurbo.type = "sine";
    [oscWarm, oscSub].forEach((o, idx) => {
      const m = idx === 0 ? 1 : 0.5;
      o.frequency.setValueAtTime(base * m, now);
      o.frequency.exponentialRampToValueAtTime(base * 2.1 * m, now + 1.8);
      o.frequency.exponentialRampToValueAtTime(base * 1.4 * m, now + 2.05);
      o.frequency.exponentialRampToValueAtTime(base * 2.4 * m, now + 4.1);
      o.frequency.exponentialRampToValueAtTime(base * 1.65 * m, now + 4.35);
      o.frequency.exponentialRampToValueAtTime(base * 2.6 * m, now + 6.3);
    });
    oscTurbo.frequency.setValueAtTime(340, now);
    oscTurbo.frequency.exponentialRampToValueAtTime(760, now + 1.8);
    oscTurbo.frequency.exponentialRampToValueAtTime(480, now + 2.05);
    oscTurbo.frequency.exponentialRampToValueAtTime(860, now + 4.1);
    oscTurbo.frequency.exponentialRampToValueAtTime(540, now + 4.35);
    oscTurbo.frequency.exponentialRampToValueAtTime(920, now + 6.3);
    filter.type = "lowpass"; filter.frequency.setValueAtTime(190, now);
    filter.frequency.linearRampToValueAtTime(360, now + 4.0); filter.frequency.linearRampToValueAtTime(280, now + totalDur);
    masterGain.gain.setValueAtTime(0.001, now); masterGain.gain.linearRampToValueAtTime(0.075, now + 0.35);
    masterGain.gain.setValueAtTime(0.07, now + 5.3); masterGain.gain.exponentialRampToValueAtTime(0.0008, now + totalDur);
    turboGain.gain.value = 0.008;
    oscWarm.connect(filter); oscSub.connect(filter); oscTurbo.connect(turboGain);
    turboGain.connect(masterGain); filter.connect(masterGain); masterGain.connect(ctx.destination);
    oscWarm.start(now); oscSub.start(now); oscTurbo.start(now);
    oscWarm.stop(now + totalDur + 0.05); oscSub.stop(now + totalDur + 0.05); oscTurbo.stop(now + totalDur + 0.05);
    activeRaceNodes = [oscWarm, oscSub, oscTurbo];
    return true;
  }
  function playEngineIgnitionAndRun() {
    const ctx = ensureAudio(); if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.16, 0.32].forEach((off) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(48, now + off); o.frequency.linearRampToValueAtTime(64, now + off + 0.11);
      g.gain.setValueAtTime(0.001, now + off); g.gain.linearRampToValueAtTime(0.06, now + off + 0.04); g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.13);
      o.connect(g); g.connect(ctx.destination); o.start(now + off); o.stop(now + off + 0.14);
    });
    setTimeout(() => { if (engineRunning) playContinuousRacingSound("start"); }, 460);
  }
  function playSoftShiftBlip(brand = "mercedes") {
    const ctx = ensureAudio(); if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime, dur = 0.16, startF = brand === "bmw" ? 88 : 66;
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(startF, now);
    o.frequency.exponentialRampToValueAtTime(startF * 1.65, now + dur * 0.5); o.frequency.exponentialRampToValueAtTime(startF * 1.1, now + dur);
    f.type = "lowpass"; f.frequency.value = 320;
    g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.055, now + 0.03); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(f); f.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + dur + 0.02);
  }
  if (engineStartBtn) engineStartBtn.onclick = (e) => {
    e.stopPropagation(); entrySoundPlayed = true;
    if (engineRunning) { engineRunning = false; engineStartBtn.classList.remove("engine-on"); if (engineBtnState) engineBtnState.textContent = "START"; stopContinuousRaceSound(); }
    else { engineRunning = true; engineStartBtn.classList.add("engine-on"); if (engineBtnState) engineBtnState.textContent = "STOP"; playEngineIgnitionAndRun(); }
  };
  function tryPlayEntryRaceSound() {
    if (entrySoundPlayed || !isLocked) return;
    const ctx = ensureAudio(); if (!ctx) return;
    if (ctx.state === "running") { entrySoundPlayed = true; playContinuousRacingSound("race"); }
    else ctx.resume().then(() => { if (!entrySoundPlayed && isLocked) { entrySoundPlayed = true; playContinuousRacingSound("race"); } }).catch(() => {});
  }
  window.addEventListener("load", tryPlayEntryRaceSound);
  ["pointerdown", "keydown", "touchstart"].forEach((ev) => document.addEventListener(ev, () => { ensureAudio(); if (!entrySoundPlayed && isLocked) tryPlayEntryRaceSound(); }, { once: true }));

  if (sggBtn && sggFullname) sggBtn.onclick = () => sggFullname.classList.toggle("open");

  let activeWeather = "rainy", particles = [], snowDriftPile = [], sunRayAngle = 0;
  function resizeWeatherCanvas() { if (weatherCanvas) { weatherCanvas.width = window.innerWidth; weatherCanvas.height = window.innerHeight; initParticles(); } }
  function initParticles() {
    if (!weatherCanvas) return; particles = []; const w = weatherCanvas.width, h = weatherCanvas.height;
    if (activeWeather === "rainy") for (let i = 0; i < 120; i++) particles.push({ x: Math.random() * w, y: Math.random() * h, len: 14 + Math.random() * 14, sp: 11 + Math.random() * 8 });
    else if (activeWeather === "winter") {
      for (let i = 0; i < 90; i++) particles.push({ x: Math.random() * w, y: Math.random() * h, r: 1.5 + Math.random() * 3, vy: 0.9 + Math.random() * 1.4, vx: (Math.random() - 0.5) * 0.7 });
      snowDriftPile = new Array(Math.ceil(w / 10)).fill(2);
    } else for (let i = 0; i < 42; i++) particles.push({ x: Math.random() * w, y: Math.random() * h, r: 1.2 + Math.random() * 2.5, a: Math.random() * 6.28, vx: 0.15 + Math.random() * 0.25, vy: -0.15 + Math.random() * 0.3 });
  }
  function renderWeatherLoop() {
    if (!isLocked || !wCtx || !weatherCanvas) return;
    const w = weatherCanvas.width, h = weatherCanvas.height; wCtx.clearRect(0, 0, w, h);
    if (activeWeather === "rainy") {
      wCtx.strokeStyle = "rgba(186,230,253,0.36)"; wCtx.lineWidth = 1.2; wCtx.beginPath();
      for (const p of particles) { wCtx.moveTo(p.x, p.y); wCtx.lineTo(p.x - 3, p.y + p.len); p.x -= 1.2; p.y += p.sp; if (p.y > h) { p.y = -20; p.x = Math.random() * (w + 40); } }
      wCtx.stroke();
    } else if (activeWeather === "winter") {
      wCtx.fillStyle = "rgba(240,249,255,0.82)";
      for (const p of particles) {
        wCtx.beginPath(); wCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); wCtx.fill(); p.x += p.vx + Math.sin(p.y * 0.02) * 0.35; p.y += p.vy;
        if (p.y >= h - 4) { const idx = Math.max(0, Math.min(snowDriftPile.length - 1, Math.floor(p.x / 10))); if (snowDriftPile[idx] < 16) snowDriftPile[idx] += 0.25; p.y = -8; p.x = Math.random() * w; }
      }
      wCtx.fillStyle = "rgba(224,242,254,0.28)";
      for (let i = 0; i < snowDriftPile.length; i++) wCtx.fillRect(i * 10, h - snowDriftPile[i], 11, snowDriftPile[i]);
    } else {
      sunRayAngle += 0.004; const sx = w * 0.84, sy = 40;
      [2.25, 2.48, 2.72, 2.95, 3.18].forEach((baseA, idx) => {
        const a = baseA + Math.sin(sunRayAngle + idx) * 0.035, spread = 0.065 + (idx % 2) * 0.03, len = Math.max(w, h) * 1.4;
        const g = wCtx.createLinearGradient(sx, sy, sx + Math.cos(a) * len, sy + Math.sin(a) * len);
        g.addColorStop(0, "rgba(254,240,138,0.14)"); g.addColorStop(0.45, "rgba(251,191,36,0.05)"); g.addColorStop(1, "rgba(251,191,36,0)");
        wCtx.fillStyle = g; wCtx.beginPath(); wCtx.moveTo(sx, sy);
        wCtx.lineTo(sx + Math.cos(a - spread) * len, sy + Math.sin(a - spread) * len); wCtx.lineTo(sx + Math.cos(a + spread) * len, sy + Math.sin(a + spread) * len); wCtx.closePath(); wCtx.fill();
      });
      [{ t: 0.22, r: 34, c: "rgba(254,240,138,0.09)" }, { t: 0.38, r: 18, c: "rgba(251,146,60,0.11)" }, { t: 0.56, r: 52, c: "rgba(125,211,252,0.07)" }, { t: 0.72, r: 24, c: "rgba(253,224,71,0.08)" }].forEach((fl) => {
        wCtx.fillStyle = fl.c; wCtx.beginPath(); wCtx.arc(sx - fl.t * (w * 0.68), sy + fl.t * (h * 0.68), fl.r, 0, Math.PI * 2); wCtx.fill();
      });
      for (const p of particles) {
        p.a += 0.025; p.x += p.vx; p.y += p.vy; if (p.x > w) p.x = 0; if (p.y > h) p.y = 0; if (p.y < 0) p.y = h;
        wCtx.fillStyle = `rgba(254,240,138,${0.18 + Math.abs(Math.sin(p.a)) * 0.32})`; wCtx.beginPath(); wCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); wCtx.fill();
      }
    }
    requestAnimationFrame(renderWeatherLoop);
  }
  weatherBtns.forEach((b) => b.onclick = () => { activeWeather = b.dataset.weather; document.documentElement.setAttribute("data-weather", activeWeather); weatherBtns.forEach((x) => x.classList.toggle("active", x === b)); initParticles(); });
  if (weatherCanvas && wCtx) { window.addEventListener("resize", resizeWeatherCanvas); resizeWeatherCanvas(); requestAnimationFrame(renderWeatherLoop); }

  function tickClock() {
    if (!isLocked) { clockRaf = null; return; }
    const now = new Date(), rawH = now.getHours();
    if (clockHmEl) clockHmEl.textContent = `${String(rawH % 12 || 12).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    if (clockSecEl) clockSecEl.textContent = `:${String(now.getSeconds()).padStart(2, "0")}`;
    if (clockAmpmEl) clockAmpmEl.textContent = rawH >= 12 ? "PM" : "AM";
    if (clockMsEl) clockMsEl.textContent = "." + String(now.getMilliseconds()).padStart(3, "0");
    const dKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    if (clockDateEl && dKey !== lastDateStr) { lastDateStr = dKey; clockDateEl.textContent = now.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }); }
    clockRaf = requestAnimationFrame(tickClock);
  }
  function startClock() { if (!clockRaf) clockRaf = requestAnimationFrame(tickClock); }
  function stopClock() { if (clockRaf) { cancelAnimationFrame(clockRaf); clockRaf = null; } }
  startClock();

  let p2TfIdx = 0;
  if (tfSlides.length > 1) setInterval(() => { if (isLocked) { p2TfIdx = (p2TfIdx + 1) % tfSlides.length; tfSlides.forEach((el, i) => el.classList.toggle("active", i === p2TfIdx)); } }, 5000);

  if (vaultKey) vaultKey.onclick = (e) => {
    e.preventDefault(); passphraseInput.value = ""; unlockEnvNote.style.display = "none";
    unlockModal.classList.remove("hidden"); unlockModal.setAttribute("aria-hidden", "false"); requestAnimationFrame(() => passphraseInput.focus());
  };

  function goToPage(idx) { currentPageIdx = Math.max(0, Math.min(vSections.length - 1, idx)); vSections[currentPageIdx]?.scrollIntoView({ behavior: "smooth" }); }
  if (scrollUpBtn) scrollUpBtn.onclick = () => goToPage(currentPageIdx - 1);
  if (scrollDownBtn) scrollDownBtn.onclick = () => goToPage(currentPageIdx + 1);
  pageDots.forEach((d) => d.onclick = () => goToPage(Number(d.dataset.page) || 0));

  let prevSectionIdx = 0;
  if (decoyView) decoyView.addEventListener("scroll", () => {
    currentPageIdx = Math.round(decoyView.scrollTop / (window.innerHeight || 1));
    pageDots.forEach((d, i) => d.classList.toggle("active", i === currentPageIdx));
    if (currentPageIdx !== prevSectionIdx) { prevSectionIdx = currentPageIdx; if (currentPageIdx === 1) playContinuousRacingSound("race"); }
  }, { passive: true });
  document.querySelectorAll(".h-arrow").forEach((b) => b.onclick = () => { const t = $(b.dataset.scrollTarget); if (t) t.scrollBy({ left: (Number(b.dataset.dir) || 1) * t.clientWidth, behavior: "smooth" }); });

  let lastHoverSound = 0;
  document.querySelectorAll(".tool-hover-sound, #calc-widget").forEach((w) => w.addEventListener("mouseenter", () => {
    const now = Date.now(); if (now - lastHoverSound > 450) { lastHoverSound = now; playSoftShiftBlip(Math.random() > 0.5 ? "bmw" : "mercedes"); }
  }));

  const calcWidget = $("calc-widget"), calcKbBadge = $("calc-kb-badge"), calcExprEl = $("calc-expr"), calcResEl = $("calc-res");
  let calcStr = "", calcFocused = false;
  function evalCalc(expr) {
    const c = expr.replace(/[^0-9+\-*/.%()]/g, ""); if (!c) return "0";
    try { const v = Function(`"use strict"; return (${c});`)(); return (typeof v === "number" && isFinite(v)) ? String(Number(v.toPrecision(10))) : "Error"; } catch { return "Error"; }
  }
  function handleCalcKey(k) {
    playSoftShiftBlip(k === "=" ? "mercedes" : "bmw");
    if (k === "C") { calcStr = ""; calcExprEl.textContent = "0"; calcResEl.textContent = "0"; }
    else if (k === "BS") { calcStr = calcStr.slice(0, -1); calcExprEl.textContent = calcStr || "0"; }
    else if (k === "=") { const r = evalCalc(calcStr); calcResEl.textContent = r; if (r !== "Error") calcStr = r; }
    else { calcStr += k; calcExprEl.textContent = calcStr; if (/\d$/.test(calcStr) || calcStr.endsWith(")")) { const p = evalCalc(calcStr); if (p !== "Error") calcResEl.textContent = p; } }
  }
  if (calcWidget) {
    calcWidget.onclick = () => { calcFocused = true; calcWidget.classList.add("kb-active"); if (calcKbBadge) calcKbBadge.textContent = "Keyboard Active"; calcWidget.focus(); };
    calcWidget.onblur = (e) => { if (!e.relatedTarget || !calcWidget.contains(e.relatedTarget)) { calcFocused = false; calcWidget.classList.remove("kb-active"); if (calcKbBadge) calcKbBadge.textContent = "Click to type"; } };
  }
  document.querySelectorAll(".ck").forEach((b) => b.onclick = () => handleCalcKey(b.dataset.k));

  document.addEventListener("keydown", (e) => {
    if (lightbox && !lightbox.classList.contains("hidden")) { if (e.key === "Escape") closeLightbox(); else if (e.key === "ArrowLeft") stepLightbox(-1); else if (e.key === "ArrowRight") stepLightbox(1); return; }
    if (webcamModal && !webcamModal.classList.contains("hidden")) { if (e.key === "Escape") closeWebcamModal(); return; }
    if (photoSourceModal && !photoSourceModal.classList.contains("hidden")) { if (e.key === "Escape") closePhotoSourceModal(); return; }
    if (folderModal && !folderModal.classList.contains("hidden")) { if (e.key === "Escape") closeFolderModal(); return; }
    if (unlockModal && !unlockModal.classList.contains("hidden")) { if (e.key === "Escape") closeUnlockModal(); return; }
    if (!isLocked || (e.target && e.target.matches("input, textarea"))) return;
    if (calcFocused || currentPageIdx === 2) {
      if (/^[0-9+\-*/.%()]$/.test(e.key)) { e.preventDefault(); handleCalcKey(e.key); return; }
      if (e.key === "Enter" || e.key === "=") { e.preventDefault(); handleCalcKey("="); return; }
      if (e.key === "Backspace") { e.preventDefault(); handleCalcKey("BS"); return; }
      if (e.key === "Escape" || e.key.toLowerCase() === "c") { handleCalcKey("C"); return; }
    }
    if (e.key === "ArrowDown") { e.preventDefault(); goToPage(currentPageIdx + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); goToPage(currentPageIdx - 1); }
  });

  const compassNeedle = $("compass-needle"), compassReadout = $("compass-readout"), compassSlider = $("compass-slider"), compassSensorBtn = $("compass-sensor-btn");
  function setCompassHeading(deg) {
    const d = Math.round(((deg % 360) + 360) % 360), dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    if (compassNeedle) compassNeedle.style.transform = `rotate(${d}deg)`;
    if (compassReadout) compassReadout.textContent = `${d}° ${dirs[Math.round(d / 45) % 8]}`;
    if (compassSlider) compassSlider.value = d;
  }
  if (compassSlider) compassSlider.oninput = () => setCompassHeading(Number(compassSlider.value));
  function handleOrientation(e) { const h = typeof e.webkitCompassHeading === "number" ? e.webkitCompassHeading : (typeof e.alpha === "number" ? 360 - e.alpha : null); if (h !== null) setCompassHeading(h); }
  if (compassSensorBtn) compassSensorBtn.onclick = async () => {
    playSoftShiftBlip("bmw");
    if (typeof DeviceOrientationEvent?.requestPermission === "function") { try { if ((await DeviceOrientationEvent.requestPermission()) === "granted") window.addEventListener("deviceorientation", handleOrientation, true); } catch {} }
    else window.addEventListener("ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation", handleOrientation, true);
    showToast("Compass active");
  };
  if ("ondeviceorientation" in window && typeof DeviceOrientationEvent?.requestPermission !== "function") window.addEventListener("deviceorientation", handleOrientation, true);

  const timerDisplay = $("timer-display"), timerMinInp = $("timer-min"), timerSecInp = $("timer-sec"), timerStartBtn = $("timer-start"), timerResetBtn = $("timer-reset");
  let timerRem = 300, timerInterval = null;
  function renderTimer() { if (timerDisplay) timerDisplay.textContent = `${String(Math.floor(timerRem / 60)).padStart(2, "0")}:${String(timerRem % 60).padStart(2, "0")}`; }
  document.querySelectorAll(".timer-presets [data-sec]").forEach((b) => b.onclick = () => {
    playSoftShiftBlip("bmw"); clearInterval(timerInterval); timerInterval = null; if (timerStartBtn) timerStartBtn.textContent = "Start";
    timerRem = Number(b.dataset.sec) || 60; if (timerMinInp) timerMinInp.value = Math.floor(timerRem / 60); if (timerSecInp) timerSecInp.value = timerRem % 60; renderTimer();
  });
  [timerMinInp, timerSecInp].forEach((inp) => inp && (inp.onchange = () => { if (!timerInterval) { timerRem = Math.max(0, (Number(timerMinInp.value) || 0) * 60 + Math.min(59, Number(timerSecInp.value) || 0)); renderTimer(); } }));
  if (timerStartBtn) timerStartBtn.onclick = () => {
    playSoftShiftBlip("mercedes");
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; timerStartBtn.textContent = "Start"; return; }
    if (timerRem <= 0) timerRem = Math.max(1, (Number(timerMinInp?.value) || 0) * 60 + (Number(timerSecInp?.value) || 0));
    timerStartBtn.textContent = "Pause";
    timerInterval = setInterval(() => { timerRem--; renderTimer(); if (timerRem <= 0) { clearInterval(timerInterval); timerInterval = null; timerStartBtn.textContent = "Start"; playSoftShiftBlip("bmw"); showToast("Timer finished!"); } }, 1000);
  };
  if (timerResetBtn) timerResetBtn.onclick = () => {
    playSoftShiftBlip("bmw"); clearInterval(timerInterval); timerInterval = null; if (timerStartBtn) timerStartBtn.textContent = "Start";
    timerRem = (Number(timerMinInp?.value) || 0) * 60 + (Number(timerSecInp?.value) || 0); renderTimer();
  };

  const weatherForm = $("weather-form"), weatherCityInp = $("weather-city-input"), weatherLocBtn = $("weather-loc-btn");
  const weatherTempEl = $("weather-temp"), weatherDescEl = $("weather-desc"), weatherMetaEl = $("weather-meta");
  function wmoText(c) { return c === 0 ? "Clear Sky" : c <= 3 ? "Partly Cloudy" : c <= 48 ? "Foggy" : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : "Thunderstorm"; }
  async function fetchWeatherCoords(lat, lon, label) {
    if (!weatherDescEl) return;
    try {
      weatherDescEl.textContent = "Loading...";
      const d = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`)).json();
      if (weatherTempEl) weatherTempEl.textContent = `${Math.round(d.current.temperature_2m)}°C`;
      weatherDescEl.textContent = `${label} • ${wmoText(d.current.weather_code)}`;
      if (weatherMetaEl) weatherMetaEl.textContent = `Wind: ${d.current.wind_speed_10m} km/h • Humidity: ${d.current.relative_humidity_2m}%`;
    } catch { weatherDescEl.textContent = "Weather unavailable offline"; }
  }
  if (weatherForm) weatherForm.onsubmit = async (e) => {
    e.preventDefault(); const city = weatherCityInp?.value.trim(); if (!city) return;
    try { const d = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`)).json(); if (!d.results?.length) { weatherDescEl.textContent = "City not found"; return; } fetchWeatherCoords(d.results[0].latitude, d.results[0].longitude, d.results[0].name); } catch { weatherDescEl.textContent = "Search failed"; }
  };
  if (weatherLocBtn) weatherLocBtn.onclick = () => navigator.geolocation?.getCurrentPosition((p) => fetchWeatherCoords(p.coords.latitude, p.coords.longitude, "My Location"), () => fetchWeatherCoords(17.385, 78.4867, "Hyderabad"));
  fetchWeatherCoords(17.385, 78.4867, "Hyderabad");

  // ---------- UNLOCK & CRYPTO ----------
  function closeUnlockModal() { if (unlockModal) { passphraseInput.value = ""; unlockEnvNote.style.display = "none"; unlockModal.classList.add("hidden"); unlockModal.setAttribute("aria-hidden", "true"); } }
  if (unlockClose) unlockClose.onclick = closeUnlockModal;
  if (unlockModal) unlockModal.onclick = (e) => { if (e.target === unlockModal) closeUnlockModal(); };
  function shakeInput() { passphraseInput.value = ""; passphraseInput.classList.remove("shake"); void passphraseInput.offsetWidth; passphraseInput.classList.add("shake"); passphraseInput.focus(); }
  if (passphraseInput) passphraseInput.onanimationend = () => passphraseInput.classList.remove("shake");

  async function sha256Hex(t) { return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))).map((b) => b.toString(16).padStart(2, "0")).join(""); }
  async function deriveSessionKey(pw) {
    const enc = new TextEncoder(), km = await crypto.subtle.importKey("raw", enc.encode(pw), { name: "PBKDF2" }, false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: enc.encode("shared_cloud_gallery_aes_salt_2026"), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  function bytesToHex(b) { return Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join(""); }
  function hexToBytes(h) { const o = new Uint8Array(h.length / 2); for (let i = 0; i < o.length; i++) o[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16); return o; }
  function formatBytes(b) { if (!b) return "0 B"; const u = ["B", "KB", "MB", "GB"]; let i = 0, v = b; while (v >= 1024 && i < 3) { v /= 1024; i++; } return `${v.toFixed(i ? 1 : 0)} ${u[i]}`; }
  function getMediaKind(m, n) {
    const t = (m || "").toLowerCase(), nm = (n || "").toLowerCase();
    return (t.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp|svg|avif)$/.test(nm)) ? "photo" : (t.startsWith("video/") || /\.(mp4|webm|mov|mkv|avi|m4v)$/.test(nm)) ? "video" : (t.startsWith("audio/") || /\.(mp3|wav|m4a|ogg|aac|flac|opus)$/.test(nm)) ? "audio" : "photo";
  }

  async function prepareBytes(file, kind) {
    if (kind !== "photo" || file.type === "image/gif" || file.size <= 3 * 1024 * 1024) return { bytes: await file.arrayBuffer(), mime: file.type || "application/octet-stream" };
    return new Promise((resolve) => {
      const u = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(u); const maxD = 2048; let { width, height } = img;
        if (width <= maxD && height <= maxD && file.size <= 4 * 1024 * 1024) { file.arrayBuffer().then((b) => resolve({ bytes: b, mime: file.type || "image/jpeg" })); return; }
        if (width > height && width > maxD) { height = Math.round((height * maxD) / width); width = maxD; } else if (height > maxD) { width = Math.round((width * maxD) / height); height = maxD; }
        const c = document.createElement("canvas"); c.width = width; c.height = height; c.getContext("2d").drawImage(img, 0, 0, width, height);
        c.toBlob(async (b) => { c.width = 0; c.height = 0; resolve(b ? { bytes: await b.arrayBuffer(), mime: "image/jpeg" } : { bytes: await file.arrayBuffer(), mime: file.type || "image/jpeg" }); }, "image/jpeg", 0.86);
      };
      img.onerror = async () => { URL.revokeObjectURL(u); resolve({ bytes: await file.arrayBuffer(), mime: file.type || "image/jpeg" }); };
      img.src = u;
    });
  }

  async function encryptMediaFile(file, kind) {
    const { bytes, mime } = await prepareBytes(file, kind), iv = crypto.getRandomValues(new Uint8Array(12));
    const cipherBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, sessionKey, bytes);
    return { ivHex: bytesToHex(iv), cipherBlob: new Blob([cipherBuf], { type: "application/octet-stream" }), mime, size: cipherBuf.byteLength };
  }

  async function downloadAndDecryptRow(row) {
    const { data, error } = await sb.storage.from(BUCKET_NAME).download(row.storage_path);
    if (error) throw error;
    const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv: hexToBytes(row.iv_hex) }, sessionKey, await data.arrayBuffer());
    return URL.createObjectURL(new Blob([plainBuf], { type: row.mime_type || "application/octet-stream" }));
  }

  function isSupabaseConfigured() { return SUPABASE_URL.startsWith("https://") && SUPABASE_ANON_KEY.length > 20 && !SUPABASE_URL.includes("PASTE_YOUR"); }

  if (unlockForm) unlockForm.onsubmit = async (e) => {
    e.preventDefault(); unlockEnvNote.style.display = "none";
    if (!window.crypto?.subtle) { unlockEnvNote.textContent = "Requires HTTPS, localhost, or desktop file://."; unlockEnvNote.style.display = "block"; return; }
    const entered = passphraseInput.value; if (!entered) { shakeInput(); return; }
    unlockBtn.disabled = true; unlockBtn.textContent = "Unlocking..."; passphraseInput.disabled = true;
    try {
      if (!isSupabaseConfigured() || typeof window.supabase === "undefined") throw new Error("Verification service unavailable.");
      if (!sb) sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      const { data: verified, error: verifyError } = await sb.rpc("verify_vault_passphrase", { passphrase: entered });
      if (verifyError) throw new Error("Verification failed. Please try again.");
      if (verified !== true) { passphraseInput.disabled = false; shakeInput(); return; }
      sessionKey = await deriveSessionKey(entered);
      vaultId = await sha256Hex("vault_namespace_2026:" + entered);
      try { starredSet = new Set(JSON.parse(localStorage.getItem("sgg_stars_" + vaultId) || "[]")); } catch { starredSet = new Set(); }
      passphraseInput.value = ""; isLocked = false;
      stopClock(); stopContinuousRaceSound();
      if (engineStartBtn) { engineRunning = false; engineStartBtn.classList.remove("engine-on"); if (engineBtnState) engineBtnState.textContent = "START"; }
      closeUnlockModal();
      decoyView?.classList.add("hidden"); topHeader?.classList.add("hidden"); pageDotsWrap?.classList.add("hidden");
      weatherCanvas?.classList.add("hidden"); sunnyOrb?.classList.add("hidden");
      galleryView.classList.remove("hidden"); galleryView.setAttribute("aria-hidden", "false");

      if (!isSupabaseConfigured() || typeof window.supabase === "undefined") {
        setupBanner.classList.remove("hidden"); syncBadge.innerHTML = `<span class="sync-dot" style="background:#ef4444"></span>Not Configured`; renderDrive(); return;
      }
      setupBanner.classList.add("hidden");
      if (!sb) sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      await syncFromCloud(); subscribeRealtime();
    } catch (err) { unlockEnvNote.textContent = err.message || "Could not unlock."; unlockEnvNote.style.display = "block"; }
    finally { unlockBtn.disabled = false; unlockBtn.textContent = "Unlock"; passphraseInput.disabled = false; }
  };

  // ---------- GOOGLE DRIVE: FOLDERS, SORTING, VIEW TOGGLE, CAMERA + MEDIA ----------
  function rebuildFolderSet(rows) {
    const next = new Set(["My Drive"]);
    rows.forEach((r) => {
      const fp = (r.folder_name || "My Drive").trim() || "My Drive";
      let acc = "";
      fp.split("/").filter(Boolean).forEach((p) => { acc = acc ? `${acc}/${p}` : p; next.add(acc); });
    });
    folderSet = next;
    if (!folderSet.has(currentPath)) currentPath = "My Drive";
  }

  async function syncFromCloud() {
    if (isLocked || !sb) return;
    syncBadge.innerHTML = `<span class="sync-dot" style="background:#facc15"></span>Syncing...`;
    const { data, error } = await sb.from("shared_gallery").select("*").eq("vault_id", vaultId).order("created_at", { ascending: true });
    if (error) { showToast("Sync error: " + error.message); syncBadge.innerHTML = `<span class="sync-dot" style="background:#ef4444"></span>Error`; return; }

    const rows = data || []; rebuildFolderSet(rows);
    const prevMap = new Map(allCloudFiles.map((x) => [x.id, x]));
    const nextFiles = [];
    for (const row of rows) {
      if (row.mime_type === FOLDER_MARKER_MIME || row.file_name === FOLDER_MARKER_NAME) continue;
      const prev = prevMap.get(row.id), kind = getMediaKind(row.mime_type, row.file_name);
      if (prev) nextFiles.push({ ...row, kind, url: prev.url });
      else if (kind === "photo") { try { nextFiles.push({ ...row, kind, url: await downloadAndDecryptRow(row) }); } catch {} }
      else nextFiles.push({ ...row, kind, url: null });
    }
    const keep = new Set(nextFiles.map((x) => x.id));
    for (const old of allCloudFiles) if (!keep.has(old.id) && old.url) URL.revokeObjectURL(old.url);
    allCloudFiles = nextFiles;
    syncBadge.innerHTML = `<span class="sync-dot"></span>Live Sync`;
    renderDrive();
  }

  function subscribeRealtime() {
    if (!sb || realtimeChannel) return;
    realtimeChannel = sb.channel("shared-drive-live").on(
      "postgres_changes",
      { event: "*", schema: "public", table: "shared_gallery", filter: `vault_id=eq.${vaultId}` },
      async (payload) => {
        if (isLocked) return;
        if (payload.eventType === "INSERT" && payload.new) {
          const row = payload.new;
          if (row.mime_type === FOLDER_MARKER_MIME || row.file_name === FOLDER_MARKER_NAME) { rebuildFolderSet([...allCloudFiles, row]); renderDrive(); return; }
          if (allCloudFiles.some((x) => x.id === row.id)) return;
          const kind = getMediaKind(row.mime_type, row.file_name);
          let url = null;
          if (kind === "photo") { try { url = await downloadAndDecryptRow(row); } catch { return; } }
          allCloudFiles.push({ ...row, kind, url }); rebuildFolderSet(allCloudFiles); renderDrive(); showToast("New file synced!");
        } else if (payload.eventType === "DELETE" || payload.eventType === "UPDATE") { await syncFromCloud(); }
      }
    ).subscribe();
  }

  async function createCloudFolder(rawName) {
    if (!sb || isLocked) return;
    const clean = rawName.trim().replace(/[\\/]+/g, "-"); if (!clean) return;
    const targetFullPath = currentPath === "My Drive" ? `My Drive/${clean}` : `${currentPath}/${clean}`;
    if (folderSet.has(targetFullPath)) { currentPath = targetFullPath; driveFilter = "drive"; renderDrive(); return; }
    try {
      const { error } = await sb.from("shared_gallery").insert([{
        vault_id: vaultId, folder_name: targetFullPath, storage_path: `${vaultId}/__folder_${crypto.randomUUID()}`,
        iv_hex: "000000000000000000000000", file_name: FOLDER_MARKER_NAME, mime_type: FOLDER_MARKER_MIME, file_size: 0
      }]);
      if (error) throw error;
      folderSet.add(targetFullPath); currentPath = targetFullPath; driveFilter = "drive"; renderDrive();
      showToast(`Created folder "${clean}"`);
    } catch (err) { showToast("Folder error: " + (err.message || "Error")); }
  }

  // Safe Update Metadata (Rename / Move) — works even if Supabase UPDATE policy isn't added yet!
  async function updateRowMetadata(item, patch) {
    if (!sb || isLocked) return false;
    const { error: upErr } = await sb.from("shared_gallery").update(patch).eq("id", item.id);
    if (!upErr) return true;
    // Fallback: clone row with updated metadata + remove old row (keeps same encrypted storage_path!)
    const { error: insErr } = await sb.from("shared_gallery").insert([{
      vault_id: item.vault_id, folder_name: patch.folder_name ?? item.folder_name, storage_path: item.storage_path,
      iv_hex: item.iv_hex, file_name: patch.file_name ?? item.file_name, mime_type: item.mime_type, file_size: item.file_size
    }]);
    if (insErr) throw insErr;
    await sb.from("shared_gallery").delete().eq("id", item.id);
    return true;
  }

  async function deleteFolderAndContents(folderPath) {
    if (!sb || isLocked || folderPath === "My Drive") return;
    if (!confirm(`Delete folder "${folderPath.split("/").pop()}" and everything inside it?`)) return;
    try {
      const { data: rows } = await sb.from("shared_gallery").select("id, storage_path, folder_name, mime_type").eq("vault_id", vaultId);
      const targets = (rows || []).filter((r) => r.folder_name === folderPath || r.folder_name.startsWith(folderPath + "/"));
      const paths = targets.filter((t) => t.mime_type !== FOLDER_MARKER_MIME).map((t) => t.storage_path);
      if (paths.length) await sb.storage.from(BUCKET_NAME).remove(paths);
      for (const t of targets) await sb.from("shared_gallery").delete().eq("id", t.id);
      if (currentPath === folderPath || currentPath.startsWith(folderPath + "/")) currentPath = "My Drive";
      await syncFromCloud(); showToast("Folder deleted");
    } catch (err) { showToast("Delete error: " + err.message); }
  }

  async function uploadFiles(fileList, forcedKind = null, overridePath = null) {
    if (isLocked || !sb) { if (!isSupabaseConfigured()) showToast("Configure Supabase keys first"); return; }
    const files = Array.from(fileList); if (!files.length) return;
    const destFolder = overridePath || currentPath || "My Drive";
    uploadPanel.classList.add("show"); let uploaded = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > MAX_CLOUD_FILE_BYTES) { showToast(`${file.name} exceeds 48 MB limit`); continue; }
      const kind = forcedKind || getMediaKind(file.type, file.name);
      const pct = Math.round((i / files.length) * 100);
      upLabel.textContent = `Uploading to ${destFolder.split("/").pop()} (${i + 1}/${files.length})`;
      upPct.textContent = `${pct}%`; upFill.style.width = `${pct}%`;

      try {
        const { ivHex, cipherBlob, mime, size } = await encryptMediaFile(file, kind);
        const path = `${vaultId}/${crypto.randomUUID()}.bin`;
        const { error: upErr } = await sb.storage.from(BUCKET_NAME).upload(path, cipherBlob, { contentType: "application/octet-stream", upsert: false });
        if (upErr) throw upErr;

        const cleanName = file.name && file.name !== "image.png" ? file.name : `${kind}_${Date.now()}.${mime.split("/")[1] || "jpg"}`;
        const { data: inserted, error: dbErr } = await sb.from("shared_gallery").insert([{
          vault_id: vaultId, folder_name: destFolder, storage_path: path, iv_hex: ivHex, file_name: cleanName, mime_type: mime, file_size: size
        }]).select().single();
        if (dbErr) throw dbErr;

        if (inserted && !allCloudFiles.some((x) => x.id === inserted.id)) {
          let url = null;
          if (kind === "photo") {
            const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv: hexToBytes(ivHex) }, sessionKey, await cipherBlob.arrayBuffer());
            url = URL.createObjectURL(new Blob([plainBuf], { type: mime }));
          }
          allCloudFiles.push({ ...inserted, kind, url });
        }
        uploaded++;
      } catch (err) { showToast("Upload failed: " + (err.message || "Error")); }
    }
    upPct.textContent = "100%"; upFill.style.width = "100%";
    setTimeout(() => { uploadPanel.classList.remove("show"); upFill.style.width = "0%"; }, 600);
    folderSet.add(destFolder); renderDrive();
    if (uploaded) showToast(`Uploaded ${uploaded} file(s) to "${destFolder.split("/").pop()}"`);
  }

  // Camera vs Media Source Picker
  function openPhotoSourceModal(targetFolder) {
    pendingUploadPath = targetFolder || currentPath;
    if (psFolderLabel) psFolderLabel.textContent = pendingUploadPath.split("/").pop();
    photoSourceModal?.classList.remove("hidden");
    photoSourceModal?.setAttribute("aria-hidden", "false");
  }
  function closePhotoSourceModal() { photoSourceModal?.classList.add("hidden"); photoSourceModal?.setAttribute("aria-hidden", "true"); }
  if (psClose) psClose.onclick = closePhotoSourceModal;
  if (photoSourceModal) photoSourceModal.onclick = (e) => { if (e.target === photoSourceModal) closePhotoSourceModal(); };

  if (psMediaBtn) psMediaBtn.onclick = () => { closePhotoSourceModal(); photoInput.click(); };
  if (psCameraBtn) psCameraBtn.onclick = () => { closePhotoSourceModal(); openCameraCapture(); };

  async function openCameraCapture() {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile || !navigator.mediaDevices?.getUserMedia) { cameraInput.click(); return; }
    try {
      wcStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      wcVideo.srcObject = wcStream;
      webcamModal.classList.remove("hidden"); webcamModal.setAttribute("aria-hidden", "false");
    } catch { cameraInput.click(); }
  }
  function closeWebcamModal() {
    if (wcStream) { wcStream.getTracks().forEach((t) => t.stop()); wcStream = null; }
    if (wcVideo) wcVideo.srcObject = null;
    webcamModal?.classList.add("hidden"); webcamModal?.setAttribute("aria-hidden", "true");
  }
  if (wcClose) wcClose.onclick = closeWebcamModal;
  if (wcFallbackBtn) wcFallbackBtn.onclick = () => { closeWebcamModal(); cameraInput.click(); };
  if (wcSnapBtn) wcSnapBtn.onclick = () => {
    if (!wcVideo || !wcVideo.videoWidth) return;
    const c = document.createElement("canvas"); c.width = wcVideo.videoWidth; c.height = wcVideo.videoHeight;
    c.getContext("2d").drawImage(wcVideo, 0, 0);
    c.toBlob(async (blob) => {
      c.width = 0; c.height = 0; closeWebcamModal();
      if (blob) {
        const f = new File([blob], `camera_${Date.now()}.jpg`, { type: "image/jpeg" });
        await uploadFiles([f], "photo", pendingUploadPath || currentPath);
      }
    }, "image/jpeg", 0.9);
  };

  function getDirectSubfolders(parentPath) {
    const prefix = parentPath + "/";
    return Array.from(folderSet).filter((f) => f.startsWith(prefix) && !f.slice(prefix.length).includes("/")).sort();
  }

  function renderDrive() {
    // 1. Storage Bar
    const totalUsed = allCloudFiles.reduce((s, x) => s + (x.file_size || 0), 0);
    if (driveStorageText) driveStorageText.textContent = `${formatBytes(totalUsed)} / 1 GB`;
    if (driveStorageFill) driveStorageFill.style.width = `${Math.min(100, (totalUsed / MAX_QUOTA_BYTES) * 100)}%`;

    // 2. Sidebar Nav & Folder Tree
    driveNavBtns.forEach((b) => b.classList.toggle("active", b.dataset.filter === driveFilter));
    driveFolderTree.innerHTML = "";
    Array.from(folderSet).sort().forEach((fp) => {
      const depth = fp.split("/").length - 1, name = fp.split("/").pop();
      const cnt = allCloudFiles.filter((x) => (x.folder_name || "My Drive") === fp).length;
      const row = document.createElement("div");
      row.className = `tree-row ${driveFilter === "drive" && currentPath === fp ? "active" : ""}`;
      row.style.paddingLeft = `${0.65 + depth * 0.75}rem`;

      const left = document.createElement("div"); left.className = "tree-left";
      left.innerHTML = `<span>📂</span><span class="tree-name">${escapeHtml(name)}</span>`;
      const right = document.createElement("div"); right.className = "tree-right";
      const plus = document.createElement("button"); plus.type = "button"; plus.className = "tree-plus-btn"; plus.textContent = "+";
      plus.title = `Upload into ${name}`;
      plus.onclick = (e) => { e.stopPropagation(); openPhotoSourceModal(fp); };
      const cSpan = document.createElement("span"); cSpan.className = "tree-cnt"; cSpan.textContent = cnt;
      right.append(cSpan, plus); row.append(left, right);
      row.onclick = () => { driveFilter = "drive"; currentPath = fp; selectedIds.clear(); closeDriveDrawer(); renderDrive(); };
      driveFolderTree.appendChild(row);
    });

    // 3. Breadcrumbs
    breadcrumbsEl.innerHTML = "";
    if (driveFilter !== "drive") {
      const labels = { recent: "Recent Files", starred: "Starred ★", photo: "All Photos", video: "All Videos", audio: "All Audio" };
      const lbl = document.createElement("span"); lbl.className = "bc-cur"; lbl.textContent = labels[driveFilter] || "Drive";
      breadcrumbsEl.appendChild(lbl);
    } else {
      const parts = currentPath.split("/");
      parts.forEach((p, idx) => {
        if (idx > 0) { const sep = document.createElement("span"); sep.className = "bc-sep"; sep.textContent = "›"; breadcrumbsEl.appendChild(sep); }
        const pathHere = parts.slice(0, idx + 1).join("/");
        const b = document.createElement("button"); b.type = "button";
        b.className = `bc-btn ${idx === parts.length - 1 ? "current" : ""}`; b.textContent = p;
        b.onclick = () => { currentPath = pathHere; selectedIds.clear(); renderDrive(); };
        breadcrumbsEl.appendChild(b);
      });
    }
    if (currentUploadTargetEl) currentUploadTargetEl.textContent = currentPath.replace(/\//g, " › ");

    // 4. Filter & Sort
    const q = (searchInput?.value || "").trim().toLowerCase();
    const subfolders = (driveFilter === "drive" && !q) ? getDirectSubfolders(currentPath) : [];
    let items = [];
    if (driveFilter === "drive") items = q ? [...allCloudFiles] : allCloudFiles.filter((x) => (x.folder_name || "My Drive") === currentPath);
    else if (driveFilter === "recent") items = [...allCloudFiles];
    else if (driveFilter === "starred") items = allCloudFiles.filter((x) => starredSet.has(x.id));
    else items = allCloudFiles.filter((x) => x.kind === driveFilter);
    if (q) items = items.filter((x) => (x.file_name || "").toLowerCase().includes(q) || (x.folder_name || "").toLowerCase().includes(q));

    const sm = driveFilter === "recent" ? "date-desc" : (sortSelect?.value || "date-asc");
    items.sort((a, b) => {
      if (sm === "date-desc") return new Date(b.created_at) - new Date(a.created_at);
      if (sm === "name-asc") return (a.file_name || "").localeCompare(b.file_name || "");
      if (sm === "name-desc") return (b.file_name || "").localeCompare(a.file_name || "");
      if (sm === "size-desc") return (b.file_size || 0) - (a.file_size || 0);
      if (sm === "size-asc") return (a.file_size || 0) - (b.file_size || 0);
      if (sm === "type-asc") return (a.kind || "").localeCompare(b.kind || "");
      return new Date(a.created_at) - new Date(b.created_at);
    });
    displayedFiles = items;
    updateBulkBar();

    driveContent.innerHTML = "";

    // Subfolder Cards
    if (subfolders.length) {
      const h = document.createElement("div"); h.className = "drive-sec-title"; h.textContent = "Folders"; driveContent.appendChild(h);
      const fGrid = document.createElement("div"); fGrid.className = "folder-cards-grid";
      subfolders.forEach((sf) => {
        const name = sf.split("/").pop();
        const cnt = allCloudFiles.filter((x) => x.folder_name === sf || x.folder_name.startsWith(sf + "/")).length;
        const fc = document.createElement("div"); fc.className = "folder-card";
        fc.innerHTML = `<div class="fc-left"><span class="fc-ico">📂</span><div class="fc-info"><div class="fc-name">${escapeHtml(name)}</div><div class="fc-sub">${cnt} item(s)</div></div></div>`;
        const acts = document.createElement("div"); acts.className = "fc-actions";
        const plus = document.createElement("button"); plus.type = "button"; plus.className = "fc-plus-btn"; plus.textContent = "+";
        plus.title = `Upload photo into ${name}`; plus.onclick = (e) => { e.stopPropagation(); openPhotoSourceModal(sf); };
        const del = document.createElement("button"); del.type = "button"; del.className = "fc-del-btn"; del.textContent = "✕";
        del.title = "Delete folder"; del.onclick = (e) => { e.stopPropagation(); deleteFolderAndContents(sf); };
        acts.append(plus, del); fc.appendChild(acts); fc.onclick = () => { currentPath = sf; selectedIds.clear(); renderDrive(); };
        fGrid.appendChild(fc);
      });
      driveContent.appendChild(fGrid);
    }

    const fh = document.createElement("div"); fh.className = "drive-sec-title"; fh.textContent = `Files (${displayedFiles.length})`;
    driveContent.appendChild(fh);

    if (!displayedFiles.length) {
      const empty = document.createElement("div"); empty.className = "empty-state";
      empty.textContent = isSupabaseConfigured() ? "No files here yet. Upload using Camera or Media above!" : "Configure Supabase keys in app.js.";
      driveContent.appendChild(empty); return;
    }

    if (layoutMode === "list") renderDriveList();
    else renderDriveGrid();
  }

  function renderDriveGrid() {
    const grid = document.createElement("div"); grid.className = "photo-grid";
    displayedFiles.forEach((item, idx) => {
      const sel = selectedIds.has(item.id), isStar = starredSet.has(item.id);
      const card = document.createElement("div"); card.className = `photo-card ${sel ? "selected" : ""}`;
      const wrap = document.createElement("div"); wrap.className = "thumb-wrap";
      wrap.onclick = (e) => { if (!e.target.closest(".sel-check")) openLightbox(idx); };
      if (item.kind === "photo" && item.url) { const img = document.createElement("img"); img.src = item.url; img.alt = item.file_name || ""; img.loading = "lazy"; wrap.appendChild(img); }
      else { const tile = document.createElement("div"); tile.className = "media-tile"; tile.innerHTML = item.kind === "video" ? "🎬<span>VIDEO</span>" : "🎵<span>AUDIO</span>"; wrap.appendChild(tile); }

      const tl = document.createElement("div"); tl.className = "badge-tl";
      const cb = document.createElement("input"); cb.type = "checkbox"; cb.className = "sel-check"; cb.checked = sel;
      cb.onchange = () => { if (cb.checked) selectedIds.add(item.id); else selectedIds.delete(item.id); card.classList.toggle("selected", cb.checked); updateBulkBar(); };
      const seq = document.createElement("span"); seq.className = "seq-badge-inline"; seq.textContent = `#${idx + 1}`;
      tl.append(cb, seq);
      const tp = document.createElement("span"); tp.className = "type-badge"; tp.textContent = item.kind;
      wrap.append(tl, tp);

      const body = document.createElement("div"); body.className = "card-body";
      const row1 = document.createElement("div"); row1.className = "item-title-row";
      const nm = document.createElement("div"); nm.className = "card-name"; nm.textContent = item.file_name || "File";
      const st = document.createElement("button"); st.type = "button"; st.className = `star-btn ${isStar ? "on" : ""}`; st.textContent = isStar ? "★" : "☆";
      st.onclick = () => toggleStar(item.id);
      row1.append(nm, st);

      const mt = document.createElement("div"); mt.className = "card-meta"; mt.textContent = `${formatBytes(item.file_size)} • ${new Date(item.created_at).toLocaleDateString()}`;
      const act = document.createElement("div"); act.className = "card-actions";
      const dl = mkCBtn("⬇", "Download", () => triggerDownload(item));
      const rn = mkCBtn("✎", "Rename", () => openRenameModal(item));
      const mv = mkCBtn("⇄", "Move", () => openMoveModal([item]));
      const info = mkCBtn("ⓘ", "Details", () => openInfoModal(item));
      const rm = mkCBtn("✕", "Delete", () => deleteCloudItem(item), true);
      act.append(dl, rn, mv, info, rm);
      body.append(row1, mt, act); card.append(wrap, body); grid.appendChild(card);
    });
    driveContent.appendChild(grid);
  }

  function renderDriveList() {
    const wrap = document.createElement("div"); wrap.className = "drive-table-wrap";
    const table = document.createElement("table"); table.className = "drive-table";
    table.innerHTML = "<thead><tr><th>#</th><th>Name</th><th>Folder</th><th>Size</th><th>Date</th><th>Actions</th></tr></thead>";
    const tbody = document.createElement("tbody");

    displayedFiles.forEach((item, idx) => {
      const tr = document.createElement("tr"), sel = selectedIds.has(item.id);
      const td1 = document.createElement("td");
      const cb = document.createElement("input"); cb.type = "checkbox"; cb.className = "sel-check"; cb.checked = sel;
      cb.onchange = () => { if (cb.checked) selectedIds.add(item.id); else selectedIds.delete(item.id); updateBulkBar(); };
      td1.append(cb, ` #${idx + 1}`);

      const td2 = document.createElement("td");
      const nc = document.createElement("div"); nc.className = "list-name-cell";
      const ico = item.kind === "photo" ? "🖼" : item.kind === "video" ? "🎬" : "🎵";
      nc.innerHTML = `<span>${ico}</span><span>${escapeHtml(item.file_name)}</span>`; nc.onclick = () => openLightbox(idx); td2.appendChild(nc);
      const td3 = document.createElement("td"); td3.textContent = (item.folder_name || "My Drive").split("/").pop();
      const td4 = document.createElement("td"); td4.textContent = formatBytes(item.file_size);
      const td5 = document.createElement("td"); td5.textContent = new Date(item.created_at).toLocaleDateString();
      const td6 = document.createElement("td"); const div = document.createElement("div"); div.className = "list-actions";
      div.append(
        mkCBtn("⬇", "Download", () => triggerDownload(item)),
        mkCBtn("✎", "Rename", () => openRenameModal(item)),
        mkCBtn("⇄", "Move", () => openMoveModal([item])),
        mkCBtn("✕", "Delete", () => deleteCloudItem(item), true)
      );
      td6.appendChild(div); tr.append(td1, td2, td3, td4, td5, td6); tbody.appendChild(tr);
    });
    table.appendChild(tbody); wrap.appendChild(table); driveContent.appendChild(wrap);
  }

  function mkCBtn(txt, title, fn, danger = false) {
    const b = document.createElement("button"); b.type = "button"; b.className = `c-btn ${danger ? "danger" : ""}`;
    b.textContent = txt; b.title = title; b.onclick = (e) => { e.stopPropagation(); fn(); }; return b;
  }

  function toggleStar(id) {
    if (starredSet.has(id)) starredSet.delete(id); else starredSet.add(id);
    if (vaultId) localStorage.setItem("sgg_stars_" + vaultId, JSON.stringify(Array.from(starredSet)));
    renderDrive();
  }

  function updateBulkBar() {
    if (!bulkBar) return;
    bulkBar.classList.toggle("hidden", selectedIds.size === 0);
    if (bulkCountEl) bulkCountEl.textContent = `${selectedIds.size} selected`;
  }

  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  async function ensureDecryptedUrl(item) { if (!item.url) item.url = await downloadAndDecryptRow(item); return item.url; }
  async function triggerDownload(item) {
    if (!item) return;
    try { if (!item.url) showToast(`Decrypting ${item.file_name}...`); const u = await ensureDecryptedUrl(item); const a = document.createElement("a"); a.href = u; a.download = item.file_name || "file"; a.click(); }
    catch (err) { showToast("Download failed: " + err.message); }
  }
  if (downloadAllBtn) downloadAllBtn.onclick = async () => {
    if (!displayedFiles.length) { showToast("No files to download"); return; }
    showToast(`Downloading ${displayedFiles.length} file(s)...`);
    for (let i = 0; i < displayedFiles.length; i++) { await triggerDownload(displayedFiles[i]); if (i < displayedFiles.length - 1) await new Promise((r) => setTimeout(r, 300)); }
  };

  async function deleteCloudItem(item, skipConfirm = false) {
    if (!sb || isLocked) return;
    if (!skipConfirm && !confirm(`Delete "${item.file_name}"?`)) return;
    await sb.storage.from(BUCKET_NAME).remove([item.storage_path]);
    await sb.from("shared_gallery").delete().eq("id", item.id);
    const idx = allCloudFiles.findIndex((x) => x.id === item.id);
    if (idx !== -1) { if (allCloudFiles[idx].url) URL.revokeObjectURL(allCloudFiles[idx].url); allCloudFiles.splice(idx, 1); }
    selectedIds.delete(item.id); renderDrive(); if (!skipConfirm) showToast("Deleted");
  }

  // Action Modals (Create Folder / Rename / Move / Details Info)
  function openDriveModal({ title, bodyHtml, submitText = "Save", showSubmit = true, onSubmit }) {
    folderModalTitle.textContent = title;
    folderModalBody.innerHTML = bodyHtml;
    folderModalSubmit.textContent = submitText;
    folderModalSubmit.style.display = showSubmit ? "inline-flex" : "none";
    modalSubmitHandler = onSubmit;
    folderModal.classList.remove("hidden"); folderModal.setAttribute("aria-hidden", "false");
    const inp = folderModalBody.querySelector("input, select");
    if (inp) requestAnimationFrame(() => inp.focus());
  }
  function closeFolderModal() { folderModal?.classList.add("hidden"); folderModal?.setAttribute("aria-hidden", "true"); modalSubmitHandler = null; }
  if (folderModalClose) folderModalClose.onclick = closeFolderModal;
  if (folderModal) folderModal.onclick = (e) => { if (e.target === folderModal) closeFolderModal(); };
  if (folderModalForm) folderModalForm.onsubmit = async (e) => { e.preventDefault(); if (modalSubmitHandler) await modalSubmitHandler(); };

  function openNewFolderModal() {
    openDriveModal({
      title: `New Folder in "${currentPath.split("/").pop()}"`,
      bodyHtml: `<input id="dyn-inp" type="text" placeholder="Folder name..." />`,
      submitText: "Create Folder",
      onSubmit: async () => { const v = $("dyn-inp").value.trim(); if (!v) return; closeFolderModal(); await createCloudFolder(v); }
    });
  }
  function openRenameModal(item) {
    openDriveModal({
      title: "Rename File",
      bodyHtml: `<input id="dyn-inp" type="text" value="${escapeHtml(item.file_name)}" />`,
      submitText: "Rename",
      onSubmit: async () => {
        const v = $("dyn-inp").value.trim(); if (!v) return;
        closeFolderModal(); await updateRowMetadata(item, { file_name: v }); await syncFromCloud(); showToast("Renamed");
      }
    });
  }
  function openMoveModal(items) {
    const opts = Array.from(folderSet).sort().map((f) => `<option value="${escapeHtml(f)}" ${f === currentPath ? "selected" : ""}>${escapeHtml(f.replace(/\//g, " › "))}</option>`).join("");
    openDriveModal({
      title: `Move ${items.length} File(s) to Folder`,
      bodyHtml: `<select id="dyn-sel" class="drive-select" style="width:100%; padding:0.75rem;">${opts}</select>`,
      submitText: "Move Here",
      onSubmit: async () => {
        const dest = $("dyn-sel").value; closeFolderModal();
        for (const it of items) await updateRowMetadata(it, { folder_name: dest });
        selectedIds.clear(); await syncFromCloud(); showToast(`Moved to ${dest.split("/").pop()}`);
      }
    });
  }
  function openInfoModal(item) {
    openDriveModal({
      title: "File Details",
      showSubmit: false,
      bodyHtml: `<div style="font-size:0.84rem; color:#cbd5e1; display:flex; flex-direction:column; gap:0.45rem;">
        <div><strong>Name:</strong> ${escapeHtml(item.file_name)}</div>
        <div><strong>Folder:</strong> ${escapeHtml(item.folder_name || "My Drive")}</div>
        <div><strong>Type:</strong> ${escapeHtml(item.mime_type)}</div>
        <div><strong>Size:</strong> ${formatBytes(item.file_size)}</div>
        <div><strong>Uploaded:</strong> ${new Date(item.created_at).toLocaleString()}</div>
      </div>`
    });
  }

  // Bulk Actions
  if (bulkSelectAllBtn) bulkSelectAllBtn.onclick = () => { displayedFiles.forEach((x) => selectedIds.add(x.id)); renderDrive(); };
  if (bulkClearBtn) bulkClearBtn.onclick = () => { selectedIds.clear(); renderDrive(); };
  if (bulkMoveBtn) bulkMoveBtn.onclick = () => { const items = displayedFiles.filter((x) => selectedIds.has(x.id)); if (items.length) openMoveModal(items); };
  if (bulkDownloadBtn) bulkDownloadBtn.onclick = async () => { for (const x of displayedFiles) if (selectedIds.has(x.id)) { await triggerDownload(x); await new Promise((r) => setTimeout(r, 250)); } };
  if (bulkDeleteBtn) bulkDeleteBtn.onclick = async () => {
    const items = displayedFiles.filter((x) => selectedIds.has(x.id));
    if (!items.length || !confirm(`Delete ${items.length} selected file(s)?`)) return;
    for (const x of items) await deleteCloudItem(x, true);
    showToast(`Deleted ${items.length} file(s)`);
  };

  // Lightbox
  function openLightbox(idx) { if (displayedFiles.length) { lbIndex = idx; lightbox.classList.remove("hidden"); lightbox.setAttribute("aria-hidden", "false"); renderLightbox(); } }
  function stopPlayers() { lbVideo.pause(); lbVideo.removeAttribute("src"); lbVideo.load(); lbAudio.pause(); lbAudio.removeAttribute("src"); lbAudio.load(); }
  function closeLightbox() {
    if (autoplayTimer) { clearInterval(autoplayTimer); autoplayTimer = null; }
    lbAutoplay.textContent = "▶ Auto Loop"; stopPlayers();
    lbImg.classList.add("hidden"); lbVideo.classList.add("hidden"); lbAudioBox.classList.add("hidden");
    lbImg.removeAttribute("src"); lightbox.classList.add("hidden"); lightbox.setAttribute("aria-hidden", "true");
  }
  async function renderLightbox() {
    const item = displayedFiles[lbIndex]; if (!item) return;
    stopPlayers(); lbImg.classList.add("hidden"); lbVideo.classList.add("hidden"); lbAudioBox.classList.add("hidden");
    lbCounter.textContent = `${lbIndex + 1} / ${displayedFiles.length}`; lbFilename.textContent = item.file_name || "";
    const multi = displayedFiles.length > 1; lbPrev.style.display = multi ? "block" : "none"; lbNext.style.display = multi ? "block" : "none";
    lbAutoplay.style.display = item.kind === "photo" ? "inline-flex" : "none";
    if (item.kind === "photo") { const u = await ensureDecryptedUrl(item); if (displayedFiles[lbIndex]?.id === item.id && !lightbox.classList.contains("hidden")) { lbImg.src = u; lbImg.classList.remove("hidden"); } }
    else if (item.kind === "video") { lbFilename.textContent = `${item.file_name} (Loading...)`; const u = await ensureDecryptedUrl(item); if (displayedFiles[lbIndex]?.id === item.id && !lightbox.classList.contains("hidden")) { lbFilename.textContent = item.file_name; lbVideo.src = u; lbVideo.classList.remove("hidden"); lbVideo.play().catch(() => {}); } }
    else { lbAudioTitle.textContent = `${item.file_name} (Loading...)`; lbAudioBox.classList.remove("hidden"); const u = await ensureDecryptedUrl(item); if (displayedFiles[lbIndex]?.id === item.id && !lightbox.classList.contains("hidden")) { lbAudioTitle.textContent = item.file_name; lbAudio.src = u; lbAudio.play().catch(() => {}); } }
  }
  function stepLightbox(d) { if (displayedFiles.length > 1) { lbIndex = (lbIndex + d + displayedFiles.length) % displayedFiles.length; renderLightbox(); } }
  if (lbAutoplay) lbAutoplay.onclick = () => { if (autoplayTimer) { clearInterval(autoplayTimer); autoplayTimer = null; lbAutoplay.textContent = "▶ Auto Loop"; } else { lbAutoplay.textContent = "❚❚ Pause"; autoplayTimer = setInterval(() => stepLightbox(1), 2600); } };
  if (lbDownload) lbDownload.onclick = () => { if (displayedFiles[lbIndex]) triggerDownload(displayedFiles[lbIndex]); };
  if (lbClose) lbClose.onclick = closeLightbox; if (lbPrev) lbPrev.onclick = () => stepLightbox(-1); if (lbNext) lbNext.onclick = () => stepLightbox(1);
  if (lbStage) lbStage.onclick = (e) => { if (e.target === lbStage) closeLightbox(); };

  function lockAndHide() {
    isLocked = true; closeLightbox(); closeFolderModal(); closePhotoSourceModal(); closeWebcamModal(); closeDriveDrawer();
    if (realtimeChannel && sb) { sb.removeChannel(realtimeChannel); realtimeChannel = null; }
    sessionKey = null; vaultId = null; selectedIds.clear();
    for (const item of allCloudFiles) if (item.url) URL.revokeObjectURL(item.url);
    allCloudFiles = []; displayedFiles = []; driveContent.innerHTML = ""; driveFolderTree.innerHTML = ""; passphraseInput.value = "";
    galleryView.classList.add("hidden"); galleryView.setAttribute("aria-hidden", "true");
    decoyView.classList.remove("hidden"); topHeader.classList.remove("hidden");
    pageDotsWrap.classList.remove("hidden"); weatherCanvas.classList.remove("hidden"); sunnyOrb?.classList.remove("hidden");
    startClock(); requestAnimationFrame(renderWeatherLoop); decoyView.scrollTo({ top: 0 });
  }
  if (lockBtn) lockBtn.onclick = lockAndHide;

  function closeDriveDrawer() { driveSidebar?.classList.remove("open"); driveDrawerBg?.classList.remove("open"); }
  if (driveMenuBtn) driveMenuBtn.onclick = () => { driveSidebar?.classList.add("open"); driveDrawerBg?.classList.add("open"); };
  if (driveDrawerBg) driveDrawerBg.onclick = closeDriveDrawer;

  if (driveNewBtn) driveNewBtn.onclick = (e) => { e.stopPropagation(); driveNewMenu?.classList.toggle("open"); };
  document.addEventListener("click", () => driveNewMenu?.classList.remove("open"));
  if (driveNewMenu) driveNewMenu.onclick = (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    driveNewMenu.classList.remove("open"); const a = b.dataset.act;
    if (a === "new-folder") openNewFolderModal();
    else if (a === "up-camera") { pendingUploadPath = currentPath; openCameraCapture(); }
    else if (a === "up-photo") { pendingUploadPath = currentPath; photoInput.click(); }
    else if (a === "up-video") videoInput.click();
    else if (a === "up-audio") audioInput.click();
    else if (a === "up-any") { pendingUploadPath = currentPath; anyInput.click(); }
  };

  driveNavBtns.forEach((b) => b.onclick = () => { driveFilter = b.dataset.filter; selectedIds.clear(); closeDriveDrawer(); renderDrive(); });
  if (sidebarAddFolderBtn) sidebarAddFolderBtn.onclick = openNewFolderModal;
  if (newSubfolderBtn) newSubfolderBtn.onclick = openNewFolderModal;
  if (uploadCurrentBtn) uploadCurrentBtn.onclick = () => openPhotoSourceModal(currentPath);
  if (addPhotoBtn) addPhotoBtn.onclick = () => openPhotoSourceModal(currentPath);
  if (addVideoBtn) addVideoBtn.onclick = () => videoInput.click();
  if (addAudioBtn) addAudioBtn.onclick = () => audioInput.click();

  if (sortSelect) sortSelect.onchange = () => renderDrive();
  if (viewToggleBtn) viewToggleBtn.onclick = () => { layoutMode = layoutMode === "grid" ? "list" : "grid"; viewToggleBtn.textContent = layoutMode === "grid" ? "☰ List" : "▦ Grid"; renderDrive(); };

  if (cameraInput) cameraInput.onchange = async () => { const d = pendingUploadPath || currentPath; pendingUploadPath = null; if (cameraInput.files.length) await uploadFiles(cameraInput.files, "photo", d); cameraInput.value = ""; };
  if (photoInput) photoInput.onchange = async () => { const d = pendingUploadPath || currentPath; pendingUploadPath = null; if (photoInput.files.length) await uploadFiles(photoInput.files, "photo", d); photoInput.value = ""; };
  if (videoInput) videoInput.onchange = async () => { if (videoInput.files.length) await uploadFiles(videoInput.files, "video"); videoInput.value = ""; };
  if (audioInput) audioInput.onchange = async () => { if (audioInput.files.length) await uploadFiles(audioInput.files, "audio"); audioInput.value = ""; };
  if (anyInput) anyInput.onchange = async () => { const d = pendingUploadPath || currentPath; pendingUploadPath = null; if (anyInput.files.length) await uploadFiles(anyInput.files, null, d); anyInput.value = ""; };

  window.addEventListener("dragover", (e) => { if (!isLocked) e.preventDefault(); });
  window.addEventListener("drop", async (e) => { if (!isLocked) { e.preventDefault(); if (e.dataTransfer?.files?.length) await uploadFiles(e.dataTransfer.files); } });
  document.addEventListener("paste", async (e) => {
    if (isLocked || (e.target && e.target.matches("input, select, textarea"))) return;
    const cd = e.clipboardData; if (!cd) return; const files = [];
    if (cd.items) for (const it of cd.items) if (it.kind === "file") { const f = it.getAsFile(); if (f) files.push(f); }
    if (!files.length && cd.files?.length) for (const f of cd.files) files.push(f);
    if (files.length) { e.preventDefault(); await uploadFiles(files); }
  });

  if (searchInput) searchInput.oninput = () => renderDrive();
  if (refreshBtn) refreshBtn.onclick = () => syncFromCloud();
  document.addEventListener("visibilitychange", () => { if (!isLocked && document.visibilityState === "visible") syncFromCloud(); });

  let touchX = 0;
  if (lightbox) {
    lightbox.addEventListener("touchstart", (e) => { if (e.touches.length === 1) touchX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", (e) => { if (e.changedTouches.length === 1) { const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 55) stepLightbox(dx < 0 ? 1 : -1); } }, { passive: true });
  }

  function showToast(msg) {
    if (!toastStack) return;
    const el = document.createElement("div"); el.className = "toast"; el.textContent = msg;
    toastStack.appendChild(el); setTimeout(() => el.remove(), 2600);
  }
})();
