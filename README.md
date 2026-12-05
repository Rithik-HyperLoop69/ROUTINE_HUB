<div align="center">

<!-- Animated Waving Hero Banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:070d12,50:0d9488,100:10b981&height=220&section=header&text=Routine%20HUB&fontSize=64&fontColor=ffffff&fontAlignY=38&animation=fadeIn&desc=Smart%20Class%20Schedule%20for%20DIU%20Dept.%20of%20CSE&descAlignY=60&descSize=18" width="100%" alt="Routine HUB Banner" />

<!-- Animated Typing SVG -->
<a href="https://github.com/Rithik-HyperLoop69/ROUTINE_HUB">
  <img src="https://readme-typing-svg.demolab.com?font=Plus+Jakarta+Sans&weight=700&size=20&duration=3200&pause=1000&color=34D399&center=true&vCenter=true&width=680&lines=Instant+Batch+%26+Section+Schedule+Lookup;Day+View+%2B+Week+View+%2B+One-Click+PDF+Export;Verified+CR+Cards+%26+Faculty+Schedules;Built+for+6%2C500%2B+DIU+CSE+Students" alt="Typing SVG" />
</a>

<br />

<!-- Tech Stack & Project Badges -->
<p>
  <img src="https://img.shields.io/badge/React-18-06b6d4?style=for-the-badge&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/Vite-6-10b981?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-0d9488?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Node.js-Express-334155?style=for-the-badge&logo=node.js&logoColor=34d399" alt="Node.js" />
  <img src="https://img.shields.io/badge/Turso-Cloud_SQLite-10b981?style=for-the-badge&logo=sqlite&logoColor=white" alt="Turso" />
  <img src="https://img.shields.io/badge/Vercel-Edge_Ready-070d12?style=for-the-badge&logo=vercel&logoColor=34d399" alt="Vercel" />
</p>

</div>

---

## ✨ Why Routine HUB?

Department-wide master routine PDFs are massive, multi-page, and hard to scan—making it easy for students to miss classes or walk into the wrong room. **Routine HUB** parses the entire messy CSE master routine into a clean, instant, student-friendly experience.

<div align="center">

| Feature | What It Does |
| :--- | :--- |
| 🔍 **Instant Section Search** | Search any `batch_section` (e.g. `70_B`) with live autocomplete across all CSE batches & sections |
| 📅 **Day View & Week View** | Day-by-day timeline with auto-merged lab blocks (`08:30–11:30`), break-time cards, & full 6-day timetable |
| 📄 **One-Click PDF Export** | Download a clean `<batch_section>_Course_Information.pdf` ready to print or share |
| 👑 **Verified CR Portal & Card** | Students can apply as section CR (Admin-approved) & download a **PNG / JPEG** CR credential card |
| 👨‍🏫 **Faculty Schedules** | Click any teacher initial (`SNK`, `SMAH`, `SR`) to view their full weekly teaching schedule |
| 🛡️ **Admin Control Panel** | Upload new master routine PDFs, approve CR & faculty requests, and manage profiles securely |

</div>

---

## 🧭 Interactive Walkthrough

<details>
<summary><b>1. How the Master Routine Parser Works</b> (click to expand)</summary>

- When an Admin uploads a department master PDF (e.g. `main-class-routine.pdf`), [pdfParser.js](server/pdfParser.js) uses **coordinate-based extraction** (`pdfjs-dist`) to map `(x, y)` positions across all 18 sub-columns (`6 time slots × Room / Course / Teacher`).
- Each course cell like `CSE214(70_B1)` is normalized into `course_code`, `course_name`, `batch`, `section`, `sub_section`, `room`, `teacher_initial`, and `is_lab`.
- Consecutive lab slots on the same day are automatically merged in **Day View** and **PDF Export**.

</details>

<details>
<summary><b>2. API Endpoints Overview</b> (click to expand)</summary>

| Method | Endpoint | Purpose | Cache |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/meta` | Routine version, effective date & available sections | Edge `120s` |
| `GET` | `/api/routine/:batchSection` | Section classes, teachers, active CR, history & stats | Edge `120s` |
| `GET` | `/api/teachers/:initial` | Teacher profile + full weekly schedule | Edge `120s` |
| `POST` | `/api/cr/request` | Submit CR application *(pending Admin approval)* | Rate-limited |
| `POST` | `/api/teachers/request` | Submit faculty profile *(pending Admin approval)* | Rate-limited |
| `POST` | `/api/admin/login` | Admin JWT authentication | Rate-limited |
| `POST` | `/api/admin/upload-routine` | Parse & publish a new master routine PDF | JWT Auth |

</details>

<details>
<summary><b>3. Local Setup & Vercel Deployment</b> (click to expand)</summary>

### Run Locally
```bash
npm install
npm install --prefix client
npm install --prefix server
npm run dev
```

### Deploy 100% Free on Vercel + Turso
Set these environment variables in **Vercel → Project Settings → Environment Variables**:

| Variable | Description |
| :--- | :--- |
| `TURSO_DATABASE_URL` | Turso libSQL URL (`libsql://...`) |
| `TURSO_AUTH_TOKEN` | Turso Read & Write auth token |
| `ADMIN_USER` | Admin login username |
| `ADMIN_PASS` | Strong admin password |
| `JWT_SECRET` | Random secret string for signing JWT tokens |

</details>

---

## 👨‍💻 Author & Credit

<div align="center">

<img src="https://raw.githubusercontent.com/nixin72/nixin72/master/wave.gif" width="28" alt="Waving Hand" /> **Designed & Built by [Rithik](https://github.com/Rithik-HyperLoop69)**

*Built for the Department of Computer Science & Engineering, Daffodil International University.*

<br />

<!-- Animated Waving Footer -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:10b981,50:0d9488,100:070d12&height=130&section=footer&text=Made%20with%20%E2%9D%A4%EF%B8%8F%20by%20Rithik&fontSize=22&fontColor=ffffff&fontAlignY=72&animation=fadeIn" width="100%" alt="Routine HUB Footer Wave" />

</div>
