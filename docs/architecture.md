# Architecture

## System Overview
SpiderHats is a monolithic frontend portal that manages multiple "micro-apps" contained within its own source tree and mirrored in external submodules.

## Component Hierarchy
- **`App.vue`**: Root container, handles top-level layout and navigation.
- **`Nav.vue`**: Navigation component that triggers route changes.
- **`HomeView.vue`**: Primary view that dynamically renders the active experiment from `src/apps/`.
- **`AdminView.vue`**: Interface for modifying Firestore settings.

## Data Flow
1. **Initialization**: `main.ts` initializes Vue, Pinia, and the Router.
2. **State Sync**: The Pinia store (`site.ts`) connects to Firebase Firestore to fetch the `siteConfig`.
3. **App Selection**: The router or store determines which app in `src/apps/` to mount.
4. **Dynamic Import**: Components are loaded asynchronously to optimize initial bundle size.

## External Dependencies
- **Firebase**: Used for Auth (eventually), Firestore (config), and Hosting.
- **Tone.js**: The primary engine for all sound-based experiments.
- **PrimeVue**: Provides the UI framework (buttons, sliders, cards, etc.).
