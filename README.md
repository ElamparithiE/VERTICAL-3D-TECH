# Custom Canopy Tent 3D & 2D Interactive Product Configurator

A full-stack interactive 3D product configurator built with **React, TypeScript, Vite, Tailwind CSS, Three.js (`@react-three/fiber` + `@react-three/drei`), Konva.js (`react-konva`), Zustand, jsPDF, Zod, and Express.js**.

Customers can configure tent dimensions, hardware setups, modular walls, fabric colors, typography, logos (with live background removal and color extraction), and per-panel 2D artwork while seeing real-time synchronized 3D updates on the supplied GLB assets, server-calculated dynamic pricing, mock Shopify cart integration, CRM quote submission, and downloadable multi-angle PDF production summaries.

---

## Table of Contents

- [Project Overview & Architecture](#project-overview--architecture)
- [Technology Stack](#technology-stack)
- [3D Rendering & Supplied GLB Model Handling](#3d-rendering--supplied-glb-model-handling)
- [2D Editor Approach & Normalized Coordinate System](#2d-editor-approach--normalized-coordinate-system)
- [2D / 3D Real-Time Synchronization](#2d--3d-real-time-synchronization)
- [Dynamic Pricing API](#dynamic-pricing-api)
- [Mock Shopify Integration](#mock-shopify-integration)
- [PDF Production Summary](#pdf-production-summary)
- [Iframe Embedding & Secure postMessage](#iframe-embedding--secure-postmessage)
- [Configuration Data Structure](#configuration-data-structure)
- [Installation & Environment Variables](#installation--environment-variables)
- [Running Frontend, Backend & Tests](#running-frontend-backend--tests)
- [API Endpoints](#api-endpoints)
- [Confidentiality & Repository Notes](#confidentiality--repository-notes)
- [Known Limitations & Future Improvements](#known-limitations--future-improvements)

---

## Project Overview & Architecture

The repository is organized as an npm workspace monorepo (`shared`, `backend`, `frontend`) so TypeScript types, Zod validation schemas, and product definitions are shared without drift between client and server.

```
vertical-3d-asses/
├── shared/                        # Shared TypeScript contracts, Zod schemas, ProductDefinition
│   └── src/
│       ├── config/canopyProduct.ts
│       ├── schemas/
│       └── types/
├── backend/                       # Express + TypeScript REST API
│   └── src/
│       ├── config/                # Env & server-side pricing rules
│       ├── controllers/
│       ├── middleware/            # Zod request validation & error handling
│       ├── models/                # PersistenceStore abstraction (swappable with DB)
│       ├── routes/
│       └── services/              # Product, Pricing, Config, Shopify, Quote, Upload services
├── frontend/                      # React + Vite + R3F + Konva + Zustand SPA
│   ├── public/models/             # Local copies of supplied GLB files (gitignored)
│   └── src/
│       ├── components/            # ThreePreviewCanvas, KonvaSurfaceEditor, ConfiguratorShell
│       ├── features/              # StepSetup, StepBranding, StepQuote, CartDrawerModal
│       ├── hooks/                 # usePricingSync, useEmbedMessaging
│       ├── pages/                 # ConfiguratorPage, EmbedPage, EmbedDemoPage
│       ├── services/              # API clients, Three texture composer, jsPDF generator
│       ├── store/                 # Zustand store with undo/redo & localStorage persistence
│       └── utils/                 # Image bg removal, color extraction, style presets
└── tent-models/                   # Original supplied confidential GLB models (untouched)
```

---

## Technology Stack

- **Frontend:** React 18, TypeScript (strict mode), Vite, Tailwind CSS, React Router v6, Zustand, Lucide React
- **3D Rendering:** Three.js, `@react-three/fiber`, `@react-three/drei`, `GLTFLoader`, `OrbitControls`
- **2D Surface Editor:** Konva.js & `react-konva`
- **PDF Generation:** `jspdf` (with live WebGL canvas multi-angle screenshot capture)
- **Backend:** Node.js, Express, TypeScript, Zod, CORS
- **Tooling & Testing:** Vitest, Supertest, ESLint, Prettier

---

## 3D Rendering & Supplied GLB Model Handling

### Inspected GLB Structure
All three supplied glTF v2 Binary (`.glb`) assets share a consistent mesh/material architecture:
- `fabric` mesh → `fabric_Mat` (outer canopy PBR material with 2048×2048 normal & metallic-roughness maps) and `Inner_fabric`
- `leg` / `leg5` mesh → `Metal_mat`
- `mechanism` / `mechanism3` mesh → `Metal_mat`

`TentModel3D.tsx` caches parsed GLB scenes in memory (`gltfPromiseCache`), clones scenes safely per render, clones **only** fabric materials so `Metal_mat` preserves its brushed metallic appearance, and toggles frame node visibility (`leg`, `mechanism`) cleanly when **Canopy Only** is selected.

### Size Mapping: Exact vs. Adapted Sizes
| Configurator Size | Asset Used | Mapping Mode | Notes |
| --- | --- | --- | --- |
| `5' × 5'` | `Tent_5_5.glb` | **Exact** | Rendered from supplied 5×5 GLB |
| `6.5' × 6.5'` | `Tent_6.5_6.5.glb` | **Exact** | Copied from `Tent 6.5_6.5.glb`, scaled to 6.5 ft |
| `8' × 8'` | `Tent_8_8.glb` | **Exact** | Rendered from supplied 8×8 GLB |
| `10' × 10'` | `Tent_8_8.glb` | **Proportional Adapted** | 1.25× X/Z scaling from `Tent_8_8.glb` |
| `13' × 13'` | `Tent_8_8.glb` | **Proportional Adapted** | 1.625× X/Z scaling from `Tent_8_8.glb` |
| `20' × 20'` | `Tent_8_8.glb` | **Proportional Adapted** | 2.5× X/Z scaling from `Tent_8_8.glb` |
| `10' × 15'` | `Tent_8_8.glb` | **Rectangular Adapted** | 1.875× width / 1.25× depth scaling |
| `10' × 20'` | `Tent_8_8.glb` | **Rectangular Adapted** | 2.5× width / 1.25× depth scaling |

> **Wall Geometry:** Because the supplied GLBs do not include wall meshes, modular wall panels (`Back`, `Left Side`, `Right Side`, `Front` in `None`, `Half`, and `Full` heights) are generated procedurally as fitted fabric planes with independent `CanvasTexture`s.

---

## 2D Editor Approach & Normalized Coordinate System

`KonvaSurfaceEditor.tsx` renders an interactive canvas for each of the 9 independent tent surfaces (`roof`, `front`, `back`, `left`, `right`, `backWall`, `leftWall`, `rightWall`, `frontWall`).

All elements store **normalized coordinates** (`x: 0..1`, `y: 0..1`, `width: 0..1`, `height: 0..1`, `rotation: degrees`) so designs port seamlessly across any tent size (`5×5` up to `20×20`) and between the 2D Konva stage and 3D texture composer.

Supported 2D editor features:
- Drag & drop positioning, corner resizing, and free rotation via `Konva.Transformer`
- Text elements (max 36 chars, font family, font weight, size, color, alignment, opacity)
- Logo/image elements (SVG, PNG, JPG, WebP) with client-side edge flood-fill background removal & dominant color extraction
- Layer ordering (bring forward / send backward / visibility toggle)
- Quick alignment controls (Center H/V, Left, Right, Top, Bottom)
- Undo / Redo history, Duplicate, Delete, Canvas Zoom (`60%–180%`), and Fit to Canvas

---

## 2D / 3D Real-Time Synchronization

A single Zustand store (`useConfiguratorStore.ts`) acts as the source of truth:

```
User Edit (2D Canvas / Step 1 / Step 2)
  → Zustand Store (`config` + `textureVersion`)
  → `tentTextureComposer.ts` paints unfolded `fabric_Mat` UV CanvasTexture + Wall textures
  → Three.js updates `CanvasTexture.needsUpdate = true` without reloading the GLB
  → `usePricingSync` debounces (220ms) `POST /api/pricing/calculate`
  → Live Price Summary & Step 3 Summary update immediately
```

---

## Dynamic Pricing API

All pricing calculations reside exclusively on the backend (`backend/src/config/pricingRules.ts` + `backend/src/services/pricingService.ts`). Frontend components display the server response (`basePrice`, `optionsPrice`, `brandingPrice`, `unitPrice`, `subtotal`, `discount`, `total`, and itemized `breakdown`).

> **Disclaimer:** Pricing figures are illustrative mock commercial rates created for this assessment and do not represent official pricing of any reference brand.

---

## Mock Shopify Integration

`backend/src/services/shopifyService.ts` implements a mock Shopify Storefront Cart & Checkout service (`POST /api/shopify/cart/add`, `GET /api/shopify/cart`, `DELETE /api/shopify/cart/:itemId`, `POST /api/shopify/checkout`).

- Re-verifies configured pricing on the server before adding line items.
- Attaches Shopify-compatible `properties` (`_configuration_id`, `_design_reference`, `Size`, `Setup`, `Walls`, `Colors`, `Branding Style`, `Custom Text`, `Logo File`, `Configured Unit Price`) plus a live 3D preview thumbnail.
- Clearly indicates **Mock Storefront Integration Mode** in responses and UI—no real Shopify order or payment is created. To connect a real Shopify store, replace `ShopifyService` methods with Shopify Storefront GraphQL `cartCreate` / `cartLinesAdd` mutations using server-side environment secrets.

---

## PDF Production Summary

`productionPdfGenerator.ts` uses `jsPDF` + `screenshotCapture.ts` to capture **live WebGL renders** from the active Three.js canvas across **3D Hero, Front, Side, Top, and Back** angles (restoring the user's camera state afterwards) and builds a multi-page production specification sheet containing:
- Configuration ID, date, product name, tent size, setup type, walls, and quantity
- Primary/secondary color swatches, branding style, custom text, logo metadata, and notes
- Itemized pricing breakdown, unit price, customization charges, subtotal, and final total
- All 5 captured 3D views and per-surface normalized coordinates (`X`, `Y`, `W`, `H`, `Rotation`)

---

## Iframe Embedding & Secure postMessage

The configurator exposes an isolated embed route at `/embed/canopy` (and a live interactive host demo at `/embed-demo`).

```html
<iframe
  src="http://localhost:5173/embed/canopy?origin=https://your-storefront.com"
  width="100%"
  height="850"
  frameborder="0"
  allow="fullscreen"
></iframe>
```

### Security & Events
- `useEmbedMessaging.ts` validates inbound `postMessage` events against an explicit origin allowlist (`VITE_ALLOWED_EMBED_ORIGINS` + verified `?origin=` parameter) and never trusts wildcard `*` origins.
- Outbound events: `CONFIGURATOR_READY`, `CONFIGURATION_UPDATED`, `PRICE_UPDATED`, `ADD_TO_CART`, `QUOTE_SUBMITTED`.
- Inbound commands: `SET_VIEW`, `SET_SURFACE`, `LOAD_CONFIGURATION` (validated with `configurationDataSchema`).

---

## Configuration Data Structure

Configurations conform to `configurationDataSchema` (`shared/src/schemas/configSchema.ts`), supporting multiple future products via `productId` / `productType` and `ProductDefinition` metadata. Built-in persistence supports:
- Automatic `localStorage` save & restore across reloads
- Server persistence (`POST /api/configurations`, `GET /api/configurations`, `GET /api/configurations/:id`, `PUT /api/configurations/:id`)
- JSON Export & Import (`Save / Load` modal)

---

## Installation & Environment Variables

### Prerequisites
- Node.js `>= 20.x`
- npm `>= 10.x`

### Install Dependencies
```bash
npm install
npm run build --workspace=shared
```

### Environment Variables
Copy the example files if customizing ports, CORS, or allowed iframe origins:
- `backend/.env.example` → `backend/.env`
  - `PORT=4000`
  - `CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`
  - `SHOPIFY_MODE=mock`
  - `SHOPIFY_STORE_DOMAIN=example-store.myshopify.com`
  - `CRM_MODE=mock`
- `frontend/.env.example` → `frontend/.env`
  - `VITE_API_BASE_URL=/api` (or `http://localhost:4000/api`)
  - `VITE_ALLOWED_EMBED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`

> **Asset Setup:** Ensure `Tent_5_5.glb`, `Tent_6.5_6.5.glb`, and `Tent_8_8.glb` are present in `frontend/public/models/` before running the frontend.

---

## Running Frontend, Backend & Tests

```bash
# Run both backend (port 4000) and frontend (port 5173) concurrently
npm run dev

# Or run separately
npm run dev:backend
npm run dev:frontend

# Typecheck, lint, test, and production build
npm run typecheck
npm run lint
npm run test
npm run build
```

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/products` | List configurable product definitions |
| `GET` | `/api/products/:id` | Get a specific product definition |
| `GET` | `/api/pricing/base` | Get base size/wall/tier pricing catalog |
| `POST` | `/api/pricing/calculate` | Calculate dynamic unit, options, branding, discount & total |
| `GET` | `/api/configurations` | List saved configurations |
| `POST` | `/api/configurations` | Save a configuration |
| `GET` | `/api/configurations/:id` | Retrieve configuration by ID |
| `PUT` | `/api/configurations/:id` | Update configuration by ID |
| `GET` | `/api/shopify/cart` | Fetch mock Shopify cart |
| `POST` | `/api/shopify/cart/add` | Add configured item with line item properties |
| `DELETE` | `/api/shopify/cart/:itemId` | Remove cart item |
| `POST` | `/api/shopify/checkout` | Complete mock Shopify checkout |
| `POST` | `/api/quotes` | Submit quote request to mock CRM |
| `POST` | `/api/uploads/validate` | Validate uploaded artwork format, size & dimensions |

---

## Confidentiality & Repository Notes

- `.gitignore` excludes `tent-models/` and `frontend/public/models/*.glb` so confidential assessment GLB files are **not** uploaded to public asset hosts or public repositories.
- For private evaluator deployments, supply the three GLB files under `frontend/public/models/` in your private/restricted build environment.

---

## Known Limitations & Future Improvements

1. **Adapted Sizes (`10×10`, `10×15`, `10×20`, `13×13`, `20×20`):** Only `5×5`, `6.5×6.5`, and `8×8` GLBs were provided; larger square and rectangular footprints scale `Tent_8_8.glb` proportionally (rectangular tents use a single-peak canopy approximation rather than dual-peak trusses).
2. **Background Removal:** Uses an instant client-side edge flood-fill algorithm ideal for solid/light backgrounds; complex photographic backgrounds would benefit from a production AI segmentation service behind `/api/uploads/validate`.
3. **Persistence Layer:** Uses an in-memory repository abstraction (`PersistenceStore`) + `localStorage`; swap with PostgreSQL/Prisma in production.
