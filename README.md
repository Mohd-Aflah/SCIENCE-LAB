<div align="center">
  <img src="public/science-lab.svg" alt="Science Lab logo" width="100" />

# Science Lab 🧪⚛️

**An open-source, interactive STEM learning platform for physics and chemistry.**

[![Live Demo](https://img.shields.io/badge/Live-lab.aflah.xyz-teal.svg)](https://lab.aflah.xyz)
[![MIT License](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](package.json)
[![React](https://img.shields.io/badge/React-18-61dafb.svg)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-4-646cff.svg)](https://vitejs.dev)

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
- **True 2D physics engine** powered by Matter.js — gravity, rigid body collisions, friction, and energy.
- **3D simulations** using React Three Fiber + Cannon.js:
  - Pendulum · Projectile · Collisions · Forces · Rotation
  - Gravity orbits · Fluid dynamics · Magnetic fields · Electric fields
  - Waves · Interference · Optics · Carnot cycle · Statistical mechanics
  - Blackhole simulation · Star formation · Universe expansion
  - Standard Model · Nuclear reactions · Radiation · Relativity
  - Band theory · Quantum mechanics

### 🧪 Chemistry Sandbox
- **Procedural 3D molecule generator** — type any formula (e.g. `H2O`, `C6H12O6`) to generate a molecule.
- **Periodic table spawner** — spawn and inspect all 118 elements.
- Electron configuration, molecular bonding, organic structures, equilibrium, thermochemistry, kinetics, and gas laws.

### 🔢 Scientific Calculator
- Full scientific calculator with trigonometric, logarithmic, and statistical functions.
- Accessible from any page via the modal launcher.

### 🎨 UI/UX
- **Dark / Light / System** theme with smooth transitions.
- Glassmorphism design, responsive layout, Framer Motion animations.
- Global search (`🔍`) to jump to any lab or tool instantly.
- Mobile-friendly with landscape orientation hint.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 4 |
| 3D Rendering | Three.js, React Three Fiber, React Three Drei |
| 3D Physics | React Three Cannon (Cannon.js) |
| 2D Physics | Matter.js |
| Animations | Framer Motion |
| Routing | React Router DOM v6 |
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
│   └── _redirects            # SPA fallback (Netlify/Cloudflare Pages)
├── src/
│   ├── components/
│   │   ├── calculator/
│   │   │   └── ScientificCalculator.jsx
│   │   ├── science/
│   │   │   ├── ScienceLab.jsx          # Shared reference browser shell
│   │   │   ├── ScienceTopicViewer.jsx  # Formula/topic display
│   │   │   └── simulations/            # 40+ simulation components
│   │   ├── GlobalSearch.jsx            # Global search overlay
│   │   └── ThemeToggle.jsx             # Light/Dark/System theme toggle
│   ├── contexts/
│   │   └── ThemeContext.jsx            # Theme state & localStorage
│   ├── data/
│   │   ├── physicsData.js              # Physics categories + constants
│   │   ├── physicsDataExtended.js      # Extended physics topics
│   │   ├── chemistryData.js            # Chemistry categories + constants
│   │   └── elementsData.js             # All 118 elements data
│   ├── pages/
│   │   ├── Home.jsx                    # Landing page
│   │   ├── PhysicsPlayground.jsx       # Physics reference page
│   │   ├── ChemistryLab.jsx            # Chemistry reference page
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

- **Node.js** v18 or higher
- **npm** v9 or higher

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Mohd-Aflah/science-lab.git
cd science-lab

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
