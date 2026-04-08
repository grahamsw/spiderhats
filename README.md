# SpiderHats 🕷️🎩

A poly-app portal and experimental hub built with **Vue 3**, **Vite**, and **TypeScript**. This project acts as a centralized dashboard to showcase various interactive experiments, from cellular automata to 4D visualizations.

## 🚀 Key Features

- **Dynamic App Loading**: Seamlessly switches between different interactive applications using asynchronous component loading.
- **Persistent State**: Site settings (like the default landing app) are stored in **Firebase Firestore** and synchronized across sessions.
- **Embedded Sub-Apps**: Integrates several independent projects as first-class components within the portal.
- **Real-time Analytics**: Integrated with Firebase Analytics to track app usage and page views.

## 🛠️ Tech Stack

- **Framework**: [Vue 3](https://vuejs.org/) (Composition API)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **UI Architecture**: [PrimeVue](https://primevue.org/) with [Aura](https://primevue.org/theming/aura) theme
- **State Management**: [Pinia](https://pinia.vuejs.org/)
- **Backend/Services**: [Firebase](https://firebase.google.com/) (Hosting, Firestore, Analytics)
- **Audio Engines**: [Tone.js](https://tonejs.github.io/) (for the Synth app)

## 🏗️ Architecture (C4 Model)

### System Context Diagram
This diagram shows the high-level interactions between the User, the SpiderHats Portal, and external Firebase services.

```mermaid
C4Context
    title System Context Diagram for SpiderHats Portal

    Person(user, "User", "A visitor exploring interactive experiments.")
    System(portal, "SpiderHats Portal", "Centralized dashboard for viewing and managing interactive apps.")
    System_Ext(firebase, "Firebase Services", "Managed backend providing Firestore (DB), Hosting, and Analytics.")

    Rel(user, portal, "Views experiments and changes settings")
    Rel(portal, firebase, "Fetches/saves configuration and logs events")
```

### Container Diagram
This diagram shows the internal containers of the SpiderHats Portal and how they interact with each other.

```mermaid
C4Container
    title Container Diagram for SpiderHats Portal

    Person(user, "User", "A visitor exploring interactive experiments.")
    
    Container_Boundary(spiderhats, "SpiderHats Portal") {
        Container(spa, "Single Page Application", "Vue 3, TypeScript", "Provides the UI and dynamically loads experimental apps.")
        Container(store, "State Management", "Pinia", "Manages local state and synchronizes with Firestore.")
    }

    System_Ext(firestore, "Cloud Firestore", "NoSQL Database", "Stores site configuration and default app settings.")
    System_Ext(analytics, "Firebase Analytics", "Analytics Service", "Tracks page views and user interactions.")
    System_Ext(hosting, "Firebase Hosting", "Static Content Delivery", "Serves the SPA assets.")

    Rel(user, spa, "Interacts with UI", "HTTPS")
    Rel(spa, store, "Uses", "In-memory")
    Rel(store, firestore, "Reads/Writes config", "Firestore SDK")
    Rel(spa, analytics, "Logs events", "Analytics SDK")
    Rel(user, hosting, "Downloads assets", "HTTPS")
```

## 📂 Project Structure

```text
├── src/
│   ├── apps/          # Individual app implementations (Conway, Hypercube, Synth, etc.)
│   ├── components/    # Reusable UI components (Navigation, Layout)
│   ├── router/        # Dynamic routing for the portal
│   ├── store/         # Pinia store for global site configuration
│   ├── views/         # Main layout views (Home, Admin)
│   └── firebase.ts    # Firebase initialization and configuration
├── lib/               # Git submodules for standalone versions of the apps
├── public/            # Static assets
└── firebase.json      # Firebase Hosting configuration
```

## 🧩 Featured Applications

1.  **Hypercube**: A 4D Tesseract visualization projected into 3D and then 2D, with full rotation controls across all planes (XY, XW, YW, etc.).
2.  **Conway's Game of Life**: A high-performance cellular automata simulation with custom mutation and speed controls.
3.  **Polyphonic Synth**: A web-based synthesizer powered by Tone.js, featuring interactive UI controls via PrimeVue.
4.  **Daylight Savings**: A solar trajectory visualizer showing the impact of DST on perceived sunrise and sunset times.
5.  **Purr**: A Tone.js synthesis of a purr-like sound. For possible use in ambient sonifications.

## ⚙️ Getting Started

### Prerequisites

- Node.js (v18+)
- A Firebase project (for full functionality)

### Installation

1.  **Clone the repository with submodules**:
    ```bash
    git clone --recursive https://github.com/grahamsw/spiderhats.git
    cd spiderhats
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

3.  **Setup Firebase**:
    - Update `src/firebase.ts` with your Firebase project configuration.
    - (Optional) Use `firebase-tools` to log in and select your project.

4.  **Run Development Server**:
    ```bash
    npm run dev
    ```

### Deployment

The project is configured for **Firebase Hosting**.

```bash
npm run build
firebase deploy
```

## 📝 Configuration

The portal's default landing page and app list are managed via Firestore in the `settings/siteConfig` document. The `AdminView` (accessible at `/admin`) allows you to modify these settings in real-time.

---

Built with ❤️ by [Graham](https://github.com/grahamsw)
