/* ==================================================================
   Muse · Goa Weekend Planner — rule-based simulated AI engine (MVP)
   ------------------------------------------------------------------
   Pure functions only: natural-language parsing, requirement checks,
   option comparison and deterministic cost maths over MOCK data.
   No network calls, no machine learning, no real integrations.
   ================================================================== */

const GoaEngine = (() => {
  'use strict';

  const LIMITS = MOCK.limits;
  const NUM_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
  const MONTHS = {
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
    may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
    sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
  };
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_RE = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';

  /* ---------- Small helpers ---------- */
  const norm = (s) => String(s ?? '').toLowerCase().replace(/[–—−]/g, '-').replace(/\s+/g, ' ').trim();
  const toNumberWord = (w) => (/^\d+$/.test(w) ? Number(w) : (NUM_WORDS[String(w || '').toLowerCase()] ?? NaN));
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function monthDays(year, month) { return new Date(Date.UTC(year, month, 0)).getUTCDate(); }
  function validDate(y, m, d) {
    return Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d) && m >= 1 && m <= 12 && d >= 1 && d <= monthDays(y, m);
  }
  function weekday(y, m, d) { return DAY_NAMES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; }
  function formatRange(sd, sm, sy, ed, em, ey) {
    if (!validDate(sy, sm, sd) || !validDate(ey, em, ed)) return null;
    if (sm === em && sy === ey) return `${weekday(sy, sm, sd)} ${sd} – ${weekday(ey, em, ed)} ${ed} ${MONTH_NAMES[sm - 1]} ${sy}`;
    if (sy === ey) return `${weekday(sy, sm, sd)} ${sd} ${MONTH_NAMES[sm - 1]} – ${weekday(ey, em, ed)} ${ed} ${MONTH_NAMES[em - 1]} ${sy}`;
    return `${weekday(sy, sm, sd)} ${sd} ${MONTH_NAMES[sm - 1]} ${sy} – ${weekday(ey, em, ed)} ${ed} ${MONTH_NAMES[em - 1]} ${ey}`;
  }
  function nightsBetween(sy, sm, sd, ey, em, ed) {
    const a = Date.UTC(sy, sm - 1, sd);
    const b = Date.UTC(ey, em - 1, ed);
    return Math.round((b - a) / 86400000);
  }

  /* ================================================================
     DATE PARSING (never guesses; classifies every outcome)
     ================================================================ */
  function parseDates(flat) {
    const dayFirst = new RegExp(
      `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:-|to)\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?(${MONTH_RE})(?:\\s*,?\\s*(\\d{4}))?\\b`, 'i'
    ).exec(flat);
    const monthFirst = !dayFirst && new RegExp(
      `\\b(${MONTH_RE})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:-|to)\\s*(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*,?\\s*(\\d{4}))?\\b`, 'i'
    ).exec(flat);

    let sd, sm, ed, em, year, matched;
    if (dayFirst) {
      matched = dayFirst[0];
      sd = Number(dayFirst[1]); ed = Number(dayFirst[2]);
      sm = em = MONTHS[dayFirst[3].toLowerCase()];
      year = dayFirst[4] ? Number(dayFirst[4]) : null;
    } else if (monthFirst) {
      matched = monthFirst[0];
      sm = em = MONTHS[monthFirst[1].toLowerCase()];
      sd = Number(monthFirst[2]); ed = Number(monthFirst[3]);
      year = monthFirst[4] ? Number(monthFirst[4]) : null;
    }

    if (dayFirst || monthFirst) {
      if (/\b(?:not|except|either|or|instead of)\b/.test(flat.split(/[;.!?]/)[0])) {
        return { kind: 'ambiguous', text: matched };
      }
      const assumeYear = year || 2027; // only used to validate / format; never auto-confirms a missing year
      if (!validDate(assumeYear, sm, sd) || !validDate(assumeYear, em, ed) || ed <= sd) {
        return { kind: 'invalid', text: matched };
      }
      const nights = nightsBetween(assumeYear, sm, sd, assumeYear, em, ed);
      const isSupported = sd === 12 && sm === 2 && ed === 14 && em === 2 && (year === 2027 || year === null) && nights === 2;
      if (isSupported && year === 2027) {
        return {
          kind: 'confirmed', startDate: '2027-02-12', endDate: '2027-02-14', nights: 2,
          rangeText: '12–14 Feb 2027', dateLong: 'Fri 12 – Sun 14 Feb 2027', supported: true
        };
      }
      if (isSupported) {
        return {
          kind: 'candidate', startDate: '2027-02-12', endDate: '2027-02-14', nights: 2,
          rangeText: '12–14 Feb 2027', dateLong: 'Fri 12 – Sun 14 Feb 2027', supported: true, text: matched
        };
      }
      const rangeText = sm === em
        ? `${sd}–${ed} ${MONTH_NAMES[sm - 1]}${year ? ' ' + year : ''}`
        : `${sd} ${MONTH_NAMES[sm - 1]}–${ed} ${MONTH_NAMES[em - 1]}${year ? ' ' + year : ''}`;
      return {
        kind: 'unavailable', supported: false, rangeText,
        dateLong: formatRange(sd, sm, assumeYear, ed, em, assumeYear), nights, year, text: matched
      };
    }

    // Single date without a range: incomplete, never assumed to be 2 nights.
    const single = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_RE})(?:\\s*,?\\s*(\\d{4}))?\\b`, 'i').exec(flat);
    if (single) return { kind: 'incomplete', text: single[0] };

    // Vague date words: we ask for exact dates instead of guessing.
    const vague = /\b(?:next|this|coming|long|upcoming)\s+weekend\b|\bweekend\s+after\s+next\b|\bnext\s+(?:week|month|friday|saturday|sunday)\b|\b(?:this|next)\s+(?:week|month)\b|\bsometime\b|\bsomeday\b|\bsoon\b|\b(?:early|mid|end of)\s+(?:next\s+)?(?:week|month|february|feb|march|mar)\b|\bin\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b|\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+2027\b/i.exec(flat);
    if (vague) return { kind: 'ambiguous', text: vague[0] };
    return null;
  }

  /* ================================================================
     BUDGET PARSING
     ================================================================ */
  function parseBudget(raw) {
    const text = String(raw ?? '').toLowerCase().replace(/[–—−]/g, '-');
    const candidates = [];
    const multiplier = (unit) => {
      const u = String(unit || '').toLowerCase();
      if (u === 'k' || u === 'thousand') return 1000;
      if (u === 'lakh' || u === 'lac') return 100000;
      return 1;
    };
    const add = (numStr, unit, pos, kind) => {
      const value = Math.round(parseFloat(String(numStr).replace(/,/g, '')) * multiplier(unit));
      if (Number.isFinite(value) && value > 0) candidates.push({ value, pos, kind });
    };

    // 1) ₹ / Rs / INR amounts
    for (const m of text.matchAll(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(k|thousand|lakh|lac)?\b/gi)) {
      add(m[1], m[2], m.index, 'currency');
    }
    // 2) Keyword-led plain amounts, e.g. "budget 25000", "under 25,000", "raise my budget to 30k"
    for (const m of text.matchAll(/\b(?:budget|under|below|within|max(?:imum)?|up\s*to|upto|at\s*most|total|spend|afford|cap|limit|raise|increase|reduce)\b[^0-9]{0,20}(?:₹|rs\.?|inr)?\s*([\d][\d,]*(?:\.\d+)?)\s*(k|thousand|lakh|lac)?\b/gi)) {
      const after = text.slice(m.index + m[0].length);
      if (/^\s*(?:nights?|days?|friends?|people|persons?|travellers?|travelers?|am|pm|hrs?|hours?|min(?:utes?)?|%|st|nd|rd|th)\b/.test(after)) continue;
      if (/^(?:19|20)\d{2}$/.test(m[1].replace(/,/g, '')) && !m[2]) continue; // not a year
      add(m[1], m[2], m.index, 'keyword');
    }
    // 2b) Number-led budget mention, e.g. "25,000 budget"
    for (const m of text.matchAll(/\b([\d][\d,]*(?:\.\d+)?)\s*(k|thousand|lakh|lac)?\s*(?:rupees\s*)?(?:total\s+)?budget\b/gi)) {
      if (/^(?:19|20)\d{2}$/.test(m[1].replace(/,/g, '')) && !m[2]) continue;
      add(m[1], m[2], m.index, 'keyword');
    }
    // 3) Shorthand 25k / 25 thousand, or a bare amount in reply to "what's your budget?"
    for (const m of text.matchAll(/\b([\d,]+(?:\.\d+)?)\s*(k|thousand|lakh|lac)\b/gi)) add(m[1], m[2], m.index, 'shorthand');
    if (/^\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d+)?\s*$/.test(text)) add(text.replace(/[^\d,]/g, ''), null, 0, 'bare');

    if (!candidates.length) return null;
    // Use the last (usually the target amount, e.g. "raise budget from 1,000 to 25,000").
    candidates.sort((a, b) => (b.pos - a.pos) || (a.kind === 'currency' ? -1 : 1));
    const chosen = candidates[0];
    return chosen.value;
  }

  /* ================================================================
     CITIES, TRAVELLERS, DURATION, PREFERENCES
     ================================================================ */
  const CITY_ALIASES = {
    'bengaluru': 'Bengaluru', 'bangalore': 'Bengaluru', 'blr': 'Bengaluru',
    'goa': 'Goa', 'north goa': 'Goa', 'south goa': 'Goa',
    'mumbai': 'Mumbai', 'bombay': 'Mumbai', 'delhi': 'Delhi', 'new delhi': 'Delhi',
    'chennai': 'Chennai', 'madras': 'Chennai', 'hyderabad': 'Hyderabad', 'pune': 'Pune',
    'kolkata': 'Kolkata', 'calcutta': 'Kolkata', 'kochi': 'Kochi', 'cochin': 'Kochi',
    'ahmedabad': 'Ahmedabad', 'jaipur': 'Jaipur', 'manali': 'Manali', 'kerala': 'Kerala',
    'munnar': 'Munnar', 'pondicherry': 'Pondicherry', 'puducherry': 'Pondicherry',
    'ooty': 'Ooty', 'coorg': 'Coorg', 'mysuru': 'Mysuru', 'mysore': 'Mysuru',
    'udaipur': 'Udaipur', 'rishikesh': 'Rishikesh', 'shimla': 'Shimla', 'darjeeling': 'Darjeeling',
    'thailand': 'Thailand', 'bali': 'Bali', 'singapore': 'Singapore', 'dubai': 'Dubai', 'paris': 'Paris', 'london': 'London'
  };

  function findCities(flat) {
    const hits = [];
    const occupied = [];
    Object.keys(CITY_ALIASES).sort((a, b) => b.length - a.length).forEach((alias) => {
      const re = new RegExp(`\\b${escapeRe(alias)}\\b`, 'gi');
      for (const m of flat.matchAll(re)) {
        const start = m.index, end = m.index + m[0].length;
        if (occupied.some(([a, b]) => start < b && end > a)) continue;
        occupied.push([start, end]);
        hits.push({ alias: m[0], name: CITY_ALIASES[alias], pos: start, end });
      }
    });
    return hits.sort((a, b) => a.pos - b.pos);
  }

  function isOriginCityLike(flat, hit) {
    const before = flat.slice(Math.max(0, hit.pos - 26), hit.pos);
    return /(?:\bfrom|\bout of|\bex)\s+(?:the\s+)?$/.test(before);
  }
  function isAfterTo(flat, hit) {
    const before = flat.slice(Math.max(0, hit.pos - 20), hit.pos);
    return /\b(?:to|towards|toward)\s+(?:the\s+)?$/.test(before);
  }

  function parseCities(flat, awaiting) {
    const hits = findCities(flat);
    const out = { cities: hits, origin: null, destination: null };
    const toIdxMatch = /\bto\b/.exec(flat);
    const toIdx = toIdxMatch ? toIdxMatch.index : -1;
    let originHit = hits.find((h) => isOriginCityLike(flat, h)) || null;
    if (!originHit && toIdx >= 0) originHit = hits.find((h) => h.pos < toIdx && h.end <= toIdx) || null;
    if (!originHit && awaiting === 'origin') originHit = hits.find((h) => !isAfterTo(flat, h)) || null;
    if (!originHit && awaiting !== 'destination') originHit = hits.find((h) => h.name === 'Bengaluru' && !isAfterTo(flat, h)) || null;

    if (originHit) out.origin = { value: originHit.name, raw: originHit.alias, supported: originHit.name === LIMITS.origin };

    let destHit = hits.find((h) => h !== originHit && isAfterTo(flat, h)) || hits.find((h) => h !== originHit && h.name === 'Goa') || hits.find((h) => h !== originHit) || null;
    if (destHit) out.destination = { value: destHit.name, raw: destHit.alias, supported: destHit.name === LIMITS.destination };
    const unknownOrigin = /\bfrom\s+([a-z]+(?:\s+[a-z]+){0,2})(?=\s+to\b|[,;.!?]|$)/.exec(flat);
    const unknownDestination = /\bto\s+([a-z]+(?:\s+[a-z]+){0,2})(?=[,;.!?]|$)/.exec(flat);
    if (!hits.some((h) => isOriginCityLike(flat, h)) && unknownOrigin) {
      out.origin = { value: unknownOrigin[1], supported: false };
    }
    const routeRequest = /\b(?:trip|travel(?:ling)?|go(?:ing)?)\s+to\b|\bfrom\b.*\bto\b/.test(flat);
    if (!hits.some((h) => isAfterTo(flat, h)) && unknownDestination && (awaiting === 'destination' || routeRequest) &&
        !/\b(?:change|switch|edit)\s+(?:return\s+)?travel\b/.test(flat)) {
      out.destination = { value: unknownDestination[1], supported: false };
    }
    return out;
  }

  function parseTravellers(flat) {
    const nw = '(\\d+|an?|one|two|three|four|five|six|seven|eight)';
    let count = null;
    let group = false;

    // "me and 3 friends" / "me + 2 friends" -> user + friends
    let m = new RegExp(`\\b(?:me|i)\\s*(?:and|&|\\+|with)\\s*(?:my\\s+)?${nw}\\s*(?:friends?|people|persons?|others?|colleagues?|family members?)\\b`, 'i').exec(flat);
    if (m) { group = true; const n = toNumberWord(m[1]); count = Number.isFinite(n) ? n + 1 : null; }
    // "me and my friend" / "with my family/partner" (no number)
    if (!group && /\b(?:me|i)\s*(?:and|&|\+|with)\s+(?:my\s+)?(?:friends?|family|partner|wife|husband|boyfriend|girlfriend|parents?|colleagues?)\b/i.test(flat)) { group = true; count = /\bfriends?\b/i.test(flat) ? 2 : null; }
    // "with 3 friends" -> user + 3
    if (!group && (m = new RegExp(`\\bwith\\s+${nw}\\s*(?:friends?|people|persons?|others?|colleagues?)\\b`, 'i').exec(flat))) { group = true; const n = toNumberWord(m[1]); count = Number.isFinite(n) ? n + 1 : null; }
    // "4 friends", "2 people", "group of 4", "we are 4"
    if (!group && (m = new RegExp(`\\b(?:group of|we are|we're|there are)\\s+${nw}\\b`, 'i').exec(flat))) {
      const n = toNumberWord(m[1]);
      if (Number.isFinite(n) && n > 1) { group = true; count = n; }
    }
    if (!group && (m = new RegExp(`\\b${nw}\\s*(?:friends?|people|persons?|travellers?|travelers?|adults?|of us)\\b`, 'i').exec(flat))) {
      const n = toNumberWord(m[1]);
      if (Number.isFinite(n) && n > 1) { group = true; count = n; }
    }
    if (!group && /\bcouple\b|\bfor two\b|\bfamily trip\b|\bwith (?:my )?(?:family|kids|children|parents|partner|wife|husband)\b/i.test(flat)) {
      group = true; if (/\bcouple\b|\bfor two\b/i.test(flat)) count = 2;
    }
    if (group) return { group: true, solo: false, count };

    if (/\b(?:solo|by myself|just me|only me|alone|single traveller|single traveler|1 traveller|1 traveler|one traveller|one traveler)\b/i.test(flat)) {
      return { group: false, solo: true, count: 1 };
    }
    return null;
  }

  function parseDuration(flat) {
    const nw = '(\\d+|one|two|three|four|five|six|seven)';
    const nm = new RegExp(`\\b${nw}\\s*nights?\\b`, 'i').exec(flat);
    const dm = new RegExp(`\\b${nw}\\s*days?\\b`, 'i').exec(flat);
    if (!nm && !dm) return null;
    let nights = nm ? toNumberWord(nm[1]) : null;
    let days = dm ? toNumberWord(dm[1]) : null;
    if (nights != null && days == null) days = nights + 1;
    if (nights == null && days != null) nights = days - 1;
    const supported = nights === LIMITS.nights && days === LIMITS.days;
    return { nights, days, supported };
  }

  function parsePreferences(flat) {
    const prefs = { beachfront: false, cheapest: false, interests: [], wantsBook: false, wantsPay: false };
    if (/\bbeachfront\b|\bbeach front\b|\bbeach(?:side)?\s+resort\b|\bresort\s+on\s+the\s+beach\b/i.test(flat)) prefs.beachfront = true;
    if (/\bcheapest\b|\blowest[- ]cost\b|\blow[- ]cost\b|\bcheap\b|\bbudget[- ]friendly\b|\bsave money\b|\bsaver\b|\baffordable\b/i.test(flat)) prefs.cheapest = true;

    const add = (label) => { if (!prefs.interests.includes(label)) prefs.interests.push(label); };
    if (/\bbeach(?:es)?\b/i.test(flat)) add('Beaches');
    if (/\bfood(?:ie)?\b|\bcaf[eé]s?\b|\beat(?:ing)? out\b|\brestaurants?\b/i.test(flat)) add('Food');
    if (/\bnightlife\b|\bpart(?:y|ies)\b|\bclubs?\b/i.test(flat)) add('Nightlife');
    if (/\badventure\b|\bwater sports?\b|\btrek(?:king)?\b/i.test(flat)) add('Adventure');
    if (/\bculture\b|\bhistory\b|\bforts?\b|\btemples?\b/i.test(flat)) add('Culture');
    if (/\brelax(?:ing)?\b|\bchill\b|\bunwind\b/i.test(flat)) add('Relaxing');
    prefs.wantsBook = /\b(?:(?:book|reserve) (?:me|us|a|an|the|it|this|that|my|our)|i (?:want|need|would like) to (?:book|reserve))\b/i.test(flat);
    prefs.wantsPay = /\b(?:make (?:a )?payment|take (?:a )?payment|payment link|pay (?:now|online|for (?:it|this|the plan))|i (?:want|need|would like) to pay)\b/i.test(flat);
    return prefs;
  }

  /* ================================================================
     INTENTS
     ================================================================ */
  function isApprove(raw) {
    const t = norm(raw).replace(/[.!?,]+$/g, '');
    if (norm(raw).endsWith('?')) return false;
    return /^(?:yes[,\s]+)?(?:ok(?:ay)?[,\s]+)?(?:please[,\s]+)?(?:i\s+)?(?:want to\s+|let'?s\s+)?approve(?:\s+(?:this|the|my))?(?:\s+plan)?(?:\s+please)?$/.test(t);
  }
  function isCancel(raw) {
    const t = norm(raw).replace(/[.!,]+$/g, '');
    return /^(?:please\s+)?(?:cancel|stop)(?:\s+(?:this|the|my))?(?:\s+(?:plan|trip|it))?(?:\s+please)?$/.test(t);
  }
  function isStartOver(raw) {
    return /^(?:please\s+)?(?:start over|start again|restart|reset|new trip|new chat|begin again)(?:\s+please)?[.!?]*$/i.test(norm(raw));
  }

  function parseMessage(raw, awaiting = null) {
    const text = String(raw ?? '');
    const flat = norm(text);
    const parsedCities = parseCities(flat, awaiting);
    const dates = parseDates(flat);
    const prefs = parsePreferences(flat);
    const budget = parseBudget(text);
    const travellers = parseTravellers(flat);
    const duration = parseDuration(flat);

    const yes = /^(?:yes|yeah|yep|yup|sure|ok(?:ay)?|correct|confirm(?:ed)?|that(?:'s| is) (?:right|correct)|exactly|please do|go ahead|use (?:those|these) dates)(?:,? please)?[.!]*$/.test(flat);
    const no = /^(?:no|nope|nah|not really|wrong|that'?s wrong|incorrect)\b/i.test(flat);
    const keepDates = /\b(?:keep|use|stick (?:with|to)|those|these|same)\b.{0,24}\b(?:12\s*-\s*14|dates?|feb)/i.test(flat) || /^(?:keep(?: the)? dates?|use (?:those|these) dates?)\b/i.test(flat);

    return {
      raw: text, text: flat,
      origin: parsedCities.origin,
      destination: parsedCities.destination,
      cities: parsedCities.cities,
      travellers, duration, dates, budget, prefs,
      intents: {
        yes, no, keepDates,
        approve: isApprove(text),
        cancel: isCancel(text),
        startOver: isStartOver(text),
        changeDates: /\b(?:change|different|other|another|new)\s+dates?\b|\bchange (?:the )?date\b|\btry other dates\b/i.test(flat),
        showCheapest: /\b(?:show|see|give|tell me|what(?:'s| is)?)\b.{0,24}\b(?:cheapest|lowest[- ]cost)\b|\bcheapest (?:mock )?plan\b|\bshow cheapest\b/i.test(flat),
        nonBeachfront: /\bnon[- ]?beachfront\b|\bnot (?:a )?beachfront\b|\bwithout (?:a )?beachfront\b|\b(?:no|without) beachfront\b|\bchange (?:the )?area\b|\bother area\b|\bdifferent area\b|\bnot a resort\b/i.test(flat),
        changeArea: /\b(?:change|different|other|another)\s+(?:area|location|neighbourhood|neighborhood)\b/i.test(flat),
        asksWhy: /\bwhy\b/i.test(flat),
        asksHelp: /\bwhat can i (?:change|do|edit)\b|\bwhat are my options\b|\bwhat (?:else )?can i change\b|\bhow (?:can|do) i (?:fix|reduce|lower)\b/i.test(flat),
        changeStay: /\b(?:change|switch|edit|update|make|move)\b.{0,28}\b(?:stay|hotel|resort|hostel|guesthouse|room|accommodation|plan)\b|\bedit plan\b/i.test(flat)
      }
    };
  }

  /* ================================================================
     EDIT / PLAN INTENTS (used while a draft plan is on screen)
     ================================================================ */
  function parseEdit(raw) {
    const text = String(raw ?? '');
    const flat = norm(text);
    const out = {
      stayId: null, travelId: null, budget: null,
      cheapest: false, wantsBook: /\bbook\b|\bbooking\b|\breserve\b|\bpayment\b/i.test(flat),
      asksWhy: /\bwhy\b/i.test(flat), asksHelp: /\bwhat can i (?:change|do|edit)\b|\bwhat are my options\b|\bwhat else can i change\b|\bhow (?:can|do) i (?:fix|reduce|lower)\b/i.test(flat),
      changeArea: /\b(?:change|different|other|another)\s+(?:area|location|neighbourhood|neighborhood)\b/i.test(flat),
      changeDates: /\b(?:change|different|other|another|new)\s+dates?\b|\bchange (?:the )?date\b/i.test(flat),
      unsupported: false
    };

    const change = /^(?:please\s+)?(?:(?:i (?:want|would like) to|can you|could you|let's)\s+)?(?:change|switch|edit|update|make|move|use|take|raise|lower|reduce|increase|set|go with)\b/.test(flat);
    if (!change && /[?]|\b(?:why|what|how|if)\b/.test(flat)) return out;
    if (/\b(?:don't|do not|never|instead of)\b/.test(flat)) return out;
    if (/\bpalm grove\b|\bpalmsgrove\b|\bbeachfront\b|\bbeach front\b|\bbeach(?:side)?\s+resort\b|\bluxury resort\b|\bthe resort\b/i.test(flat)) out.stayId = 'palmGrove';
    else if (/\bsea breeze\b|\bguesthouse\b|\bguest house\b/i.test(flat)) out.stayId = 'seaBreeze';
    else if (/\bdorm\b|\bdormitory\b|\bhostel bed\b/i.test(flat)) out.stayId = 'backpackerDorm';
    else if (/\bbackpacker\b|\bhostel\b|\bprivate room\b/i.test(flat)) out.stayId = 'backpackerNest';
    else if (/\bcheapest\b|\blowest[- ]cost\b|\bcheaper\b|\bcheap\b|\bsave money\b|\bmake it cheaper\b|\breduce (?:the )?(?:cost|total|price)\b|\blower (?:the )?(?:cost|total|price)\b|\bsaver\b/i.test(flat)) out.cheapest = true;

    if (/\bsleeper train\b|\bby train\b|\btake (?:the )?train\b|\btrain instead\b|\bswitch to (?:the )?train\b|\btrain\b/i.test(flat)) out.travelId = 'train';
    else if (/\bflight\b|\bfly\b|\bplane\b|\bindigo\b|\bflight instead\b/i.test(flat)) out.travelId = 'flight';

    // Explicit budget change, e.g. "raise my budget to 30,000" or "budget 30k"
    if (/\b(?:raise|increase|change|update|set|my|total)?\s*budget\b|\bcan (?:spend|afford)\b|\bi can spend\b|\bmake my budget\b/i.test(flat)) {
      out.budget = parseBudget(text);
    }
    if (/\b(?:change|switch|edit|update)\b.{0,24}\b(?:food|activities|local transport|transport|itinerary|dates?|origin|destination|city|travellers?)\b/i.test(flat)
      && !/\b(?:change|switch)\b.{0,24}\b(?:stay|hotel|resort|hostel|guesthouse|room|accommodation|flight|train|plan)\b/i.test(flat)) {
      out.unsupported = true;
    }
    // "Change food to cheaper" is an unsupported edit, not a request for the cheapest plan.
    if (out.unsupported && out.cheapest && !/\b(?:stay|hotel|resort|hostel|guesthouse|room|accommodation|train|flight|budget|plan|trip)\b/i.test(flat)) {
      out.cheapest = false;
    }
    return out;
  }

  /* ================================================================
     DETERMINISTIC PLANNER + COST MATHS
     ================================================================ */
  function computePlan(travelId, stayId, budget) {
    const travel = MOCK.transport[travelId];
    const stay = MOCK.stays[stayId];
    if (!travel || !stay) return null;
    const tierKey = stay.tier;
    const tier = MOCK.tiers[tierKey];
    const costs = {
      travel: travel.total, stay: stay.total, food: tier.food,
      local: tier.local, activities: tier.activities, buffer: tier.buffer
    };
    const total = MOCK.costOrder.reduce((sum, key) => sum + costs[key], 0);
    const b = Number(budget) || 0;
    const diff = b - total;
    return {
      travelId, stayId, travel, stay, tierKey, tier, costs, total,
      budget: b, diff, over: diff < 0,
      itineraryKey: `${travelId}-${tierKey}`, title: tierKey === 'saver' ? MOCK.plan.titleSaver : MOCK.plan.title
    };
  }

  function lineDetail(plan, key) {
    if (key === 'travel') return plan.travel.detail;
    if (key === 'stay') return plan.stay.lineDetail
      .replace('{nightly}', '₹' + Number(plan.stay.nightly).toLocaleString('en-IN'))
      .replace('{area}', plan.stay.area);
    if (key === 'local') return plan.travelId === 'flight' ? plan.tier.lines.local.detailFlight : plan.tier.lines.local.detailTrain;
    return plan.tier.lines[key].detail;
  }

  function planRows(plan) {
    return MOCK.costOrder.map((key) => ({
      key, icon: MOCK.lineMeta[key].icon, label: MOCK.lineMeta[key].label,
      detail: lineDetail(plan, key), amount: plan.costs[key]
    }));
  }

  function listOptions(budget) {
    const options = [];
    ['flight', 'train'].forEach((travelId) => {
      MOCK.stayOrder.forEach((stayId) => options.push(computePlan(travelId, stayId, budget)));
    });
    return options;
  }

  function choosePlan({ budget, beachfront = false, cheapest = false } = {}) {
    const order = beachfront ? MOCK.plan.priority.beachfront : cheapest ? MOCK.plan.priority.cheapest : MOCK.plan.priority.default;
    for (const combo of order) {
      const [travelId, stayId] = combo.split('|');
      const plan = computePlan(travelId, stayId, budget);
      if (plan && !plan.over) return plan;
    }
    return null;
  }

  function cheapestOverall(budget = 0) { return computePlan('train', 'backpackerDorm', budget); }
  function cheapestBeachfront(budget = 0) { return computePlan('train', 'palmGrove', budget); }

  function itineraryFor(plan) {
    const days = MOCK.itineraries[plan.itineraryKey] || MOCK.itineraries['flight-comfort'];
    return days.map((day) => ({
      ...day,
      items: day.items.map((it) => ({
        ...it,
        title: it.title.replace('{checkInLine}', plan.stay.checkInLine).replace('{area}', plan.stay.area),
        detail: it.detail.replace('{checkInLine}', plan.stay.checkInLine).replace('{area}', plan.stay.area)
      }))
    }));
  }

  return {
    LIMITS, parseBudget, parseDates, parseMessage, parseEdit, isApprove, isCancel, isStartOver,
    computePlan, planRows, listOptions, choosePlan, cheapestOverall, cheapestBeachfront, itineraryFor
  };
})();
