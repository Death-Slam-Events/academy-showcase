(() => {
  "use strict";

  const page = document.body.dataset.showcasePage;
  const prefix = "academy-showcase-v1:";
  const memory = new Map();
  const listeners = new Map();
  let persistent = true;
  try {
    localStorage.setItem(prefix + "check", "1");
    localStorage.removeItem(prefix + "check");
  } catch { persistent = false; }

  function read(key, fallback) {
    try {
      const raw = persistent ? localStorage.getItem(prefix + key) : memory.get(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }
  function write(key, value) {
    const raw = JSON.stringify(value);
    if (persistent) {
      try { localStorage.setItem(prefix + key, raw); }
      catch { persistent = false; }
    }
    memory.set(key, raw);
    listeners.get(key)?.();
  }
  window.addEventListener("storage", e => {
    if (e.key?.startsWith(prefix)) listeners.get(e.key.slice(prefix.length))?.();
  });
  window.addEventListener("pageshow", () => listeners.forEach(render => render()));
  document.addEventListener("submit", event => event.preventDefault());

  function create(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function localStatus() {
    const p = create("p", "", "showcase-status");
    p.setAttribute("role", "status");
    return p;
  }
  function roleTools(anchor, filename, label, reset, resetLabel) {
    const tools = create("div", "", "showcase-flow-tools");
    const other = create("a", label);
    other.href = filename + ".html";
    const button = create("button", resetLabel);
    button.type = "button";
    button.addEventListener("click", reset);
    const note = create("span", persistent ? "Changes stay in this browser." : "Browser storage is unavailable. Changes stay on this page.", "showcase-local-note");
    tools.append(other, button, note);
    anchor.before(tools);
    return tools;
  }

  function coaches() {
    const form = document.querySelector("#hero-preferences");
    const results = document.querySelector("#coach-matches");
    if (!form || !results) return;
    const picks = [...form.querySelectorAll(".hero-pick select")].map(select => ({
      select, card:select.closest(".hero-pick"), name:select.closest(".hero-pick").querySelector("strong").textContent.trim()
    }));
    const vip = new URLSearchParams(location.search).get("tier") === "vip";
    document.querySelectorAll("[data-tier]").forEach(link => {
      if (link.dataset.tier === (vip ? "vip" : "academy")) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const saved = read("heroes", null);
    if (saved) for (const {select,name} of picks) select.value = saved[name] || "0";
    const search = form.querySelector("#hero-search");
    const cards = [...results.querySelectorAll(".coach-match")];
    const prompt = results.querySelector(".match-prompt");
    const status = document.querySelector("#match-update-state") || localStatus();
    const empty = create("p", "No coach matches these heroes in the showcase.", "match-help");
    results.append(empty);
    function preferences() {
      return Object.fromEntries(picks.filter(p => Number(p.select.value) > 0).map(p => [p.name, p.select.value]));
    }
    for (const card of cards) {
      const taught = [...card.querySelectorAll(".coach-hero-list > span")].map(s=>s.textContent.trim());
      card.dataset.taught = JSON.stringify(taught);
      const coach = card.querySelector("h3").textContent.trim();
      const schedule = "coaching.html?coach=" + card.dataset.coachId + "&tier=" + (vip ? "vip" : "academy");
      const action = card.querySelector(".coach-select");
      if (vip) {
        action.href = schedule;
        action.textContent = "View booking times with " + coach;
        card.querySelector(".coach-upcoming a").href = "booking-student.html";
      }
      card.querySelector(".coach-preference").addEventListener("click", () => {
        write("heroes", preferences());
        write("preferred-coach", coach);
        render();
        status.textContent = "Your coach preference has been saved.";
      });
    }
    function render() {
      const pref = preferences();
      const n = Object.keys(pref).length;
      let shown = 0;
      for (const p of picks) p.card.dataset.priority = p.select.value || "0";
      const count = document.querySelector("#hero-count");
      if (count) count.textContent = n + " selected";
      if (prompt) prompt.hidden = n > 0;
      for (const card of cards) {
        const taught = JSON.parse(card.dataset.taught);
        const matches = taught.some(name=>pref[name]);
        card.hidden = n > 0 && !matches;
        const chosen = read("preferred-coach", "") === card.querySelector("h3").textContent.trim();
        card.querySelector(".coach-preference").hidden = !matches || chosen;
        card.querySelector(".coach-choice").hidden = !chosen;
        card.classList.toggle("coach-match--preferred", chosen);
        for (const tag of card.querySelectorAll(".coach-hero-list > span")) tag.hidden = n > 0 && !pref[tag.textContent.trim()];
        if (!card.hidden) shown++;
      }
      empty.hidden = shown !== 0;
    }
    function save(event) {
      event.preventDefault();
      const pref = preferences();
      write("heroes", pref);
      const chosen = read("preferred-coach", "");
      const card = cards.find(c => c.querySelector("h3").textContent.trim() === chosen);
      if (card && !JSON.parse(card.dataset.taught).some(hero => pref[hero])) write("preferred-coach", "");
      render();
      document.querySelector("#match-save-state").textContent = "Your hero choices are saved in this browser.";
    }
    form.addEventListener("submit", save);
    form.querySelector("button")?.addEventListener("click", save);
    form.addEventListener("change", () => {
      render();
      const note = document.querySelector("#match-save-state");
      if (note) note.textContent = "Save your heroes to keep your matches.";
      status.textContent = "Coach matches updated.";
    });
    search?.addEventListener("input", () => {
      const query = search.value.trim().toLowerCase();
      const all = [...form.querySelectorAll(".hero-pick")];
      all.forEach(card => {
        const name = card.dataset.heroName || card.querySelector("strong")?.textContent || "";
        card.hidden = !name.toLowerCase().includes(query);
      });
      const no = document.querySelector("#hero-search-empty");
      if (no) no.hidden = !all.every(card=>card.hidden);
    });
    const tabs = document.querySelector(".match-view-switch");
    if (tabs) {
      let active = location.hash === "#coaches-heading" ? "coaches" : "heroes";
      const breakpoint = matchMedia("(max-width:760px)");
      function switchTab() {
        for (const btn of tabs.querySelectorAll("[data-match-view]")) {
          const pane = document.getElementById(btn.getAttribute("aria-controls"));
          const selected = btn.dataset.matchView === active;
          if (pane) pane.hidden = breakpoint.matches && !selected;
          btn.setAttribute("aria-pressed", String(selected));
        }
      }
      tabs.hidden = false;
      document.querySelector(".match-workspace")?.classList.add("match-workspace--switchable");
      tabs.addEventListener("click", e => {
        const btn = e.target.closest("[data-match-view]");
        if (btn) { active = btn.dataset.matchView; switchTab(); }
      });
      breakpoint.addEventListener("change", switchTab);
      switchTab();
    }
    render();
  }

  function coachSchedule() {
    const params = new URLSearchParams(location.search);
    const select = document.getElementById("id_coach");
    const selected = [...select.options].find(option => option.value && option.value === params.get("coach"));
    if (!selected) return;
    select.value = selected.value;
    document.getElementById("coaching-schedule-heading").textContent = "Coaching with " + selected.textContent.trim();
    if (params.get("tier") === "academy") {
      const action = document.querySelector(".academy-coaching-block-action");
      action.href = "membership.html#membership-switch-heading";
      action.textContent = "Upgrade to VIP";
      action.removeAttribute("aria-label");
    }
  }

  function booking(fromCoach) {
    const list = document.getElementById("queue-slot-list");
    if (!list) return;
    const clock = new Intl.DateTimeFormat(undefined, {month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
    for (const row of document.querySelectorAll(".local-datetime-range[data-start][data-end]")) {
      const start = new Date(row.dataset.start), end = new Date(row.dataset.end);
      if (Number.isFinite(start.valueOf()) && start <= end) {
        row.textContent = clock.formatRange ? clock.formatRange(start, end) : clock.format(start) + " – " + clock.format(end);
      }
    }
    for (const row of document.querySelectorAll(".local-datetime[data-utc]")) {
      const time = new Date(row.dataset.utc);
      if (Number.isFinite(time.valueOf())) row.textContent = clock.format(time);
    }
    const slots = [...list.querySelectorAll(":scope > div > div")].map(card => ({
      card, badge:card.querySelector(":scope > div:first-child > span"),
      button:card.querySelector("button"), extras:card.querySelector("details"),
      details:create("p", "", "showcase-booked-details")
    }));
    const status = localStatus();
    list.before(status);
    const defaultState = () => ({booked:null, blocked:[], note:"", match:""});
    const state = () => {
      const s = read("booking", null);
      return s && Array.isArray(s.blocked) ? s : defaultState();
    };
    roleTools(list, fromCoach ? "booking-student":"booking-coach",
      fromCoach ? "View as VIP student":"View as coach",
      () => { write("booking", defaultState()); status.textContent = "Practice slots restored."; }, "Reset booking");
    const hint = [...(list.parentElement?.querySelectorAll("p")||[])].find(p=>p.textContent.trim().startsWith("Pick an available slot"));
    const savedBadge = slots[0]?.badge?.className;
    const tabs = ["participants", "queue"].map(name => ({
      button:document.getElementById("tab-" + name), panel:document.getElementById("panel-" + name)
    })).filter(tab => tab.button && tab.panel);
    for (const tab of tabs) {
      tab.button.addEventListener("click", () => {
        for (const item of tabs) {
          const active = item === tab;
          item.panel.classList.toggle("hidden", !active);
          item.button.setAttribute("aria-pressed", String(active));
          item.button.classList.toggle("text-brand-400", active);
          item.button.classList.toggle("border-brand-400", active);
          item.button.classList.toggle("text-gray-500", !active);
          item.button.classList.toggle("border-transparent", !active);
        }
      });
    }
    function render() {
      const s = state();
      const count = document.querySelector("#queue-waiting-count");
      if (count) count.textContent = (s.booked === null ? "0" : "1") + "/" + slots.length + " booked";
      if (hint) hint.hidden = s.booked !== null;
      slots.forEach(({badge,button,extras,details}, i) => {
        if (!button) return;
        const booked = s.booked === i, blocked = s.blocked.includes(i);
        if (badge) {
          badge.textContent = booked ? (fromCoach ? "Booked":"Your slot") : blocked ? "Blocked":"Available";
          badge.className = (savedBadge || "") + (booked ? " showcase-reserved" : blocked ? " showcase-blocked" : "");
        }
        button.disabled = !fromCoach && !booked && (blocked || s.booked!==null);
        button.textContent = fromCoach ? (booked ? "Remove from slot" : blocked ? "Unblock Slot" : "Block Slot") : booked ? "Cancel booking" : blocked ? "Unavailable" : "Register";
        if (extras) extras.hidden = booked || blocked || (!fromCoach && s.booked!==null);
        details.hidden = !booked;
        details.textContent = booked ? [fromCoach ? "Booked student: Demo student" : "Your practice booking", s.match && "Match ID: " + s.match, s.note].filter(Boolean).join("\n") : "";
      });
    }
    slots.forEach(({card,button,details},i) => {
      if (!button) return;
      button.dataset.showcaseAction = "slot";
      card.append(details);
      button.addEventListener("click", e => {
        e.preventDefault();
        const s = state();
        if (s.booked === i) {
          s.booked = null; s.note = ""; s.match = "";
        } else if (fromCoach) {
          s.blocked = s.blocked.includes(i) ? s.blocked.filter(j=>j!==i) : [...s.blocked,i];
        } else {
          if (s.booked !== null || s.blocked.includes(i)) return;
          s.booked = i;
          s.note = (card.querySelector("[name=student_notes]")?.value || "").trim().slice(0,1000);
          s.match = (card.querySelector("[name=match_id]")?.value || "").trim().slice(0,120);
        }
        write("booking",s);
        status.textContent = "Practice slot " + (i + 1) + " updated.";
      });
    });
    listeners.set("booking",render);
    render();
  }

  function library() {
    const search = document.querySelector("#search-filter");
    const form = search?.closest("form") || search?.closest("[data-showcase-form]");
    const heading = document.querySelector("#recordings h2");
    if (!form || !heading) return;
    const cards = [...document.querySelectorAll(".bookmark-buttons")].map(mark => ({
      mark, card:mark.closest(".glass-card"), button:mark.querySelector("button"),
      id:mark.dataset.vodId || mark.closest(".glass-card")?.querySelector("h3")?.textContent.trim()
    })).filter(item=>item.card && item.id);
    if (!cards.length) return;
    for (const select of form.querySelectorAll("select[data-picker-title]")) {
      select.hidden = false;
      form.querySelector("#" + select.id + "-trigger")?.remove();
      const label = form.querySelector('label[for="' + select.id + '-trigger"]');
      if (label) label.htmlFor = select.id;
    }
    const dialog = create("dialog", "", "showcase-recording-dialog");
    const title = create("h2");
    title.id = "sample-recording-title";
    dialog.setAttribute("aria-labelledby", title.id);
    const close = create("button", "Close", "academy-button");
    close.type = "button";
    close.addEventListener("click", () => dialog.close());
    dialog.append(title, create("p", "This sample recording illustrates the library listing. Video playback is unavailable in this showcase."), close);
    document.body.append(dialog);
    for (const {card} of cards) {
      const name = card.querySelector("h3")?.textContent.trim() || "Sample recording";
      for (const button of card.querySelectorAll('button[aria-haspopup="dialog"]')) {
        button.setAttribute("aria-label", "View " + name);
        button.addEventListener("click", () => { title.textContent = name; dialog.showModal(); });
      }
    }
    const topic = form.querySelector("[name=topic]");
    const params = new URLSearchParams(location.search);
    if (topic && [...topic.options].some(option => option.value === params.get("topic"))) {
      topic.value = params.get("topic");
    }
    const tags = document.querySelectorAll('[aria-label="Browse recordings by topic"] a, [aria-label="Topics"] a');
    for (const link of tags) {
      link.addEventListener("click", event => {
        const name = link.textContent.replace(/\s*\(\d+\)\s*$/, "").trim();
        const option = [...(topic?.options || [])].find(option => option.textContent.trim() === name);
        if (!option) return;
        event.preventDefault();
        topic.value = option.value;
        render();
        heading.scrollIntoView({block:"start"});
      });
    }
    const none = create("p","No recordings match these filters.","showcase-status");
    none.hidden = true;
    heading.parentElement.after(none);
    function render() {
      const saved = read("bookmarks", []);
      const query = search.value.trim().toLowerCase();
      let count = 0;
      for (const {card,button,id} of cards) {
        const rows = card.textContent.toLowerCase();
        const contains = [...form.querySelectorAll("select")].every(select => !select.value || rows.includes(select.selectedOptions[0].textContent.trim().toLowerCase()));
        const bookmarked = Array.isArray(saved) && saved.includes(id);
        card.hidden = !rows.includes(query) || !contains || (form.querySelector("[name=saved]")?.checked && !bookmarked);
        if (button) {
          button.setAttribute("aria-pressed", String(bookmarked));
          button.textContent = bookmarked ? "Bookmarked" : "Bookmark";
        }
        if (!card.hidden) count++;
      }
      heading.textContent = count + (count===1 ? " recording" : " recordings");
      none.hidden = count !== 0;
    }
    form.querySelectorAll("input, select, button").forEach(c=>c.disabled=false);
    search.addEventListener("input", render);
    form.addEventListener("change",render);
    form.addEventListener("submit",render);
    form.querySelector("button[type=submit]")?.addEventListener("click", e=>{e.preventDefault();render();});
    for (const {button,id} of cards) {
      if (!button) continue;
      button.disabled = false;
      button.addEventListener("click",e=>{
        e.preventDefault();
        const saved = read("bookmarks", []);
        write("bookmarks",saved.includes(id) ? saved.filter(key=>key!==id) : [...saved,id]);
      });
    }
    listeners.set("bookmarks",render);
    render();
    const opened = cards.find(item => item.id === params.get("open"));
    opened?.card.querySelector('button[aria-haspopup="dialog"]')?.click();
  }
  if (page === "coaches") coaches();
  if (page === "coaching") coachSchedule();
  if (page === "introduction-student") location.replace("coaches.html");
  if (page === "introduction-coach") location.replace("booking-coach.html");
  if (page === "booking-student" || page === "booking-coach") booking(page.endsWith("-coach"));
  if (page === "library") library();

  const policy = document.getElementById("vip-coaching-policy-modal");
  if (policy) {
    document.querySelectorAll("[data-vip-policy-open]").forEach(b=>b.addEventListener("click",()=>policy.showModal()));
    policy.querySelectorAll("[data-vip-policy-close]").forEach(b=>b.addEventListener("click",()=>policy.close()));
  }
})();
