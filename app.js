/* ==================================================================
   Muse · Goa Weekend Planner — Working MVP behaviour
   ------------------------------------------------------------------
   Rule-based simulated AI agent. Typed natural-language messages are
   parsed by engine.js, requirements are checked, curated mock options
   are compared and the conversation + plan are rendered here. The
   agent keeps context within the current chat only. No network calls,
   no storage, no real WhatsApp/Muse/MakeMyTrip integration, no booking.
   ================================================================== */

(() => {
  'use strict';

  const E = GoaEngine;
  const L = MOCK.limits;

  /* ---------- DOM ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = {
    chat: $('#chat'),
    chatScroll: $('#chatScroll'),
    composer: $('#composer'),
    notes: $('#notes'),
    sheet: $('#sheet'),
    sheetBackdrop: $('#sheetBackdrop'),
    caption: $('#deviceCaption'),
    tabs: Array.from(document.querySelectorAll('.tab'))
  };

  /* ---------- Icons (inline SVG, offline) ---------- */
  const ICONS = {
    sparkle: '<path d="M12 3.2 13.8 8l4.8 1.8-4.8 1.8L12 16.4l-1.8-4.8L5.4 9.8 10.2 8Z"/><path d="m18.6 15.4.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8Z"/>',
    plane: '<path d="M21.5 2.5 2.5 10l7 2.8L12.5 21l9-18.5Z"/><path d="m9.5 12.8 12-10.3"/>',
    bed: '<path d="M3 18.5V6.5"/><path d="M3 14.5h18v4"/><path d="M21 14.5v-2.2a2.3 2.3 0 0 0-2.3-2.3H11v4.5"/><circle cx="6.8" cy="11.2" r="1.5"/>',
    bowl: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0Z"/><path d="M8.5 8.5c0-1.8 1-2.8 1-4M12.2 8.5c0-1.8 1-2.8 1-4"/>',
    car: '<path d="M3 13.5 5 8h14l2 5.5V17H3Z"/><circle cx="7.5" cy="14.3" r="1"/><circle cx="16.5" cy="14.3" r="1"/><path d="M3 17h18"/>',
    ticket: '<path d="M3.5 8.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v1.6a1.9 1.9 0 0 0 0 3.8v1.6a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-1.6a1.9 1.9 0 0 0 0-3.8Z"/><path d="M14.5 7v10" stroke-dasharray="1.5 2.6"/>',
    shield: '<path d="M12 3 5 5.8v5.4c0 4.4 2.9 7.6 7 9.3 4.1-1.7 7-4.9 7-9.3V5.8Z"/><path d="m9.2 12 2 2 3.6-3.8"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    pencil: '<path d="M4 20h4.2L19.4 8.8l-4.2-4.2L4 15.8Z"/><path d="m13.6 6.2 4.2 4.2"/>',
    alert: '<path d="M12 3.5 2.8 19.8h18.4Z"/><path d="M12 9.5v4.5M12 17h.01"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    restart: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5v4.8h4.8"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };

  function icon(name, size = 14) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  const TICKS = '<svg viewBox="0 0 18 11" width="14" height="9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m1.5 6 3 3 6-6.5"/><path d="m7.5 9 1.1 1L16 2.5"/></svg>';
  const SYS_TEXT = 'Simulated chat · Mock data only. Not real WhatsApp, Muse or MakeMyTrip.';
  const TIME = '10:02 AM';

  const PROMPTS = {
    easy: 'Solo Goa trip from Bengaluru, 2 nights, 12–14 Feb 2027, under ₹25,000; beaches and food.',
    hard: 'Goa weekend from Bengaluru for me and 3 friends, 2 nights.',
    broken: 'Book a beachfront resort in Goa, 12–14 Feb 2027, solo from Bengaluru; total budget ₹1,000.'
  };

  /* ---------- Helpers ---------- */
  const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const diffWord = (diff) => diff === 0 ? 'exactly on budget' : diff > 0 ? `${inr(diff)} under budget` : `${inr(-diff)} over budget`;

  /* ---------- Conversation state (current chat only) ---------- */
  let conv = freshConv();
  let runId = 0;
  const state = { current: 1, busy: false };

  function freshConv() {
    return {
      fields: {
        origin: null, destination: null, travellers: null, duration: null, dates: null, budget: null,
        prefs: { beachfront: false, cheapest: false, interests: [], wantsBook: false, wantsPay: false }
      },
      pending: {
        soloConfirm: false, durationConfirm: false, dateConfirm: false,
        useSupportedDates: false, awaiting: null,
        soloRefused: false, candidate: null, unsupportedDates: null, refusedUnsupported: false, dateNote: null
      },
      unsupportedOrigin: null, unsupportedDestination: null,
      phase: 'collecting',        // collecting | plan | no-fit | approved | cancelled
      plan: null,                 // current computed plan (includes budget)
      baseline: null,             // first generated plan: { travelId, stayId, costs, total, budget }
      planStatus: 'draft',        // draft | approved | cancelled | none
      noFit: null,                // { kind: 'none' | 'beachfront' }
      nf: { shownCheapest: false, choosingDates: false }
    };
  }

  const alive = (my) => my === runId;
  const beginAction = () => ++runId;
  function scrollToBottom(instant = false) {
    requestAnimationFrame(() => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.chatScroll.scrollTo({ top: el.chatScroll.scrollHeight, behavior: (instant || reduce) ? 'auto' : 'smooth' });
    });
  }
  function scrollToPlanTop() {
    const wrap = document.getElementById('planWrap');
    if (!wrap) return;
    const top = wrap.getBoundingClientRect().top - el.chatScroll.getBoundingClientRect().top + el.chatScroll.scrollTop;
    el.chatScroll.scrollTo({ top: Math.max(0, top - 8), behavior: 'auto' });
  }

  /* ================================================================
     CHAT PRIMITIVES
     ================================================================ */
  function addSys(text, silent = false) {
    const node = document.createElement('div');
    node.className = 'sys';
    node.innerHTML = `${icon('lock', 11)}<span>${text}</span>`;
    el.chat.appendChild(node);
    if (!silent) scrollToBottom();
  }
  function addUser(text, silent = false) {
    const node = document.createElement('div');
    node.className = 'msg out';
    node.innerHTML = `<div class="bubble"><span class="txt">${esc(text)}</span><span class="meta">${TIME}<span class="tick">${TICKS}</span></span></div>`;
    el.chat.appendChild(node);
    if (!silent) scrollToBottom();
  }
  function addBot(html, silent = false) {
    const node = document.createElement('div');
    node.className = 'msg in';
    node.innerHTML = `<div class="bubble"><span class="txt">${html}</span><span class="meta">${TIME}</span></div>`;
    el.chat.appendChild(node);
    if (!silent) scrollToBottom();
    return node;
  }
  function addBotCard(inner, silent = false) {
    const node = document.createElement('div');
    node.className = 'msg in';
    node.innerHTML = `<div class="bubble card-bubble">${inner}</div>`;
    el.chat.appendChild(node);
    if (!silent) scrollToBottom();
    return node;
  }
  function addRich(inner, extraClass = '', silent = false) {
    const node = document.createElement('div');
    node.className = `rich ${extraClass}`.trim();
    node.innerHTML = inner;
    el.chat.appendChild(node);
    if (!silent) scrollToBottom();
    return node;
  }

  async function typeFor(ms, my) {
    if (!alive(my)) return false;
    document.getElementById('typingRow')?.remove();
    const row = document.createElement('div');
    row.className = 'msg in';
    row.id = 'typingRow';
    row.innerHTML = '<div class="bubble typing" role="status" aria-label="Muse is typing"><i></i><i></i><i></i></div>';
    el.chat.appendChild(row);
    scrollToBottom();
    await sleep(ms);
    row.remove();
    return alive(my);
  }
  async function botSay(ms, html, my) {
    if (!(await typeFor(ms, my))) return false;
    addBot(html);
    return true;
  }
  async function botCard(ms, inner, my) {
    if (!(await typeFor(ms, my))) return false;
    addBotCard(inner);
    return true;
  }
  async function botRich(ms, inner, extraClass, my) {
    if (!(await typeFor(ms, my))) return false;
    addRich(inner, extraClass);
    return true;
  }

  /* ---------- Busy + composer (live text input) ---------- */
  function setBusy(busy) {
    state.busy = busy;
    const input = document.getElementById('msgInput');
    const send = document.getElementById('sendBtn');
    if (input) {
      input.disabled = busy;
      if (input.dataset.basePh) input.placeholder = busy ? 'Muse is typing…' : input.dataset.basePh;
    }
    if (send) send.disabled = busy;
    document.querySelectorAll('#qr .qr-chip').forEach((b) => { b.disabled = busy; });
  }

  function attachInputHandlers() {
    const input = document.getElementById('msgInput');
    const send = document.getElementById('sendBtn');
    if (!input || !send) return;
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); submitTyped(); }
    });
    send.addEventListener('click', submitTyped);
  }

  function setChatComposer(placeholder = 'Type your trip request…') {
    el.composer.className = 'composer';
    el.composer.innerHTML = `
      <div class="qr" id="qr" aria-label="Quick replies"></div>
      <div class="inputbar">
        <input class="msg-input" id="msgInput" type="text" autocomplete="off" autocapitalize="sentences" spellcheck="false"
          placeholder="${state.busy ? 'Muse is typing…' : esc(placeholder)}" data-base-ph="${esc(placeholder)}"
          aria-label="Type a message to Muse" ${state.busy ? 'disabled' : ''}>
        <button type="button" class="send" id="sendBtn" aria-label="Send message" ${state.busy ? 'disabled' : ''}>${icon('plane', 16)}</button>
      </div>`;
    attachInputHandlers();
  }

  /* Renders quick-reply chips. Each item: { label, primary, onClick } (or send: text). */
  function setQR(items = []) {
    const qr = document.getElementById('qr');
    if (!qr) return;
    qr.innerHTML = '';
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qr-chip' + (item.primary ? ' primary' : '');
      btn.textContent = item.label;
      btn.disabled = state.busy;
      btn.addEventListener('click', () => {
        if (state.busy) return;
        if (item.onClick) item.onClick();
        else if (item.send) quickSend(item.send);
      });
      qr.appendChild(btn);
    });
    scrollToBottom();
  }

  function submitTyped() {
    if (state.busy) return;
    const input = document.getElementById('msgInput');
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    handleUserInput(text);
  }

  function quickSend(text) {
    if (state.busy) return;
    handleUserInput(text);
  }

  /* Entry point for every user message (typed, quick reply or demo seed). */
  function handleUserInput(text) {
    if (state.busy) return;
    const clean = String(text ?? '').trim();
    if (!clean) return;
    addUser(clean);
    const my = beginAction();
    setBusy(true);
    setQR([]);
    runTurnSafely(clean, my);
  }

  async function runTurnSafely(text, my) {
    try {
      await runTurn(text, my);
    } catch (err) {
      console.error(err);
      if (alive(my)) addBot('Something went wrong in this demo. Tap a tab to replay the demo and try again.');
    } finally {
      if (alive(my)) setBusy(false);
    }
  }

  /* ================================================================
     PRESENTATION · UNDERSTANDING CARD, WHY CARD, PLAN, COST CARD
     ================================================================ */
  function prefsText(f = conv.fields) {
    const bits = [...(f.prefs.interests || [])];
    if (f.prefs.beachfront) bits.push('Beachfront stay');
    if (f.prefs.cheapest) bits.push('Lowest cost first');
    return bits.length ? bits.join(' · ') : 'No preference yet';
  }

  function understoodCard(mode = 'collect') {
    const f = conv.fields;
    const pd = conv.pending;
    const items = [];

    if (f.origin) items.push(`<div class="xitem"><div class="k">From</div><div class="v">${esc(f.origin)}</div></div>`);
    else if (conv.unsupportedOrigin) items.push(`<div class="xitem bad"><div class="k">${icon('alert', 10)} From · not available</div><div class="v">${esc(conv.unsupportedOrigin)} — this MVP only has Bengaluru → Goa mock data.</div></div>`);
    else items.push('<div class="xitem missing"><div class="k">From · missing</div><div class="v">Needed</div></div>');

    if (f.destination) items.push(`<div class="xitem"><div class="k">To</div><div class="v">${esc(f.destination)}</div></div>`);
    else if (conv.unsupportedDestination) items.push(`<div class="xitem bad"><div class="k">${icon('alert', 10)} To · not available</div><div class="v">${esc(conv.unsupportedDestination)} — this MVP only has Bengaluru → Goa mock data.</div></div>`);
    else items.push('<div class="xitem missing"><div class="k">To · missing</div><div class="v">Needed</div></div>');

    if (f.travellers && f.travellers.group) {
      items.push(`<div class="xitem bad"><div class="k">${icon('alert', 10)} Travellers · not supported</div><div class="v">${f.travellers.count ? `${f.travellers.count} travellers` : 'A group'} — this MVP only plans for 1 solo traveller.</div></div>`);
    } else if (f.travellers) {
      items.push('<div class="xitem"><div class="k">Travellers</div><div class="v">Solo · 1 traveller</div></div>');
    } else {
      items.push('<div class="xitem missing"><div class="k">Travellers · missing</div><div class="v">This MVP only plans solo trips</div></div>');
    }

    if (f.duration && !f.duration.supported) {
      items.push(`<div class="xitem bad"><div class="k">${icon('alert', 10)} Trip length · not supported</div><div class="v">${f.duration.nights} nights · ${f.duration.days} days — this MVP is 2 nights / 3 days.</div></div>`);
    } else if (f.duration) {
      items.push('<div class="xitem"><div class="k">Trip length</div><div class="v">2 nights · 3 days</div></div>');
    } else {
      items.push('<div class="xitem missing"><div class="k">Trip length · missing</div><div class="v">This MVP is 2 nights / 3 days</div></div>');
    }

    if (mode === 'nofit' && f.budget != null) {
      const kind = conv.noFit ? conv.noFit.kind : 'none';
      const fitText = kind === 'beachfront'
        ? `No beachfront stay fits. Cheapest beachfront mock plan is ${inr(E.cheapestBeachfront(f.budget).total)} (sleeper train + Palm Grove).`
        : `Below the cheapest complete plan in my mock data (${inr(E.cheapestOverall(f.budget).total)}).`;
      items.push(`<div class="xitem bad"><div class="k">${icon('alert', 10)} Total budget · no fit</div><div class="v">${inr(f.budget)} — ${fitText}</div></div>`);
    } else if (f.budget != null) {
      items.push(`<div class="xitem"><div class="k">Total budget</div><div class="v">Up to ${inr(f.budget)}</div></div>`);
    } else {
      items.push('<div class="xitem missing"><div class="k">Total budget · missing</div><div class="v">Needed</div></div>');
    }

    items.push(`<div class="xitem"><div class="k">Wants</div><div class="v">${esc(prefsText(f))}</div></div>`);

    if (f.prefs.wantsBook || f.prefs.wantsPay) {
      const asked = [f.prefs.wantsBook ? 'To book it' : '', f.prefs.wantsPay ? 'To pay' : ''].filter(Boolean).join(' & ');
      items.push(`<div class="xitem"><div class="k">Also asked</div><div class="v">${esc(asked)} — not possible in this prototype</div></div>`);
    }

    if (f.dates) {
      items.push(`<div class="xitem ok"><div class="k">${icon('check', 10)} Travel dates · confirmed</div><div class="v">${esc(f.dates.dateLong)}</div></div>`);
    } else if (pd.dateConfirm && pd.candidate) {
      items.push(`<div class="xitem missing"><div class="k">${icon('calendar', 10)} Travel dates · year to confirm</div><div class="v">${esc(pd.candidate.rangeText)} — is the year 2027? I won’t assume it.</div></div>`);
    } else if (pd.useSupportedDates && pd.unsupportedDates) {
      items.push(`<div class="xitem bad"><div class="k">${icon('calendar', 10)} Travel dates · not loaded</div><div class="v">${esc(pd.unsupportedDates.rangeText)} — only ${esc(L.dateRange)} is in the mock data.</div></div>`);
    } else {
      items.push(`<div class="xitem missing"><div class="k">${icon('calendar', 10)} Travel dates · missing</div><div class="v">Needed before I can plan — I never guess dates.</div></div>`);
    }

    return `<div class="xcard">
      <div class="xcard-head">${icon('sparkle', 13)}<span>Here’s what I understood</span></div>
      <div class="xgrid">${items.join('')}</div>
    </div>`;
  }

  function whyCardHTML(kind) {
    const f = conv.fields;
    const budget = f.budget;
    const lowest = E.cheapestOverall(budget);
    const beach = E.cheapestBeachfront(budget);
    const gapLow = lowest.total - budget;
    const points = [];

    if (kind === 'beachfront') {
      const gapBeach = beach.total - budget;
      points.push({
        t: `No beachfront stay fits ${inr(budget)}`,
        d: `The cheapest beachfront plan in my curated mock data for ${L.dateRange} is the sleeper train + ${beach.stay.name}: <strong>${inr(beach.total)}</strong> — that is ${inr(gapBeach)} more than your budget. It covers travel, stay, food, local transport, activities and buffer.`
      });
      points.push({
        t: 'A non-beachfront plan does fit',
        d: `The cheapest complete non-beachfront plan is the sleeper train + ${lowest.stay.name} dorm bed at <strong>${inr(lowest.total)}</strong> — ${inr(budget - lowest.total)} under your budget. ${beach.stay.name} alone is ${inr(beach.stay.nightly)} a night, or ${inr(beach.stay.total)} for 2 nights.`
      });
    } else {
      points.push({
        t: `No complete plan fits ${inr(budget)}`,
        d: `The cheapest complete 2-night plan in my curated mock data for ${L.dateRange} totals <strong>${inr(lowest.total)}</strong> — that is ${inr(gapLow)} more than your total budget. It covers travel, stay, food, local transport, activities and buffer.`
      });
      if (f.prefs.beachfront) {
        points.push({
          t: 'A beachfront resort costs much more',
          d: `The cheapest beachfront stay in my mock data is ${beach.stay.name}: <strong>${inr(beach.stay.nightly)} a night</strong>, or ${inr(beach.stay.total)} for 2 nights — before travel, food, local transport, activities or buffer. The cheapest beachfront complete plan is ${inr(beach.total)}.`
        });
      } else {
        points.push({
          t: 'The lowest-cost mock combination is already used',
          d: `Even the saver plan — sleeper train (${inr(lowest.costs.travel)}), dorm bed (${inr(lowest.costs.stay)}), food (${inr(lowest.costs.food)}), local transport (${inr(lowest.costs.local)}), activities (${inr(lowest.costs.activities)}) and buffer (${inr(lowest.costs.buffer)}) — comes to ${inr(lowest.total)}.`
        });
      }
    }

    const askedBook = f.prefs.wantsBook || f.prefs.wantsPay;
    points.push({
      t: 'I can’t book, take payment or check live prices',
      d: askedBook
        ? 'You asked me to book it. This is a simulated prototype, so I can’t see live availability, make a booking or take payment — and I won’t invent an option or price to fit your budget.'
        : 'This is a simulated prototype. I can’t see live availability, make a booking or take payment — and I won’t invent an option or price to fit your budget.'
    });

    const foot = kind === 'beachfront'
      ? `What I need from you: a higher budget (at least ${inr(beach.total)} for beachfront), a non-beachfront stay, or different dates. Nothing has been booked or paid.`
      : `What I need from you: a higher budget (at least ${inr(lowest.total)}), different dates, or a non-beachfront stay. Nothing has been booked or paid.`;

    return `<div class="why-head">${icon('alert', 15)}<h4>Why I can’t build this plan</h4><span class="tag">No fit</span></div>
      ${points.map((p, i) => `<div class="why-item">
        <span class="why-n">${i + 1}</span>
        <div><div class="why-t">${p.t}</div><div class="why-d">${p.d}</div></div>
      </div>`).join('')}
      <div class="why-foot">${foot}</div>`;
  }

  /* ---------- Plan rendering ---------- */
  function costRowsHTML(rows) {
    return rows.map((r) => `
      <div class="cost-row${r.changed ? ' changed' : ''}">
        <span class="cost-ic${r.icon === 'shield' ? ' amber' : ''}">${icon(r.icon, 14)}</span>
        <div class="cost-main">
          <div class="cost-label">${r.label}${r.delta || ''}</div>
          <div class="cost-sub">${r.detail}</div>
        </div>
        <span class="cost-amt">${inr(r.amount)}</span>
      </div>`).join('');
  }

  function planCostRows(p) {
    const baseline = conv.baseline;
    return E.planRows(p).map((row) => {
      let delta = '', changed = false;
      if (baseline && baseline.costs[row.key] !== row.amount) {
        const d = row.amount - baseline.costs[row.key];
        changed = true;
        delta = `<span class="delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${inr(Math.abs(d))} vs first plan</span>`;
      }
      return { ...row, delta, changed };
    });
  }

  function planHeroHTML(p) {
    const pct = Math.round((p.total / p.budget) * 100);
    let pill;
    if (conv.planStatus === 'approved') pill = `<span class="pill dark">${icon('check', 11)}Approved · final</span>`;
    else if (conv.planStatus === 'cancelled') pill = `<span class="pill muted">${icon('x', 11)}Cancelled</span>`;
    else if (p.over) pill = `<span class="pill bad">${icon('alert', 11)}Over budget by ${inr(-p.diff)}</span>`;
    else pill = `<span class="pill good">${icon('check', 11)}Within budget</span>`;

    const noteText = p.over ? `${inr(-p.diff)} over budget` : p.diff === 0 ? 'Exactly on budget' : `${inr(p.diff)} under budget`;
    const noteIcon = p.over ? 'alert' : 'check';

    return `<section class="rich plan-hero${p.over && conv.planStatus === 'draft' ? ' over' : ''}" aria-label="Plan summary">
      <div class="ph-top">
        <span class="eyebrow">Your Goa weekend</span>
        ${pill}
      </div>
      <h3>${p.title}</h3>
      <p class="ph-meta"><span>${L.dateLong}</span><span>Solo · 2 nights / 3 days</span><span>From ${L.origin}</span></p>
      <div class="hero-budget${p.over ? ' over' : ''}">
        <div class="hb-row">
          <div class="hb-total"><strong>${inr(p.total)}</strong><span>of ${inr(p.budget)} budget</span></div>
          <span class="hb-pct">${pct}% used</span>
        </div>
        <div class="meter" role="img" aria-label="${pct}% of budget used"><i style="width:${Math.min(100, Math.max(0, pct))}%"></i></div>
        <div class="hb-note"><div class="hb-left">${icon(noteIcon, 12)}<span>${noteText}</span></div><span>Budget ${inr(p.budget)}</span></div>
      </div>
    </section>`;
  }

  function dayCardsHTML(p) {
    return E.itineraryFor(p).map((day) => `
      <section class="rich day-card" aria-label="Day ${day.n}: ${day.date}">
        <div class="day-head">
          <span class="day-num" aria-hidden="true">${day.n}</span>
          <span class="day-titles"><strong>${day.date}</strong><span>Day ${day.n} · ${day.theme}</span></span>
        </div>
        <div class="timeline">
          ${day.items.map((it) => `
            <div class="tl">
              <span class="tl-time">${it.time}</span>
              <div>
                <div class="tl-title">${it.title}</div>
                <div class="tl-detail">${it.detail}</div>
              </div>
            </div>`).join('')}
        </div>
      </section>`).join('');
  }

  function planCostCardHTML(p) {
    const gapText = p.over
      ? `${inr(-p.diff)} over your ${inr(p.budget)} budget`
      : p.diff === 0 ? `exactly your ${inr(p.budget)} budget` : `${inr(p.diff)} under your ${inr(p.budget)} budget`;
    return `<section class="rich cost-card" aria-label="Complete cost estimate">
      <div class="cost-head"><h4>Complete cost estimate</h4><span class="sample-badge">Sample estimate</span></div>
      <div class="cost-list">${costRowsHTML(planCostRows(p))}</div>
      <div class="total-box${p.over ? ' over' : ''}">
        <div class="tb-label">
          <strong>Total estimate</strong>
          <span>${gapText}</span>
        </div>
        <div class="tb-amt">${inr(p.total)}</div>
      </div>
      <p class="fine">${icon('lock', 11)}<span>Sample estimates — not live MakeMyTrip prices. Curated mock data only. Nothing is booked or paid; you book these yourself.</span></p>
    </section>`;
  }

  function planWrapHTML(p = conv.plan) {
    return planHeroHTML(p) + dayCardsHTML(p) + planCostCardHTML(p);
  }

  function renderPlan() {
    const wrap = document.createElement('div');
    wrap.id = 'planWrap';
    wrap.innerHTML = planWrapHTML();
    el.chat.appendChild(wrap);
    return wrap;
  }

  function refreshPlan() {
    const wrap = document.getElementById('planWrap');
    if (wrap && conv.plan) wrap.innerHTML = planWrapHTML(conv.plan);
  }

  /* ---------- Plan dock (actions + live typed input) ---------- */
  function inputBarHTML(placeholder, aria = 'Type a message to Muse') {
    const ph = state.busy ? 'Muse is typing…' : placeholder;
    return `<div class="inputbar">
      <input class="msg-input" id="msgInput" type="text" autocomplete="off" autocapitalize="sentences" spellcheck="false"
        placeholder="${esc(ph)}" data-base-ph="${esc(placeholder)}" aria-label="${esc(aria)}" ${state.busy ? 'disabled' : ''}>
      <button type="button" class="send" id="sendBtn" aria-label="Send message" ${state.busy ? 'disabled' : ''}>${icon('plane', 16)}</button>
    </div>`;
  }

  function setPlanDock() {
    const p = conv.plan;
    const over = p.over;
    const ph = over ? 'Ask why, or type a cheaper option…' : 'Ask a question or type an edit…';
    el.composer.className = 'actionbar';
    el.composer.innerHTML = `
      ${over
        ? `<div class="action-note warn">${icon('alert', 12)}<span>Over budget by ${inr(-p.diff)} — Approve is locked until the plan fits your ${inr(p.budget)} budget.</span></div>`
        : `<div class="action-note">${icon('lock', 11)}<span>No real booking or payment. Approve only marks the plan final in this chat.</span></div>`}
      <div class="actions">
        <button type="button" class="act act-approve" data-act="approve"${over ? ' disabled aria-disabled="true"' : ''}>${icon('check', 15)}Approve</button>
        <button type="button" class="act act-edit" data-act="edit">${icon('pencil', 14)}Edit</button>
        <button type="button" class="act act-cancel" data-act="cancel">${icon('x', 14)}Cancel</button>
      </div>
      ${inputBarHTML(ph, 'Type a question or edit for Muse')}`;

    attachInputHandlers();
    $('[data-act="approve"]', el.composer).addEventListener('click', onApproveClick);
    $('[data-act="edit"]', el.composer).addEventListener('click', onEditClick);
    $('[data-act="cancel"]', el.composer).addEventListener('click', onCancelClick);
  }

  function setEndBar(kind) {
    const ok = kind === 'approved';
    el.composer.className = 'endbar';
    el.composer.innerHTML = `
      <span class="end-ic ${ok ? 'ok' : 'grey'}">${icon(ok ? 'check' : 'x', 16)}</span>
      <span class="end-copy">
        <strong>${ok ? 'Plan approved' : 'Plan cancelled'}</strong>
        <span>${ok ? 'Final in this chat only · no booking made.' : 'Flow ended · nothing booked or paid.'}</span>
      </span>
      <button type="button" class="btn-restart" data-restart>Start over</button>`;
    $('[data-restart]', el.composer).addEventListener('click', () => restartFresh());
  }

  /* ---------- Edit sheet (stay + return travel + budget hint) ---------- */
  function openSheet() {
    if (state.busy || conv.phase !== 'plan' || conv.planStatus !== 'draft') return;
    const p = conv.plan;
    const baseStay = MOCK.stays[MOCK.plan.defaultStay];
    const baseTravel = MOCK.transport[MOCK.plan.defaultTravel];

    const stayOptions = ['palmGrove', 'seaBreeze', 'backpackerNest', 'backpackerDorm'].map((id) => {
      const st = MOCK.stays[id];
      const diff = st.total - baseStay.total;
      const current = id === p.stayId;
      const tags = [];
      if (id === 'palmGrove') tags.push('<span class="opt-tag warn">Beachfront</span>');
      if (id === 'backpackerNest') tags.push('<span class="opt-tag">Private room</span>');
      if (id === 'backpackerDorm') tags.push('<span class="opt-tag">Dorm bed</span>');
      if (current) tags.push('<span class="opt-tag current">Current stay</span>');
      const cls = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
      const deltaTxt = diff > 0 ? `+${inr(diff)}` : diff < 0 ? `−${inr(-diff)}` : 'Same as base';
      return `<button type="button" class="stay-opt" data-stay="${id}" aria-pressed="${current}">
        <span class="radio" aria-hidden="true"></span>
        <span class="opt-main">
          <span class="opt-name">${st.name} ${tags.join(' ')}</span>
          <span class="opt-sub">${st.sub} · ${st.area} · 2 nights × ${inr(st.nightly)}</span>
        </span>
        <span class="opt-price"><strong>${inr(st.total)}</strong><span class="delta ${cls}">${deltaTxt}</span></span>
      </button>`;
    }).join('');

    const travelOptions = ['flight', 'train'].map((id) => {
      const tr = MOCK.transport[id];
      const diff = tr.total - baseTravel.total;
      const current = id === p.travelId;
      const cls = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
      const deltaTxt = diff > 0 ? `+${inr(diff)}` : diff < 0 ? `−${inr(-diff)}` : 'Base';
      const sub = id === 'flight'
        ? `Return · 6E 6513 out + 6E 6514 back (mock)`
        : `Return sleeper train · 2 × ₹520 (mock, ~9h 30m each way)`;
      return `<button type="button" class="stay-opt" data-travel="${id}" aria-pressed="${current}">
        <span class="radio" aria-hidden="true"></span>
        <span class="opt-main">
          <span class="opt-name">${tr.name} ${current ? '<span class="opt-tag current">Current travel</span>' : ''}</span>
          <span class="opt-sub">${sub}</span>
        </span>
        <span class="opt-price"><strong>${inr(tr.total)}</strong><span class="delta ${cls}">${deltaTxt}</span></span>
      </button>`;
    }).join('');

    el.sheet.innerHTML = `
      <div class="sheet-grip"></div>
      <div class="sheet-head">
        <div>
          <h3 id="sheetTitle">Edit your plan</h3>
          <p>Curated mock options only. Any change recalculates every cost line; food, local transport, activities and buffer follow the stay style.</p>
        </div>
        <button type="button" class="sheet-x" data-close-sheet aria-label="Close edit options">${icon('x', 14)}</button>
      </div>
      <div class="sheet-sub">Stay · 2 nights in Anjuna</div>
      <div class="sheet-options">${stayOptions}</div>
      <div class="sheet-sub">Return travel · Bengaluru ↔ Goa</div>
      <div class="sheet-options">${travelOptions}</div>
      <p class="sheet-hint">${icon('info', 11)}<span>Type “Set my budget to ₹25,000” to change your budget. Only ${L.dateRange} is loaded.</span></p>
      <button type="button" class="sheet-keep" data-close-sheet>Keep my current plan</button>`;

    el.sheet.hidden = false;
    el.sheetBackdrop.hidden = false;

    el.sheet.querySelectorAll('[data-close-sheet]').forEach((b) => b.addEventListener('click', closeSheet));
    el.sheet.querySelectorAll('[data-stay]').forEach((b) => b.addEventListener('click', () => chooseStay(b.dataset.stay)));
    el.sheet.querySelectorAll('[data-travel]').forEach((b) => b.addEventListener('click', () => chooseTravel(b.dataset.travel)));
    (el.sheet.querySelector('.stay-opt[aria-pressed="true"]') || el.sheet.querySelector('button'))?.focus({ preventScroll: true });
  }

  function closeSheet() {
    el.sheet.hidden = true;
    el.sheetBackdrop.hidden = true;
  }

  /* ================================================================
     COLLECTING REQUIREMENTS (conversation with clarification)
     ================================================================ */
  const GREETING = `Hi! I’m <strong>Muse</strong>, your simulated Goa weekend planner. Tell me your trip in your own words — who’s going, where from, how many nights, your travel dates and your total budget.<br><br>In this MVP I can only plan a <strong>solo trip, 2 nights / 3 days, from Bengaluru to Goa</strong>, using curated mock data for <strong>${L.dateRange}</strong>. I’ll never guess dates, prices or availability — and I can’t book or take payment.`;

  function starterQR() {
    return [
      { label: 'Try a solo plan request', primary: true, send: PROMPTS.easy },
      { label: 'Try a group request', send: PROMPTS.hard },
      { label: 'Try a ₹1,000 beachfront request', send: PROMPTS.broken }
    ];
  }

  function supportedDates() {
    return { startDate: L.dateStart, endDate: L.dateEnd, nights: 2, rangeText: L.dateRange, dateLong: L.dateLong };
  }

  /* Applies everything parsed from one user turn to conv.fields/pending.
     Returns true when something the user can see in the understanding card changed. */
  function applyParsed(parsed) {
    const f = conv.fields, pd = conv.pending;
    let changed = false;
    const asked = pd.awaiting;
    const accepts = parsed.intents.yes && !parsed.intents.no;
    pd.awaiting = null;

    /* ---- cities ---- */
    if (parsed.origin) {
      if (parsed.origin.supported) {
        if (f.origin !== parsed.origin.value) changed = true;
        f.origin = parsed.origin.value;
        conv.unsupportedOrigin = null;
      } else {
        if (f.origin !== null && f.origin !== undefined) changed = true;
        if (conv.unsupportedOrigin !== parsed.origin.value) changed = true;
        f.origin = null;
        conv.unsupportedOrigin = parsed.origin.value;
      }
    }
    if (parsed.destination) {
      if (parsed.destination.supported) {
        if (f.destination !== parsed.destination.value) changed = true;
        f.destination = parsed.destination.value;
        conv.unsupportedDestination = null;
      } else {
        if (f.destination !== null && f.destination !== undefined) changed = true;
        if (conv.unsupportedDestination !== parsed.destination.value) changed = true;
        f.destination = null;
        conv.unsupportedDestination = parsed.destination.value;
      }
    }

    /* ---- travellers ---- */
    if (parsed.travellers) {
      if (parsed.travellers.group) {
        const next = { group: true, count: parsed.travellers.count };
        if (!f.travellers || !f.travellers.group || f.travellers.count !== next.count) changed = true;
        f.travellers = next;
        pd.soloConfirm = true;
        pd.soloRefused = false;
      } else {
        if (!f.travellers || f.travellers.group) changed = true;
        f.travellers = { group: false, solo: true, count: 1 };
        pd.soloConfirm = false;
        pd.soloRefused = false;
      }
    } else if (pd.soloConfirm && asked === 'solo') {
      if (accepts) {
        f.travellers = { group: false, solo: true, count: 1 };
        pd.soloConfirm = false;
        pd.soloRefused = false;
        changed = true;
      } else if (parsed.intents.no) {
        if (!pd.soloRefused) changed = true;
        pd.soloRefused = true;
      }
    }

    /* ---- duration ---- */
    const durationFromDates = !parsed.duration && parsed.dates && Number.isFinite(parsed.dates.nights) && parsed.dates.nights > 0;
    if (parsed.duration) {
      const d = { nights: parsed.duration.nights, days: parsed.duration.days, supported: parsed.duration.supported, explicit: true };
      if (!f.duration || f.duration.nights !== d.nights || f.duration.days !== d.days) changed = true;
      f.duration = d;
      pd.durationConfirm = !d.supported;
    } else if (pd.durationConfirm && asked === 'duration') {
      if (accepts) {
        f.duration = { nights: 2, days: 3, supported: true, auto: true };
        pd.durationConfirm = false;
        changed = true;
      }
    }
    if (durationFromDates) {
      // Duration is arithmetic from the explicit date range, never a guess.
      // It fills a missing trip length (and upgrades an earlier auto-derived one).
      const nights = parsed.dates.nights;
      const days = nights + 1;
      const supported = nights === L.nights && days === L.days;
      if (!f.duration || (!f.duration.explicit && (!f.duration.supported || f.duration.auto))) {
        if (!f.duration || f.duration.nights !== nights || f.duration.days !== days) changed = true;
        f.duration = { nights, days, supported, auto: true };
        pd.durationConfirm = !supported;
      }
    }

    /* ---- explicit "change dates" while a date question is pending ---- */
    if (!parsed.dates && (pd.dateConfirm || pd.useSupportedDates) &&
      /\b(?:change|different|other|another)\s+dates?\b|\bchange (?:the )?date\b|\btry other dates\b/i.test(parsed.text)) {
      pd.dateConfirm = false; pd.candidate = null;
      pd.useSupportedDates = false; pd.unsupportedDates = null; pd.refusedUnsupported = false;
      pd.dateNote = { kind: 'changed', text: '' };
      changed = true;
    }

    /* ---- dates: never guessed, never auto-confirmed ---- */
    if (parsed.dates) {
      const d = parsed.dates;
      if (d.kind === 'confirmed') {
        if (!f.dates || f.dates.dateLong !== d.dateLong) changed = true;
        f.dates = { startDate: d.startDate, endDate: d.endDate, nights: d.nights, rangeText: d.rangeText, dateLong: d.dateLong };
        pd.dateConfirm = false; pd.candidate = null;
        pd.useSupportedDates = false; pd.unsupportedDates = null; pd.refusedUnsupported = false;
        pd.dateNote = null;
      } else if (d.kind === 'candidate') {
        changed = true;
        f.dates = null;
        pd.candidate = d; pd.dateConfirm = true;
        pd.useSupportedDates = false; pd.unsupportedDates = null; pd.dateNote = null;
      } else if (d.kind === 'unavailable') {
        changed = true;
        f.dates = null;
        pd.unsupportedDates = d; pd.useSupportedDates = true;
        pd.dateConfirm = false; pd.candidate = null; pd.refusedUnsupported = false; pd.dateNote = null;
      } else {
        changed = true;
        f.dates = null;
        pd.dateConfirm = false; pd.candidate = null;
        pd.useSupportedDates = false; pd.unsupportedDates = null;
        pd.dateNote = { kind: d.kind, text: d.text || '' };
      }
    } else if (pd.dateConfirm && pd.candidate && asked === 'dates') {
      if (accepts || /^2027[.!]?$/.test(parsed.text)) {
        const c = pd.candidate;
        f.dates = { startDate: c.startDate, endDate: c.endDate, nights: c.nights, rangeText: c.rangeText, dateLong: c.dateLong };
        pd.dateConfirm = false; pd.candidate = null;
        changed = true;
      } else if (parsed.intents.no) {
        pd.dateConfirm = false; pd.candidate = null;
        pd.dateNote = { kind: 'rejected', text: '' };
        changed = true;
      }
    } else if (pd.useSupportedDates && pd.unsupportedDates && asked === 'supportedDates') {
      if (accepts) {
        f.dates = supportedDates();
        pd.useSupportedDates = false; pd.unsupportedDates = null; pd.refusedUnsupported = false;
        changed = true;
      } else if (/\b(?:stick\s+with|keep|go\s+with|use)\s+(?:those|these|the\s+supported)(?:\s+dates?)?\b/i.test(parsed.text)) {
        f.dates = supportedDates();
        pd.useSupportedDates = false; pd.unsupportedDates = null; pd.refusedUnsupported = false;
        changed = true;
      } else if (/\bmy\s+(?:own\s+|original\s+)?dates\b|\bkeep\s+my\s+dates\b|\bstick\s+with\s+my\s+dates\b/i.test(parsed.text)) {
        changed = true;
        pd.refusedUnsupported = true;
      }
    }

    /* ---- budget ---- */
    if (parsed.budget != null && parsed.budget <= MOCK.trip.budget &&
        !(asked === 'dates' && /^2027[.!]?$/.test(parsed.text))) {
      if (f.budget !== parsed.budget) changed = true;
      f.budget = parsed.budget;
    }

    /* ---- preferences (merged across turns) ---- */
    parsed.prefs.interests.forEach((label) => {
      if (!f.prefs.interests.includes(label)) { f.prefs.interests.push(label); changed = true; }
    });
    if (parsed.prefs.beachfront && !f.prefs.beachfront) { f.prefs.beachfront = true; changed = true; }
    if (parsed.prefs.cheapest && !f.prefs.cheapest) { f.prefs.cheapest = true; changed = true; }
    if (parsed.prefs.wantsBook && !f.prefs.wantsBook) { f.prefs.wantsBook = true; changed = true; }
    if (parsed.prefs.wantsPay && !f.prefs.wantsPay) { f.prefs.wantsPay = true; changed = true; }

    return changed;
  }

  async function handleCollectingTurn(text, parsed, my) {
    const changed = applyParsed(parsed);
    const f = conv.fields, pd = conv.pending;

    if (parsed.budget > MOCK.trip.budget) {
      await botSay(500, `This MVP supports budgets up to <strong>${inr(MOCK.trip.budget)}</strong>. What budget within that limit should I use?`, my);
      if (alive(my)) setQR([{ label: 'Use a ₹25,000 budget', primary: true, send: 'Budget ₹25,000' }]);
      return;
    }

    const anyKnown = Boolean(
      f.origin || f.destination || f.travellers || f.duration || f.dates || f.budget != null ||
      conv.unsupportedOrigin || conv.unsupportedDestination || pd.dateNote ||
      pd.dateConfirm || pd.useSupportedDates ||
      f.prefs.interests.length || f.prefs.beachfront || f.prefs.cheapest || f.prefs.wantsBook || f.prefs.wantsPay
    );

    /* Nothing to extract yet: greet or ask for trip details in plain language */
    if (!anyKnown) {
      setChatComposer('Type your trip request…');
      const t = parsed.text;
      const isGreeting = /^(?:hi|hello|hey|namaste|good (?:morning|afternoon|evening))\b/.test(t);
      const msg = isGreeting
        ? GREETING
        : `I didn’t find trip details in that. Tell me in your own words, for example: “Solo Goa trip from Bengaluru, 2 nights, 12–14 Feb 2027, under ₹25,000; beaches and food.”<br><br>This MVP only plans solo Bengaluru → Goa trips for ${L.dateRange}.`;
      if (!(await botSay(500, msg, my))) return;
      if (alive(my)) setQR(starterQR());
      return;
    }

    /* ---- unsupported city ---- */
    if (conv.unsupportedOrigin || conv.unsupportedDestination) {
      if (changed && !(await botCard(450, understoodCard('collect'), my))) return;
      let msg, chip;
      if (conv.unsupportedOrigin && conv.unsupportedDestination) {
        msg = `This MVP only has curated mock data for <strong>Bengaluru → Goa</strong>. I can’t plan a trip from ${esc(conv.unsupportedOrigin)} to ${esc(conv.unsupportedDestination)} — and I won’t invent options or prices.`;
        chip = { label: 'Use Bengaluru → Goa', primary: true, send: 'From Bengaluru to Goa' };
      } else if (conv.unsupportedOrigin) {
        msg = `This MVP only has curated mock data for trips <strong>from Bengaluru to Goa</strong>. I can’t plan from ${esc(conv.unsupportedOrigin)} — and I won’t invent options or prices.`;
        chip = { label: 'From Bengaluru', primary: true, send: 'From Bengaluru' };
      } else {
        msg = `This MVP only has curated mock data for trips <strong>from Bengaluru to Goa</strong>. I can’t plan to ${esc(conv.unsupportedDestination)} — and I won’t invent options or prices.`;
        chip = { label: 'To Goa', primary: true, send: 'To Goa' };
      }
      if (!(await botSay(650, msg + ' Want me to use that route instead?', my))) return;
      if (alive(my)) setQR([chip, { label: 'Start over', send: 'Start over' }]);
      return;
    }

    /* ---- group size is not supported: ask for explicit solo confirmation ---- */
    if (pd.soloConfirm) {
      pd.awaiting = 'solo';
      if (changed && !(await botCard(450, understoodCard('collect'), my))) return;
      const count = f.travellers && f.travellers.count;
      let msg;
      if (pd.soloRefused) {
        msg = `Understood — I can’t plan for a group in this MVP. It only builds <strong>solo trips for 1 traveller</strong>, so I won’t price a trip for ${count ? count + ' people' : 'a group'}.`;
      } else if (parsed.travellers && parsed.travellers.group) {
        const needs = [];
        if (!f.dates) needs.push('travel dates');
        if (f.budget == null) needs.push('a budget');
        if (!f.duration) needs.push('trip length');
        msg = `This MVP only supports <strong>one solo traveller for 2 nights / 3 days</strong>, so I can’t price a group trip${count ? ` for ${count} people` : ''}. Shall I plan it for one person instead?` + (needs.length ? ` Please also share your ${needs.join(' and ')}.` : '');
      } else {
        msg = `I still need to know: can I plan this as a <strong>solo trip for 1 traveller</strong>? This MVP can’t price group trips.`;
      }
      if (!(await botSay(650, msg, my))) return;
      if (alive(my)) setQR([
        { label: 'Plan for solo (1 traveller)', primary: true, send: 'Solo, 1 traveller' },
        { label: 'Start over', send: 'Start over' }
      ]);
      return;
    }

    /* ---- unsupported trip length ---- */
    if (pd.durationConfirm && f.duration && !f.duration.supported) {
      pd.awaiting = 'duration';
      if (changed && !(await botCard(450, understoodCard('collect'), my))) return;
      const msg = `This MVP only supports <strong>2 nights / 3 days</strong>, so I can’t plan ${f.duration.nights} nights / ${f.duration.days} days. Shall I use 2 nights (3 days) instead?`;
      if (!(await botSay(650, msg, my))) return;
      if (alive(my)) setQR([
        { label: 'Use 2 nights / 3 days', primary: true, send: '2 nights' },
        { label: 'Start over', send: 'Start over' }
      ]);
      return;
    }

    /* ---- 12–14 Feb given without a year: ask for explicit year confirmation ---- */
    if (pd.dateConfirm && pd.candidate) {
      pd.awaiting = 'dates';
      if (changed && !(await botCard(450, understoodCard('collect'), my))) return;
      const msg = `Just to confirm the year: do you mean <strong>${pd.candidate.dateLong}</strong>? I won’t assume a year.`;
      if (!(await botSay(600, msg, my))) return;
      if (alive(my)) setQR([
        { label: 'Yes, 12–14 Feb 2027', primary: true, send: 'Yes, 12–14 Feb 2027' },
        { label: 'Change dates', send: 'Change dates' }
      ]);
      return;
    }

    /* ---- dates not loaded in the curated mock data ---- */
    if (pd.useSupportedDates && pd.unsupportedDates) {
      pd.awaiting = 'supportedDates';
      if (changed && !(await botCard(450, understoodCard('collect'), my))) return;
      const range = pd.unsupportedDates.rangeText;
      const msg = pd.refusedUnsupported
        ? `I can’t plan for <strong>${esc(range)}</strong> — only <strong>${L.dateLong}</strong> is loaded in the curated mock data, and I won’t guess availability or prices for other dates. Would you like to use ${L.dateRange} instead?`
        : `I can only search the curated mock data for <strong>${L.dateLong}</strong>. I can’t check ${esc(range)}, so I won’t guess options or prices for those dates. Would you like to use ${L.dateRange} instead?`;
      if (!(await botSay(650, msg, my))) return;
      if (alive(my)) {
        const chips = [{ label: `Use ${L.dateRange}`, primary: true, send: `Use ${L.dateRange}` }];
        if (!pd.refusedUnsupported) chips.push({ label: 'Keep my dates', send: 'Keep my dates' });
        else chips.push({ label: 'Start over', send: 'Start over' });
        setQR(chips);
      }
      return;
    }

    /* ---- date phrase was incomplete / ambiguous / invalid ---- */
    if (pd.dateNote) {
      const note = pd.dateNote;
      pd.dateNote = null;
      if (changed && !(await botCard(450, understoodCard('collect'), my))) return;
      let msg;
      if (note.kind === 'incomplete') msg = 'I need both travel dates — what date will you return? Please type the full range, for example <strong>12–14 Feb 2027</strong>. I won’t guess dates.';
      else if (note.kind === 'ambiguous') msg = `I can’t tell which dates “${esc(note.text)}” means. Please type exact travel dates, for example <strong>12–14 Feb 2027</strong> — I won’t guess.`;
      else if (note.kind === 'rejected') msg = `No problem — what dates will you travel? Please type exact travel dates; only <strong>${L.dateRange}</strong> is loaded in the mock data.`;
      else if (note.kind === 'changed') msg = `Sure — what dates would you like? Only <strong>${L.dateRange}</strong> is loaded in the curated mock data for now; other dates won’t be guessed.`;
      else msg = 'That date range doesn’t work — the return date must be after the departure date. Please type both travel dates, for example <strong>12–14 Feb 2027</strong>.';
      if (!(await botSay(600, msg, my))) return;
      if (alive(my)) setQR([
        { label: '12–14 Feb 2027', primary: true, send: '12–14 Feb 2027' },
        { label: 'Start over', send: 'Start over' }
      ]);
      return;
    }

    /* ---- required information still missing: ask one clear follow-up ---- */
    const askCard = async () => {
      if (!changed) return true;
      return botCard(450, understoodCard('collect'), my);
    };

    if (!f.origin || !f.destination) {
      if (!(await askCard())) return;
      if (!f.origin && !f.destination) {
        pd.awaiting = null;
        if (!(await botSay(600, 'Where are you travelling <strong>from</strong>, and where <strong>to</strong>? This MVP has curated mock data for <strong>Bengaluru → Goa</strong> only.', my))) return;
        if (alive(my)) setQR([{ label: 'From Bengaluru to Goa', primary: true, send: 'From Bengaluru to Goa' }, { label: 'Start over', send: 'Start over' }]);
      } else if (!f.origin) {
        pd.awaiting = 'origin';
        if (!(await botSay(600, 'Where are you travelling <strong>from</strong>? This MVP only has curated mock data from <strong>Bengaluru</strong>.', my))) return;
        if (alive(my)) setQR([{ label: 'From Bengaluru', primary: true, send: 'From Bengaluru' }, { label: 'Start over', send: 'Start over' }]);
      } else {
        pd.awaiting = 'destination';
        if (!(await botSay(600, 'Where would you like to <strong>go</strong>? This MVP only covers <strong>Goa</strong>.', my))) return;
        if (alive(my)) setQR([{ label: 'To Goa', primary: true, send: 'To Goa' }, { label: 'Start over', send: 'Start over' }]);
      }
      return;
    }

    if (!f.travellers) {
      if (!(await askCard())) return;
      if (!(await botSay(600, 'Who’s travelling? This MVP only plans <strong>solo trips (1 traveller)</strong>.', my))) return;
      if (alive(my)) setQR([{ label: 'Solo trip', primary: true, send: 'Solo' }]);
      return;
    }

    if (!f.duration) {
      if (!(await askCard())) return;
      if (!(await botSay(600, 'How long is the trip? This MVP is built for <strong>2 nights / 3 days</strong>.', my))) return;
      if (alive(my)) setQR([{ label: '2 nights / 3 days', primary: true, send: '2 nights' }]);
      return;
    }

    if (!f.dates) {
      if (!(await askCard())) return;
      if (!(await botSay(650, `What dates will you travel? I won’t guess them — I need your travel dates before I can build any plan. Only <strong>${L.dateRange}</strong> is loaded in the curated mock data.`, my))) return;
      if (alive(my)) setQR([{ label: '12–14 Feb 2027', primary: true, send: '12–14 Feb 2027' }, { label: 'Start over', send: 'Start over' }]);
      return;
    }

    if (f.budget == null) {
      if (!(await askCard())) return;
      if (!(await botSay(650, 'What’s your <strong>total budget</strong> for travel, stay, food, local transport, activities and buffer? The lowest-cost complete mock plan is ₹5,000.', my))) return;
      if (alive(my)) setQR([{ label: 'Under ₹25,000', primary: true, send: 'Under ₹25,000' }, { label: 'Start over', send: 'Start over' }]);
      return;
    }

    /* ---- all six requirements present: compare mock options, then plan or no-fit ---- */
    const plan = E.choosePlan({ budget: f.budget, beachfront: f.prefs.beachfront, cheapest: f.prefs.cheapest });
    if (plan) {
      await presentPlan(plan, my, { addCard: true });
      return;
    }
    const kind = E.cheapestOverall(f.budget).total <= f.budget ? 'beachfront' : 'none';
    await enterNoFit(kind, my, { addCard: true });
  }

  /* ================================================================
     PLAN CREATION
     ================================================================ */
  function planIntro(plan) {
    const combos = 2 * MOCK.stayOrder.length;
    const reason = plan.stay.beachfront ? 'a beachfront fit' : (conv.fields.prefs.cheapest ? 'the lowest-cost fit' : 'a fit');
    const tag = plan.stayId === 'palmGrove' ? ' (beachfront)'
      : plan.stayId === 'backpackerNest' ? ' (private room)'
        : plan.stayId === 'backpackerDorm' ? ' (dorm bed)' : '';
    const note = (conv.fields.prefs.wantsBook || conv.fields.prefs.wantsPay)
      ? ' I can’t book or take payment in this prototype — this is a mock plan for you to review.'
      : '';
    return `From ${combos} curated mock combinations (2 travel options × ${MOCK.stayOrder.length} stays), I picked ${reason} for your ${inr(plan.budget)} budget: <strong>${plan.travel.name}</strong> + <strong>${plan.stay.name}</strong>${tag}. Here’s your day-wise plan for ${L.dateRange}. Prices are sample estimates from curated mock data — not live MakeMyTrip prices.${note}`;
  }

  async function presentPlan(plan, my, { addCard = true, intro = '' } = {}) {
    if (!alive(my) || !conv.fields.dates) return;
    conv.phase = 'plan';
    conv.planStatus = 'draft';
    conv.plan = plan;
    conv.baseline = plan;
    conv.noFit = null;
    conv.pending.awaiting = null;
    closeSheet();

    if (addCard) {
      if (!(await botCard(500, understoodCard('plan'), my))) return;
    }
    if (!(await botSay(750, intro || planIntro(plan), my))) return;
    if (!alive(my)) return;

    renderPlan();
    setPlanDock();
    scrollToPlanTop();
  }

  /* ================================================================
     DRAFT PLAN · APPROVE / CANCEL / EDIT
     ================================================================ */
  function stayLabel(id) {
    const st = MOCK.stays[id];
    if (id === 'palmGrove') return `${st.name} (beachfront)`;
    if (id === 'backpackerNest') return `${st.name} (private room)`;
    if (id === 'backpackerDorm') return `${st.name} (dorm bed)`;
    return st.name;
  }

  function breakdownSentence(p) {
    const c = p.costs;
    return `Return travel ${inr(c.travel)} + stay ${inr(c.stay)} + food ${inr(c.food)} + local transport ${inr(c.local)} + activities ${inr(c.activities)} + buffer ${inr(c.buffer)} = ${inr(p.total)}`;
  }

  function costsChangedSentence(before, after) {
    const parts = [];
    MOCK.costOrder.forEach((key) => {
      if (before.costs[key] !== after.costs[key]) {
        const d = after.costs[key] - before.costs[key];
        parts.push(`${MOCK.lineMeta[key].label} ${inr(before.costs[key])} → ${inr(after.costs[key])} (${d > 0 ? '+' : '−'}${inr(Math.abs(d))})`);
      }
    });
    return parts;
  }

  function whyOverSentence(p) {
    const b = conv.baseline;
    const bits = [];
    if (b) {
      if (b.stayId !== p.stayId) {
        const old = MOCK.stays[b.stayId];
        const d = p.stay.total - old.total;
        bits.push(`the stay is the main cost driver — ${stayLabel(p.stayId)} is ${inr(p.stay.total)} for 2 nights (${inr(p.stay.nightly)} × 2), ${inr(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than your first stay ${old.name} (${inr(old.total)})`);
      }
      if (b.travelId !== p.travelId) {
        const old = MOCK.transport[b.travelId];
        const d = p.travel.total - old.total;
        bits.push(`return travel changed from ${old.name} (${inr(old.total)}) to ${p.travel.name} (${inr(p.travel.total)}, ${d > 0 ? '+' : '−'}${inr(Math.abs(d))})`);
      }
      if (b.budget !== p.budget) {
        bits.push(b.budget > p.budget
          ? `you lowered your budget from ${inr(b.budget)} to ${inr(p.budget)}`
          : `your budget rose from ${inr(b.budget)} to ${inr(p.budget)}, but not enough to cover the plan`);
      }
    }
    if (!bits.length) bits.push(`the plan costs ${inr(p.total)} against your ${inr(p.budget)} budget`);
    const driver = bits.join('; ');
    return `Why: ${driver.charAt(0).toUpperCase() + driver.slice(1)}. Breakdown: ${breakdownSentence(p)} — that is ${inr(-p.diff)} over your ${inr(p.budget)} budget.`;
  }

  function whatCanChangeSentence(p) {
    if (!p.over) {
      const opts = [];
      MOCK.stayOrder.forEach((id) => {
        if (id === p.stayId) return;
        const alt = E.computePlan(p.travelId, id, p.budget);
        opts.push(`stay at ${stayLabel(id)} → total ${inr(alt.total)}${alt.over ? ` (${inr(-alt.diff)} over)` : ` (${inr(alt.diff)} under)`}`);
      });
      const otherTravelId = p.travelId === 'flight' ? 'train' : 'flight';
      const altT = E.computePlan(otherTravelId, p.stayId, p.budget);
      opts.push(`${otherTravelId === 'train' ? 'sleeper train' : 'IndiGo flights'} → total ${inr(altT.total)}${altT.over ? ` (${inr(-altT.diff)} over)` : ` (${inr(altT.diff)} under)`}`);
      return `What you can change: ${opts.join('; ')}; or type a new budget. Food, local transport, activities and buffer recalculate automatically. Dates stay ${L.dateRange}.`;
    }

    const options = [];
    const cheaperStays = MOCK.stayOrder
      .filter((id) => MOCK.stays[id].total < p.stay.total)
      .map((id) => ({ id, plan: E.computePlan(p.travelId, id, p.budget) }))
      .sort((a, b) => b.plan.total - a.plan.total);
    const fittingStays = cheaperStays.filter((x) => !x.plan.over).slice(0, 2);
    fittingStays.forEach((x) => {
      options.push(`switch to ${stayLabel(x.id)} (stay ${inr(x.plan.stay.total)} → total ${inr(x.plan.total)}, ${inr(x.plan.diff)} under budget)`);
    });
    if (!fittingStays.length && cheaperStays.length) {
      const cheapestStay = cheaperStays[cheaperStays.length - 1];
      options.push(`switch to ${stayLabel(cheapestStay.id)} (stay ${inr(cheapestStay.plan.stay.total)} → total ${inr(cheapestStay.plan.total)}${cheapestStay.plan.over ? `, still ${inr(-cheapestStay.plan.diff)} over` : `, ${inr(cheapestStay.plan.diff)} under budget`})`);
    }
    const otherTravelId = p.travelId === 'flight' ? 'train' : 'flight';
    const alt = E.computePlan(otherTravelId, p.stayId, p.budget);
    if (alt && alt.total < p.total) {
      options.push(`take the ${otherTravelId === 'train' ? 'sleeper train' : 'flight'} instead (return travel ${inr(alt.travel.total)} → total ${inr(alt.total)}${alt.over ? `, still ${inr(-alt.diff)} over` : `, ${inr(alt.diff)} under budget`})`);
    }
    if (p.total <= MOCK.trip.budget) options.push(`raise your budget to at least ${inr(p.total)}`);
    const choices = options.length ? `Options to reduce the gap: ${options.join('; ')}. ` : '';
    return `${choices}Edit the plan or cancel it. Approve stays locked until the plan fits the budget (MVP cap ${inr(MOCK.trip.budget)}).`;
  }

  async function doApprove(my) {
    const p = conv.plan;
    if (conv.phase !== 'plan' || conv.planStatus !== 'draft' || !p) return;
    if (p.over) {
      if (!(await botSay(650, `I can’t approve this plan yet: it is <strong>${inr(-p.diff)} over your ${inr(p.budget)} budget</strong> (total ${inr(p.total)}). Approve stays locked until it fits. Edit to a cheaper stay or travel option, raise your budget, or cancel.`, my))) return;
      if (alive(my)) setPlanDock();
      return;
    }
    conv.planStatus = 'approved';
    closeSheet();
    refreshPlan();
    setEndBar('approved');
    const rel = p.diff === 0 ? `exactly your ${inr(p.budget)} budget` : `${inr(p.diff)} under your ${inr(p.budget)} budget`;
    if (!(await botSay(750, `<strong>Approved.</strong> Your Goa plan for ${L.dateRange} is final at ${inr(p.total)} — ${rel}. No booking or payment was made. All prices are sample estimates from curated mock data; book travel, stay and activities yourself.`, my))) return;
  }

  async function doCancel(my) {
    if (conv.phase !== 'plan' || conv.planStatus !== 'draft') return;
    conv.planStatus = 'cancelled';
    closeSheet();
    refreshPlan();
    setEndBar('cancelled');
    if (!(await botSay(700, '<strong>Plan cancelled.</strong> I’ve ended this flow and won’t send any more changes or alternatives. No booking or payment was made.', my))) return;
  }

  async function commitPlanEdit(edit, my) {
    if (!alive(my)) return;
    if (conv.phase !== 'plan' || conv.planStatus !== 'draft') return;
    const before = conv.plan;
    let travelId = before.travelId, stayId = before.stayId, budget = before.budget;
    if (edit.cheapest) {
      const target = E.cheapestOverall(budget);
      travelId = target.travelId;
      stayId = target.stayId;
    }
    if (edit.travelId) travelId = edit.travelId;
    if (edit.stayId) stayId = edit.stayId;
    if (edit.budget != null) budget = edit.budget;
    const after = E.computePlan(travelId, stayId, budget);
    if (!after) return;

    const noChange = before.travelId === after.travelId && before.stayId === after.stayId && before.budget === after.budget;
    if (!noChange) {
      conv.plan = after;
      refreshPlan();
      setPlanDock();
    }

    const parts = [];
    if (!noChange) {
      const optChanged = after.travelId !== before.travelId || after.stayId !== before.stayId;
      if (optChanged) {
        if (edit.cheapest) {
          parts.push(`Switched to the lowest-cost mock combination: ${after.travel.name} + ${stayLabel(after.stayId)}.`);
        } else {
          const moves = [];
          if (after.stayId !== before.stayId) moves.push(`Switched stay to ${stayLabel(after.stayId)}`);
          if (after.travelId !== before.travelId) moves.push(`switched return travel to ${after.travel.name}`);
          parts.push(`${moves.join('; ')}.`);
        }
        const diffs = costsChangedSentence(before, after);
        if (diffs.length) parts.push(`Recalculated: ${diffs.join('; ')}.`);
        if (before.budget !== after.budget) parts.push(`Budget updated to ${inr(after.budget)}.`);
      } else {
        parts.push(`Updated your budget to ${inr(after.budget)}.`);
      }

      if (after.over) {
        parts.push(`<strong>Total is now ${inr(after.total)} — ${inr(-after.diff)} over your ${inr(after.budget)} budget.</strong> I can’t call this within budget or final, so Approve is locked.`);
      } else if (after.diff === 0) {
        parts.push(`Total is now ${inr(after.total)} — exactly your ${inr(after.budget)} budget, so Approve is unlocked.`);
      } else {
        parts.push(`Total is now ${inr(after.total)} — ${inr(after.diff)} under your ${inr(after.budget)} budget, so Approve is unlocked. Approve when you’re ready, or edit again.`);
      }
    } else if (edit.cheapest && after.travelId === 'train' && after.stayId === 'backpackerDorm') {
      parts.push(`This is already the lowest-cost mock combination (${after.travel.name} + ${stayLabel(after.stayId)}), so nothing changed.`);
    } else {
      parts.push('That’s already part of your current plan, so nothing changed.');
    }

    const followUps = [];
    if (after.over) {
      followUps.push(whyOverSentence(after));
      followUps.push(whatCanChangeSentence(after));
    } else if (edit.asksWhy || edit.asksHelp) {
      followUps.push(`Why the total: ${breakdownSentence(after)}. That is ${after.diff === 0 ? `exactly your ${inr(after.budget)} budget` : diffWord(after.diff)}.`);
      if (edit.asksHelp) followUps.push(whatCanChangeSentence(after));
    }

    if (!(await botSay(600, parts.join(' '), my))) return;
    if (followUps.length && !(await botSay(750, followUps.join(' '), my))) return;
  }

  async function handlePlanDateAttempt(parsed, my) {
    let msg;
    if (parsed.dates && parsed.dates.kind === 'confirmed') {
      msg = `This plan is already using <strong>${L.dateLong}</strong>. Dates can’t be changed in this MVP — only ${L.dateRange} is loaded.`;
    } else if (parsed.dates && parsed.dates.kind === 'unavailable') {
      msg = `I can’t switch to ${esc(parsed.dates.rangeText)}: only <strong>${L.dateLong}</strong> is loaded in the curated mock data, and I won’t guess availability or prices for other dates. Your draft plan stays on ${L.dateRange}.`;
    } else if (parsed.dates && parsed.dates.kind === 'candidate') {
      msg = `Only <strong>${L.dateLong}</strong> is loaded in the mock data, so I can’t switch dates. Your draft plan stays on ${L.dateRange}.`;
    } else {
      msg = `Dates can’t be changed in this MVP — only <strong>${L.dateLong}</strong> is loaded in the curated mock data, and I won’t invent availability or prices for other dates. Your draft plan stays on ${L.dateRange}. You can edit stay, travel or budget, or approve/cancel.`;
    }
    await botSay(650, msg, my);
  }

  async function handlePlanTurn(text, parsed, my) {
    const t = parsed.text;
    const edit = E.parseEdit(text);
    const p = conv.plan;
    if (!p || conv.planStatus !== 'draft') return;

    if (E.isCancel(text)) { await doCancel(my); return; }
    if (E.isApprove(text)) { await doApprove(my); return; }

    /* Date changes are not supported in the plan view: explain, never invent */
    if (parsed.dates || edit.changeDates || /\b(?:change|different|other|another)\s+dates?\b|\bchange (?:the )?date\b|\btry other dates\b/i.test(t)) {
      await handlePlanDateAttempt(parsed, my);
      return;
    }

    /* Different route requests are outside the curated data */
    if ((parsed.origin && !parsed.origin.supported) || (parsed.destination && !parsed.destination.supported)) {
      await botSay(650, `This MVP only has curated mock data for <strong>Bengaluru → Goa</strong>, so I can’t re-plan a different route — and I won’t invent options or prices. Your draft plan is unchanged.`, my);
      return;
    }

    if (parsed.travellers?.group || parsed.duration?.supported === false || edit.changeArea) {
      await botSay(550, `This draft is for one traveller, two nights and stays in Anjuna. I don’t have curated mock options outside that scope. Your draft is unchanged.`, my);
      return;
    }

    const wantsBook = parsed.prefs.wantsBook || parsed.prefs.wantsPay;
    const hasEdit = Boolean(edit.stayId || edit.travelId || edit.cheapest || edit.budget != null);

    if (wantsBook || edit.wantsBook) {
      await botSay(650, `I can’t book or take payment in this prototype — I don’t have live availability and nothing has been reserved or charged. Your draft plan is unchanged. You can edit it, approve it (which only marks it final in this chat), or cancel.`, my);
      return;
    }

    if (edit.budget > MOCK.trip.budget) {
      await botSay(550, `This MVP supports budgets up to <strong>${inr(MOCK.trip.budget)}</strong>. Your draft is unchanged. Try a cheaper stay or return travel instead.`, my);
      return;
    }

    if (hasEdit) {
      await commitPlanEdit(edit, my);
      return;
    }

    if (edit.unsupported) {
      await botSay(650, `I can’t change that in this MVP. You can edit the <strong>stay</strong>, the <strong>return travel</strong> (flights or sleeper train) or your <strong>budget</strong>; food, local transport, activities, buffer and dates come from the curated mock data. Your draft plan is unchanged.`, my);
      return;
    }

    if (edit.asksWhy || edit.asksHelp) {
      const followUps = [];
      if (p.over) {
        followUps.push(whyOverSentence(p));
        followUps.push(whatCanChangeSentence(p));
      } else {
        if (edit.asksWhy) followUps.push(`Why the total: ${breakdownSentence(p)}. That is ${p.diff === 0 ? `exactly your ${inr(p.budget)} budget` : diffWord(p.diff)}.`);
        if (edit.asksHelp) followUps.push(whatCanChangeSentence(p));
      }
      await botSay(650, followUps.join(' '), my);
      return;
    }

    if (/^edit\b/i.test(t) || parsed.intents.changeStay || /\b(?:change|edit|modify)\b.{0,24}\bplan\b/i.test(t)) {
      setBusy(false);
      openSheet();
      return;
    }

    await botSay(650, `I’m holding your draft plan at <strong>${inr(p.total)}</strong>${p.over ? ` — ${inr(-p.diff)} over your ${inr(p.budget)} budget, so Approve is locked` : ` — ${inr(p.diff)} under your ${inr(p.budget)} budget`}. Use <strong>Approve</strong>, <strong>Edit</strong> or <strong>Cancel</strong>, or type “change to the sleeper train”, “switch to Backpacker Nest”, “make it cheaper”, “set my budget to ₹25,000”, or “what can I change?”`, my);
  }

  /* ---------- Plan button + sheet handlers ---------- */
  function onApproveClick() {
    if (state.busy || conv.phase !== 'plan' || conv.planStatus !== 'draft') return;
    handleUserInput('Approve');
  }
  function onEditClick() {
    if (state.busy || conv.phase !== 'plan' || conv.planStatus !== 'draft') return;
    openSheet();
  }
  function onCancelClick() {
    if (state.busy || conv.phase !== 'plan' || conv.planStatus !== 'draft') return;
    handleUserInput('Cancel this plan.');
  }
  function chooseStay(id) {
    if (state.busy || conv.phase !== 'plan' || conv.planStatus !== 'draft' || !conv.plan) return;
    closeSheet();
    if (id === conv.plan.stayId) return;
    handleUserInput(`Change stay to ${stayLabel(id)}.`);
  }
  function chooseTravel(id) {
    if (state.busy || conv.phase !== 'plan' || conv.planStatus !== 'draft' || !conv.plan) return;
    closeSheet();
    if (id === conv.plan.travelId) return;
    handleUserInput(`Change travel to ${id === 'train' ? 'the sleeper train' : 'IndiGo flights'}.`);
  }

  /* ================================================================
     NO-FIT / UNCERTAINTY FLOW (budget too low or beachfront no fit)
     ================================================================ */
  function mockPlanCostCardHTML(plan, title) {
    const rows = E.planRows(plan).map((r) => ({ ...r, delta: '', changed: false }));
    const gapText = plan.over
      ? `${inr(-plan.diff)} more than your ${inr(plan.budget)} budget`
      : plan.diff === 0 ? `exactly your ${inr(plan.budget)} budget` : `${inr(plan.diff)} under your ${inr(plan.budget)} budget`;
    return `<section class="rich cost-card" aria-label="${esc(title)}">
      <div class="cost-head"><h4>${esc(title)}</h4><span class="sample-badge">Sample estimate</span></div>
      <div class="cost-list">${costRowsHTML(rows)}</div>
      <div class="total-box${plan.over ? ' over' : ''}">
        <div class="tb-label">
          <strong>Total for 2 nights</strong>
          <span>${gapText}</span>
        </div>
        <div class="tb-amt">${inr(plan.total)}</div>
      </div>
      <p class="fine">${icon('lock', 11)}<span>Sample estimate — not a live MakeMyTrip price. Curated mock data only. Nothing is booked or paid.</span></p>
    </section>`;
  }

  function noFitCheapestPlan(kind, budget) {
    return kind === 'beachfront' ? E.cheapestBeachfront(budget) : E.cheapestOverall(budget);
  }

  function noFitReplies() {
    const f = conv.fields, nf = conv.nf, kind = conv.noFit ? conv.noFit.kind : 'none';
    if (nf && nf.choosingDates) {
      return [
        { label: `Keep ${L.dateRange}`, primary: true, send: `Keep ${L.dateRange}` },
        { label: 'Try other dates', send: 'Try other dates' }
      ];
    }
    const items = [];
    const cheapest = noFitCheapestPlan(kind, f.budget);
    if (!nf || !nf.shownCheapest) {
      items.push({
        label: `Show cheapest ${kind === 'beachfront' ? 'beachfront ' : ''}mock plan (${inr(cheapest.total)})`,
        primary: true,
        send: 'Show cheapest mock plan'
      });
    }
    if (kind === 'beachfront' && E.cheapestOverall(f.budget).total <= f.budget) {
      items.push({ label: 'Plan without beachfront', primary: Boolean(nf && nf.shownCheapest), send: 'Plan without beachfront' });
    }
    items.push({ label: 'Raise my budget to ₹25,000', primary: Boolean(nf && nf.shownCheapest && kind !== 'beachfront'), send: 'Raise my budget to ₹25,000' });
    items.push({ label: 'Change dates', send: 'Change dates' });
    items.push({ label: 'Start over', send: 'Start over' });
    return items;
  }

  async function enterNoFit(kind, my, { addCard = true, lead = '' } = {}) {
    if (!alive(my)) return;
    conv.phase = 'no-fit';
    conv.plan = null;
    conv.planStatus = 'none';
    conv.noFit = { kind };
    conv.nf = { shownCheapest: false, choosingDates: false };
    closeSheet();
    setChatComposer('Type a reply or pick an option…');

    if (addCard) {
      if (!(await botCard(500, understoodCard('nofit'), my))) return;
    }
    if (lead) {
      if (!(await botSay(650, lead, my))) return;
    }
    if (!(await botRich(650, whyCardHTML(kind), 'why-card', my))) return;
    const tail = kind === 'beachfront'
      ? 'I can’t change your budget for you, and I won’t guess prices or availability. I can look for a non-beachfront plan that fits, show the cheapest beachfront mock plan, or you can raise your budget. What would you like to do?'
      : 'I can’t change your budget for you, and I won’t guess prices or availability. What would you like to do?';
    if (!(await botSay(650, tail, my))) return;
    if (!alive(my)) return;
    setQR(noFitReplies());
    scrollToBottom();
  }

  function noFitStillLine(kind) {
    const f = conv.fields;
    if (kind === 'beachfront') {
      const beach = E.cheapestBeachfront(f.budget);
      const lowest = E.cheapestOverall(f.budget);
      return `Your ${inr(f.budget)} budget still doesn’t fit a beachfront stay — the cheapest beachfront mock plan is ${inr(beach.total)} (sleeper train + Palm Grove Beach Resort), ${inr(-beach.diff)} over. A non-beachfront complete plan is available from ${inr(lowest.total)}.`;
    }
    const lowest = E.cheapestOverall(f.budget);
    return `Your ${inr(f.budget)} budget still doesn’t fit the cheapest complete mock plan (${inr(lowest.total)}) — it is ${inr(-lowest.diff)} short.`;
  }

  async function keepDatesNoFit(my, prefix = '') {
    conv.nf.choosingDates = false;
    const kind = conv.noFit.kind;
    if (!(await botSay(650, `${prefix}Keeping <strong>${L.dateLong}</strong>. ${noFitStillLine(kind)} You can raise your budget, show the cheapest mock plan, or start over.`, my))) return;
    if (alive(my)) setQR(noFitReplies());
  }

  async function showCheapestNoFit(my) {
    const kind = conv.noFit.kind, f = conv.fields;
    const plan = noFitCheapestPlan(kind, f.budget);
    conv.nf.shownCheapest = true;
    conv.nf.choosingDates = false;
    const intro = kind === 'beachfront'
      ? `Here’s the lowest-cost complete <strong>beachfront</strong> plan in my mock data for ${L.dateRange}. It is still a sample estimate — not a live price.`
      : `Here’s the lowest-cost complete plan in my mock data for ${L.dateRange}. It is still a sample estimate — not a live price.`;
    if (!(await botSay(600, intro, my))) return;
    const title = kind === 'beachfront' ? 'Lowest-cost beachfront mock plan' : 'Lowest-cost mock plan';
    if (!(await botRich(650, mockPlanCostCardHTML(plan, title), '', my))) return;
    const after = kind === 'beachfront'
      ? `That is the cheapest beachfront mock plan, and it needs at least <strong>${inr(plan.total)}</strong> — still ${inr(-plan.diff)} more than your ${inr(f.budget)} budget. A non-beachfront complete plan fits from ${inr(E.cheapestOverall(f.budget).total)}. Raise your budget, ask for a plan without the beachfront stay, or change dates.`
      : `That is the cheapest complete mock plan, and it needs at least <strong>${inr(plan.total)}</strong> — still ${inr(-plan.diff)} more than your ${inr(f.budget)} budget. Raise your budget, change your dates, or start over.`;
    if (!(await botSay(800, after, my))) return;
    if (alive(my)) setQR(noFitReplies());
  }

  async function updateNoFitBudget(newBudget, my) {
    const f = conv.fields;
    const oldBudget = f.budget;
    f.budget = newBudget;
    if (oldBudget === newBudget) conv.nf.shownCheapest = false;
    const plan = E.choosePlan({ budget: newBudget, beachfront: f.prefs.beachfront, cheapest: f.prefs.cheapest });
    if (plan) {
      const prefix = oldBudget !== newBudget ? `Budget updated to <strong>${inr(newBudget)}</strong> (from ${inr(oldBudget)}). ` : '';
      await presentPlan(plan, my, { addCard: true, intro: prefix + planIntro(plan) });
      return;
    }
    const kind = E.cheapestOverall(newBudget).total <= newBudget ? 'beachfront' : 'none';
    const lead = kind === 'beachfront'
      ? `With a ${inr(newBudget)} budget, complete non-beachfront plans fit — but no beachfront stay does. The cheapest beachfront mock plan is ${inr(E.cheapestBeachfront(newBudget).total)} (sleeper train + Palm Grove Beach Resort).`
      : `With a ${inr(newBudget)} budget, the cheapest complete mock plan (${inr(E.cheapestOverall(newBudget).total)}) is still ${inr(E.cheapestOverall(newBudget).total - newBudget)} over.`;
    await enterNoFit(kind, my, { addCard: true, lead });
  }

  async function handleNoFitTurn(text, parsed, my) {
    const f = conv.fields;
    const kind = conv.noFit.kind;
    const t = parsed.text;

    if (E.isCancel(text)) {
      conv.phase = 'cancelled';
      conv.planStatus = 'cancelled';
      conv.noFit = null;
      closeSheet();
      setEndBar('cancelled');
      await botSay(650, 'Flow cancelled. No plan was created, and nothing was booked or paid.', my);
      return;
    }

    if (E.isApprove(text)) {
      const lowest = kind === 'beachfront' ? E.cheapestBeachfront(f.budget) : E.cheapestOverall(f.budget);
      if (!(await botSay(650, `There’s no plan to approve yet — I haven’t built one because ${kind === 'beachfront' ? 'no beachfront stay fits' : 'nothing fits'} your ${inr(f.budget)} budget. The cheapest ${kind === 'beachfront' ? 'beachfront ' : ''}complete mock plan is ${inr(lowest.total)}. Nothing has been booked or paid. Pick an option below to continue.`, my))) return;
      if (alive(my)) setQR(noFitReplies());
      return;
    }

    if (parsed.travellers?.group || parsed.duration?.supported === false) {
      await botSay(550, 'This MVP only supports one traveller for two nights and three days. I can’t price the new trip details.', my);
      if (alive(my)) setQR(noFitReplies());
      return;
    }

    /* ---- show the lowest-cost mock plan as a cost breakdown (still no itinerary) ---- */
    if (parsed.intents.showCheapest || /\b(?:cheapest|lowest[- ]cost)\b/.test(t)) {
      await showCheapestNoFit(my);
      return;
    }

    /* ---- drop the beachfront requirement and plan with a non-beachfront stay ---- */
    if (/\bnon[- ]?beachfront\b|\bwithout (?:a )?beachfront\b|\bnot (?:a )?beachfront\b|\bno beachfront\b|\bdrop (?:the )?beachfront\b|\bplan without beachfront\b/.test(t)) {
      if (E.cheapestOverall(f.budget).total > f.budget) {
        if (!(await botSay(650, `Even without a beachfront stay, the cheapest complete mock plan is ${inr(E.cheapestOverall(f.budget).total)} — still ${inr(E.cheapestOverall(f.budget).total - f.budget)} more than your ${inr(f.budget)} budget. I won’t invent a cheaper option or price. Raising your budget or changing dates is the way forward.`, my))) return;
        if (alive(my)) setQR(noFitReplies());
        return;
      }
      const plan = E.choosePlan({ budget: f.budget, beachfront: false, cheapest: f.prefs.cheapest });
      f.prefs.beachfront = false;
      await presentPlan(plan, my, { intro: `Okay — dropping the beachfront requirement. ${planIntro(plan)}` });
      return;
    }

    /* ---- budget update ---- */
    if (parsed.budget != null && !parsed.dates && !parsed.intents.changeDates &&
        !parsed.origin && !parsed.destination && !parsed.travellers) {
      if (parsed.budget > MOCK.trip.budget) {
        await botSay(550, `This MVP supports budgets up to <strong>${inr(MOCK.trip.budget)}</strong>. Please choose a budget within that limit.`, my);
        if (alive(my)) setQR(noFitReplies());
        return;
      }
      await updateNoFitBudget(parsed.budget, my);
      return;
    }

    /* ---- date questions / attempts (always answer honestly; never invent availability) ---- */
    const mentionsDates = parsed.dates || parsed.intents.changeDates || /\b(?:change|different|other|another|try other)\s+dates?\b|\bchange (?:the )?date\b|\bkeep (?:the )?dates?\b|\bkeep\s+.*\bdates?\b|\bdates?\b/.test(t);
    if (mentionsDates) {
      const d = parsed.dates;
      if (d && d.kind === 'confirmed') {
        await keepDatesNoFit(my, `Those are the dates already loaded: <strong>${L.dateLong}</strong>. `);
        return;
      }
      if (d && d.kind === 'unavailable') {
        conv.nf.choosingDates = false;
        if (!(await botSay(650, `Other dates aren’t loaded in this prototype, so I can’t check ${esc(d.rangeText)} — and I won’t invent options or prices. I can only search the curated mock data for <strong>${L.dateLong}</strong>.`, my))) return;
        if (alive(my)) setQR([
          { label: `Keep ${L.dateRange}`, primary: true, send: `Keep ${L.dateRange}` },
          { label: 'Raise my budget to ₹25,000', send: 'Raise my budget to ₹25,000' },
          { label: 'Start over', send: 'Start over' }
        ]);
        return;
      }
      if (/\btry other dates\b/.test(t) || (conv.nf.choosingDates && /\b(?:other|different) dates\b/.test(t))) {
        conv.nf.choosingDates = false;
        if (!(await botSay(650, `Other dates aren’t loaded in this prototype, so I can’t check them — and I won’t invent options or prices. I can only search the curated mock data for <strong>${L.dateLong}</strong>.`, my))) return;
        if (alive(my)) setQR([
          { label: `Keep ${L.dateRange}`, primary: true, send: `Keep ${L.dateRange}` },
          { label: 'Raise my budget to ₹25,000', send: 'Raise my budget to ₹25,000' },
          { label: 'Start over', send: 'Start over' }
        ]);
        return;
      }
      if (d && (d.kind === 'incomplete' || d.kind === 'ambiguous' || d.kind === 'invalid' || d.kind === 'candidate')) {
        conv.nf.choosingDates = false;
        const why = d.kind === 'candidate' ? 'only the year 2027 is loaded for 12–14 Feb' : d.kind === 'ambiguous' ? 'that wording isn’t an exact date range' : 'I need a clear, valid date range';
        if (!(await botSay(650, `I can’t check that — ${why}, and I won’t guess dates or availability. The only dates loaded in the curated mock data are <strong>${L.dateLong}</strong>.`, my))) return;
        if (alive(my)) setQR([
          { label: `Keep ${L.dateRange}`, primary: true, send: `Keep ${L.dateRange}` },
          { label: 'Try other dates', send: 'Try other dates' },
          { label: 'Raise my budget to ₹25,000', send: 'Raise my budget to ₹25,000' }
        ]);
        return;
      }
      if (parsed.intents.changeDates || /\btry other dates\b/.test(t)) {
        conv.nf.choosingDates = true;
        if (!(await botSay(600, `Which travel dates should I check? I can only search the curated mock data for <strong>${L.dateRange}</strong> — I won’t guess availability for dates that aren’t loaded.`, my))) return;
        if (alive(my)) setQR(noFitReplies());
        return;
      }
      // e.g. "keep the dates" / "same dates" / plain "dates"
      await keepDatesNoFit(my, '');
      return;
    }

    /* ---- city changes are outside the curated data ---- */
    if ((parsed.origin && !parsed.origin.supported) || (parsed.destination && !parsed.destination.supported)) {
      if (!(await botSay(650, `This MVP only has curated mock data for <strong>Bengaluru → Goa</strong>, so I can’t plan a different route — and I won’t invent options or prices.`, my))) return;
      if (alive(my)) setQR(noFitReplies());
      return;
    }

    /* ---- booking / payment requests ---- */
    if (parsed.prefs.wantsBook || parsed.prefs.wantsPay) {
      if (!(await botSay(650, `I can’t book or take payment in this prototype — there’s no live availability, no reservation and no charge. Nothing has been booked or paid.`, my))) return;
      if (alive(my)) setQR(noFitReplies());
      return;
    }

    /* ---- questions about why / what can change while no plan fits ---- */
    if (/\bwhy\b|\bwhat can i (?:change|do)\b|\bwhat are my options\b|\bwhat (?:else )?can i change\b/.test(t)) {
      const msg = kind === 'beachfront'
        ? `No beachfront stay fits your ${inr(f.budget)} budget: the cheapest beachfront mock plan is ${inr(E.cheapestBeachfront(f.budget).total)} (sleeper train + Palm Grove Beach Resort), while a complete non-beachfront plan fits from ${inr(E.cheapestOverall(f.budget).total)}. I won’t invent prices or availability. Raise your budget, ask for a plan without the beachfront stay, show the cheapest beachfront mock plan, or change dates.`
        : `Nothing fits your ${inr(f.budget)} budget because the cheapest complete mock plan is ${inr(E.cheapestOverall(f.budget).total)} — ${inr(E.cheapestOverall(f.budget).total - f.budget)} more. I won’t invent prices, options or availability. You can raise your budget, see the cheapest mock plan, or change dates.`;
      if (!(await botSay(700, msg, my))) return;
      if (alive(my)) setQR(noFitReplies());
      return;
    }

    /* ---- fallback: stay in the no-fit flow, restate the gap and options ---- */
    const lowest = noFitCheapestPlan(kind, f.budget);
    const fallback = kind === 'beachfront'
      ? `With a ${inr(f.budget)} budget, no beachfront stay fits — the cheapest beachfront mock plan is ${inr(lowest.total)}. Pick an option below, or type e.g. “raise my budget to ₹25,000” or “plan without beachfront”.`
      : `With a ${inr(f.budget)} budget, I still can’t build a complete plan — the cheapest mock plan is ${inr(lowest.total)}, ${inr(lowest.total - f.budget)} over. Pick an option below, or type e.g. “raise my budget to ₹25,000”.`;
    if (!(await botSay(650, fallback, my))) return;
    if (alive(my)) setQR(noFitReplies());
  }

  /* ================================================================
     TURN ROUTER
     ================================================================ */
  async function runTurn(text, my) {
    if (E.isStartOver(text)) {
      resetConversationToMain(my, 'Start over');
      return;
    }
    const parsed = E.parseMessage(text, conv.pending.awaiting);
    if (conv.phase === 'plan') { await handlePlanTurn(text, parsed, my); return; }
    if (conv.phase === 'no-fit') { await handleNoFitTurn(text, parsed, my); return; }
    if (conv.phase === 'approved' || conv.phase === 'cancelled') return;

    if (E.isCancel(text)) {
      if (!(await botSay(500, 'There’s nothing to cancel yet — no plan has been built. Tell me your trip details whenever you’re ready.', my))) return;
      return;
    }
    if (E.isApprove(text)) {
      if (!(await botSay(500, 'There’s no plan to approve yet. Tell me your trip details and I’ll build one only after the dates and all other requirements are confirmed.', my))) return;
      return;
    }
    await handleCollectingTurn(text, parsed, my);
  }

  /* ================================================================
     SCREEN STARTERS, NOTES PANEL, ROUTING
     ================================================================ */
  const META = {
    1: {
      kicker: 'Step 3 · Working MVP',
      title: 'Main chat: type like a traveller',
      caption: 'Main chat · live typed input',
      purpose: 'A rule-based simulated AI agent reads natural-language trip requests, checks the six requirements and asks follow-up questions. It never shows an itinerary until all six are known and the dates are confirmed.',
      steps: [
        'Type a request in your own words, or tap a starter chip. Example:<span class="n-sample">Solo Goa trip from Bengaluru, 2 nights, 12–14 Feb 2027, under ₹25,000; beaches and food.</span>',
        'Try missing details: <span class="n-sample">Goa weekend from Bengaluru for me and 3 friends, 2 nights.</span> Muse explains the MVP is solo-only and asks you to confirm solo, dates and budget — no itinerary is shown.',
        'Test dates it must not guess: “12–14 Feb” (asks the year), “next weekend”, “12 Feb” (needs a return), or “19–21 Feb 2027” (not loaded).',
        '“Start over” resets the chat. Context lives only in this current chat — nothing is stored.'
      ],
      chips: [
        { label: 'Live typed input' }, { label: 'Six requirements checked' },
        { label: 'No date guessing' }, { label: 'Typed request + quick replies' }
      ],
      note: 'Try a low budget like ₹1,000 to see the no-fit branch, or type “Book …” to see the prototype refuse politely. Nothing is booked or paid.',
      next: { screen: 2, label: 'Open Plan & confirm' }
    },
    2: {
      kicker: 'Demo starter 2 · Plan & confirm',
      title: 'Compare, edit, approve or cancel',
      caption: 'Plan & confirm · Approve / Edit / Cancel',
      purpose: 'This tab is a demo shortcut: it sends a complete request through the same live engine so you can inspect the day-wise plan, all six cost lines and the Approve / Edit / Cancel controls.',
      steps: [
        'Wait for the plan: three day cards, six cost lines and a “Sample estimate” badge. Tap <strong>Edit</strong> to switch stay or return travel — every affected cost line recalculates.',
        'Type <span class="n-sample">Change stay to a beachfront resort. Why over budget, and what can I change?</span> The total becomes ₹27,400, Approve locks, and Muse explains the ₹2,400 gap and cheaper options.',
        'Try “Make it cheaper”, “Switch to the sleeper train” or “Set my budget to ₹24,000”. Approve only unlocks when the plan fits your budget.',
        'Type “Approve” (or tap Approve) to mark the plan final, or “Cancel this plan.” to end the flow. Neither books nor pays anything.'
      ],
      chips: [
        { label: '6 cost lines' }, { label: 'Approve locked when over budget' },
        { label: 'Edit recalculates every line' }, { label: 'No real booking or payment' }
      ],
      note: '“Start over” returns to a blank Main chat. Click this tab again to replay the starter request. All places, prices and times come from curated mock data only.',
      next: { screen: 3, label: 'Open Uncertainty & no-fit' }
    },
    3: {
      kicker: 'Demo starter 3 · Uncertainty & no-fit',
      title: 'When nothing fits the budget',
      caption: 'Uncertainty & no-fit · honest limits',
      purpose: 'Muse checks the cheapest complete plan in the curated mock data. If nothing fits, it says so plainly, explains why and never invents an option, price or availability.',
      steps: [
        'This starter sends a ₹1,000 beachfront request. Read the understanding card, the “Why I can’t build this plan” card and the clear next-step question.',
        'Tap <span class="n-sample">Show cheapest mock plan (₹5,000)</span> to see all six cost lines of the lowest-cost complete mock plan — still ₹4,000 over the ₹1,000 budget.',
        'Tap “Raise my budget to ₹25,000”: beachfront fits with sleeper train + Palm Grove Beach Resort at ₹22,040, and a full plan appears.',
        'Try “Change dates” → “Try other dates” (not loaded in mock data), or type “Book it” to see the prototype refuse booking and payment.'
      ],
      chips: [
        { label: 'No-fit stated clearly' }, { label: 'Cheapest mock plan: ₹5,000' },
        { label: 'No invented prices' }, { label: 'No booking or payment claim', warn: true }
      ],
      note: 'Every number is computed from mvp/mock-data.js. When a request does not fit, the agent keeps asking instead of inventing an option.',
      next: { screen: 1, label: 'Back to Main chat' }
    }
  };

  function applyMeta(n) {
    el.caption.textContent = META[n].caption;
    el.caption.dataset.screen = String(n);
    document.title = `${META[n].title} — Muse Goa Planner MVP`;
  }

  function updateTab(n) {
    el.tabs.forEach((tab) => {
      const active = Number(tab.dataset.goto) === n;
      tab.setAttribute('aria-pressed', String(active));
    });
  }

  function renderNotes(n) {
    const m = META[n];
    el.notes.innerHTML = `
      <div class="n-kicker">${m.kicker}</div>
      <h1>${m.title}</h1>
      <p class="n-purpose">${m.purpose}</p>
      <p class="n-sub">Try it</p>
      <ol class="n-steps">
        ${m.steps.map((s, i) => `<li class="n-step"><b>${i + 1}</b><span>${s}</span></li>`).join('')}
      </ol>
      <div class="n-chips">
        ${m.chips.map((c) => `<span class="chip${c.warn ? ' warn' : ''}">${icon(c.warn ? 'alert' : 'check', 10)}${c.label}</span>`).join('')}
      </div>
      <div class="n-note">${icon('info', 13)}<span>${m.note}</span></div>
      <div class="n-actions">
        <button type="button" class="btn-outline" id="notesReplay">${icon('restart', 13)}Replay starter</button>
        <button type="button" class="btn-solid" id="notesNext">${m.next.label} ${icon('arrow', 13)}</button>
      </div>`;

    $('#notesReplay').addEventListener('click', () => showScreen(state.current));
    $('#notesNext').addEventListener('click', () => goScreen(m.next.screen));
  }

  function startBlankChat(my) {
    conv = freshConv();
    closeSheet();
    state.busy = false;
    el.chat.innerHTML = '';
    setChatComposer('Type your trip request…');
    addSys(SYS_TEXT, true);
    addBot(GREETING, true);
    if (!alive(my)) return;
    setQR(starterQR());
    el.chatScroll.scrollTop = 0;
  }

  function startSeededChat(prompt, my) {
    conv = freshConv();
    closeSheet();
    state.busy = false;
    el.chat.innerHTML = '';
    setChatComposer('Type your trip request…');
    addSys(SYS_TEXT, true);
    addUser(prompt, true);
    setBusy(true);
    runTurnSafely(prompt, my);
  }

  function resetConversationToMain(my, echoText) {
    if (location.hash !== '#screen-1') history.replaceState(null, '', '#screen-1');
    state.current = 1;
    updateTab(1);
    applyMeta(1);
    renderNotes(1);
    conv = freshConv();
    closeSheet();
    el.chat.innerHTML = '';
    setChatComposer('Type your trip request…');
    addSys(SYS_TEXT, true);
    if (echoText) addUser(echoText, true);
    addBot(GREETING, true);
    if (!alive(my)) return;
    setQR(starterQR());
    el.chatScroll.scrollTop = 0;
    scrollToBottom(true);
  }

  function restartFresh() {
    if (state.busy) return;
    const my = ++runId;
    if (location.hash !== '#screen-1') history.replaceState(null, '', '#screen-1');
    state.current = 1;
    updateTab(1);
    applyMeta(1);
    renderNotes(1);
    startBlankChat(my);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function hashScreen() {
    const m = /^#screen-([123])$/.exec(location.hash);
    return m ? Number(m[1]) : 1;
  }

  function goScreen(n) {
    const target = '#screen-' + n;
    if (location.hash === target) showScreen(n);
    else location.hash = target;            // triggers hashchange → showScreen
  }

  function showScreen(n) {
    state.current = n;
    const my = ++runId;
    state.busy = false;
    closeSheet();
    updateTab(n);
    applyMeta(n);
    renderNotes(n);

    if (n === 1) startBlankChat(my);
    else if (n === 2) startSeededChat(PROMPTS.easy, my);
    else startSeededChat(PROMPTS.broken, my);

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ---------- Boot ---------- */
  el.tabs.forEach((tab) => {
    tab.addEventListener('click', () => goScreen(Number(tab.dataset.goto)));
  });
  el.sheetBackdrop.addEventListener('click', closeSheet);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !el.sheet.hidden) closeSheet();
  });
  window.addEventListener('hashchange', () => showScreen(hashScreen()));

  if (!/^#screen-[123]$/.test(location.hash)) {
    history.replaceState(null, '', '#screen-1');
  }
  showScreen(hashScreen());
})();
