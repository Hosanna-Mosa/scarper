# LeadHarvest Full-Stack Dashboard

A powerful, modular web scraping dashboard that integrates JustDial and Google Maps scrapers with a React frontend and Node.js backend.

## Project Structure

- `frontend/`: React + Vite + Tailwind CSS dashboard.
- `backend/`: Node.js Express MVC API (Orchestrator).
- `python-scrapers/`: Flask-based scraping microservices.
  - `justdial_api/`: Playwright-powered JustDial scraper (v8 logic).
  - `googlemaps_api/`: Apify-powered Google Maps scraper.

## Prerequisites

- **Node.js**: v16+
- **Python**: v3.9+
- **MongoDB**: A running instance (local or Atlas).
- **Apify API Token**: Required for Google Maps scraping.

## Setup Instructions

### 1. Environment Variables

Create/Update `.env` files in the following locations:

**`backend/.env`**:
```env
PORT=5000
MONGODB_URI=your_mongodb_uri
JWT_SECRET=your_jwt_secret
JUSTDIAL_API_URL=http://localhost:8001
GOOGLEMAPS_API_URL=http://localhost:8002
ALLOWED_ORIGINS=http://localhost:5173
```

**`python-scrapers/googlemaps_api/.env`**:
```env
APIFY_API_TOKEN=your_apify_token
```

### 2. Installation

From the root directory, run:
```bash
npm run install:all
```

### 3. Initialize Playwright
```bash
cd python-scrapers/justdial_api
python3 -m playwright install chromium
```

## Running the Project

To start all four services (Frontend, Backend, and 2 Python APIs) simultaneously, run:

```bash
npm run dev
```

The dashboard will be available at `http://localhost:5173`.

## Architecture Note

This project uses a **bridge architecture**:
1. The **Frontend** makes requests to the **Node.js Backend**.
2. The **Backend** manages the database and triggers the **Python APIs**.
3. The **Python APIs** perform the heavy scraping logic and return results to the backend.
4. Results are automatically saved to **MongoDB** for persistence and history tracking.
