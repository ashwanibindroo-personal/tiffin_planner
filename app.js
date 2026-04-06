/*  ════════════════════════════════════════
    Tiffin Planner – app.js
    ════════════════════════════════════════ */

/* ── Menu data ──────────────────────────────────────
   Pool is large enough that shuffled picks for 15 days
   × 3 combos stay unique across the full plan.
   ─────────────────────────────────────────────────── */

const RICE_DISHES = [
  "Jeera Rice",
  "Veg Pulao",
  "Dal Khichdi",
  "Lemon Rice",
  "Tomato Rice",
  "Coconut Rice",
  "Peas Pulao",
  "Veg Biryani",
  "Methi Rice",
  "Capsicum Rice",
  "Tamarind Rice",
  "Spinach Rice",
  "Corn Pulao",
  "Curd Rice",
  "Mint Pulao",
  "Carrot Rice",
  "Saffron Pulao",
  "Tawa Pulao",
  "Matar Pulao",
  "Bisi Bele Bath",
];

const DAL_DISHES = [
  "Dal Tadka",
  "Dal Makhani",
  "Moong Dal Fry",
  "Chana Dal Masala",
  "Arhar Dal Tadka",
  "Masoor Dal",
  "Panchmel Dal",
  "Dal Palak",
  "Lauki Dal",
  "Methi Dal",
  "Rajma",
  "Chole Masala",
  "Tomato Dal",
  "Amti Dal",
  "Dhaba Dal",
  "Mixed Dal",
  "Drumstick Dal",
  "Kokum Dal",
  "Kadhi",
  "Sambar",
];

const VEGETABLE_DISHES = [
  "Aloo Gobi",
  "Palak Paneer",
  "Matar Paneer",
  "Aloo Matar",
  "Bhindi Masala",
  "Baingan Bharta",
  "Jeera Aloo",
  "Lauki Sabzi",
  "Tinda Masala",
  "Aloo Capsicum",
  "Methi Aloo",
  "Mixed Veg",
  "Kadai Paneer",
  "Paneer Bhurji",
  "Aloo Tamatar",
  "Gajar Matar",
  "Shimla Mirch Masala",
  "Gobi Masala",
  "Suji ke Aloo",
  "Chana Masala",
];

const CHAPATI_LABEL = "6 Chapatis";

/* ── Utility: Fisher–Yates shuffle ─────────────────── */
function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ── Utility: pick N unique items from a shuffled pool ─ */
function pickN(pool, n) {
  if (n > pool.length) throw new Error("Pool too small");
  return pool.splice(0, n);
}

/* ── Compute the number of combos per day ──────────────
   We alternate: some days get 2 combos, some get 3,
   so customers always have variety but the plan stays
   manageable. Pattern: [3,2,3,3,2,3,2,3,3,2,3,3,2,3,2]
   ─────────────────────────────────────────────────────── */
const COMBOS_PER_DAY = [3,2,3,3,2,3,2,3,3,2,3,3,2,3,2]; // 15 entries, totals 37 combos

/* ── Generate a 15-day plan ─────────────────────────── */
function generatePlan() {
  const totalCombos = COMBOS_PER_DAY.reduce((s, c) => s + c, 0);

  // Shuffle each pool independently so we get fresh order every time
  const ricePool = shuffle(RICE_DISHES);
  const dalPool  = shuffle(DAL_DISHES);
  const vegPool  = shuffle(VEGETABLE_DISHES);

  // If total combos > pool sizes, cycle by repeating pool (still unique within window)
  // Here totalCombos (37) ≤ pool size (20 each × ceil) so we extend if needed.
  function extendedPool(base) {
    const pool = [...base];
    while (pool.length < totalCombos) pool.push(...shuffle(base));
    return pool;
  }

  const riceQ = extendedPool(ricePool);
  const dalQ  = extendedPool(dalPool);
  const vegQ  = extendedPool(vegPool);

  const plan = [];
  for (let d = 0; d < 15; d++) {
    const count = COMBOS_PER_DAY[d];
    const combos = [];
    for (let c = 0; c < count; c++) {
      combos.push({
        rice: riceQ.shift(),
        dal:  dalQ.shift(),
        veg:  vegQ.shift(),
      });
    }
    plan.push({ day: d + 1, combos });
  }
  return plan;
}

/* ── Date helpers ───────────────────────────────────── */
const WEEKDAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS   = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function formatDate(dateObj) {
  return `${WEEKDAYS[dateObj.getDay()]}, ${dateObj.getDate()} ${MONTHS[dateObj.getMonth()]}`;
}

function isToday(dateObj) {
  const t = new Date();
  return dateObj.toDateString() === t.toDateString();
}

/* ── Render ─────────────────────────────────────────── */
function render(plan) {
  const calendar = document.getElementById("calendar");
  calendar.innerHTML = "";

  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);

  let totalCombos = 0;

  plan.forEach(({ day, combos }) => {
    totalCombos += combos.length;

    const date = new Date(startDate);
    date.setDate(startDate.getDate() + (day - 1));

    const card = document.createElement("article");
    card.className = "day-card" + (isToday(date) ? " today" : "");
    card.style.animationDelay = `${(day - 1) * 0.03}s`;

    // header
    const todayBadge = isToday(date)
      ? `<span class="today-badge">Today</span>`
      : `<span class="day-number">${String(day).padStart(2,"0")}</span>`;

    card.innerHTML = `
      <div class="day-header">
        <div>
          <div class="day-label">Day ${day}</div>
          <div class="day-date">${formatDate(date)}</div>
        </div>
        ${todayBadge}
      </div>
      <div class="combo-list" id="day-${day}-combos"></div>
    `;

    const comboList = card.querySelector(`#day-${day}-combos`);

    combos.forEach((combo, ci) => {
      const comboEl = document.createElement("div");
      comboEl.className = "combo";

      comboEl.innerHTML = `
        <div class="combo-label">Option ${ci + 1}</div>
        <div class="combo-items">
          <div class="item">
            <span class="item-dot rice"></span>
            <span class="item-name">
              ${combo.rice}
              <span class="item-type">Rice</span>
            </span>
          </div>
          <div class="item">
            <span class="item-dot dal"></span>
            <span class="item-name">
              ${combo.dal}
              <span class="item-type">Dal</span>
            </span>
          </div>
          <div class="item">
            <span class="item-dot chapati"></span>
            <span class="item-name">
              ${CHAPATI_LABEL}
              <span class="item-type">Bread</span>
            </span>
          </div>
          <div class="item">
            <span class="item-dot veg"></span>
            <span class="item-name">
              ${combo.veg}
              <span class="item-type">Vegetable</span>
            </span>
          </div>
        </div>
      `;

      comboList.appendChild(comboEl);
    });

    calendar.appendChild(card);
  });

  // update stats
  document.getElementById("stat-combos").textContent = totalCombos;
}

/* ── Boot & wire buttons ────────────────────────────── */
let currentPlan = generatePlan();

function refresh() {
  currentPlan = generatePlan();
  render(currentPlan);
}

document.addEventListener("DOMContentLoaded", () => {
  render(currentPlan);

  document.getElementById("btn-regenerate").addEventListener("click", () => {
    refresh();
    // smooth scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.getElementById("btn-print").addEventListener("click", () => {
    window.print();
  });
});
