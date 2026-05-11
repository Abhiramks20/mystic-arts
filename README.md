# MYSTIC // AR Hand-Tracking Sorcery

A futuristic, full-screen AR hand-tracking experience built with **HTML, CSS, and JavaScript** powered by **MediaPipe Hands**. Channel your inner Doctor Strange — summon glowing finger trails, pinch-driven shockwaves, rotating runic shields, and dual-hand lightning, all in real time from your webcam.

---

## ✨ Features

- **Real-time hand detection** — MediaPipe Hands tracks up to 2 hands at high FPS
- **Neon glowing finger trails** — every fingertip leaves a multi-pass glow trail
- **Pinch shockwaves** — pinch thumb + index to fire an expanding ring + particle burst (with zap SFX)
- **Doctor Strange shields** — open palm summons a rotating runic shield with mystical hum
- **Dual-hand lightning** — two hands present? They get connected by jagged eldritch lightning
- **Particle explosions** — bursts on pinch, sparkles on peace sign, swirls on fist
- **Matrix rain background** — theme-tinted falling characters with `screen` blend
- **Motion blur** — additive trails for cinematic feel
- **Glassmorphism HUD** — FPS, hand count, and per-hand gesture readout
- **6 switchable themes** — Sorcerer (orange-magenta), Cyberpunk, Prism (animated rainbow), Galaxy, Lava, Ocean
- **Procedural audio** — Web Audio synthesized zaps, hums, sparkles, and crackles (no audio files needed)
- **Cinematic UI** — vignette, scanlines, film grain, animated portal start screen
- **Mobile responsive** — collapses HUDs and reduces model complexity on small screens

---

## 🚀 Run It

Modern browsers require a secure context (HTTPS or `localhost`) for `getUserMedia`. Just opening `index.html` directly via `file://` won't work for the camera. Use any local static server:

### Option A — Python (built-in on most systems)
```bash
python -m http.server 5500
```
Then open <http://localhost:5500>.

### Option B — Node (npx, no install)
```bash
npx serve .
```

### Option C — VS Code Live Server extension
Right-click `index.html` → **Open with Live Server**.

When the page loads:
1. Click **INITIATE SORCERY**.
2. Allow webcam access.
3. Wave your hands and start casting.

---

## 🎮 Gestures

| Gesture | Effect |
|---|---|
| **Pinch** (thumb + index touch) | Shockwave + particle burst + zap sound |
| **Open palm** (all fingers extended) | Rotating Doctor Strange runic shield + ambient hum |
| **Two hands visible** | Lightning bolt arcs between palms |
| **Fist** | Inward charging particle swirl |
| **Peace sign** | Sparkle burst + chime |
| **Any hand visible** | Glowing fingertip trails on all 5 fingers |

---

## 🎨 Themes

Click any theme in the top-right palette switcher:

- **SORCERER** — Doctor Strange orange + magenta (default)
- **CYBER** — neon cyan + magenta cyberpunk
- **PRISM** — animated rainbow that hue-shifts every frame
- **GALAXY** — violet + cyan cosmic
- **LAVA** — fiery red + orange + yellow
- **OCEAN** — teal + aqua + deep blue

---

## 📁 Files

```
mystic/
├── index.html    # Layout: video, canvases, HUD, overlays
├── styles.css    # Themes, glassmorphism, animations, responsive
├── script.js     # MediaPipe + effects + audio + UI logic
└── README.md     # This file
```

No build step. No npm install. Pure static.

---

## 🛠️ Tech

- **MediaPipe Hands** (CDN) — hand landmark detection in the browser
- **Canvas 2D** — two layered canvases (background matrix + foreground effects), both with `mix-blend-mode: screen` for additive magical glow over the video
- **Web Audio API** — fully synthesized SFX (oscillators + filtered noise)
- **CSS custom properties** — instant theme switching via `[data-theme]`
- **`backdrop-filter`** — glassmorphism HUD panels

---

## 🧪 Tips

- Sit ~50–80cm from the camera, well-lit, plain background works best.
- Two-handed lightning needs both hands visible at once.
- For maximum frame rate, keep window size moderate and close other tabs.
- Mobile works but with reduced model complexity for performance.

---

## ⚠️ Notes

- HTTPS or `localhost` is required for camera access (browser security).
- The MediaPipe WASM/model files are loaded from `cdn.jsdelivr.net` on first run; an internet connection is required.
- Audio starts on the first user click (browser autoplay policy).
