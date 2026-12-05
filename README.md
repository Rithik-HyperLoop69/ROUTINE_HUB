# Routine HUB — DIU CSE Class Schedule

A fast, modern web application for **Daffodil International University (Dept. of CSE)** students to search their batch & section routine, view day-by-day and weekly timetables, download clean PDF schedules, and manage verified Class Representatives (CRs) and Faculty profiles.

## Features

- **Instant Section Search**: Search any `batch_section` (e.g., `70_B`) with live autocomplete across all CSE batches and sections.
- **Day View & Week View**:
  - **Day View**: Clean timeline with automatic lab slot merging (`08:30–11:30`), break-time indicators, and animated off-day illustrations.
  - **Week View**: Full Saturday–Thursday × 6-slot timetable grid with busiest/lightest day stats.
- **Downloadable PDF Schedule**: One-click clean PDF export (`<batch_section>_Course_Information.pdf`) matching official format.
- **Class Representative (CR) Portal & Share Card**:
  - Students can apply to be listed as CR for their section (requires **Admin approval**).
  - Generate and download a high-resolution **PNG / JPEG** CR credential card.
- **Faculty Directory & Schedules**:
  - View each teacher's full weekly teaching schedule across all sections.
  - Faculty members can submit their contact details for **Admin approval**.
- **Developer / Admin Portal**:
  - JWT-protected admin dashboard to upload and parse new master routine PDFs (`main-class-routine.pdf`), approve/reject CR & faculty requests, and manage teacher profiles.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, jsPDF & jsPDF-AutoTable
- **Backend**: Node.js, Express, `pdfjs-dist` (coordinate-based PDF table parser), JWT + bcryptjs
- **Database**: Turso Cloud SQLite (`@libsql/client`) with local SQLite fallback
- **Deployment**: Vercel (Frontend CDN + Serverless `/api/*` with Edge Caching)

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   npm install --prefix client
   npm install --prefix server
   ```
2. **Run in development mode**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`

3. **Run in production mode locally**:
   ```bash
   npm run build
   npm start
   ```

## Environment Variables (Production / Vercel)

Set these in **Vercel → Project Settings → Environment Variables**:

| Variable | Description |
| --- | --- |
| `TURSO_DATABASE_URL` | Your Turso database URL (`libsql://...`) |
| `TURSO_AUTH_TOKEN` | Your Turso Read & Write auth token |
| `ADMIN_USER` | Admin login username |
| `ADMIN_PASS` | Strong admin password |
| `JWT_SECRET` | Random secret string for signing admin JWTs |
