# AttendSync: Foundation Offline Attendance WebApp

AttendSync is a modern, offline-first Web Application and Native Android App designed to track and manage classroom attendance. It operates seamlessly in low-connectivity or completely offline environments using client-side data persistence, synchronizing automatically with Firebase Firestore once connection is restored.

---

## 🚀 Key Features

### 📡 Offline-First & Progressive Web App (PWA)
- **Local Persistence:** Powered by Firestore's `persistentLocalCache` (with multi-tab synchronization) to queue and commit actions when offline.
- **Service Worker Caching:** Caches application shell, route pages, styling, and key assets, allowing the app to load and run without an active internet connection.
- **Connection Status Banner:** Real-time online/offline indicators to notify users of their sync status.
- **Non-blocking Auth & Writes:** Non-blocking logins and offline queues ensure users are never locked out of vital functions due to cellular dead zones.

### 📷 Integrated QR & Barcode Scanner
- Integrated scanning capabilities using `html5-qrcode` to scan student IDs, barcodes (Code 128, Code 39, EAN 13, UPC A), or QR codes.
- Immediate UI feedback for successful scans, already-marked students, and unregistered attendees.
- Support for manual registration number entries as a fallback.

### 👥 Role-Based Portals (RBAC)
- **Faculty Portal:** Start classroom attendance sessions, choose specific class sections, pick dates, run the live scanner, and manually toggle student attendance records.
- **Student Portal:** View total classes attended, check subject-specific attendance lists, and review attendance percentages with interactive stats.
- **Admin Portal:** Manage user lists, class enrollments, faculty-class assignments, and system-wide audits.

### 📊 Rich Data Analytics
- Visualized charts (using `Recharts`) mapping attendance trends over time.
- Individual class attendance distribution, average compliance graphs, and active enrollment statistics.

---

## 🛠️ Technology Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 15 (React 18) | Using App Router & server/client component paradigm. |
| **Language** | TypeScript | Strong typing for classes, attendance records, and user roles. |
| **Styling** | Tailwind CSS | Utility-first styling coupled with custom animations. |
| **UI Components** | Radix UI & Shadcn | Accessible UI primitives (Dropdowns, Dialogs, Selects, Toasts). |
| **Database & Auth** | Firebase (Firestore, Auth, Storage) | Cloud backend with offline synchronization and RBAC. |
| **Scanner Engine** | `html5-qrcode` | Client-side QR and barcode reader. |
| **Mobile Compilation** | Capacitor CLI | Packages the application into a native Android APK/bundle. |

---

## 📂 Project Directory Structure

```text
├── app/
│   ├── android/                  # Native Android platform assets (Capacitor)
│   ├── capacitor.config.ts        # Capacitor mobile wrapper configuration
│   ├── manifest.json              # Web app manifest for PWA capabilities
│   ├── package.json               # Package dependencies & scripts
│   ├── postcss.config.mjs         # PostCSS configurations
│   ├── tailwind.config.ts         # Tailwind theme customizations
│   ├── tsconfig.json              # TypeScript compilation rules
│   └── src/
│       ├── ai/                    # Genkit / AI endpoints & prompts
│       ├── app/                   # Next.js App Router (dashboard, login, analytics)
│       │   ├── dashboard/
│       │   │   ├── admin/         # Admin portal pages
│       │   │   ├── analytics/     # Attendance data analytics view
│       │   │   ├── attendance/    # QR scanner page & session controls
│       │   │   ├── classes/       # Class listings and enrollment views
│       │   │   └── student/       # Student dashboard & percentages
│       │   └── login/             # Login & non-blocking auth screens
│       ├── components/            # Shared UI components (Offline banner, Theme toggle, Navbar)
│       ├── firebase/              # Firebase clients, collection hooks, & error listeners
│       └── lib/                   # Types, helper functions, and mock datasets
└── service-worker.js              # Service worker script (precache routes & offline fallback)
```

---

## ⚙️ Installation & Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.x or later)
- [Firebase Project CLI](https://firebase.google.com/docs/cli)
- Android SDK (if building native mobile app)

### 1. Clone & Install Dependencies
```bash
git clone <your-github-repo-url>
cd foundation-offline-attendance-webapp/app
npm install
```

### 2. Configure Environment Variables
Create a `.env.local` file inside the `app/` directory and configure your Firebase configuration keys:
```env
NEXT_PUBLIC_FIREBASE_API_KEY="your-api-key"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-auth-domain"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project-id"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your-storage-bucket"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
NEXT_PUBLIC_FIREBASE_APP_ID="your-app-id"
```

### 3. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000` to preview the web application locally.

### 4. Build for Android (Capacitor)
Ensure your Android development environment is configured, then run:
```bash
# Build the production assets
npm run build

# Sync files with Capacitor Android build folder
npx cap sync android

# Open Android Studio to compile and deploy
npx cap open android
```
