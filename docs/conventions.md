# Coding & Design Conventions

## Tech Standards
- **Framework**: Vue 3 (Composition API, `<script setup>`).
- **Language**: TypeScript (Strict mode).
- **Styling**: 
  - Root app: PrimeVue + Tailwind-lite (Aura theme).
  - Sub-apps: Vanilla CSS for high-performance visualizations (SVG/Canvas).
- **Imports**: Use absolute paths or `@/` aliases if configured.

## Visual Aesthetic: "Sci-Fi Terminal"
Many experiments follow this specific visual guide:
- **Primary Color**: Neon Cyan (`#00ffcc`).
- **Secondary Color**: Magenta or Electric Blue.
- **Background**: Deep Slates/Blacks (`#0a0a0a`).
- **Font**: Monospace (Fira Code, JetBrains Mono, or system mono).
- **Effects**: 1px borders, subtle glows (`box-shadow`), and glitch animations for headers.

## Interaction Patterns
- **Audio Context**: Always require a "Start" or "Enable Audio" interaction before starting `Tone.Transport`.
- **Responsiveness**: Ensure visualizations scale using `viewBox` (for SVG) or resize observers (for Canvas).
- **Control Layout**: Use PrimeVue `Slider`, `InputNumber`, and `Button` for consistency in the control panels.
