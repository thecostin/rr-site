// ---- Links: change these in one place ----
const LINKS = {
  // Empty until Orra's code is public: the links say "opens with the first release".
  repo: "",
  // Empty until Orra is on Google Play (app ID app.rr.launcher): the button shows "Soon".
  google: "",
  // Empty until the iPhone app is on the App Store: the button shows "Soon".
  apple: "",
  // Where the "notify me" form sends emails (the Cloudflare worker in rr/waitlist).
  waitlist: "https://api.orraphone.com/waitlist",
};

// "Remove animations" on a phone: keep fades, counts and the sunrise; stop only continuous motion.
const reduced = false;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- Store buttons and repo links ----
document.querySelectorAll("[data-repo]").forEach(a => {
  if (LINKS.repo) { a.href = LINKS.repo; a.target = "_blank"; return; }
  a.removeAttribute("href");
  a.classList.add("later");
  a.textContent = a.dataset.later || "Code opens with the first release";
});
const stores = document.querySelector(".get .stores");
document.querySelectorAll("[data-clone=stores]").forEach(slot => { slot.innerHTML = stores.innerHTML; });
document.querySelectorAll(".store").forEach(a => {
  const url = LINKS[a.dataset.store];
  if (url) { a.href = url; a.target = "_blank"; }
  else {
    a.removeAttribute("href");
    a.setAttribute("aria-disabled", "true");
    a.style.cursor = "default";
    a.querySelector(".soon")?.removeAttribute("hidden");
    // The App Store button opens the waiting-list form under it until the app is out.
    if (a.dataset.store === "apple" && LINKS.waitlist) {
      a.removeAttribute("aria-disabled");
      a.classList.add("waits");
      a.style.cursor = "pointer";
      a.setAttribute("role", "button");
      a.setAttribute("aria-expanded", "false");
      a.querySelector(".soon").textContent = "Notify me";
      a.addEventListener("click", () => {
        const form = a.closest(".stores").parentElement.querySelector(".wait");
        const open = form.hidden;
        form.hidden = !open;
        a.setAttribute("aria-expanded", String(open));
        if (open) form.querySelector("input[type=email]").focus({ preventScroll: true });
      });
    }
  }
  a.addEventListener("pointermove", e => {
    const r = a.getBoundingClientRect();
    a.style.setProperty("--mx", `${e.clientX - r.left}px`);
    a.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
});
document.querySelectorAll(".wait").forEach(form => {
  const note = form.querySelector(".wait-note");
  const button = form.querySelector("button");
  const say = (text, kind) => { note.textContent = text; note.dataset.kind = kind || ""; };
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) { say("That email doesn't look right.", "bad"); return; }
    button.disabled = true; say("Sending…");
    try {
      const r = await fetch(LINKS.waitlist, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, website: form.website.value, platform: "ios" }),
      });
      if (!r.ok) throw new Error(r.status === 400 ? "email" : r.status === 429 ? "slow" : "server");
      form.querySelector(".wait-row").remove();
      form.querySelector(".wait-title").textContent = "You're on the list.";
      say("We'll write once, when Orra is on the App Store.", "good");
    } catch (err) {
      button.disabled = false;
      say(err.message === "email" ? "That email doesn't look right."
        : err.message === "slow" ? "Too many tries. Wait a minute."
        : "Couldn't send. Check your connection and try again.", "bad");
    }
  });
});
document.getElementById("year").textContent = new Date().getFullYear();

// ---- Nav background after scrolling ----
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("solid", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true }); onScroll();

// ---- Reveal on scroll ----
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: .15, rootMargin: "0px 0px -40px 0px" });
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 80}ms`;
  io.observe(el);
});

// ---- Horizon: the planet edge with a rising sun, as on Orra's home screen ----
function horizon(canvas, { level, rise }) {
  const c = canvas.getContext("2d");
  let w, h, dpr, t0 = performance.now(), drawn = false, visible = true;
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawn = false;
  };
  const draw = now => {
    const p = reduced ? 1 : Math.min(1, (now - t0) / 2600);
    const e = 1 - Math.pow(1 - p, 3);
    const top = h * (level + rise * (1 - e));
    const r = Math.max(w, 700) * 1.59, cx = w / 2, cy = top + r;
    const sx = w * 0.62;
    const sy = cy - Math.sqrt(Math.max(0, r * r - (sx - cx) ** 2));
    c.clearRect(0, 0, w, h);
    const breathe = calm ? 1 : 1 + 0.04 * Math.sin(now / 1800);
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, Math.max(w, h) * 0.8 * breathe);
    g.addColorStop(0, `rgba(255,236,210,${0.95 * e})`);
    g.addColorStop(0.1, `rgba(255,140,80,${0.55 * e})`);
    g.addColorStop(0.42, `rgba(224,85,42,${0.16 * e})`);
    g.addColorStop(1, "rgba(224,85,42,0)");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = "#000"; c.fill();
    const rim = c.createLinearGradient(sx - w * 0.6, 0, sx + w * 0.6, 0);
    rim.addColorStop(0, "rgba(255,255,255,0.1)");
    rim.addColorStop(0.5, `rgba(255,246,236,${0.35 + 0.65 * e})`);
    rim.addColorStop(1, "rgba(255,255,255,0.1)");
    c.beginPath(); c.arc(cx, cy, r, Math.PI, Math.PI * 2);
    c.strokeStyle = rim; c.lineWidth = 1.5; c.stroke();
    drawn = true;
  };
  const loop = now => {
    if (visible && (!reduced || !drawn)) draw(now);
    requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !visible) t0 = performance.now() - 2600 * 0.4;
    visible = e.isIntersecting;
  }).observe(canvas);
  addEventListener("resize", size); size(); requestAnimationFrame(loop);
}
horizon(document.getElementById("horizon"), { level: innerWidth <= 560 ? 0.84 : 0.7, rise: 0.22 });
horizon(document.getElementById("horizon2"), { level: innerWidth <= 560 ? 0.8 : 0.78, rise: 0.25 });

// ---- Example week: before and after ----
const WEEK = {
  before: { bars: [78, 84, 71, 88, 93, 100, 90], screen: 5.4, feeds: "62%", focus: 0.6, pickups: 112 },
  after:  { bars: [36, 30, 41, 33, 38, 47, 40],  screen: 2.3, feeds: "9%",  focus: 2.8, pickups: 46 },
};
const weekEl = document.querySelector(".week");
const tabs = [...weekEl.querySelectorAll(".toggle button")];
const pill = weekEl.querySelector(".toggle-pill");
const countTo = (el, to) => {
  const str = String(to), pct = str.endsWith("%"), val = parseFloat(str), dec = str.includes(".") ? 1 : 0;
  const from = parseFloat(el.textContent) || 0, t0 = performance.now(), dur = reduced ? 0 : 900;
  const step = now => {
    const p = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - p, 3);
    el.textContent = (from + (val - from) * e).toFixed(dec) + (pct ? "%" : "");
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
function showWeek(key) {
  const d = WEEK[key];
  tabs.forEach(b => b.setAttribute("aria-selected", b.dataset.week === key));
  const on = tabs.find(b => b.dataset.week === key);
  pill.style.width = `${on.offsetWidth}px`;
  pill.style.transform = `translateX(${on.offsetLeft - 5}px)`;
  weekEl.classList.toggle("after", key === "after");
  weekEl.querySelectorAll(".bar i").forEach((b, i) => b.style.setProperty("--h", d.bars[i]));
  for (const k of ["screen", "feeds", "focus", "pickups"]) countTo(weekEl.querySelector(`[data-stat=${k}]`), d[k]);
}
tabs.forEach(b => b.addEventListener("click", () => { showWeek(b.dataset.week); auto = false; }));
let auto = true, weekShown = false;
new IntersectionObserver(([e]) => {
  if (e.isIntersecting && !weekShown) {
    weekShown = true; showWeek("before");
    if (!reduced) setTimeout(() => auto && showWeek("after"), 2600);
  }
}, { threshold: .2 }).observe(weekEl);
addEventListener("resize", () => {
  const on = tabs.find(b => b.getAttribute("aria-selected") === "true");
  pill.style.width = `${on.offsetWidth}px`; pill.style.transform = `translateX(${on.offsetLeft - 5}px)`;
});
