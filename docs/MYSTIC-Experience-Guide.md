# MYSTIC Experience Guide

## 1. Executive Summary
MYSTIC is a full-screen, browser-based augmented reality (AR) experience that transforms hand gestures into cinematic “sorcery” effects. Built with vanilla web technologies (HTML, CSS, JavaScript) on top of MediaPipe Hands, it delivers multi-sensory feedback—visual trails, particle systems, lightning arcs, Doctor Strange–style shields, and fully synthesized audio. The project is designed to be instantly accessible: no installs, no build step, no hardware beyond a webcam. Launch the experience, raise your hands, and cast spells.

## 2. Core Purpose
MYSTIC doubles as both an immersive tech demo and a playful self-regulation tool. The project aims to:
- Showcase modern browser capabilities for real-time hand tracking and effects compositing.
- Provide a light-weight, gamified mindfulness activity for users who experience stress, anxiety, or focus drift.
- Offer facilitators—counselors, youth workers, creative technologists—a reusable canvas for workshops or relaxation sessions.

## 3. Target Users & Wellness Applications
| Persona | How MYSTIC Helps |
| --- | --- |
| **Individuals managing stress/anxiety** | Hand-based “spell casting” encourages rhythmic breathing and focused movement, a known strategy in grounding exercises. Visual and audio feedback delivers instant positive reinforcement. |
| **Mindfulness & wellness facilitators** | Provides an engaging warm-up activity that is hands-on, visually rich, and accessible to groups without specialized devices. |
| **Occupational therapists / neurodivergent learners** | Finger-tracking promotes hand-eye coordination and fine motor practice, while the themed feedback keeps participants motivated. |
| **Creative coders & students** | Serves as a reference project for WebXR/AR-style interactions using standard web APIs. |

> ⚠️ **Note:** MYSTIC is a complementary tool, not a medical device. Individuals with clinical anxiety or trauma triggers should use it alongside, not instead of, professional care.

## 4. Experience Flow
1. **Initiation:** Users press *INITIATE SORCERY*, grant webcam access, and watch the portal animation seal.
2. **Calibration:** A telemetry HUD displays FPS, detected hands, and per-hand gestures.
3. **Exploration:** Users experiment with gestures—pinch, open palm, fist, peace sign—and receive unique visual and audio responses.
4. **Customization:** Theme palette and matrix-rain toggle allow quick aesthetic changes.
5. **Sustained Play:** The combination of motion blur, particle decay, and ambient audio encourages continued rhythmic movement.

## 5. Technology Stack
- **MediaPipe Hands (WASM via CDN)** for landmark detection (max 2 hands).
- **Canvas 2D** with dual layers: background (matrix rain) and foreground (effects) using `mix-blend-mode: screen`.
- **Web Audio API** for procedural sounds (zaps, sparkle chimes, ambient hum).
- **Modern CSS** (custom properties, glassmorphism, gradients) and responsive layout tuned for desktop & mobile.
- **Zero build tools:** Works from static hosting or a simple `python -m http.server`.

## 6. Implementation Highlights
| Feature | Implementation Notes |
| --- | --- |
| **Finger trails** | Per-finger polylines with dual-pass glow strokes for efficiency. |
| **Pinch shockwaves** | Gestural edge detection triggers expanding rings + particle burst + sawtooth zap. |
| **Doctor Strange shield** | Layered arcs, runes, and rotating glyphs rendered per frame around palm center. |
| **Dual-hand lightning** | Procedurally generated segmented polyline with branch forks and crackle SFX. |
| **Particles** | Pool-based system with configurable decay, gravity, and glow per effect. |
| **Matrix rain toggle** | UI button toggles persisted via `localStorage`, enabling distraction-free mode. |

## 7. Wellness Benefits Explained
- **Focused Attention:** Visual spellcasting reels attention into the present moment, similar to “fidget” or flow-state devices.
- **Movement-Based Grounding:** Gestures encourage bilateral coordination, which can reduce sympathetic nervous system arousal.
- **Empowerment & Imagination:** The magical framing taps into narrative play, useful for stress relief and mood elevation.
- **Group Engagement:** Ideal as an icebreaker; participants take turns creating effects, building social connection.

## 8. Usage Scenarios
- **Break room calm-down corner:** Loop ambient audio, let employees unwind by “casting shields.”
- **Therapy adjunct:** Therapists can use MYSTIC during sessions to guide breathing (“open palm, hold shield for 4 counts”).
- **STEM/STEAM workshops:** Demonstrate computer vision concepts and let learners tweak colors or gestures.
- **Esports stream overlay:** Streamers can overlay the canvas for interactive, gesture-driven visuals.

## 9. Running the Experience
```bash
# Local development (desktop)
python -m http.server 5500 --bind 127.0.0.1
# Optional: expose via HTTPS for phone testing
ngrok http 5500
```
Then open `http://localhost:5500` (desktop) or the HTTPS ngrok URL (mobile). Camera permission is required for hand tracking.

## 10. Responsible Use Checklist
- ✅ Gain consent before filming or projecting others.
- ✅ Offer a quick opt-out for motion-sensitive users (toggle matrix rain, mute audio).
- ✅ Avoid overwhelming participants—start with calmer gestures (open palm shield) before intense ones (dual lightning).
- ✅ Provide supportive context if used with anxious individuals; pair with breathing guidance.

## 11. Future Enhancements
- Guided breathing mode with on-screen prompts.
- Multi-user networked spellcasting (WebRTC shared state).
- Exportable session timelines for therapists (non-identifiable metrics).
- Adaptive color schemes based on heart-rate or external sensors.

## 12. Credits
- **Concept & Engineering:** Abhiram KS (github.com/Abhiramks20)
- **Design & Implementation Partner:** Cascade (AI pair programmer)
- **Inspired by:** MediaPipe community, Doctor Strange visuals, Matrix rain aesthetic.

Enjoy conjuring miracles—and use the experience to create moments of calm, curiosity, and connection.
