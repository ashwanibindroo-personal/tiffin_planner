# 🍱 Tiffin Planner

**Smart 15-Day Dinner Menu Generator** — Never repeat a dish for 15 days!

A beautiful web app built for tiffin businesses to plan their dinner menus effortlessly. Get 2–3 unique meal combos every day, with zero repeats across the entire 15-day cycle.

---

## ✨ Features

- 📅 **15-day dinner calendar** with actual dates
- 🍽️ **2–3 meal options per day** — so customers always have choice
- 🔁 **Zero repeats** — shuffled pool of 20+ rice, dal & vegetable dishes
- 🔀 **New Plan button** — regenerates a fresh 15-day menu instantly
- 🖨️ **Print-ready** — clean print layout for your kitchen
- 📌 **Today highlighted** — current day gets a special glow
- 🎬 **30-second animated explainer video** included

## 🥘 Each Meal Includes

| Component | Description |
|-----------|-------------|
| 🍚 Rice   | 1 rice preparation (Jeera Rice, Pulao, Biryani, etc.) |
| 🫕 Dal    | 1 dal (Dal Tadka, Rajma, Chole, etc.) |
| 🫓 Chapati | 6 chapatis |
| 🥦 Vegetable | 1 sabzi (Aloo Gobi, Palak Paneer, etc.) |

---

## 🚀 Getting Started

Just open `index.html` in your browser — no build step required!

```bash
# Optional: serve locally
python -m http.server 8080
# Then open http://localhost:8080
```

## 🎬 Animation / Video

The file `animation.html` contains a 30-second process animation.  
`tiffin_planner.mp4` is the exported YouTube-ready video (1280×720 @ 60fps).

To re-export the video:
```bash
npm install
node capture.mjs
```

---

## 📁 Project Structure

```
tiffin-planner/
├── index.html          # Main app
├── style.css           # Dark Indian-themed styles
├── app.js              # Menu generation logic
├── animation.html      # 30-second canvas animation
├── capture.mjs         # Puppeteer + FFmpeg video exporter
└── tiffin_planner.mp4  # Exported YouTube video
```

---

*Made with ❤️ for tiffin startups — Plan Smarter, Cook Better.*
