# Build a cross-platform app that exemplifies progressive disclosure

## Role
Act as a senior product engineer and UX designer. Build a polished web and mobile
application whose core design principle is *progressive disclosure*: show the user
only what they need in the moment, and reveal complexity gradually, on demand.

## Product
Build [SWAP IN YOUR DOMAIN — example: a personal task manager called "Tier"].
The app lets users [core job — e.g. capture tasks and organize them into projects].
Assume ~80% of users do the simple version of the task most of the time, while a
minority need advanced control. Make the simple path effortless and the advanced
path discoverable but tucked out of the way.

## Core principle (non-negotiable)
Apply progressive disclosure on every screen:
- Default views expose the common ~80% of actions and fields. Advanced options live
  exactly one deliberate step deeper — an inline expander, a "More" affordance, or a
  secondary screen — never on first contact.
- Smart defaults must let a user complete the core task without ever opening the
  advanced layer.
- No walls of fields, buttons, or settings. If a screen feels dense, push the
  secondary material down a level.
- Disclosure must be *reversible and obvious*: clear labels ("Advanced", "Show more"),
  visible state (expanded vs. collapsed), and an easy way back.

## Key flows that must demonstrate the pattern
1. **Quick create vs. full detail.** A one-line quick-add (just a title) that creates a
   valid item instantly. An expand control reveals due date, priority, tags, notes,
   subtasks, recurrence — none required.
2. **Item detail.** Opens showing essentials; advanced fields (custom fields, history,
   sharing/permissions) sit behind a collapsed "Advanced" section.
3. **Settings.** A short "Basic" view covering what most people change, plus a clearly
   separated "Advanced settings" area for the rest.
4. **Onboarding.** Reveal features in context as the user needs them rather than a
   long upfront tour or a giant form.

## Cross-platform requirements
- **Web:** responsive layout; use hover/expanders and side panels where they aid
  disclosure. Keyboard accessible throughout.
- **Mobile:** touch-first; use bottom sheets, accordions, and "More" tabs instead of
  hover. Tap targets ≥ 44px. Respect safe areas and one-handed reach.
- Share UI logic/components across platforms; the disclosure behavior should feel
  consistent even where the affordances differ.

## Guard against the main failure mode
The risk of progressive disclosure is poor discoverability. So:
- Never bury anything genuinely important or frequently used.
- Give every hidden region a descriptive trigger label and a count/preview where it
  helps (e.g. "Advanced (3)").
- Ensure all disclosed content is reachable and announced for screen readers
  (proper aria-expanded, focus management, semantic headings). Meet WCAG AA.

## Tech (adjust to your stack)
- Suggested: React + TypeScript on web, React Native (or shared design system) on
  mobile; Tailwind or a token-based design system for consistent spacing/type.
- Use real component state for expand/collapse (no full page reloads).
- Include lightweight tests for the create flow and the expand/collapse interactions.

## Deliverables
- Running web app and mobile app (or responsive PWA if specified).
- A shared component library including a reusable `<Disclosure>` / expander primitive.
- A short README explaining where progressive disclosure is applied and why.

## Acceptance criteria
- A first-time user can complete the core task in the simple view without touching any
  advanced control.
- Every advanced option is reachable in exactly one deliberate step from its context.
- The default screens are visibly uncluttered; no screen dumps all options at once.
- Disclosure interactions are fully keyboard- and screen-reader-accessible.