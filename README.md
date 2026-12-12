# Virtual Psychology Laboratory – Measurement of Human Reaction Time

**Institution:** University Department of Psychology, B.N. Mandal University, Madhepura, Bihar, India.

An interactive, university-level experimental psychology web application for measuring simple visual and auditory reaction times in milliseconds (`ms`), computing empirical descriptive statistics, comparing sensory modalities, and generating printable/PDF laboratory reports and CSV data exports.

---

## Project Folder Structure

```text
/
├── index.html                          # HTML entry point, metadata, and Google Fonts
├── metadata.json                       # Application metadata
├── package.json                        # Dependencies and npm scripts
├── tsconfig.json                       # TypeScript configuration
├── vite.config.ts                      # Vite build configuration
├── README.md                           # Documentation, setup, deployment, and limitations
└── src/
    ├── main.tsx                        # React entry point
    ├── index.css                       # Tailwind CSS theme tokens and @media print rules
    ├── App.tsx                         # Main application shell and 12-module router
    ├── types/
    │   └── lab.ts                      # TypeScript domain models
    ├── utils/
    │   ├── audioEngine.ts              # Web Audio API 1000 Hz stimulus tone engine
    │   ├── statistics.ts               # Mean, median, min, max, range, SD, accuracy
    │   └── storage.ts                  # localStorage persistence and CSV export helpers
    └── components/
        ├── AcademicModules.tsx         # Theory, Objectives, Instructions, About Lab
        ├── ComparisonView.tsx          # Visual vs. Auditory empirical comparison
        ├── DashboardView.tsx           # Institutional homepage and recorded summary
        ├── HistoryView.tsx             # Searchable/filterable experiment session log
        ├── LabCharts.tsx               # Interactive SVG scientific charts
        ├── LabSidebar.tsx              # Responsive 12-module sidebar navigation
        ├── ParticipantManagerView.tsx  # Participant registration, editing, selection
        ├── ReactionExperimentRunner.tsx# Visual & Auditory reaction-time apparatus
        ├── ReportView.tsx              # Printable/PDF formal report & CSV downloads
        └── StatisticsView.tsx          # Statistical summary & graphical analysis
```

---

## Running Locally

1. Ensure Node.js (v18+) and npm are installed.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the local development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000` in a modern browser (Chrome, Firefox, Edge, or Safari).
5. To verify TypeScript compilation and build production assets:
   ```bash
   npm run lint
   npm run build
   ```

---

## Publishing Online

Because the application runs entirely client-side with `localStorage` and requires no backend server or paid APIs, the built `dist/` folder can be deployed directly to any static hosting service:

1. Run `npm run build` to generate the production bundle in `dist/`.
2. Deploy `dist/` to **Vercel**, **Netlify**, **GitHub Pages**, or **Cloudflare Pages** (set build command to `npm run build` and output directory to `dist`).

---

## Demonstration Guide

1. **Enter Laboratory:** On the Dashboard, click **Enter Laboratory** (or open **Participant Management**).
2. **Register a Participant:** Enter a Participant ID (e.g., `BNMU-01`), optional anonymous label, optional age/gender, and click **Add Participant**.
3. **Visual Reaction Time:** Open **Visual Reaction Time**, select `5`, `10`, `15`, or `20` test trials, and click **START EXPERIMENT**. Complete the 2 practice trials (excluded from statistics), then respond via mouse click/tap or `SPACE` whenever the green circle appears. Premature inputs during the 1500–4000 ms waiting window are logged as **False Starts**.
4. **Auditory Reaction Time:** Open **Auditory Reaction Time**, check speaker/headphone volume, click **Initialize & Test Audio** to unlock the Web Audio API context, and run the auditory trials.
5. **Analyze & Export:** View descriptive statistics and charts in **Results & Statistics**, compare modalities in **Visual-Auditory Comparison**, search past sessions in **Experiment History**, and export CSV or save a clean PDF report via **Reports & Downloads**.

---

## Scientific Reliability & Limitations

- This software is an **educational virtual laboratory**, not a clinically validated diagnostic device.
- Software timing relies on `performance.now()`. Physical stimulus onset and response capture can differ from software timestamps due to:
  - **Display refresh rate** (e.g., 60 Hz ≈ 16.7 ms frame quantization)
  - **Browser event loop & task scheduling**
  - **Audio output buffering and DAC/Bluetooth latency**
  - **Keyboard, mouse, and touchscreen hardware polling delays**
  - **Operating system interrupt scheduling and background processes**
- Measurements must not be used to diagnose, rank, or clinically classify participants.
