# ⚒ Crucible Metronome

A 2D HTML5 Canvas rhythm-foundry game where you strike the anvil on the beat, slide molten-slag pendulum weights to synchronize moving platforms, rotate gravity, and manage foundry resources across five escalating levels.

## ✨ Features
- **Five Playable Levels** with distinct fantasy foundry environments:
  1. **Foundry Awakening** (*Ember Hearth*, 80 BPM) — Guided introduction to pendulum weight sliding and platform synchronization.
  2. **Bellows Pulse** (*Bellows Chamber*, 100/120 BPM) — Dual platform lanes, 90° gravity rotation, and tighter timing windows.
  3. **Anvil Cadence** (*Great Anvil Hall*, 120–140 BPM) — Three moving platforms, multi-pendulum mechanism, limited energy, and pressure management.
  4. **Shattered Foundry** (*Quench Vault*, 140–175 BPM) — Unstable collapsing metal bridges and rapid tempo shifts.
  5. **Crucible Overdrive** (*Heart of the Crucible*, 160–200 BPM) — Expert finale combining all mechanics with a Grand Victory sequence.
- **Dynamic Metronome & Timing**: Frame-rate-independent beat clock with `PERFECT`, `GOOD`, and `MISS` timing indicators.
- **Resource & Hazard Management**: Track Molten-Slag Heat, Available Energy, Cooling, Pressure, and Integrity while avoiding or clearing cooling slag crusts.
- **Procedural Web Audio API**: Synthesized metronome clicks, strike feedback, gravity-shift, victory, and game-over sounds with volume control.
- **Progression & Achievements**: Automatic `localStorage` saving for unlocked levels, best scores, and achievements.

## 🎮 Controls
- **Move**: `A` / `D` or `←` / `→`
- **Slide Pendulum Weight**: `W` / `S`, `↑` / `↓`, or **Click & Drag** the weight on the canvas
- **Strike on Beat**: `Space`, `J`, or **Click** on the canvas
- **Rotate Gravity (90°)**: `G` (Levels 2–5)
- **Pause / Resume**: `Esc`

## 🚀 Installation & Running
Because the game uses ES modules (`<script type="module">`), serve the folder over a local HTTP server:

```bash
# Using Node.js
npx serve .

# Or using Python
python -m http.server 8080
```

Then open `http://localhost:3000` (or `http://localhost:8080`) in your browser.
