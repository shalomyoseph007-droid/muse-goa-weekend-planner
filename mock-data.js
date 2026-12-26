/* ==================================================================
   Muse · Goa Weekend Planner — curated MOCK data (MVP)
   ------------------------------------------------------------------
   Every place, price, fare and travel time below is illustrative sample
   data for this student prototype. Nothing is live and nothing comes
   from MakeMyTrip, Muse or WhatsApp. No availability or bookings exist.
   ================================================================== */

const MOCK = {
  trip: {
    origin: 'Bengaluru',
    destination: 'Goa',
    tripType: 'Solo',
    nights: 2,
    days: 3,
    budget: 25000,
    dateRange: '12–14 Feb 2027',
    dateLong: 'Fri 12 – Sun 14 Feb 2027',
    dateStart: '2027-02-12',
    dateEnd: '2027-02-14',
    interests: 'Beaches, food'
  },

  /* The only trip shape and dates loaded in this MVP's curated data. */
  limits: {
    origin: 'Bengaluru',
    destination: 'Goa',
    tripType: 'Solo',
    travellers: 1,
    nights: 2,
    days: 3,
    dateRange: '12–14 Feb 2027',
    dateLong: 'Fri 12 – Sun 14 Feb 2027',
    dateStart: '2027-02-12',
    dateEnd: '2027-02-14',
    datesNote: 'Only 12–14 Feb 2027 is loaded in the curated mock data.',
    minBudget: 5000,
    minBeachfrontBudget: 22040,
    areaNote: 'Every stay in the mock data is in Anjuna, North Goa.'
  },

  /* ---------- Return travel options (solo, both legs) ---------- */
  transport: {
    flight: {
      id: 'flight',
      name: 'IndiGo flights (mock)',
      short: 'Flight',
      total: 6400,
      outbound: 'IndiGo 6E 6513 BLR → GOX ₹3,400 (mock)',
      inbound: 'IndiGo 6E 6514 GOX → BLR ₹3,000 (mock)',
      detail: 'IndiGo 6E 6513 BLR → GOX ₹3,400 + 6E 6514 GOX → BLR ₹3,000 (mock)'
    },
    train: {
      id: 'train',
      name: 'Sleeper train (mock)',
      short: 'Sleeper train',
      total: 1040,
      outbound: 'Sleeper train Bengaluru → Thivim, 2 × ₹520 (mock)',
      inbound: 'Sleeper train Thivim → Bengaluru, 2 × ₹520 (mock)',
      detail: 'Sleeper train, Bengaluru ↔ Thivim · 2 × ₹520 (mock, ~9h 30m each way)'
    }
  },

  /* ---------- Stay options (2 nights, Anjuna) ---------- */
  stayOrder: ['palmGrove', 'seaBreeze', 'backpackerNest', 'backpackerDorm'],
  stays: {
    palmGrove: {
      id: 'palmGrove',
      name: 'Palm Grove Beach Resort',
      area: 'Anjuna',
      sub: 'Beachfront · mock 4-star resort',
      nightly: 5600,
      nights: 2,
      total: 11200,
      tier: 'comfort',
      beachfront: true,
      tag: 'Beachfront',
      checkInLine: 'Check in: Palm Grove Beach Resort, Anjuna (beachfront)',
      lineDetail: 'Palm Grove Beach Resort, Anjuna · 2 nights × {nightly} · beachfront'
    },
    seaBreeze: {
      id: 'seaBreeze',
      name: 'Sea Breeze Guesthouse',
      area: 'Anjuna',
      sub: 'Private room · mock 3-star guesthouse',
      nightly: 3400,
      nights: 2,
      total: 6800,
      tier: 'comfort',
      beachfront: false,
      tag: '',
      checkInLine: 'Check in: Sea Breeze Guesthouse, Anjuna',
      lineDetail: 'Sea Breeze Guesthouse, Anjuna · 2 nights × {nightly}'
    },
    backpackerNest: {
      id: 'backpackerNest',
      name: 'Backpacker Nest Hostel',
      area: 'Anjuna',
      sub: 'Private room · mock hostel',
      nightly: 2400,
      nights: 2,
      total: 4800,
      tier: 'comfort',
      beachfront: false,
      tag: 'Private room',
      checkInLine: 'Check in: Backpacker Nest Hostel, Anjuna (private room)',
      lineDetail: 'Backpacker Nest Hostel, Anjuna · private room, 2 nights × {nightly}'
    },
    backpackerDorm: {
      id: 'backpackerDorm',
      name: 'Backpacker Nest Hostel',
      area: 'Anjuna',
      sub: 'Dorm bed · mock hostel',
      nightly: 650,
      nights: 2,
      total: 1300,
      tier: 'saver',
      beachfront: false,
      tag: 'Dorm bed',
      checkInLine: 'Check in: Backpacker Nest Hostel, Anjuna (dorm bed)',
      lineDetail: 'Backpacker Nest Hostel, Anjuna · dorm bed, 2 nights × {nightly}'
    }
  },

  /* ---------- Non-travel, non-stay cost lines by style ----------
     Comfort style is used with private rooms / resorts; saver style is
     used with the dorm bed. Totals are always computed from these. */
  tiers: {
    comfort: {
      food: 3000,
      local: 2800,
      activities: 2000,
      buffer: 2000,
      lines: {
        food: { detail: '₹1,000/day × 3 days — cafés & local eateries' },
        local: { detailFlight: 'Scooter 2 days ₹1,000 + fuel ₹300 + airport transfers ₹1,500', detailTrain: 'Scooter 2 days ₹1,000 + fuel ₹300 + station transfers ₹1,500' },
        activities: { detail: 'Mandovi sunset cruise ₹900 + kayaking ₹700 + Fort Aguada ₹400' },
        buffer: { detail: 'Unplanned rides, tips & small extras' }
      }
    },
    saver: {
      food: 1200,
      local: 600,
      activities: 360,
      buffer: 500,
      lines: {
        food: { detail: '₹400/day × 3 days — local eateries' },
        local: { detailFlight: 'Shared bus & shuttle (mock) · airport ⇄ Anjuna + local hops', detailTrain: 'Shared bus & shuttle (mock) · station ⇄ Anjuna + local hops' },
        activities: { detail: 'Beach walks + Fort Aguada entry (₹360)' },
        buffer: { detail: 'Unplanned extras' }
      }
    }
  },

  costOrder: ['travel', 'stay', 'food', 'local', 'activities', 'buffer'],
  lineMeta: {
    travel: { icon: 'plane', label: 'Return travel' },
    stay: { icon: 'bed', label: 'Stay · 2 nights' },
    food: { icon: 'bowl', label: 'Food' },
    local: { icon: 'car', label: 'Local transport' },
    activities: { icon: 'ticket', label: 'Activities' },
    buffer: { icon: 'shield', label: 'Buffer' }
  },

  plan: {
    title: 'Beach & food weekend in North Goa',
    titleSaver: 'Low-cost Goa weekend in North Goa',
    defaultTravel: 'flight',
    defaultStay: 'seaBreeze',
    /* Explicit preference order used to compare curated combinations.
       Each entry is "travelId|stayId". */
    priority: {
      default: [
        'flight|seaBreeze', 'flight|backpackerNest', 'train|seaBreeze', 'train|backpackerNest',
        'flight|backpackerDorm', 'train|backpackerDorm'
      ],
      beachfront: ['flight|palmGrove', 'train|palmGrove'],
      cheapest: [
        'train|backpackerDorm', 'flight|backpackerDorm', 'train|backpackerNest',
        'train|seaBreeze', 'flight|backpackerNest', 'flight|seaBreeze', 'train|palmGrove', 'flight|palmGrove'
      ]
    }
  },

  /* ---------- Day-wise itineraries (curated, feasibility-checked) ----------
     Variants are chosen by travel mode and stay style. {checkInLine}
     and {area} are filled from the selected stay. */
  itineraries: {
    'flight-comfort': [
      {
        n: 1, date: 'Fri 12 Feb', theme: 'Travel + Anjuna',
        items: [
          { time: '3:25 AM', title: 'Cab to BLR Airport (T1)', detail: '45 min · arrives 4:10 AM · covered in local transport' },
          { time: '6:10 AM', title: 'IndiGo 6E 6513 (mock) · BLR → GOX', detail: 'Arrives 7:30 AM · 1h 20m · return travel' },
          { time: '8:00 AM', title: 'Shared cab to Anjuna', detail: '~1h · drop bags at the stay first' },
          { time: '9:15 AM', title: 'Breakfast at a beach café', detail: 'Food' },
          { time: '1:00 PM', title: '{checkInLine}', detail: '{area} · 2 nights · stay' },
          { time: '1:30 PM', title: 'Goan thali lunch', detail: 'Food' },
          { time: '3:30 PM', title: 'Anjuna & Vagator beaches + Chapora Fort sunset', detail: 'Free · no entry fee in mock data' },
          { time: '7:30 PM', title: 'Dinner at a beach shack', detail: 'Food' }
        ]
      },
      {
        n: 2, date: 'Sat 13 Feb', theme: 'Kayaking + sunset cruise',
        items: [
          { time: '8:30 AM', title: 'Breakfast near your stay', detail: 'Food' },
          { time: '9:30 AM', title: 'Kayaking at Chapora backwaters', detail: '2 hrs · mock operator · ₹700 in activities' },
          { time: '12:30 PM', title: 'Lunch at an Anjuna eatery', detail: 'Food' },
          { time: '2:00 PM', title: 'Rest / buffer time at your stay', detail: 'Free' },
          { time: '4:30 PM', title: 'Mandovi River sunset cruise (mock operator)', detail: 'Ride to Panaji 40 min · 1h 15m on board · ₹900 in activities' },
          { time: '8:00 PM', title: 'Dinner in Panaji', detail: 'Food · scooter fuel covered in local transport' },
          { time: '9:30 PM', title: 'Ride back to Anjuna', detail: '~40 min' }
        ]
      },
      {
        n: 3, date: 'Sun 14 Feb', theme: 'Fort + fly home',
        items: [
          { time: '8:30 AM', title: 'Breakfast', detail: 'Food' },
          { time: '9:30 AM', title: 'Check out · leave bags at reception', detail: 'Stay' },
          { time: '10:00 AM', title: 'Fort Aguada + Candolim beach', detail: 'Entry & parking ₹400 in activities' },
          { time: '1:00 PM', title: 'Lunch at Candolim', detail: 'Food' },
          { time: '3:00 PM', title: 'Free beach time & café stop', detail: 'Food' },
          { time: '6:00 PM', title: 'Shared cab to GOX (Mopa)', detail: '~1h 15m · covered in local transport' },
          { time: '9:30 PM', title: 'IndiGo 6E 6514 (mock) · GOX → BLR', detail: 'Arrives 10:50 PM · 1h 20m · return travel' },
          { time: '11:20 PM', title: 'Cab home from BLR Airport', detail: '~40 min · covered in local transport' }
        ]
      }
    ],

    'train-comfort': [
      {
        n: 1, date: 'Fri 12 Feb', theme: 'Train + Anjuna',
        items: [
          { time: '5:30 AM', title: 'Sleeper train (mock) · Bengaluru → Thivim', detail: '9h 30m · arrives 3:00 PM · return travel' },
          { time: '3:15 PM', title: 'Shared cab to Anjuna', detail: '~1h 15m from Thivim station · covered in local transport' },
          { time: '4:45 PM', title: '{checkInLine}', detail: '{area} · 2 nights · stay' },
          { time: '5:30 PM', title: 'Anjuna beach walk', detail: 'Free' },
          { time: '7:30 PM', title: 'Dinner at a beach shack', detail: 'Food' }
        ]
      },
      {
        n: 2, date: 'Sat 13 Feb', theme: 'Kayaking + sunset cruise',
        items: [
          { time: '8:00 AM', title: 'Breakfast near your stay', detail: 'Food' },
          { time: '9:30 AM', title: 'Kayaking at Chapora backwaters', detail: '2 hrs · mock operator · ₹700 in activities' },
          { time: '12:00 PM', title: 'Lunch at an Anjuna eatery', detail: 'Food' },
          { time: '1:30 PM', title: 'Fort Aguada', detail: '~45 min ride each way from Anjuna · entry & parking ₹400 in activities' },
          { time: '4:30 PM', title: 'Mandovi River sunset cruise (mock operator)', detail: 'Ride to Panaji 40 min · 1h 15m on board · ₹900 in activities' },
          { time: '8:00 PM', title: 'Dinner in Panaji', detail: 'Food · scooter fuel covered in local transport' },
          { time: '9:30 PM', title: 'Ride back to Anjuna', detail: '~40 min' }
        ]
      },
      {
        n: 3, date: 'Sun 14 Feb', theme: 'Train home',
        items: [
          { time: '8:30 AM', title: 'Breakfast and pick up food for the train', detail: 'Food' },
          { time: '9:30 AM', title: 'Check out · shared cab to Thivim station', detail: '~1h 15m from Anjuna · covered in local transport' },
          { time: '11:30 AM', title: 'Sleeper train (mock) · Thivim → Bengaluru', detail: '9h 30m · arrives 9:00 PM · return travel' }
        ]
      }
    ],

    'flight-saver': [
      {
        n: 1, date: 'Fri 12 Feb', theme: 'Travel + Anjuna on a budget',
        items: [
          { time: '3:00 AM', title: 'Shared airport bus to BLR (T1)', detail: '~1h 10m · arrives 4:10 AM · covered in local transport' },
          { time: '6:10 AM', title: 'IndiGo 6E 6513 (mock) · BLR → GOX', detail: 'Arrives 7:30 AM · 1h 20m · return travel' },
          { time: '8:00 AM', title: 'Shared shuttle to Anjuna', detail: '~1h 15m · covered in local transport' },
          { time: '9:30 AM', title: 'Breakfast at a local eatery', detail: 'Food' },
          { time: '1:00 PM', title: '{checkInLine}', detail: '{area} · 2 nights · stay' },
          { time: '1:30 PM', title: 'Lunch at a local eatery', detail: 'Food' },
          { time: '3:30 PM', title: 'Anjuna & Vagator beaches + Chapora Fort sunset', detail: 'Free · no entry fee in mock data' },
          { time: '7:30 PM', title: 'Dinner at a local eatery', detail: 'Food' }
        ]
      },
      {
        n: 2, date: 'Sat 13 Feb', theme: 'Fort Aguada + beach day',
        items: [
          { time: '8:30 AM', title: 'Breakfast at a local eatery', detail: 'Food' },
          { time: '9:30 AM', title: 'Shared bus to Fort Aguada', detail: '~50 min · covered in local transport' },
          { time: '10:30 AM', title: 'Fort Aguada + Candolim beach', detail: 'Entry ₹360 in activities' },
          { time: '1:00 PM', title: 'Lunch at a local eatery in Candolim', detail: 'Food' },
          { time: '2:30 PM', title: 'Shared bus back to Anjuna', detail: '~50 min · covered in local transport' },
          { time: '4:00 PM', title: 'Beach time at Anjuna', detail: 'Free' },
          { time: '7:30 PM', title: 'Dinner at a local eatery', detail: 'Food' }
        ]
      },
      {
        n: 3, date: 'Sun 14 Feb', theme: 'Beach morning + fly home',
        items: [
          { time: '8:30 AM', title: 'Breakfast', detail: 'Food' },
          { time: '9:30 AM', title: 'Check out · leave bags at reception', detail: 'Stay' },
          { time: '10:00 AM', title: 'Vagator beach walk', detail: 'Free' },
          { time: '1:00 PM', title: 'Lunch at a local eatery', detail: 'Food' },
          { time: '3:00 PM', title: 'Free beach time & café stop', detail: 'Food' },
          { time: '6:00 PM', title: 'Collect bags · shared shuttle to GOX (Mopa)', detail: '~1h 15m · covered in local transport' },
          { time: '9:30 PM', title: 'IndiGo 6E 6514 (mock) · GOX → BLR', detail: 'Arrives 10:50 PM · 1h 20m · return travel' },
          { time: '11:20 PM', title: 'Shared shuttle home from BLR (mock)', detail: '~40 min · covered in local transport' }
        ]
      }
    ],

    'train-saver': [
      {
        n: 1, date: 'Fri 12 Feb', theme: 'Train + Anjuna on a budget',
        items: [
          { time: '5:30 AM', title: 'Sleeper train (mock) · Bengaluru → Thivim', detail: '9h 30m · arrives 3:00 PM · return travel' },
          { time: '3:15 PM', title: 'Shared bus to Anjuna', detail: '~1h 15m from Thivim · covered in local transport' },
          { time: '4:45 PM', title: '{checkInLine}', detail: '{area} · 2 nights · stay' },
          { time: '5:30 PM', title: 'Beach walk at Anjuna', detail: 'Free' },
          { time: '7:30 PM', title: 'Dinner at a local eatery', detail: 'Food' }
        ]
      },
      {
        n: 2, date: 'Sat 13 Feb', theme: 'Fort Aguada + beach day',
        items: [
          { time: '8:30 AM', title: 'Breakfast at a local eatery', detail: 'Food' },
          { time: '9:30 AM', title: 'Shared bus to Fort Aguada', detail: '~50 min · covered in local transport' },
          { time: '10:30 AM', title: 'Fort Aguada + Candolim beach', detail: 'Entry ₹360 in activities' },
          { time: '1:00 PM', title: 'Lunch at a local eatery in Candolim', detail: 'Food' },
          { time: '2:30 PM', title: 'Shared bus back to Anjuna', detail: '~50 min · covered in local transport' },
          { time: '4:00 PM', title: 'Beach time at Anjuna', detail: 'Free' },
          { time: '7:30 PM', title: 'Dinner at a local eatery', detail: 'Food' }
        ]
      },
      {
        n: 3, date: 'Sun 14 Feb', theme: 'Train home',
        items: [
          { time: '8:30 AM', title: 'Breakfast and pick up food for the train', detail: 'Food' },
          { time: '9:30 AM', title: 'Check out · shared bus to Thivim station', detail: '~1h 15m · arrives 10:45 AM · covered in local transport' },
          { time: '11:30 AM', title: 'Sleeper train (mock) · Thivim → Bengaluru', detail: '9h 30m · arrives 9:00 PM · return travel' }
        ]
      }
    ]
  },

  /* Reference breakdown used in the no-fit explanation and README.
     Sum check: 1,040 + 1,300 + 1,200 + 600 + 360 + 500 = 5,000. */
  cheapest: {
    title: 'Lowest-cost mock plan',
    total: 5000,
    travelId: 'train',
    stayId: 'backpackerDorm',
    lines: [
      { icon: 'plane', label: 'Return travel', detail: 'Sleeper train, Bengaluru ↔ Thivim · 2 × ₹520 (mock, ~9h 30m each way)', amount: 1040 },
      { icon: 'bed', label: 'Stay · 2 nights', detail: 'Backpacker Nest Hostel, Anjuna · dorm bed, 2 nights × ₹650', amount: 1300 },
      { icon: 'bowl', label: 'Food', detail: '₹400/day × 3 days — local eateries', amount: 1200 },
      { icon: 'car', label: 'Local transport', detail: 'Shared bus & shuttle (mock)', amount: 600 },
      { icon: 'ticket', label: 'Activities', detail: 'Beach walks + Fort Aguada entry', amount: 360 },
      { icon: 'shield', label: 'Buffer', detail: 'Unplanned extras', amount: 500 }
    ]
  }
};
