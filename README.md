# Resume Builder Frontend

ATS-friendly resume builder web application built with React 18, TypeScript, Vite 7, Tailwind CSS, and TanStack Query, deployed on Cloudflare Workers Static Assets.

## Features

- **Real-time Preview & Inline Editing**: Live WYSIWYG resume preview with direct canvas editing
- **ATS Compliance**: Built-in live ATS validation (`atsValidator`) and ATS-safe typography
- **Multiple Templates**: Classic, Modern, Minimal, Professional, Professional Sample 1, and Academic templates
- **Server-Side & Print PDF Export**: High-fidelity PDF generation via backend Puppeteer Lambda (`POST /resumes/export`) with `react-to-print` support
- **Version History & Public Sharing**: Snapshot versions, compare/restore revisions, and generate public share links
- **Section Management**: Drag-and-drop section reordering (`@dnd-kit`), enable/disable sections, and custom sections
- **Auto-Save & Undo/Redo**: Debounced local auto-save with undo/redo history in the editor

## Tech Stack

- **Core**: React 18, TypeScript (strict), Vite 7
- **Routing**: React Router v7
- **State**: React Context + `useReducer` (editor state), TanStack Query v5 (server state)
- **Styling & Animation**: Tailwind CSS 3.4, Framer Motion, Lucide React
- **Auth & API**: Supabase Auth + Axios (`apiClient`)
- **Deployment**: Cloudflare Workers Static Assets (`wrangler.jsonc`) + SEO prerendering (`scripts/prerender-seo.mjs`)

## Project Structure

```
resumeBuilderFrontend/
├── src/
│   ├── components/
│   │   ├── common/          # SEO & shared helpers
│   │   ├── Editor/          # Section editors, sidebar, ATS score panel, drag-and-drop
│   │   ├── Layout/          # Layout controls, template customization, data management
│   │   ├── Preview/         # Resume preview container & inline editing
│   │   ├── Templates/       # ATS-compliant resume templates
│   │   ├── Tutorial/        # Quick-start tutorial
│   │   └── UI/              # Reusable UI primitives & modals
│   ├── config/              # API endpoints & storage keys
│   ├── constants/           # Default resume data & template constants
│   ├── contexts/            # Auth, Resume, ResumeBackend, CanvasEdit, PDFExport contexts
│   ├── hooks/               # Custom hooks (auto-save, PDF export, undo/redo, React Query)
│   ├── lib/                 # QueryClient, QueryProvider, Supabase client
│   ├── pages/               # Route pages (Landing, Dashboard, Editor, Share, Versions, Auth)
│   ├── router/              # React Router v7 configuration
│   ├── services/            # Axios API services (auth, resume, sharing, version)
│   ├── types/               # TypeScript interfaces & reducer actions
│   └── utils/               # Axios client, ATS validator, converters, storage helpers
├── scripts/                 # SEO prerender script (prerender-seo.mjs)
├── docs/                    # Guides & testing documentation
├── wrangler.jsonc           # Cloudflare Workers Static Assets config
└── vite.config.ts           # Vite config & /api proxy
```

## Getting Started

### Prerequisites

- Node.js 20+ (24.x LTS recommended)
- npm 10+

### Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy environment variables and configure them:
   ```bash
   cp .env.example .env
   ```
   Required variables: `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

3. Start the development server (`http://localhost:3000`, proxies `/api` to `http://localhost:3001`):
   ```bash
   npm run dev
   ```

## Available Scripts

- `npm run dev` — Start Vite dev server on `http://localhost:3000`
- `npm run build` — Type-check, build production bundle (`dist/`), and run SEO prerendering
- `npm run preview` — Preview the production build locally
- `npm run lint` / `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run format` — Format `src/**/*.{ts,tsx}` with Prettier
- `npm run format:check` — Verify Prettier formatting
