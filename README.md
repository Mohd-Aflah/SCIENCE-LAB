<div align="center">
  <img src="public/science-lab.svg" alt="Science Lab logo" width="100" />

# Science Lab 🧪⚛️

**An open-source, interactive STEM learning platform for physics and chemistry.**

[![Live Demo](https://img.shields.io/badge/Live-lab.aflah.xyz-teal.svg)](https://lab.aflah.xyz)
[![MIT License](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.2.0-blue.svg)](package.json)
[![React](https://img.shields.io/badge/React-18-61dafb.svg)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646cff.svg)](https://vite.dev)

🌐 **[lab.aflah.xyz](https://lab.aflah.xyz)**

</div>

---

## 📖 About

**Science Lab** is a free, open-source, browser-based STEM learning platform built for students, educators, and curious minds. It provides high-quality interactive simulations, formula references, periodic table exploration, and a powerful scientific calculator — all without any installation or account required.

> Developed with ❤️ by [Mohd-Aflah](https://aflah.xyz) · [support@aflah.xyz](mailto:support@aflah.xyz)

---

## ✨ Features

### 🔬 Physics Reference
- Comprehensive formula sheets across **40+ topic areas**: mechanics, waves, optics, thermodynamics, electromagnetism, quantum physics, nuclear physics, relativity, and more.
- Physical constants with values and units.
- Worked example calculations for every topic.

### ⚗️ Chemistry Reference
- Atomic structure, chemical bonding, stoichiometry, thermochemistry, kinetics, equilibrium, electrochemistry, and organic chemistry.
- Periodic trends, element properties, and reaction types.
- Mole calculations, pH, and gas laws.

### 🎯 Physics Sandbox
- **3D physics** with React Three Fiber + Cannon.js: simple, double and cart pendulums, springs, coupled oscillators, billiards, N-body gravity, projectile launcher and inclined plane.
- **Live telemetry**: kinetic/potential/total energy, measured vs. theoretical period, energy and phase-space charts, adjustable time scale and initial conditions.
- **2D physics** powered by Matter.js — Newton's cradle, ramps, collisions — with sliders that apply live.
- **36 interactive reference simulations** with real units and scales: projectile motion, forces, energy, collisions, rotation, gravity & orbits, black holes, gas laws, Carnot cycle, blackbody radiation, electric & magnetic fields, circuits, optics, interference, quantum wavefunctions, hydrogen orbitals, Standard Model, stellar evolution, cosmology, nuclear decay, fluids, statistical mechanics, waves, relativity, band theory and spectroscopy.

### 🧪 Chemistry Sandbox
- **3D molecule builder** — type a formula or a name (e.g. `H2O`, `glucose`, `caffeine`) to build the molecule.
- **Molecule info**: VSEPR shape, bond angles, hybridization, polarity, molar mass and composition; ball-and-stick, space-filling and licorice views.
- **Element spawner** for all 118 elements.
- Electron configuration, molecular bonding, organic structures, equilibrium, thermochemistry, kinetics, and gas laws.

### 🧬 Periodic Table
- All 118 elements with atomic mass, electron configuration, block, valency and oxidation states.
- Search, colour by category or block, keyboard navigation and shareable links (e.g. `/periodic-table?z=79`).

### 🧰 Tools
- **Scientific calculator** — trig, logs, powers, scientific notation (EXP), physical constants (c, h, G, Nₐ), Ans and keyboard input.
- **Unit converter** — length, mass, time, temperature, energy, pressure and more.
- **Molar mass & moles** — any formula or name, including hydrates like `CuSO4·5H2O`; mass % composition and grams ↔ moles ↔ particles.

### 🎨 UI/UX
- **Dark / Light / System** theme with smooth transitions.
- Glassmorphism design, responsive layout, Framer Motion animations.
- Global search (`🔍`, `Ctrl+K` or `/`) to jump to any topic, lab or tool.
- **Mobile-friendly**: simplified phone layouts, slide-in topic menu, bottom-sheet controls in the 3D labs; works in portrait and landscape.
- Sharp high-DPI canvases, keyboard accessible dialogs, shareable topic links.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 8 |
| 3D Rendering | Three.js, React Three Fiber, React Three Drei |
| 3D Physics | React Three Cannon (Cannon.js) |
| 2D Physics | Matter.js |
| Animations | Framer Motion |
| Routing | React Router v7 |
| Styling | Vanilla CSS — custom properties, Flexbox/Grid, responsive |
| Linting | ESLint + React plugins |
| CI | GitHub Actions |

---

## 📂 Project Structure

```
science-lab/
├── public/
│   ├── science-lab.svg       # App logo / favicon
│   ├── robots.txt            # SEO crawler rules
│   ├── sitemap.xml           # Page list for search engines
│   ├── _headers              # Security headers (Netlify/Cloudflare Pages)
│   └── _redirects            # SPA fallback (Netlify/Cloudflare Pages)
├── src/
│   ├── components/
│   │   ├── calculator/
│   │   │   ├── ScientificCalculator.jsx
│   │   │   ├── UnitConverter.jsx
│   │   │   └── MolarMassCalculator.jsx
│   │   ├── science/
│   │   │   ├── ScienceLab.jsx          # Shared reference browser shell
│   │   │   ├── ScienceTopicViewer.jsx  # Formula/topic display
│   │   │   └── simulations/            # 40+ simulation components
│   │   ├── GlobalSearch.jsx            # Global search overlay
│   │   └── ThemeToggle.jsx             # Light/Dark/System theme toggle
│   ├── contexts/
│   │   └── ThemeContext.jsx            # Theme state & localStorage
│   ├── hooks/                          # useIsMobile, useDismissable
│   ├── data/
│   │   ├── physicsData.js              # Physics categories + constants
│   │   ├── physicsDataExtended.js      # Extended physics topics
│   │   ├── chemistryData.js            # Chemistry categories + constants
│   │   ├── elementsData.js             # All 118 elements data
│   │   └── atomicMasses.js             # IUPAC standard atomic weights
│   ├── pages/
│   │   ├── Home.jsx                    # Landing page
│   │   ├── PhysicsPlayground.jsx       # Physics reference page
│   │   ├── ChemistryLab.jsx            # Chemistry reference page
│   │   ├── PeriodicTable.jsx           # Interactive periodic table
│   │   └── Legal.jsx                   # Privacy / Terms / Copyright
│   ├── App.jsx                         # Root router + layout
│   ├── main.jsx                        # React entry point
│   └── index.css                       # Global styles + CSS variables
├── .github/workflows/ci.yml            # Lint + Build CI pipeline
├── .gitignore
├── .eslintrc.cjs
├── index.html
├── vite.config.js
├── package.json
└── LICENSE
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v20.19+ or v22.12+
- **npm** v9 or higher

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Mohd-Aflah/SCIENCE-LAB.git
cd SCIENCE-LAB

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

The app will open at `http://localhost:3000`.

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server at `localhost:3000` |
| `npm run build` | Build optimised production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across all source files |

---

## 🌐 Deployment

The project is a standard static SPA and can be deployed to any static host:

- **Netlify / Cloudflare Pages** — the `public/_redirects` file handles SPA routing fallback automatically.
- **Vercel** — add a `vercel.json` with `"rewrites": [{"source": "/(.*)", "destination": "/"}]`.
- **GitHub Pages** — set `base` in `vite.config.js` to your repo name.

### Branches

| Branch | Purpose |
|---|---|
| `Working-branch` | Day-to-day development |
| `main` | Default branch, reviewed code |
| `Prod-branch` | Production releases |

CI (lint + build) runs on every push and pull request to all three branches.

---

## 🤝 Contributing

Contributions are welcome! To get started:

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes and ensure `npm run lint` passes.
4. Open a pull request with a clear description of your changes.

For major changes, please open an issue first to discuss what you'd like to change.

---

## 📜 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

Copyright © 2026 [Mohd-Aflah](https://aflah.xyz)

---

<div align="center">
  <sub>Built with ❤️ by <a href="https://aflah.xyz">Mohd-Aflah</a> · <a href="mailto:support@aflah.xyz">support@aflah.xyz</a></sub>
</div>
