# XPAY — Modern Financial Infrastructure Design System

> Architectural, institutional fintech design specification for `xpay-frontend` (`app.xpay.expert`).

## 1. Visual Philosophy

**XPAY** is engineered to feel like **modern financial infrastructure** — authoritative, calm, high-precision, and transparent (inspired by Stripe, Adyen, Linear, and Ramp).

- **No generic AI-SaaS patterns**: No floating decorative gradient orbs/blobs, no repetitive 3-column bento grids, no gratuitous glassmorphism blur, no rainbow gradients, and no invented marketing metrics.
- **Architectural precision**: Crisp 1px hairline borders, generous whitespace, strict grid alignment, high contrast, and clear visual hierarchy.
- **Three distinct surfaces**:
  1. **Marketing Website (`/`)**: Public Payment Intelligence demo, illustrative orchestration examples, payment methods subject to store eligibility, developer API snippets, and security architecture.
  2. **Merchant & Admin Workspace (`/` authenticated, `/admin`)**: Operational density with real API states (skeletons, empty states, retryable error states), tabular financial numbers, and forced security flows (`mustChangePassword`).
  3. **Developer Experience (`/doc/*`)**: Practical, copyable API integration guides aligned 1:1 with `https://api.xpay.expert/api/v1`.

---

## 2. Color Tokens

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--background` | `#F8FAFC` (`oklch(0.985 0.004 247)`) | `#090D16` (`oklch(0.14 0.014 256)`) | Page canvas |
| `--card` | `#FFFFFF` (`oklch(1 0 0)`) | `#111827` (`oklch(0.18 0.016 256)`) | Primary containers & tables |
| `--foreground` | `#0F172A` (`oklch(0.145 0.02 256)`) | `#F8FAFC` (`oklch(0.97 0.005 247)`) | Primary ink |
| `--muted-foreground` | `#475569` (`oklch(0.46 0.02 256)`) | `#94A3B8` (`oklch(0.68 0.02 250)`) | Secondary labels & metadata |
| `--border` | `#E2E8F0` (`oklch(0.905 0.008 247)`) | `rgba(255,255,255,0.09)` | 1px architectural hairlines |
| `--primary` | `#059669` (`oklch(0.55 0.16 156)`) | `#10B981` (`oklch(0.68 0.17 152)`) | Surgical primary CTA & active state |
| Brand Lime Accent | `#65A30D` / `#84CC16` | `#A3E635` | Brand mark, live indicators, focus highlights |
| `--destructive` | `#DC2626` | `#F87171` | Errors, failed transactions, destructive actions |

### Partner Brand Marks (Official Assets in `/public/brands/`)
- **MB WAY**: `#DC291E` bezel + `#111111` (light) / `#FFFFFF` (dark) lettering (`public/brands/mbway.svg`, `public/brands/mbway-dark.svg`)
- **Bizum**: `#05C3DD` official vector mark (`public/brands/bizum.svg`)

---

## 3. Typography

- **Primary Sans**: `Geist` (`--font-geist-sans`) with `font-feature-settings: "cv11", "ss01", "ss03"`.
- **Monospace**: `Geist Mono` (`--font-geist-mono`) for API keys, transaction IDs, HTTP status codes, and JSON payloads.
- **Financial Figures**: Always apply `tabular-nums` so currency columns and KPI metrics align vertically without layout jitter.
- **Display Headings**: Tight negative tracking (`tracking-tight` / `-0.025em`), balanced line wraps (`text-balance`).

---

## 4. Motion System (`motion/react`)

- Wrapped globally in `<MotionConfig reducedMotion="user">` inside `src/providers/app-providers.tsx` so `prefers-reduced-motion` is respected everywhere.
- **Easing**: Architectural deceleration `[0.16, 1, 0.3, 1]` (durations `180ms–380ms`).
- **Purposeful motion only**:
  - Public hero ASCII stream with a pause control.
  - Modal entrance/exit (`WebChatWidget`).
  - Active sidebar navigation indicator (`layoutId="nav-active"`).
  - Route/view cross-fade in `DashboardShell`.
- **Prohibited**: Infinite floating decorative blobs, jittery bounce animations on static cards.

## 5. Payment Intelligence Demo

The landing hero pairs a read-only public console with an original ASCII animation. The console uses the shared dashboard cards, tabs, tables, and status badges. Its fixtures are local synthetic data and need no authenticated API calls. The three demo views show a weekly volume summary, transaction provenance, and routing scenarios with provider health and ambiguous outcomes.

The ASCII Canvas implementation uses the specified blue and violet palette and glyph alphabet. It uses original drawing code and has no React Bits Pro dependency. Desktop renders four streams with three glyph rows each. Small screens render two rows at lower resolution. The canvas loads near the viewport, caps drawing at 24 FPS, and suspends animation when offscreen, when the document is hidden, or when manually paused. Reduced-motion visitors get a still frame.
