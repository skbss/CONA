# Product Requirements Document
## CONA — Culinary Optimization & Nutrition Analysis

**Status:** Draft v0.1 · **Date:** 25 June 2026 · **Owner:** Product
**Platforms:** Next.js (Web, SSG-first) · Flutter (iOS + Android) · **Web-first launch**
**Launch markets:** USA, India, UK (expanding worldwide incrementally)

---

## 1. Executive Summary

People don't choose what to cook by calorie count — they choose by what's in the fridge, what they're craving, and how much time they have. Existing nutrition apps optimize for logging (scan, count, track), which produces compliance fatigue: long manual entries, guilt-driven logging, and the "I gave up after three days" problem.

CONA reframes nutrition around **culinary intelligence** — a structured model that describes each ingredient and each meal along dimensions like nutrient bioavailability, ingredient synergy, cooking-method impact, and personal health goals. These metrics work alongside practical filters (dietary restrictions, prep time, available ingredients, cuisine type), and power two distinct experiences: **solo meal optimization** tuned to what you have and how you feel, and **household meal planning** for cooking together or feeding a family. The product deliberately serves both the "just tell me what to cook" user and the "I want to understand my food" user, and learns each person's natural balance.

The product launches web-first as a **Next.js SSG application** (fast, SEO-indexable, shareable recipe and meal-plan pages), with **Flutter mobile apps** (iOS + Android) shipping as a fast-follow on the same API. Both clients are powered by a **Node.js (TypeScript) API** backed by **MySQL**, deployed on **Hostinger**. The roadmap grows through a phased plan: an MVP that nails the ingredient-analysis model and standout onboarding; a viral, social meal-sharing mode designed to spread across health communities; wearable and lab-result integration; cross-cultural cuisine discovery; and a professional expansion phase.

**The bet:** if we can reliably turn "I have these ingredients, what should I cook?" into a nutritionally optimized, personalized recipe in under a minute — alone or for a household — we earn habitual, shareable usage that traditional calorie-counter apps cannot.

---

## 2. Naming

The product has two candidate identities. All require trademark, domain, and app-store availability clearance before selection (treat as unverified).

| Name | Rationale |
|---|---|
| **CONA** *(recommended)* | Culinary Optimization & Nutrition Analysis. Clean acronym, professional, memorable, works across all three markets. Strong brand story: "CONA knows your food." |
| **SHAPE** *(bold alternative)* | Implies physical and dietary transformation. Broader lifestyle appeal; weaker connection to the culinary-intelligence differentiator and higher risk of namespace conflict with fitness apps. |

**Recommendation: CONA** as the lead. *(For the rest of this document, the product is referred to as "the app.")*

---

## 3. Goals & Success Metrics

**North Star Metric: Weekly Optimized Meals (WOM)** — the number of meals users plan and cook through app recommendations per week, quality-weighted by post-meal nutrition satisfaction and adherence. It captures the only outcome that matters: turning pantry ingredients into genuinely healthier eating.

**Supporting KPIs**

- **Decision efficiency:** median time-to-recipe (target: < 90s from ingredient input); recommendation acceptance rate (% of surfaced recipes chosen).
- **Nutritional impact:** user-reported improvement in dietary goals (protein targets met, micronutrient gaps closed); week-over-week dietary diversity score.
- **Onboarding:** full-completion rate; **skip-then-resume rate** (% who skip health profile and later finish); time-to-first-recipe.
- **Retention & habit:** D1 / D7 / D30 retention; DAU/MAU stickiness; weekly active "cooks."
- **Social & virality (Phase 2):** meal plans shared; recipe cards posted; invites sent → accepted; household-plan sessions created and completed.
- **Phase 3:** % of recommendations cross-referenced with user's health lab data; wearable-signal utilization rate.
- **Trust:** personalization opt-in rate; health-data controls usage without churn spike.

---

## 4. Target Users & Personas

The product targets three user archetypes across USA, India, and UK. Personas below capture distinct goals and contexts.

| | **Sarah — "The Busy Optimizer"** | **Ravi — "The Health Seeker"** | **Maya — "The Household Chef"** |
|---|---|---|---|
| **Generation / Age** | Millennial, 34 | Gen X, 48 | Gen Z, 26 |
| **Location** | Chicago, USA | Bengaluru, India | London, UK |
| **Context** | Works full-time; cooks 4–5 nights a week; wants nutrition without a nutrition degree. | Recently diagnosed with pre-diabetes; tracking blood sugar; wants food as medicine. | Cooks for a partner and two flatmates; navigating mixed dietary restrictions and multiple cuisines. |
| **Goal** | Fast, nutritionally dense recipes using what's already in the fridge. | Ingredient combinations that manage glycemic load and maximize micronutrient density. | One meal plan the whole household agrees on, respecting vegan, gluten-free, and budget constraints. |
| **Frustrations** | Generic recipes that ignore what she has; logging apps that don't advise, just count. | Conflicting nutrition advice; no single tool that explains *why* a food choice matters for his condition. | Searching five apps to reconcile dietary restrictions; no "group cooking" workflow. |
| **What wins them** | Instant pantry-to-plate suggestions, nutrient explanations in plain language, minimal data entry. | Condition-aware analysis, glycemic and micronutrient breakdowns, trusted sourcing. | Household profiles, shared meal planning, dietary-restriction merging, shareable shopping lists. |

A note on age: the app is general-audience with age-appropriate content defaults. Users under 13 are out of scope; teen users (13–17, region-dependent) require parental-consent flows and conservative health-claim defaults (see §6, §11).

---

## 5. Assumptions & Open Questions

**Assumptions**
- Nutritional data sourced primarily from the USDA FoodData Central, supplemented by Open Food Facts and a regional Indian food composition database; an in-house analysis pipeline derives cooking-method impact and bioavailability metrics from validated nutritional research.
- Consumer (B2C) product; English-first UI with internationalization (Hindi, regional Indian languages) from day one.
- Web-first via **Next.js (SSG)** for SEO and shareable pages; **Flutter** (iOS + Android) ships as a Phase 1 fast-follow on the same API. The web app uses **React** with an LLM-assisted self-evaluation layer for personalized content rendering; static pages (recipes, ingredient guides) are pre-generated at build time.
- Backend: **Node.js with TypeScript** REST API; database: **MySQL** (relational schema for users, recipes, nutritional data, meal plans); deployed on **Hostinger** (VPS or shared hosting depending on load tier).
- "Anonymous food data" means cohort-level, de-identified analytics — never PII-linked dietary profiles sold or exposed.
- The app does not provide medical diagnoses or replace registered dietitians; all recommendations are clearly framed as informational.

**Open Questions** *(to resolve before/within MVP)*
- **Monetization:** subscription, freemium, ads, or affiliate (grocery/supplement referrals)? This shapes data strategy and partnerships.
- **Lab-result integration depth (Phase 3):** direct lab API connectors vs. manual PDF upload — feasibility and regulatory handling varies by region.
- **Regional food database coverage** and licensing costs for Indian cuisine data.
- **Build vs. buy** for the NLP bioavailability-derivation pipeline; how much is dietitian-curated vs. model-derived at launch.
- **Data residency** requirements, especially India (DPDP Act 2023); minimum-age policy and teen handling per market.
- **Wearable integration (Phase 3)** depends on Apple HealthKit / Google Health Connect permissions and regional data-handling law.

---

## 6. Functional Requirements

Requirements are grouped by epic. Each story uses "As a … I want … so that …" with acceptance criteria. Phase tags indicate first release.

### Epic A — Onboarding & Health Profile Calibration *(Phase 1)*

**A1 — Fast, personalized calibration**
*As a new user, I want a short health and preference setup so that the app understands my nutritional needs without feeling clinical.*
- Onboarding is **≤ 6 steps** and reaches a first ingredient analysis quickly.
- Calibration captures: dietary style (omnivore, vegetarian, vegan, keto, etc.), health goals (weight management, muscle gain, blood sugar control, gut health, energy), known allergies, and disliked ingredients — using tap-card interactions, not long forms.
- Each step shows progress and can be completed in seconds.

**A2 — Smart skip (the standout behavior)**
*As a user in a rush, I want to skip onboarding so that I can analyze ingredients immediately and personalize later.*
- A **Skip** control is visible on every onboarding step.
- Tapping Skip shows: *"Continue for personalized nutrition insights — or skip if you're in a rush. You can finish your health profile anytime in Settings."* with **[Continue]** and **[Skip for now]**.
- Skipping creates a **minimal viable profile** (general adult nutritional guidelines + regional cohort priors) so the app is immediately useful.
- The unfinished profile is **resumable** from Settings and via a gentle, dismissible in-app nudge (progressive profiling).
- Metric: skip-then-resume rate is tracked.

**A3 — Cold-start coverage**
*As a user who skipped, I want useful ingredient analysis anyway so that the app still feels valuable.*
- With no health data, recommendations fall back to general nutritional best practices + regional cuisine preferences + seasonal ingredient availability, clearly framed as "Generally recommended for a balanced diet."

### Epic B — Health Profile & Nutrition Goals *(Phase 1)*

**B1 — Living health profile**
*As a user, I want my nutritional recommendations to improve as I use the app so that suggestions get more relevant over time.*
- Profile stored as a vector across nutritional dimensions (see §12 Glossary), with a **baseline dietary preference** and a transient **current-context target** (e.g., post-workout, low-energy afternoon, digestive recovery).
- Explicit signals (meal ratings, health check-ins), behavioral signals (recipe acceptance/rejection, ingredient search patterns), and derived nutritional signals all update the profile.
- User can **view and correct** their profile ("I actually do eat dairy") and reset it.

**B2 — Post-meal reflection**
*As a user, I want a quick check-in after eating so that the app learns what actually worked for my body.*
- Optional micro-survey: energy levels, satiety, digestion, mood — 3 taps max.
- Always skippable; never blocks the app.
- Feeds longitudinal tracking: "meals high in B12 correlated with better energy reports for you."

### Epic C — Ingredient Input & Pantry Management *(Phase 1)*

**C1 — Multi-mode ingredient input**
*As a user, I want to enter ingredients quickly in whatever way is fastest so that I'm not slowed down before cooking.*
- Input modes: **text search** with autocomplete, **barcode scan** (packaged foods), **voice input**, and **photo recognition** (visual ingredient identification, clearly marked as beta accuracy).
- Pantry persistence: save a standing pantry list that pre-populates future sessions; mark items as "running low."

**C2 — Quantity and form specification**
*As a user, I want to specify amounts and preparation state so that nutritional analysis is accurate.*
- Per-ingredient: quantity, unit (g/oz/cup/piece), and form (raw, cooked, frozen, canned) all affect nutritional output.
- Smart defaults applied; user can override.

### Epic D — Nutritional Analysis *(Phase 1)*

**D1 — Comprehensive ingredient breakdown**
*As a user, I want a full nutritional profile of my ingredients so that I understand what I'm working with.*
- Per-ingredient and combined: macronutrients (protein, carbs, fats, fiber), key micronutrients (vitamins, minerals), calories, and glycemic load.
- Visual breakdown (chart + plain-language summary); expandable detail for each nutrient.
- "Nutritional gaps" flagged: missing essential nutrients given the current ingredient list.

**D2 — Cooking-method impact analysis**
*As a user, I want to know how cooking method affects nutrition so that I can maximize what I get from my food.*
- For each ingredient, show how boiling vs. steaming vs. roasting vs. raw consumption changes bioavailability of key nutrients (e.g., lycopene in tomatoes increases with heat; vitamin C decreases; beta-carotene in carrots is more bioavailable when lightly cooked with fat).
- Ranked list of recommended cooking methods per ingredient set.

**D3 — Ingredient synergy & anti-nutrient alerts**
*As a user, I want to know which ingredients enhance or block each other so that I pair foods intelligently.*
- Positive synergies highlighted (e.g., iron + vitamin C = enhanced iron absorption; turmeric + black pepper = curcumin bioavailability boost).
- Anti-nutrient warnings surfaced (e.g., spinach oxalates binding calcium; phytates in raw legumes reducing mineral absorption) with mitigation suggestions (soaking, cooking).

### Epic E — Personalized Recipe Recommendations *(Phase 1)*

**E1 — Goal-aligned recipe suggestions**
*As a user, I want recipes that use my ingredients and match my health goals so that cooking is aligned with my nutrition.*
- Short ranked list of recipes (not an endless wall), each with a spoiler-safe **"why this fits your goals right now"** explanation referencing nutrient targets and ingredient synergy.
- One-tap accept/save; rejected recipes refine the set in-session.
- Filters: prep time, difficulty, cuisine type, appliances available.

**E2 — Optimization mode toggle**
*As a user, I want to choose between nutrient-maximizing and comfort-cooking modes so that I get the experience I need.*
- A **Optimize Nutrition ↔ Comfort & Familiar** toggle biases results; the app also learns each user's natural balance and defaults accordingly.

**E3 — Recipe modification suggestions**
*As a user, I want to improve an existing recipe I love so that it fits my dietary goals better.*
- Input any recipe; the app identifies nutritional weaknesses and suggests targeted substitutions (e.g., "swap white rice for cauliflower rice to reduce glycemic load by 40%") with impact preview.

### Epic F — Household & Group Meal Planning *(Phase 1)*

**F1 — Household dietary merging**
*As a household cook, I want meal recommendations that work for everyone's dietary restrictions so that I cook one meal, not three.*
- User creates a household profile with per-member dietary constraints (allergies, preferences, restrictions); the app applies a strict "works for everyone" filter plus a **satisfaction-maximizing** objective (highest combined enjoyment across all profiles).
- Output explains why a recipe suits the full household.
- (Full collaborative planning flow ships in Phase 2 — see §7.)

### Epic G — Recipe Library & Meal History *(Phase 1)*

**G1 — Recipe library**
*As a user, I want to save recipes and see my cooking history so that I can plan and revisit.*
- Save/unsave recipes; mark as cooked; add personal notes; history view with nutritional summary over time.

**G2 — Meal plan builder**
*As a user, I want to plan meals for the week so that I can shop and prep efficiently.*
- Drag-and-drop weekly meal planner; auto-generate shopping list from planned meals; nutritional week-view (are you hitting your macro and micronutrient goals across the week?).

### Epic H — Account, Settings & Privacy *(Phase 1)*

**H1 — Transparent health data controls**
*As a user, I want clear control over my health data so that I can trust the app with sensitive information.*
- Granular consent: personalization on/off, health-goal data on/off, analytics participation on/off — each with graceful degradation, not a broken app.
- Health data export and deletion; clear, plain-language privacy explanations framed around health data sensitivity (see §9).
- Explicit disclaimer: "Recommendations are informational only and not a substitute for professional medical or dietitian advice."

---

## 7. Phased Roadmap

### Phase 1 — MVP (mobile-first, iOS + Android)
**Goal:** prove the nutritional intelligence model + standout onboarding drive genuine, habitual cooking decisions.
**Scope:** nutritional metric taxonomy and capture (Epic B), smart-skip onboarding (Epic A), ingredient input with barcode scan and text (Epic C), comprehensive nutritional analysis with cooking-method impact and synergy alerts (Epic D), goal-aligned recipe recommendations with optimization toggle (Epic E), household dietary merging (Epic F), recipe library and meal plan builder (Epic G), account + privacy controls (Epic H), on-demand food data ingestion and anonymous analytics (§9).

### Phase 2 — Social & Collaborative Cooking
**Goal:** turn meal planning into a shareable ritual that spreads through health communities and households.
**The mechanic (full spec):**
1. **Create a meal plan session** for a specific occasion ("Sunday family lunch," "weekly meal prep").
2. **Invite** household members or friends via shareable link, WhatsApp/iMessage, or in-app. **Guests can contribute without a full account** (lightweight web session); nudged to sign up after.
3. **Contribute & narrow:** members nominate meals, flag dietary conflicts, vote on options — with smart **tie-breakers** (nutritional balance across the week, host preference, random spin).
4. **Recipe card reveal:** a shareable, visually rich recipe card designed for Instagram/WhatsApp.
5. **Shopping list collaboration:** shared, real-time shopping list with household member assignment.
- **Built-in virality:** shareable ingredient-analysis cards ("Did you know this combo boosts iron absorption by 3x?"), no-download guest participation, streak tracking for consistent meal planners.

### Phase 3 — Health Integration & Wearables
**Goal:** close the feedback loop between food choices and measurable health outcomes.
**Scope:** Apple HealthKit and Google Health Connect integration (steps, heart rate, sleep, blood glucose via compatible devices); manual lab-result upload (PDF parsing for CBC, lipid panel, HbA1c) to personalize recommendations; **condition-aware modes** (diabetic-friendly, heart-healthy, IBS-low-FODMAP, PCOS-supportive); wearable-signal-informed meal timing ("your sleep data suggests low magnesium — here are dinner options").

### Phase 4 — Cross-Cultural & Regional Cuisine
**Goal:** help users discover nutritionally rich meals from cuisines they haven't explored.
**Scope:** surface cross-cultural recipes matched to nutrition profile (e.g., Ayurvedic ingredient pairings, Japanese longevity-diet patterns, Mediterranean anti-inflammatory staples); honor regional ingredient availability (what's seasonal and accessible in Bengaluru vs. London vs. Chicago); **cultural-context tags** and curated "nutritional gems" by cuisine; respect that unfamiliar ingredient sourcing is itself a friction input.

### Phase 5 — Professional & Clinical Expansion
**Goal:** extend the platform to dietitian-supervised care and institutional use. Proposed features, with rationale and rough effort/impact (build the highest-leverage first):

| Feature | Why it matters | Impact | Effort |
|---|---|---|---|
| **Dietitian dashboard** | Professionals manage patient meal plans and review adherence data within the app. | High | Med–High |
| **Longitudinal nutrition journal** | Tracks nutrient trends over months; identifies patterns ("low iron every winter"). | High | Med |
| **AI meal coaching** (chat interface) | "What can I substitute for eggs in this recipe if I'm also low on B12?" | High | Med |
| **Grocery & meal-kit integration** | Deep-link to Instacart, BigBasket, Ocado; order ingredients directly from meal plan. | Med–High | Med–High |
| **"Nutrition Wrapped"** — shareable taste personality | Annual summary of nutritional patterns and health improvements; seasonal viral loop. | Med | Low–Med |
| **Accessibility-first input** | Voice-first ingredient entry, screen-reader-optimized analysis cards. | High | Med |
| **Restaurant & takeaway mode** | Analyze restaurant menus by dish for nutritional fit, with ordering suggestions. | Med | High |
| **Pediatric & family mode** | Age-appropriate nutrient targets for children; school-lunch planner. | Med–High | High (regulatory) |

**Recommended near-term picks:** dietitian dashboard, longitudinal journal, AI meal coaching, and grocery integration — highest leverage on retention and clinical trust at moderate cost.

---

## 8. Non-Functional Requirements

Performance, scalability, offline behavior, accessibility (WCAG 2.2 AA), localization/i18n, security, privacy-by-design, telemetry, and platform parity (web/iOS/Android) all apply. Because the app handles **sensitive health data**, apply heightened security standards throughout: encrypt health data at rest and in transit, enforce JWT expiry and refresh, isolate health data from analytics pipelines, and comply with HIPAA-adjacent best practices even where not legally mandated.

**Next.js (Web) specifics:** statically generate recipe, ingredient guide, and public meal-plan pages at build time (SSG) for maximum SEO indexability and Hostinger-compatible static hosting; use ISR (Incremental Static Regeneration) for nutritional data pages that update periodically; enforce a Core Web Vitals budget (LCP < 2.5s, CLS < 0.1); implement Open Graph metadata on all shareable pages so shared links render rich previews in WhatsApp and social feeds; progressively enhance toward a PWA for installability before the Flutter app ships.

**Flutter (Mobile) specifics:** enforce a cold-start budget (< 3s to first meaningful interaction on mid-range Android); use lazy route loading to minimize initial bundle; handle offline gracefully — cached pantry and saved recipes must work fully offline, with a clear "reconnect to sync" state for analysis requiring API calls.

**Node.js API specifics:** typed end-to-end with TypeScript; use connection pooling for MySQL on Hostinger VPS; structure for horizontal scaling behind a reverse proxy (Nginx); separate worker processes for async ingestion jobs (bioavailability derivation, NLP tagging) so they don't block request-response latency.

**Hostinger deployment:** VPS with Nginx as reverse proxy; PM2 for Node process management and zero-downtime restarts; MySQL hosted on the same VPS initially, with a migration path to a managed DB service as load grows; SSL via Let's Encrypt. **Launch markets are USA, India, and UK** — design i18n, regional food databases, data-residency handling, and measurement unit toggling (metric/imperial) for that expansion from the start.

---

## 9. Data & Privacy

**Food data ingestion (incremental, on-demand).** When a user inputs an ingredient not in the local cache, the app fetches normalized nutritional data from the **primary provider (USDA FoodData Central)**, supplements with regional entries (**Open Food Facts**, Indian food composition databases), then stores a canonical nutritional record. Cooking-method and bioavailability derivation runs **asynchronously** (rule-based engine + NLP over validated nutritional research). Implementation requirements: a **provider-abstraction layer** so sources are swappable; **caching with TTLs** (long for stable nutritional data, shorter for seasonal/regional availability); **rate-limit handling** via job queue with backoff; **de-duplication** through canonical ingredient ID mapping; and **licensing/attribution compliance** per each provider's terms (USDA data is public domain; Open Food Facts requires attribution under ODbL).

**Anonymous aggregate analytics.** To power the recommendation engine, the app collects de-identified **meal-decision events** tagged with a **coarse age band** (not date of birth), **coarse region** (not precise GPS unless opted in), **dietary style cohort**, device class, chosen recipe, its nutritional vector, and health-goal context. These roll up into **cohort statistics** ("users with protein-gain goals in the 25–34 band in India frequently pair lentils with quinoa on weekday evenings"). Privacy requirements: **no PII or health identifiers in the analytics store**; **separate analytics identifiers from account identity**; enforce a **k-anonymity threshold** before any cohort stat is usable; rotate/hash identifiers; define **retention windows**; **opt-in** for precise location and health-data personalization, **opt-out** for analytics — each with graceful degradation. Health behavioral signals must **never** be linked to an identity or sold. Comply with **GDPR (UK)**, **CCPA/CPRA (US)**, **India's DPDP Act 2023** (consent, data-principal rights, fiduciary obligations), and **app-store health-data privacy labels**. Follow **privacy-by-design** throughout, with particular care for health data as a sensitive category.

**Recommendation engine.** A **hybrid** model combines: **content-based** matching (recipe nutritional vector vs. user health profile), **collaborative filtering** (anonymized cohorts of similar dietary profiles), a **context model** (health goals, time of day, energy level, pantry state), and an **optimization policy layer** (nutrient-gap closing, ingredient synergy, cooking-method preference). **Solo** output ranks for the individual's baseline blended with the current-context target. **Household** output merges profiles using a strict dietary-constraint filter plus a satisfaction-maximizing objective. **Cold-start** is handled by onboarding calibration and regional cuisine/population nutritional priors.

---

## 10. Technical & Integration Considerations

- **Web client:** Next.js (React) with SSG for public/shareable pages and client-side rendering for authenticated user sessions. LLM-assisted self-evaluation layer runs server-side (API route or edge function) to score recommendation quality before surfacing results. TypeScript throughout.
- **Mobile client:** Flutter single codebase (iOS + Android). Deep-link strategy via Universal Links (iOS) and App Links (Android) for shareable recipe and meal-plan URLs; offline-first with local SQLite cache syncing to the API on reconnect.
- **API:** Node.js (TypeScript) REST API; organized as feature modules (auth, ingredients, analysis, recipes, meal-plans, household, analytics); async worker queue (e.g., BullMQ + Redis or a lightweight in-process queue) for ingestion and NLP jobs.
- **Database:** MySQL on Hostinger VPS; normalized relational schema (users, dietary_profiles, ingredients, nutritional_data, recipes, meal_plans, household_members, user_ratings); migrations managed via a TypeScript migration tool (e.g., db-migrate or Prisma migrations).
- **Infrastructure:** Hostinger VPS; Nginx reverse proxy with SSL (Let's Encrypt); PM2 process manager for the Node API; Next.js static output served directly by Nginx or via Node server for ISR pages; scheduled cron jobs on the VPS for nutritional data refresh and cache TTL enforcement.
- **Integrations by phase:** USDA FoodData Central / Open Food Facts / barcode lookup API (Phase 1 ingestion); Apple HealthKit + Google Health Connect + lab-result PDF parsing (Phase 3); calendar + share-sheet / WhatsApp deep-links for virality (Phase 2); grocery platform APIs — Instacart, BigBasket, Ocado (Phase 5).
- **Authentication:** JWT access + refresh token rotation; web tokens stored in HttpOnly cookies (Next.js); Flutter tokens stored in flutter_secure_storage (Keychain on iOS, Keystore on Android) — never localStorage or SharedPreferences for credentials or health data.
- **Cross-cutting:** observability via structured logging (Node) + Flutter crash reporting; **regional data residency** (India DPDP may require in-country health-data storage — plan DB replication or separate instance early); documented health-data retention and deletion policy with user-triggered erasure.

---

## 11. Risks & Mitigations

- **Cold start / sparse health data** → onboarding calibration, regional cohort priors, general-guidelines fallback; never show an empty or useless app.
- **Food database coverage gaps** (regional Indian ingredients, hyperlocal produce) → multi-source federation, community contribution pipeline, manual dietitian curation for high-priority gaps.
- **Nutritional accuracy liability** → clear "informational only, not medical advice" disclaimer; cite sources per nutrient claim; flag low-confidence derivations; partner with registered dietitians for content validation.
- **Health data sensitivity / regulatory exposure** (DPDP/GDPR/CCPA/HIPAA-adjacent) → privacy-by-design, granular consent, health-data isolation in analytics, legal review per market, possible data localization for India.
- **Cooking-method bioavailability complexity** → start with well-validated high-impact rules (top 20 ingredient × method × nutrient combinations), expand iteratively; never overstate certainty.
- **Wearable data fragmentation (Phase 3)** → HealthKit and Health Connect as primary aggregators; graceful fallback to manual entry when wearable data is unavailable.
- **Household profile conflicts** (incompatible dietary restrictions, e.g., vegan + carnivore) → surface conflicts explicitly with clear flags; suggest compromise meals; never silently exclude a restriction.
- **Lab-result parsing accuracy (Phase 3)** → clearly mark parsed values as "user-reported, not verified"; never make clinical recommendations from unvalidated lab data.
- **Teen/minor handling** → enforce minimum age, conservative health-claim defaults, parental-consent flows; under-13 out of scope entirely.
- **Monetization tension with trust** → if ads or affiliate partnerships are chosen, never let commercial interests affect nutritional recommendations; firewall editorial from revenue logic.

---

## 12. Glossary — Nutritional & Culinary Metrics

Each metric describes both a **food/recipe** (derived) and a **user** (preferred target). Capture methods: **Explicit** (onboarding cards, post-meal reflections, sliders), **Behavioral** (recipe acceptance/rejection, repeat cooking, search patterns), **Derived** (nutritional databases, cooking-science research, NLP on recipes, anonymized crowd aggregates).

| Metric | Definition | Scale | How captured |
|---|---|---|---|
| **Macronutrient Balance** | Ratio of protein, carbohydrates, and fats; alignment with user's dietary goal. | Per-goal target range (g / % of calories) | Derived (database) + Explicit (goals) |
| **Micronutrient Density** | Concentration of vitamins and minerals relative to calories; how "nutrient-rich" a food is. | 1–5 (low to very high) | Derived (USDA data) |
| **Bioavailability Score** | How much of a nutrient the body can actually absorb, given form, cooking method, and ingredient pairings. | 1–5 | Derived (cooking-science rules + research) |
| **Glycemic Load** | Impact on blood sugar, accounting for both glycemic index and serving size. | Low / Medium / High | Derived (GI database + serving quantity) |
| **Ingredient Synergy** | Degree to which ingredient combinations enhance each other's nutrient absorption. | Positive / Neutral / Blocking | Derived (rule-based + research) |
| **Anti-Nutrient Level** | Presence of compounds (oxalates, phytates, lectins, tannins) that reduce nutrient absorption. | Tag set + 1–5 | Derived (research) + Explicit (mitigation checked) |
| **Satiety Index** | How filling the meal is relative to its calorie content; relevant for appetite and weight management. | 1–5 | Derived (fiber, protein, water content) |
| **Inflammatory Load** | Net pro- vs. anti-inflammatory profile of ingredients (omega-3/6 ratio, antioxidants, refined sugars). | Anti-inflammatory ↔ Pro-inflammatory (7-pt) | Derived (research + NLP) |
| **Prep Complexity** | Time, skill, and equipment required; friction to actually cooking the meal. | Quick & Easy / Moderate / Advanced | Derived (recipe metadata) + Explicit |
| **Cuisine & Cultural Origin** | Culinary tradition and regional identity; feeds cross-cultural discovery. | Tag set | Derived (metadata) + Explicit |
| **Allergen Profile** | Presence of common allergens (gluten, dairy, nuts, soy, shellfish, eggs, sesame). | Tag set (binary per allergen) | Derived (database) + Explicit (user flags) |
| **Dietary Compatibility** | Compliance with named dietary patterns (vegan, keto, Paleo, low-FODMAP, Mediterranean, etc.). | Tag set (binary per pattern) | Derived (ingredient composition) |
| **Seasonal Availability** | Whether ingredients are in season in the user's region; freshness and cost proxy. | In-season / Near-season / Off-season | Derived (region + month) |
| **Environmental Impact** | Estimated carbon footprint and water usage of the ingredient set; sustainability signal. | 1–5 (low to very high impact) | Derived (life-cycle assessment data) |
| **Comfort vs. Nourishment** | Spectrum from familiar, emotionally satisfying food to clinically optimal eating. | Comfort ↔ Nourishment (7-pt) | Explicit (user toggle) + Behavioral (repeat acceptance) |

---

*End of PRD v0.1. Resolve the open questions in §5 (especially monetization model, health-data regulatory strategy, and regional food database sourcing) before committing engineering scope.*
