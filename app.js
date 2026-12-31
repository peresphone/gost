(function(){
  "use strict";
  const FA = "۰۱۲۳۴۵۶۷۸۹";
  const fa = n => String(n).replace(/\d/g, d => FA[+d]);

  const stage = document.getElementById("stage");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const timeline = document.getElementById("timeline");
  const pbar = document.getElementById("pbar");
  const hud = document.getElementById("hud");
  const ctrl = document.getElementById("ctrl");
  const btnPlay = document.getElementById("btnPlay");

  const chapters = ["داستان من","مسائل","ساخت","اجرا","شما","آینده"];
  const N = slides.length;

  /* ---------- scale stage ---------- */
  function fit(){
    const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.setProperty("--s", s.toFixed(4));
  }
  window.addEventListener("resize", fit);
  fit();

  /* ---------- timeline ---------- */
  let chEls = [];
  function buildTimeline(){
    timeline.innerHTML = "";
    chEls = chapters.map((c, ci) => {
      const d = document.createElement("div");
      d.className = "ch";
      d.title = c;
      d.innerHTML = "<i></i>";
      timeline.appendChild(d);
      return d;
    });
    const lab = document.createElement("span");
    lab.className = "lab";
    lab.id = "chLab";
    timeline.appendChild(lab);
  }
  buildTimeline();
  const chLab = document.getElementById("chLab");

  /* ---------- rings ---------- */
  document.querySelectorAll(".ring").forEach(ring => {
    const names = (ring.dataset.ring || "").split("|").filter(Boolean);
    const coreTxt = ring.dataset.core || "";
    const redIdx = (ring.dataset.red || "").split(",").filter(x => x !== "").map(Number);
    const orbit = document.createElement("div");
    orbit.className = "orbit";
    ring.appendChild(orbit);
    const core = document.createElement("div");
    core.className = "core a";
    core.style.setProperty("--i", 1);
    core.textContent = coreTxt;
    ring.appendChild(core);
    const n = names.length;
    names.forEach((name, i) => {
      const ang = (-90 + i * 360 / n) * Math.PI / 180;
      const x = 50 + Math.cos(ang) * 41;
      const y = 50 + Math.sin(ang) * 42;
      const el = document.createElement("div");
      el.className = "node pop" + (redIdx.includes(i) ? " red" : "");
      el.style.setProperty("--i", 2 + i * 0.6);
      el.style.left = x + "%";
      el.style.top = y + "%";
      el.style.transform = "translate(-50%,-50%)";
      el.textContent = name;
      ring.appendChild(el);
    });
  });

  /* ---------- counters ---------- */
  let countTimers = [];
  function runCounters(slide){
    countTimers.forEach(t => cancelAnimationFrame(t));
    countTimers = [];
    slide.querySelectorAll("[data-count]").forEach((el, idx) => {
      const target = +el.dataset.count;
      const delay = 600 + idx * 110;
      const dur = 1200;
      const t0 = performance.now() + delay;
      const step = now => {
        let p = Math.min(1, Math.max(0, (now - t0) / dur));
        const e = 1 - Math.pow(1 - p, 3);
        el.textContent = fa(Math.round(target * e)) + "٪";
        if (p < 1) countTimers.push(requestAnimationFrame(step));
      };
      countTimers.push(requestAnimationFrame(step));
    });
  }

  /* ---------- navigation & autoplay ---------- */
  let cur = 0;
  let playing = false;
  let slideStart = 0;
  let pausedAt = 0;
  let rafId = 0;
  const durations = slides.map(s => Math.max(3, +(s.dataset.dur || 12)));

  function renderTimeline(){
    const ci = +(slides[cur].dataset.ch || 0);
    const chSlides = slides.map((s, i) => ({ch: +(s.dataset.ch || 0), i}));
    chEls.forEach((el, k) => {
      el.classList.toggle("done", k < ci);
      el.classList.toggle("on", k === ci);
      el.style.removeProperty("--p");
    });
    chLab.textContent = chapters[ci] || "";
    // progress inside the current chapter
    const inCh = chSlides.filter(x => x.ch === ci);
    const seq = inCh.findIndex(x => x.i === cur);
    const seg = el => el.querySelector("i");
    // fill previous segments in this chapter (already done visual)
    chEls.forEach(e => { if (!e.classList.contains("on")) e.style.removeProperty("--p"); });
    const p = Math.max(0, Math.min(1, (seq + chapterProgress()) / inCh.length));
    chEls[ci].style.setProperty("--p", p.toFixed(4));
  }
  function chapterProgress(){
    return playing ? Math.min(1, (performance.now() - slideStart) / (durations[cur] * 1000)) : (pausedAt / (durations[cur] * 1000));
  }

  function show(i, opts){
    opts = opts || {};
    i = Math.max(0, Math.min(N - 1, i));
    cur = i;
    slides.forEach((s, k) => s.classList.toggle("active", k === i));
    hud.textContent = (i + 1) + " / " + N;
    slideStart = performance.now();
    pausedAt = 0;
    runCounters(slides[i]);
    if (!opts.keepPlay) start();
    renderTimeline();
  }

  function tick(){
    rafId = requestAnimationFrame(tick);
    if (!playing) return;
    const dur = durations[cur] * 1000;
    const el = performance.now() - slideStart;
    const p = Math.min(1, el / dur);
    pbar.style.width = (p * 100).toFixed(2) + "%";
    const ci = +(slides[cur].dataset.ch || 0);
    const inCh = slides.filter(s => +(s.dataset.ch || 0) === ci);
    const seq = inCh.indexOf(slides[cur]);
    chEls[ci].style.setProperty("--p", Math.max(0, Math.min(1, (seq + p) / inCh.length)).toFixed(4));
    if (p >= 1){
      if (cur < N - 1){ show(cur + 1); }
      else { playing = false; pbar.style.width = "100%"; updatePlayBtn(); }
    }
  }
  function start(){
    playing = true;
    if (!pausedAt) slideStart = performance.now();
    else { slideStart = performance.now() - pausedAt; pausedAt = 0; }
    updatePlayBtn();
  }
  function pause(){
    if (!playing) return;
    playing = false;
    pausedAt = Math.max(0, performance.now() - slideStart);
    updatePlayBtn();
  }
  function toggle(){
    if (playing) pause(); else start();
  }
  function updatePlayBtn(){
    btnPlay.textContent = playing ? "❚❚" : "▶";
  }

  function next(){ show(cur + 1); }
  function prev(){
    const el = performance.now() - slideStart;
    if (playing && el > 1500 && el < durations[cur]*1000) { show(cur); }
    else show(cur - 1);
  }

  /* ---------- controls ---------- */
  document.getElementById("btnNext").addEventListener("click", next);
  document.getElementById("btnPrev").addEventListener("click", prev);
  btnPlay.addEventListener("click", toggle);
  document.getElementById("btnFull").addEventListener("click", () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(()=>{});
    else document.exitFullscreen();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "PageDown") { e.preventDefault(); next(); }
    else if (e.key === "ArrowRight" || e.key === "PageUp") { e.preventDefault(); prev(); }
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); }
    else if (e.key === "f" || e.key === "F") { document.getElementById("btnFull").click(); }
    else if (e.key === "Home") { show(0); }
    else if (e.key === "End") { show(N - 1); }
  });
  // click on stage (not on controls) advances
  stage.addEventListener("click", e => {
    if (e.clientX < 140 && e.clientY > window.innerHeight - 60) return;
    next();
  });
  let hideT;
  const wake = () => { ctrl.classList.add("show"); clearTimeout(hideT); hideT = setTimeout(() => ctrl.classList.remove("show"), 2500); };
  window.addEventListener("mousemove", wake);
  wake();

  updatePlayBtn();
  show(0);
  rafId = requestAnimationFrame(tick);
})();
