# 🏠 FloorCraft — Smart Furniture Layout Planner

<div align="center">

✨ **AI-powered floor plan analysis** · 🚪 **Door-aware optimization** · 🖱️ **Drag & resize furniture**

A clean, modern single-page web app that helps you organize furniture within a room for maximum space efficiency.

---

</div>

## 🎯 What It Does

FloorCraft takes the guesswork out of room arrangement. Upload a floor plan image, let AI detect your furniture, place your doors, and generate an optimized layout that keeps walkways clear and doors unblocked.

---

## ⚡ Features

### 🧠 AI-Powered Image Detection
- **Multi-provider support** — Google Gemini 2.5 Flash, OpenAI GPT-4o, or OpenRouter
- Analyzes uploaded floor plan images and identifies furniture automatically
- Falls back to a local 9-pass computer vision engine when no API key is provided
- Local engine uses: grayscale → Gaussian blur → Sobel edge detection → adaptive threshold → morphological dilation → connected components → region filtering → classification

### 🚪 Door Placement System
- Place doors on any wall (top, bottom, left, right)
- Configurable position (% along wall) and width (2.5–5 ft)
- Visual swing arc indicator on canvas
- **3.5 ft clearance zones** — layout engine refuses to place furniture in door zones
- Doors are fully manual — you control where they go

### 📐 Smart Layout Optimization Engine
- One-click "Generate Efficient Layout" arranges all furniture optimally
- Prioritizes large items against walls
- Keeps center clear for walking pathways
- Prevents all overlaps between items
- Heavy penalty for furniture near door clearance zones
- Corner preference for very large items (beds, wardrobes)

### 🖱️ Interactive Canvas
- **Drag** any furniture piece to reposition (snaps to 0.5 ft grid)
- **Resize** by dragging the bottom-right handle
- **Rotate** with double-click (90° swap)
- **Delete** selected item with Delete/Backspace key
- Zoom in/out controls + auto-fit reset

### 🖼️ Floor Plan Overlay
- Upload any image as a background reference
- Toggle overlay visibility with checkbox
- Adjustable opacity slider (10%–80%)
- Renders behind furniture for easy tracing

### 📏 Precise Room Dimensions
- Separate **feet** and **inches** inputs for width and height
- Supports rooms from 5 ft to 50 ft
- Displays dimensions in `20'6"` format when inches are used

### 📦 Export Options
- **Download as PNG** — saves the canvas as an image file
- **Export Placement Data** — detailed text report with:
  - Exact coordinates for every item
  - Wall proximity measurements
  - Door clearance information
  - Copy to clipboard support

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Structure | HTML5 |
| Styling | Tailwind CSS (CDN) + custom CSS |
| Logic | Vanilla JavaScript (ES6+, modular IIFE) |
| Canvas | HTML5 Canvas 2D API |
| AI | Google Gemini / OpenAI / OpenRouter REST APIs |
| Local CV | Custom edge detection + connected component analysis |

**Zero dependencies. No build step. No backend required.**

---

## 🚀 Getting Started

```bash
# Clone the repo
git clone https://github.com/your-username/floorcraft.git

# Open in browser — that's it!
open index.html
```

Or just double-click `index.html`. Works offline (except AI detection).

---

## 📁 Project Structure

```
floorcraft/
├── index.html      → Clean HTML structure + Tailwind config
├── style.css       → Custom styles, animations, spinner
├── script.js       → All application logic (modular, commented)
└── README.md       → You are here
```

---

## 🤖 AI Detection Setup

### Option 1: Google Gemini (Free Tier)
1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Create an API key
3. Select **Google Gemini** in the app dropdown
4. Paste your key → upload a floor plan

> Free tier: 5 RPM, 250K TPM, 20 RPD on Gemini 2.5 Flash

### Option 2: OpenAI
1. Get a key from [platform.openai.com](https://platform.openai.com)
2. Select **OpenAI GPT-4o** → paste key

### Option 3: OpenRouter (Free Models Available)
1. Sign up at [openrouter.ai](https://openrouter.ai)
2. Create a key → select **OpenRouter** in the app

### Option 4: No API (Local Analysis)
- Select **Local Analysis** — works entirely offline
- Uses computer vision heuristics to detect furniture shapes
- No API key needed

---

## 🎨 Furniture Catalog

| Item | Size | Color |
|------|------|-------|
| 🛋️ Sofa | 6×3 ft | Indigo |
| 🛏️ Bed | 6×5 ft | Purple |
| 🖥️ Desk | 4×2 ft | Cyan |
| 🍽️ Dining Table | 4×3 ft | Amber |
| 🪑 Chair | 2×2 ft | Green |
| 📚 Bookshelf | 4×1 ft | Red |
| 🚪 Wardrobe | 5×2 ft | Violet |
| 📺 TV Stand | 5×1.5 ft | Slate |
| ☕ Coffee Table | 3×2 ft | Brown |
| 🛏️ Nightstand | 1.5×1.5 ft | Gray |

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Delete` / `Backspace` | Remove selected furniture |
| Double-click | Rotate selected item 90° |
| Click + Drag | Move furniture |
| Drag handle (●) | Resize furniture |

---

## 🧮 How the Layout Algorithm Works

```
1. Sort furniture by area (largest first)
2. For each item, generate candidate positions:
   - Along all 4 walls (0.5 ft step)
   - Interior grid for small items
3. Score each valid position:
   + Wall proximity bonus (large items)
   + Corner bonus (very large items)
   + Distance from center (keeps paths clear)
   - Door zone proximity penalty
   - Overlap rejection (hard constraint)
4. Place item at highest-scoring position
5. Repeat until all items placed
```

---

## 🌟 Design Philosophy

- **Minimalist** — neutral palette (whites, grays) with indigo accent
- **Responsive** — sidebar + canvas layout adapts to screen
- **Accessible** — keyboard controls, clear labels, high contrast
- **Fast** — no framework overhead, instant canvas rendering
- **Offline-first** — works without internet (local detection mode)

---

## 📄 License

MIT — use it however you want.

---

<div align="center">

Built with 💜 by a human + AI collaboration

**[⬆ Back to top](#-floorcraft--smart-furniture-layout-planner)**

</div>
