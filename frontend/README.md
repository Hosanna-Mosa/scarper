# LeadHarvest — Telecom CRM & Scraper

Production-ready React + Vite + Tailwind CSS port of the Google Stitch single-file HTML prototype.

## Stack
- Vite 5
- React 18
- React Router DOM v6 (BrowserRouter)
- Tailwind CSS v3 with full custom theme

## Setup
```bash
npm install
npm run dev
```

Build: `npm run build`  ·  Preview: `npm run preview`

## Routes
| Path | Page | Layout |
|---|---|---|
| `/login` | LoginPage | standalone |
| `/` | ScraperDashboard | TopNavBar |
| `/leads` | LeadsList | TopNavBar + Sidebar |
| `/lead/:id` | LeadProfile | TopNavBar + Sidebar |
| `/agents` | AgentsPage | TopNavBar |
| `/history` | HistoryPage | TopNavBar |
| `/reminders` | RemindersPage | TopNavBar + Sidebar |

## Notes
- Google Fonts (Plus Jakarta Sans, Manrope, Space Grotesk) and Material Symbols Outlined are loaded in `index.html`.
- All custom CSS lives in `src/styles/globals.css`.
- Dynamic Tailwind color classes (e.g. `bg-${color}-100`) were converted to explicit lookup maps so Tailwind's JIT can detect them.
