# Gemini AI Context: SpiderHats Portal

## Project Overview
SpiderHats is a poly-app portal and experimental hub built with **Vue 3**, **Vite**, and **TypeScript**. It acts as a centralized dashboard to showcase various interactive experiments, from cellular automata to 4D visualizations.

## Architectural & Stylistic Decisions
- **Stack:** Vue 3 via Vite, built with `<script setup>` syntax.
- **State Management:** Pinia for global site configuration, synchronized with Firebase Firestore.
- **UI Library:** PrimeVue with the Aura theme. Prefer PrimeVue components over custom CSS for standard UI elements.
- **Dynamic Loading:** Apps in `src/apps/` are loaded as dynamic components within the portal.
- **Visual Aesthetic:** While PrimeVue provides the structure, individual apps often follow a "sci-fi terminal" or "neon/dark" aesthetic (especially those in `lib/`).
- **Backend:** Firebase (Firestore, Hosting, Analytics).

## Core Mandates
- **Surgical Updates:** When modifying sub-apps in `src/apps/`, maintain consistency with their standalone versions in `lib/`.
- **Type Safety:** Adhere strictly to TypeScript patterns. Use `vue-tsc` for validation.
- **Audio Safety:** For apps using Tone.js, ensure user interaction (click/toggle) precedes audio context initialization.
- **Efficiency:** Use the documentation in `docs/` to maintain session context.

## Operating Context
- **OS:** win32
- **Shell Commands:** Use PowerShell syntax. Use semicolons (`;`) for chaining commands.
