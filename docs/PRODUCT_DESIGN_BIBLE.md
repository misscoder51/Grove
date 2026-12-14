# Product Design Bible

## Accountability Tracker Platform

**Version:** 1.0
**Author:** Creative Director & Head of Product Design
**Status:** Canonical — All future design work derives from this document.

---

# Part I — Brand

---

## 1. Brand Story

This application was born from a simple observation: the most productive environments in human history have never been digital. They have been libraries. Studios. Desks shared with a trusted friend. Rooms where someone else's quiet presence gave you permission to focus.

The digital world destroyed this. It replaced quiet rooms with notification hell. It replaced trusted friends with algorithmic feeds. It replaced focused silence with infinite scroll.

This product is a return. Not to the past, but to the principles the past understood. That presence matters. That silence is productive. That being witnessed by someone you respect is the oldest form of accountability.

The brand does not shout. It does not perform. It sits with you, like a well-worn notebook on a clean desk, and waits for you to begin.

---

## 2. Brand Values

**Quietude.** We believe silence is a feature, not a bug. Every element of the product should lower the user's cognitive volume.

**Honesty.** We do not manipulate. We do not gamify beyond what is natural. The data is real. The progress is real. The streaks are real. We never inflate.

**Craft.** Every pixel is placed with intention. We are not fast and iterative at the expense of beauty. We ship things we are proud to sign our names on.

**Warmth.** Technology tends toward coldness. We tend toward wood, lamplight, and handwritten notes. The product should feel like it was made by people who care about people.

**Restraint.** What we choose not to build is as important as what we build. We say no to features that compromise focus. We say no to patterns that optimize for time-in-app.

---

## 3. Brand Personality

If this product were a person, it would be:

- A librarian who remembers your name and quietly places relevant books on your desk.
- Not a personal trainer screaming at you to push harder.
- Not a life coach selling you a course.
- Not a Silicon Valley app begging you to invite your friends.

It speaks when it has something worth saying. It is comfortable with silence. It is gently confident. It does not need validation.

---

## 4. Brand Voice

**Conversational but unhurried.** Like a letter from a thoughtful friend, not a marketing email.

**Specific, never vague.** "You completed 47 minutes of focused reading" — not "Great job today!"

**Occasionally witty, never performative.** Wit should feel natural, like it slipped out. It should never feel like a copywriter tried to be clever.

**Encouraging without patronizing.** "Still time for 20 minutes today" — not "You can do it! 💪"

**No exclamation marks in primary UI copy.** Exclamation marks create urgency. This product rejects urgency. The only acceptable exception is a celebratory moment (completing a 30-day streak).

---

## 5. Brand Tone Spectrum

| Context | Tone |
|---|---|
| Onboarding | Warm, welcoming, clear |
| Empty states | Gently inviting, never guilt-inducing |
| Reminders | Conversational, sometimes lightly wry |
| Error states | Honest, calm, helpful |
| Achievements | Satisfied, understated pride |
| Analytics | Neutral, factual, clean |
| Settings | Functional, minimal |

---

## 6. Brand Adjectives

These twelve words define the brand. Every design decision must pass through them. If a design does not embody at least three of these adjectives, it does not belong.

**Calm. Warm. Honest. Quiet. Crafted. Intentional. Grounded. Organic. Restrained. Confident. Human. Enduring.**

---

## 7. Logo Direction

The logo should be a **wordmark** — the product name set in a carefully chosen or custom-modified typeface. No symbol, no icon, no mascot.

**Rationale:** The most enduring brands in tools and craft — Braun, Leica, Moleskine, Muji — rely on typographic identity. A wordmark communicates maturity and confidence. It says: "We do not need a cartoon mascot to be remembered."

**Characteristics:**
- Based on a humanist sans-serif with subtle personality. Not geometric. Not grotesque.
- Slight optical adjustments to letter spacing that make it feel hand-set, not generated.
- Lowercase. All lowercase communicates approachability without sacrificing professionalism. It removes the formality that uppercase imposes.
- The wordmark should feel equally comfortable printed on the spine of a leather notebook and displayed as a 24px mobile header.

**What to avoid:** Gradients. Drop shadows. Abstract shapes. Anything that looks like a SaaS startup logo generator output.

---

## 8. Naming Philosophy

The product name (once finalized) should follow these principles:

- **One or two syllables.** Easy to say, easy to remember, easy to search.
- **Evocative, not descriptive.** The name should suggest a feeling, not describe a function. "Headspace" does not describe meditation. "Linear" does not describe project management. The name should work the same way.
- **No compound words.** Not "FocusMate" or "StudyBuddy" or "AccountaBuddy." These feel juvenile and disposable.
- **Real word or invented word.** Either a real English word given new context (like "Notion" or "Arc") or a coined word with phonetic warmth (like "Figma" or "Miro").

---

## 9. Illustration Philosophy

Illustrations are used **sparingly and only in moments of emotional transition** — onboarding, empty states, and milestone celebrations.

**Style:** Organic line drawings with a single accent color wash. The lines should feel hand-drawn — not perfect vector paths, but strokes with slight weight variation, as if drawn with a felt-tip pen on good paper.

**Subject matter:** Abstract representations of focus and presence. A desk with a single lamp. Two chairs facing each other. An open notebook. Rain on a window. Never people with faces — the user should project themselves into the scene.

**When to use:**
- Onboarding: Yes. Three to four illustrations guiding the user through the philosophy.
- Empty states: Yes. A gentle illustration with an inviting prompt. "Start your first session" beneath a drawing of a quiet desk.
- Celebrations: Sparingly. A streak milestone (7 days, 30 days) may include a subtle illustration.
- Reminders: No. Reminders are text-only. An illustration in a push notification would feel infantile.

**When NOT to use:**
- Never in the active session screen. The session screen is pure function.
- Never as decoration. Every illustration must communicate something the text alone cannot.

---

## 10. Photography Philosophy

Photography is not used in the product interface. This is a deliberate decision.

**Rationale:** Photography introduces visual noise, cultural specificity, and emotional manipulation. Stock photography is the single fastest way to make a product feel generic. Original photography is expensive and difficult to maintain across updates.

The only photography in the product ecosystem is **the user's own avatar** — and even this is displayed small, circular, and muted. The product's visual identity relies entirely on typography, color, space, and illustration.

**Marketing exception:** The marketing website and app store listing may use carefully art-directed photography — always depicting environments (desks, libraries, rain, notebooks), never depicting people using phones.

---

## 11. Icon Philosophy

**Style:** Outlined, with rounded terminals and joins. Not filled. Not duotone.

**Stroke width:** 1.5px consistently across all icons at a 24×24px reference size. This weight is thin enough to feel refined but thick enough to remain legible at small sizes and on low-density screens.

**Corner treatment:** Rounded caps and joins, matching the corner radius philosophy of the broader design system. No sharp corners on icons. Sharp corners create visual tension. Rounded corners communicate softness and approachability.

**Grid:** All icons are designed on a 24×24px grid with 2px padding (20×20px live area). This ensures consistent optical weight regardless of the icon's shape.

**Consistency rules:**
- Every icon in the set must feel like it belongs to the same family. If you lay all icons on a single sheet, they should appear to have been drawn by the same hand.
- Metaphors must be universal. No culturally specific symbols. A "home" icon is a house. A "settings" icon is a gear or sliders. Do not be clever with icon metaphors — clarity over creativity.
- Icons are never decorative. Every icon represents an action or a concept. If an icon exists, it is tappable or it labels something.

**Animation:** Icons may animate on state change (e.g., a play icon morphing into a pause icon). These animations are 200ms, ease-in-out, and involve only the paths within the icon — the icon container never moves or scales.

---

# Part II — Design Language

---

## 12. Color System

### Philosophy

The color palette is derived from natural materials: **stone, ink, parchment, amber, moss, clay, and dusk.** These are the colors of libraries, wooden desks, and quiet mornings. They are warm, muted, and grounded. No color in this palette exists simply because it is "on trend." Every color solves a specific functional or emotional problem.

### Dark Mode (Default)

Dark mode is the default because the product is used during deep work, often in the evening, often for extended periods. A dark interface reduces eye strain, preserves battery on OLED displays, and creates the visual metaphor of a quiet room at night.

| Token | Hex | Usage | Rationale |
|---|---|---|---|
| `bg-primary` | `#121110` | App background | Near-black with a warm brown undertone. Not pure black (`#000`), which feels lifeless on OLED. The warmth evokes dark wood or a dimly lit room. |
| `bg-secondary` | `#1C1A18` | Cards, surfaces, panels | One step lighter. Creates depth without visible borders. Like a wooden shelf against a dark wall. |
| `bg-tertiary` | `#262320` | Elevated surfaces, modals | Another step lighter. Used for elements that float above the surface — modals, dropdowns, tooltips. |
| `border-primary` | `#2E2A27` | Card borders, dividers | Barely visible. Borders should whisper, not shout. They define structure without drawing attention. |
| `border-secondary` | `#3A3533` | Active/focused input borders | Slightly more visible for interactive element boundaries. |
| `text-primary` | `#E8E0D6` | Headings, primary content | Warm off-white. Like aged paper under lamplight. Not pure white (`#FFF`), which is harsh against dark backgrounds and feels clinical. |
| `text-secondary` | `#9C9490` | Descriptions, metadata, captions | Muted warm gray. Recedes behind primary text to create clear hierarchy. Meets WCAG AA contrast on `bg-primary`. |
| `text-tertiary` | `#6B6360` | Placeholder text, disabled labels | Lowest text hierarchy. Used only for content that is intentionally de-emphasized. Meets WCAG AA for large text. |
| `accent-primary` | `#D4A574` | Primary actions, active states, links | **Warm amber.** The signature color of the product. Inspired by candlelight, aged brass, and honey. It is warm, inviting, and distinct from every major productivity app (which universally defaults to blue, purple, or green). Amber says: "This is a place of warmth, not a corporate tool." |
| `accent-secondary` | `#B8845A` | Hover/pressed state of accent | A deeper amber. Provides visual feedback on interaction without introducing a second hue. |
| `accent-muted` | `rgba(212, 165, 116, 0.12)` | Accent background tint | A transparent wash of the accent color used for selected states, active tabs, and subtle highlights. Never opaque — always a whisper. |
| `success` | `#8BA888` | Goal completed, streak maintained, positive feedback | **Sage green.** Muted and organic, like moss on stone. Not the saturated green of GitHub or Forest. This green does not scream "achievement" — it quietly affirms. |
| `success-muted` | `rgba(139, 168, 136, 0.12)` | Success background tint | |
| `warning` | `#C9A86C` | Approaching deadline, streak at risk | **Warm ochre.** Like sun-bleached clay. Noticeably different from the accent amber but in the same warm family. Alerts without alarming. |
| `warning-muted` | `rgba(201, 168, 108, 0.12)` | Warning background tint | |
| `error` | `#B07070` | Failed validation, connection errors | **Dusty rose.** Not aggressive red. Aggressive red triggers a fight-or-flight stress response. This product never induces stress. Dusty rose communicates "something needs attention" without panic. |
| `error-muted` | `rgba(176, 112, 112, 0.12)` | Error background tint | |

### Light Mode

Light mode mirrors the emotional qualities of the dark palette but recontextualizes them for bright environments (outdoor use, daytime preference, accessibility needs).

| Token | Hex | Usage |
|---|---|---|
| `bg-primary` | `#F5F0EB` | App background — warm parchment, not clinical white |
| `bg-secondary` | `#FFFFFF` | Cards and surfaces — true white lifts cards off the warm background |
| `bg-tertiary` | `#EDE7E1` | Inset areas, secondary panels |
| `border-primary` | `#DDD6CE` | Card borders, dividers |
| `border-secondary` | `#C8BFB6` | Focused input borders |
| `text-primary` | `#1C1A18` | Same dark warm tone from dark mode's `bg-secondary` |
| `text-secondary` | `#6B6360` | |
| `text-tertiary` | `#9C9490` | |
| `accent-primary` | `#B8845A` | Slightly deeper amber for contrast on light backgrounds |
| `success` | `#5E8A5A` | Deeper sage for contrast |
| `warning` | `#A68540` | Deeper ochre for contrast |
| `error` | `#9B5555` | Deeper rose for contrast |

### Contribution Grid Colors

The contribution grid does NOT use green. It uses the **accent amber palette** in five intensity levels:

| Level | Dark Mode Hex | Meaning |
|---|---|---|
| Empty | `#1C1A18` | No activity (matches surface color — the empty square is invisible, not punishing) |
| Level 1 | `rgba(212, 165, 116, 0.20)` | Minimal progress |
| Level 2 | `rgba(212, 165, 116, 0.40)` | Partial progress |
| Level 3 | `rgba(212, 165, 116, 0.65)` | Significant progress |
| Level 4 | `#D4A574` | Goal fully completed — full amber |

**Rationale:** Using the brand's accent color for the grid makes it uniquely identifiable. A glance at a screenshot instantly communicates "this is the accountability app" without needing a logo. Green grids belong to GitHub. Amber grids belong to us.

### Theme Switching

The application respects the operating system's theme preference by default. The user may override this in settings. The transition between themes is a 300ms crossfade on the background color only — no flash, no jarring repaint. Content fades smoothly between palettes.

---

## 13. Typography

### Typeface Selection

**Primary typeface (UI): A humanist sans-serif.** Direction: typefaces in the family of **Instrument Sans, General Sans, Satoshi, or DM Sans.** The final selection should have:
- Slightly rounded terminals (warmth, approachability).
- Open apertures (legibility at small sizes, especially on mobile).
- A generous x-height (readability in compact layouts).
- Multiple weights (Regular 400, Medium 500, Semibold 600 — never Bold 700 in the UI; bold is visually aggressive).

**Why humanist sans-serif and not geometric or grotesque:**
- Geometric sans-serifs (Futura, Circular, Poppins) feel cold and mechanical. They are optimized for fashion brands, not warm productivity tools.
- Grotesque sans-serifs (Helvetica, Inter, SF Pro) feel institutional and corporate. They are excellent default choices but carry no personality.
- Humanist sans-serifs (the Gill Sans/Frutiger lineage) have calligraphic roots that introduce subtle warmth and character. They feel human, which aligns with the brand personality.

**Monospace typeface (Timer display): A monospace with character.** Direction: **JetBrains Mono, IBM Plex Mono, or Berkeley Mono.** Used exclusively for the timer numerals and the analytics data points. Monospace communicates precision and honesty — the timer is counting real seconds, and the data is real data.

### Type Scale

The type scale follows a **1.250 ratio (Major Third)** — a tighter scale than the popular 1.333 (Perfect Fourth) because the application is information-dense on mobile and needs clear hierarchy without dramatic size jumps.

| Token | Size | Weight | Line Height | Usage |
|---|---|---|---|---|
| `display` | 32px | Semibold 600 | 1.2 | Hero numbers only: streak count, timer display |
| `heading-1` | 24px | Semibold 600 | 1.3 | Screen titles: "Today", "Progress", "Analytics" |
| `heading-2` | 20px | Medium 500 | 1.35 | Section headings within a screen |
| `heading-3` | 17px | Medium 500 | 1.4 | Card titles, dialog titles |
| `body` | 15px | Regular 400 | 1.55 | Primary body text, descriptions, chat messages |
| `body-small` | 13px | Regular 400 | 1.5 | Secondary descriptions, metadata |
| `label` | 13px | Medium 500 | 1.3 | Button text, input labels, tab labels |
| `caption` | 11px | Medium 500 | 1.4 | Timestamps, chart labels, tertiary metadata |
| `timer` | 48px | Regular 400 (Mono) | 1.0 | Active session timer — the largest text in the app |
| `timer-small` | 20px | Regular 400 (Mono) | 1.0 | Timer in cards, room participant timers |

### Readability Decisions

- **15px body text, not 14px.** On mobile screens held at arm's length, 14px requires squinting. 15px is the minimum comfortable reading size and aligns with Apple's recommendation for body text in iOS.
- **Line height 1.55 for body text.** This is more generous than the typical 1.4–1.5. The product values calm — generous line height creates visual breathing room and reduces the feeling of information density.
- **No bold (700) in the UI.** Semibold (600) is the maximum weight. Bold text creates visual urgency and competition between elements. The interface should never feel like it is shouting.
- **Letter spacing: default for all sizes.** No custom tracking. The chosen typeface should have optical spacing that works without adjustment. Custom letter spacing is a sign that the wrong typeface was selected.

---

## 14. Spacing System

### Base Unit: 4px

All spacing derives from a 4px base unit. Every margin, padding, gap, and offset is a multiple of 4.

| Token | Value | Usage |
|---|---|---|
| `space-1` | 4px | Minimum spacing. Icon-to-label gap. Tightest relationship. |
| `space-2` | 8px | Inline element spacing. Badge padding. Compact lists. |
| `space-3` | 12px | Standard inner padding for small components (chips, tags). |
| `space-4` | 16px | Standard card padding. List item vertical padding. Input padding. |
| `space-5` | 20px | Section gap within a card. Group separation. |
| `space-6` | 24px | Screen-edge horizontal padding (mobile). Card gap in grids. |
| `space-8` | 32px | Major section separation within a screen. |
| `space-10` | 40px | Screen section separation. Breathing room between distinct content blocks. |
| `space-12` | 48px | Top-of-screen padding below navigation. |
| `space-16` | 64px | Maximum spacing. Used only for dramatic visual separation. |

### Spacing Philosophy

**"When in doubt, add more space."** White space is not wasted space. It is the primary mechanism for creating the "calm and expensive" feeling. Dense interfaces feel anxious. Spacious interfaces feel considered. The app should feel like every element was placed by someone who was not in a hurry.

**Consistent internal padding:** Every card-like container uses `space-4` (16px) internal padding. No exceptions. Inconsistent padding is the most common cause of a design feeling "off" even when individual elements look correct.

**Horizontal screen margins:** 24px on mobile. This is wider than the platform default (16px on iOS, variable on Android) and contributes to the premium feel. Content does not stretch to the edges. It floats within comfortable margins, like text on a well-designed book page.

---

## 15. Corner Radius Philosophy

| Token | Value | Usage |
|---|---|---|
| `radius-sm` | 6px | Small elements: tags, badges, input fields |
| `radius-md` | 10px | Medium elements: cards, buttons, dropdowns |
| `radius-lg` | 14px | Large elements: modals, bottom sheets |
| `radius-xl` | 20px | Extra large: image containers, contribution grid cells |
| `radius-full` | 9999px | Circular: avatars, FABs, status indicators |

**Philosophy:** Corners are rounded but not excessively so. The radii are large enough to feel soft and organic (not the 2-4px of enterprise software) but small enough to feel intentional (not the 24px+ pill shapes of bubbly consumer apps). The goal is a radius that feels like sanded wood — smooth and natural, but clearly shaped with purpose.

**Consistency rule:** Nested radii follow the **inner radius = outer radius − padding** rule. If a card has `radius-md` (10px) and `space-4` (16px) padding, a nested element inside it uses `radius-sm` (6px) at most. This prevents the visual awkwardness of a large-radius element inside a container with mismatched curvature.

---

## 16. Shadow and Depth Philosophy

### Elevation System

The application uses a **subtle, warm shadow system** with only three levels. More than three levels creates visual confusion on mobile screens.

| Level | Shadow | Usage |
|---|---|---|
| `elevation-0` | None | Flat elements. Cards that are differentiated by background color only. The default state. |
| `elevation-1` | `0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)` | Lightly raised elements: cards on scroll, sticky headers. |
| `elevation-2` | `0 4px 12px rgba(0, 0, 0, 0.12), 0 2px 4px rgba(0, 0, 0, 0.08)` | Floating elements: modals, bottom sheets, dropdown menus, tooltips. |

**Philosophy:** Shadows are nearly invisible. They are felt more than seen. In dark mode, shadows are almost imperceptible — depth is communicated primarily through background color stepping (`bg-primary` → `bg-secondary` → `bg-tertiary`). In light mode, shadows become slightly more pronounced to compensate for the reduced color contrast between surfaces.

**No colored shadows.** No shadow should ever use the accent color or any chromatic tint. Colored shadows are a trend that introduces visual noise and ages poorly.

---

## 17. Grid and Layout System

### Mobile (Primary)

- **Single column layout.** Mobile screens display one content column that fills the available width minus horizontal margins (24px per side).
- **Bottom navigation bar.** Five tabs: Home, Session, Progress, Friends, Profile. The bottom bar uses `bg-secondary` and is 56px tall with 12px icon size and 10px label text.
- **Full-bleed cards are prohibited.** Every card has horizontal margin. This prevents the interface from feeling like a wall of content.

### Tablet

- **Two-column layout.** A persistent sidebar (280px) appears on the left containing navigation. The main content area fills the remaining space, still constrained to a maximum content width of 680px, centered.
- **Bottom navigation disappears.** Navigation moves to the sidebar.

### Desktop

- **Three-zone layout.** Sidebar (260px) + Main content (max 720px, centered) + Contextual panel (320px, visible only when relevant — e.g., room participant list, friend activity feed).
- **Maximum content width: 720px.** Even on a 4K monitor, body content never stretches wider than 720px. Wide text lines are difficult to read. The excess space is simply background.

### Ultrawide

- **Same as desktop.** The extra space becomes background. The content area does not expand. This is intentional — the product does not reward larger monitors with more information. The focus is on depth of attention, not breadth of display.

---

## 18. Component Design Language

### Cards

Cards are the primary container for content. They use `bg-secondary` on a `bg-primary` background, `radius-md` corners, and `space-4` internal padding. Borders are optional — in dark mode, the color difference between `bg-primary` and `bg-secondary` provides sufficient contrast. In light mode, a `border-primary` 1px border is added.

Cards never have hover effects that add shadow. Hover is indicated by a subtle background color shift to `bg-tertiary` (a 150ms ease transition). This is calmer than a lifting/shadow effect.

### Buttons

**Primary button:** `accent-primary` background, `#121110` text (dark text on amber — high contrast). `radius-md`. Height: 44px (minimum touch target per Apple HIG). Text is `label` weight (Medium 500, 13px). No uppercase. No icons unless the icon replaces the label entirely.

**Secondary button:** Transparent background, `accent-primary` text, 1px `accent-primary` border. Same dimensions.

**Ghost button:** Transparent background, `text-secondary` text, no border. Used for tertiary actions only.

**Destructive button:** `error` background, `text-primary` text. Used only for irreversible actions (delete account, leave group).

**Button states:**
- Default: As described above.
- Hover: Background lightens by 8% (150ms ease).
- Pressed: Background darkens by 12%, scale 0.98 (100ms ease-out). The slight scale-down provides tactile feedback on touch devices.
- Disabled: 40% opacity. No pointer events.
- Loading: Text replaced by a small spinner (16px). Button width does not change (prevents layout shift).

### Inputs

- Height: 44px.
- Background: `bg-primary` (inset from card surface).
- Border: 1px `border-primary`. On focus: 1px `accent-primary`.
- Corner radius: `radius-sm`.
- Placeholder text: `text-tertiary`.
- Label above input: `label` style, `text-secondary`, `space-2` gap.
- Error state: Border becomes `error`. Error message appears below in `caption` style, `error` color.
- No floating labels. Floating labels reduce clarity when the field is filled. Static labels above the input are always visible.

### Lists

List items are 56px tall minimum, with `space-4` vertical padding. Content is vertically centered. A thin 1px divider (`border-primary`) separates items, indented to align with the text start (not full-width). The last item has no divider.

### Progress Bars

- Height: 6px. `radius-full`.
- Track: `bg-tertiary`.
- Fill: `accent-primary` with a subtle gradient from left (slightly lighter) to right (full accent).
- Animation: On value change, the fill animates to the new width over 400ms with an `ease-out` curve. No bounce. No overshoot.
- The fill never animates backward — if progress decreases (timer paused), it simply appears at the new position without animation.

### Timer Display

The timer is the most important visual element in the application. It is treated with the reverence of a Swiss watch face.

- Typeface: Monospace, `timer` size (48px), `text-primary`.
- Format: `HH:MM:SS` with leading zeros. The colon blinks gently (opacity oscillates between 1.0 and 0.3 on a 1-second cycle, eased sinusoidally). This single animation communicates "running" without distracting the eye.
- Below the timer: Current activity label in `body-small`, `text-secondary`. Below that: a thin progress bar showing progress toward today's goal.
- The timer is centered on the screen both horizontally and vertically during an active session. Everything else recedes.

### Contribution Grid

- Cell size: 12×12px with 3px gap.
- Cells have `radius-sm` (actually 2px at this scale — proportional to cell size).
- The grid reads left to right, bottom to top, with the most recent day in the bottom-right corner.
- Months are labeled above in `caption` style.
- Day labels (Mon, Wed, Fri) on the left in `caption` style.
- Tapping a cell reveals a tooltip showing the date and total focused time.
- The grid scrolls horizontally on mobile (showing ~16 weeks) with momentum scrolling.

### Charts

Analytics charts use the same amber accent palette. Line charts use a 2px stroke with no data point markers (markers create visual noise at scale). Bar charts use `radius-sm` on the top corners only. The Y-axis uses `caption` style in `text-tertiary`. The X-axis uses `caption` style in `text-secondary`.

Charts have no gridlines. Gridlines are visual noise. If precise values matter, they are shown as labels above the relevant data points.

---

# Part III — Motion

---

## 19. Animation Philosophy

**Purpose:** Every animation must answer the question: "What does this animation teach the user about the interface?" If it does not teach anything — if it is purely decorative — it is removed.

**Personality:** Animations are **natural and gravitational.** Elements move as if they have physical mass. They accelerate gently, decelerate gradually, and settle into their final position without bounce or overshoot. The motion language is inspired by objects on a desk — a notebook sliding to a stop, a pen rolling to rest. Not springs. Not elastic. Not playful.

**Duration philosophy:**
| Category | Duration | Curve |
|---|---|---|
| Micro (color, opacity) | 100–150ms | `ease` |
| Small (button press, toggle) | 150–200ms | `ease-out` |
| Medium (card expand, modal appear) | 250–350ms | `ease-in-out` |
| Large (screen transition, sheet slide) | 350–450ms | `cubic-bezier(0.32, 0.72, 0, 1)` — a custom curve that starts slowly and lands softly |

**Maximum animation duration:** 500ms. Any animation longer than 500ms feels like it is wasting the user's time. This product respects time.

---

## 20. Specific Animations

### Navigation and Screen Transitions

**Tab switching (mobile):** Content crossfades. The outgoing screen fades to 0 opacity while the incoming screen fades to 1 opacity, both over 250ms. No slide. No push. Slides imply a spatial hierarchy (forward/backward) that tabs do not have. A crossfade communicates "these are equal peers."

**Push navigation (deeper into a flow):** The new screen slides in from the right edge over 350ms with the custom deceleration curve. The outgoing screen shifts left by 30% and dims to 85% opacity. This communicates "we are going deeper."

**Back navigation:** The reverse. Current screen slides right and out. Previous screen slides in from the left, brightening from 85% to 100% opacity.

**Modal / Bottom sheet:** Slides up from the bottom edge over 350ms. A semi-transparent scrim (black at 40% opacity) fades in behind it over 250ms. Dismissal: slides down with velocity — if the user swipes down, the modal follows the finger and accelerates away when released.

### Button Animations

**Tap feedback (mobile):** Scale down to 0.97 over 100ms on press, scale back to 1.0 over 150ms on release. This is subtle enough to feel like a physical button depressing.

**Primary action completion:** After the action succeeds, the button briefly shows a checkmark icon (replacing the text) with a 200ms crossfade, then returns to its default state after 1 second. This provides confirmation without requiring a separate toast or alert.

### Session Start

When the user taps "Start Session":
1. The button pulses once (scale 1.0 → 1.03 → 1.0, 300ms).
2. The screen content (everything except the timer) fades to 30% opacity over 400ms.
3. The timer counter fades in at center screen over 300ms, offset by 100ms (staggered with the content fade).
4. The colon begins blinking.

**Message:** The world fades away. Only the timer remains. This is your time.

### Session Timer Finish

When the timer reaches the goal:
1. The colon stops blinking (holds at full opacity).
2. A single, gentle radial pulse of `accent-primary` at 15% opacity emanates from the timer center over 600ms.
3. The timer text color transitions from `text-primary` to `accent-primary` over 300ms.
4. After a 500ms pause, the summary card slides up from the bottom over 350ms.

**No confetti. No fireworks. No party popper emoji.** These trivialize the work. The completion animation should feel like setting down a pen after finishing a long letter — quiet satisfaction.

### Goal Completion

When a daily goal is marked complete:
1. The goal row's progress bar fills to 100% over 400ms.
2. A checkmark icon fades in (0 → 1 opacity, 200ms) at the right edge of the row.
3. The corresponding contribution grid square fills with `accent-primary` in a radial reveal from center (200ms).

### Contribution Square Fill

When viewed on the contribution grid screen, newly completed squares animate in sequence with a 30ms stagger — each square fills with a subtle scale-up (0.8 → 1.0) and opacity (0 → 1) over 200ms. This creates a gentle cascade effect when the screen loads, making the grid feel alive and earned.

On subsequent views (cached), the grid renders instantly without animation. The animation only plays on first render after new data arrives.

### Friend Joins a Room

When a friend joins your silent study room:
1. Their avatar slides in from the right edge of the participant row over 300ms.
2. A single-line notification appears at the top of the screen: "Sarah joined" in `body-small`, `text-secondary`. The notification slides down from the top over 250ms, holds for 2 seconds, and slides back up over 200ms.
3. No sound. No vibration. The notification is visual only. It should be noticed if the user glances at their screen, but it must not pull focus from their work.

### Loading States

**Skeleton screens, not spinners.** When content is loading, the screen shows the layout skeleton — rectangular placeholders for cards, circular placeholders for avatars, line placeholders for text. The placeholders use `bg-tertiary` and shimmer with a subtle left-to-right gradient sweep (a moving highlight band at 8% lighter, traveling across the skeleton over 1.5 seconds, repeating).

**When skeletons are inappropriate** (e.g., a button action that needs a loading indicator), use a small spinner: a 16px circle with a 2px `accent-primary` arc that rotates continuously over 800ms. The spinner is centered in the element it represents.

### Success States

A brief toast notification at the bottom of the screen. Background: `success-muted`. Left edge: a 3px vertical `success` bar. Text: the success message in `body-small`. The toast slides up from behind the bottom navigation over 300ms, holds for 3 seconds, and slides back down over 200ms. Only one toast is visible at a time — new toasts replace existing ones.

### Error States

Same toast pattern as success, but with `error-muted` background and `error` left bar. Error toasts hold for 5 seconds (longer, because errors require more reading time). An "×" dismiss button is always present. Error toasts are never auto-dismissed if they contain actionable information (e.g., "Network error — tap to retry").

### Notification Animation (In-App)

In-app notifications appear as a banner at the top of the screen. The banner slides down from behind the status bar over 300ms. It uses `bg-tertiary` background with `elevation-2` shadow. The notification contains: sender avatar (24px), message text (`body-small`), and timestamp (`caption`). Tapping the notification navigates to the relevant screen. The banner auto-dismisses after 4 seconds with a slide-up over 200ms. Swiping up dismisses immediately.

### Camera Transition (Study Rooms)

When a user toggles their camera on:
1. The video feed fades in from black (0% → 100% opacity over 500ms).
2. A subtle vignette (darkened edges) is applied permanently to the video frame. This softens the raw camera feed and makes it feel more cinematic and less like a surveillance camera.

When toggling off:
1. The video feed fades to black over 300ms.
2. The avatar and name replace the video at center, fading in over 200ms.

---

# Part IV — Microinteractions

---

## 21. State-by-State Microinteractions

### Hover (Desktop/Web Only)

- **Cards:** Background shifts from `bg-secondary` to `bg-tertiary` over 150ms. No shadow change.
- **List items:** Same background shift as cards.
- **Links/text buttons:** Color shifts from `accent-primary` to `accent-secondary` over 100ms. No underline appears on hover (underlines on hover are a relic of 2005 web design).
- **Interactive icons:** Opacity shifts from 0.7 to 1.0 over 100ms.

### Pressed (Touch)

- **All tappable elements:** Scale 0.97, 100ms. This is the universal pressed state. It applies to cards, buttons, list items, and interactive icons identically.
- The scale applies to the tapped element only, not its parent. A card press scales the card. A button inside a card scales the button, not the card.

### Long Press

- Used only for contextual menus (e.g., long-pressing a session to delete it).
- After 500ms of sustained press, the element scales to 0.95 and a contextual menu fades in (200ms) anchored to the press point.
- A subtle haptic feedback (light impact) fires at the 500ms threshold on devices that support it.

### Drag

- **Reordering (goal priorities):** The dragged item lifts with `elevation-2` shadow and scales to 1.02. Other items shift position smoothly (200ms) to make room. A 1px `accent-primary` line indicates the drop position.
- **Pull to refresh:** The content area stretches with rubber-banding physics. A small spinner appears at the top after 60px of pull. Releasing triggers the refresh. The spinner is the same 16px design as the loading spinner.

### Water Intake Logged

When the user taps "Log Water" (or taps a water glass icon):
1. A small ripple effect emanates from the tap point (a circle expanding from 0 to 40px diameter and fading from 15% to 0% opacity over 400ms, using a cool blue-gray tint — the only instance of a cool color in the palette, because water is inherently cool).
2. The water count increments with a subtle number tick animation (the old number slides up and fades, the new number slides up from below, 200ms).

### Mood Logged

When the user selects a mood:
1. The selected mood indicator (an abstract shape, not an emoji — emojis feel juvenile) scales to 1.1 and transitions to `accent-primary` color over 200ms.
2. The unselected moods scale to 0.95 and dim to 40% opacity over 200ms.
3. After selection, all moods return to default state over 300ms. The selected mood's position is confirmed with a subtle checkmark that fades in.

### Friend Request Accepted

1. The "Accept" button transforms into a checkmark icon over 200ms.
2. The friend's card subtly glows with `accent-muted` background for 1 second, then returns to normal.
3. A toast: "You and [Name] are now connected."

### Goal Created

The new goal card slides in from the right edge and settles into position with the custom deceleration curve (350ms). Other content shifts down smoothly to accommodate it (200ms).

---

# Part V — Responsive Behavior

---

## 22. Responsive Breakpoints

| Breakpoint | Width | Layout |
|---|---|---|
| Small phone | < 375px | Single column, tighter spacing (`space-4` horizontal margin instead of `space-6`) |
| Standard phone | 375–428px | Single column, standard spacing |
| Large phone | 429–768px | Single column, slightly wider cards |
| Tablet | 769–1024px | Two-column (sidebar + main) |
| Desktop | 1025–1440px | Three-zone (sidebar + main + contextual) |
| Ultrawide | > 1440px | Same as desktop, centered with max-width |

### Small Phone Adaptations

- Horizontal margin reduces from 24px to 16px.
- Timer font reduces from 48px to 40px.
- Contribution grid shows 12 weeks instead of 16.
- Bottom navigation labels are hidden; icons only.

### Tablet Adaptations

- Navigation moves to a left sidebar (icon + label, 240px wide).
- The active session screen uses the full main area — no sidebar distraction during focus.
- Modals become centered dialogs instead of bottom sheets.

### Desktop Adaptations

- Sidebar is always visible (collapsible to icon-only mode: 64px wide).
- The contextual panel (right side) shows friend activity, room participants, or analytics details.
- Keyboard shortcuts are available for power users (S to start session, P to pause, G for goals, etc.).

---

# Part VI — Accessibility

---

## 23. Accessibility Design Standards

### Color Blindness

- The color system does not rely on color alone to communicate meaning. Every status (success, warning, error) is accompanied by an icon or text label.
- The amber/green/rose palette has been verified against all three common forms of color vision deficiency (protanopia, deuteranopia, tritanopia). The hue separation between success (sage green), warning (ochre), and error (dusty rose) is maintained under simulation.
- A high-contrast mode is available that increases the lightness difference between all text/background pairs to WCAG AAA standards (7:1 ratio).

### Reduced Motion

- The OS-level "Reduce Motion" / "prefers-reduced-motion" setting is respected. When enabled:
  - All transitions become instant (0ms duration).
  - The timer colon does not blink (static display).
  - Skeleton shimmers are replaced with static gray blocks.
  - The contribution grid loads without the cascade animation.
  - Screen transitions become simple cuts (no slide, no fade).
- No animation is essential to understanding the interface. Every animation enhances but never carries meaning.

### Large Text / Dynamic Type

- The application supports the OS-level text size preference (Dynamic Type on iOS, font-scale on Android).
- Layouts are designed to accommodate up to 200% text scaling without content overflow or truncation. At extreme sizes, the interface shifts to a more vertical layout (labels stack above values instead of sitting beside them).
- Touch targets maintain a minimum of 44×44px at all text sizes.

### Screen Readers

- Every interactive element has a descriptive accessible label.
- The timer announces its value every 30 seconds (not continuously — continuous announcement would be overwhelming).
- The contribution grid is announced as: "Contribution calendar. [Month], [Day]: [Time focused] of focused time."
- Modal dialogs trap focus correctly and announce their title on open.
- The active session screen announces: "Focus session in progress. [Activity type]. [Elapsed time]. [Goal progress]."

### Motor Impairments

- All destructive actions (delete session, leave group) require a two-step confirmation. The first tap reveals the confirm button. The second tap executes.
- The session timer can be started and stopped via the device's hardware buttons (volume buttons as a configurable option on mobile).
- Swipe gestures always have a visible button alternative. Swiping to dismiss a notification is optional — the × button is always present.

### One-Handed Usage

- The primary action button (Start Session) is in the bottom third of the screen, reachable by thumb.
- The bottom navigation bar is the standard iOS/Android height (56px above safe area).
- Important actions never appear in the top corners of the screen, which are unreachable on large phones without hand repositioning.
- The "complete session" button appears centered in the bottom third, not at the top.

### Environmental Adaptation

- **Dark environments:** The dark mode palette is the default, optimized for low-light use. Minimum brightness of any UI element is calibrated to not be eye-searing at full screen brightness in a dark room.
- **Bright sunlight:** Light mode with sufficient contrast ratios (minimum 4.5:1 for all text) ensures outdoor readability. The warm parchment background (`#F5F0EB`) reflects less glare than pure white.

---

# Part VII — Design System Specification

---

## 24. Design Tokens

All design values are expressed as tokens. No raw values exist in component designs. If a designer or engineer needs a color, they reference a token. If they need a spacing value, they reference a token. This guarantees consistency across all platforms and all future contributors.

### Token Naming Convention

```
{category}-{property}-{variant}
```

Examples:
- `color-bg-primary`
- `color-text-secondary`
- `color-accent-primary`
- `space-4`
- `radius-md`
- `elevation-1`
- `font-body`
- `font-timer`
- `duration-medium`
- `ease-decelerate`

### Token Categories

| Category | Contains |
|---|---|
| `color` | All colors: backgrounds, text, accents, semantic, borders |
| `space` | All spacing values: 4px increments |
| `radius` | All corner radii |
| `elevation` | Shadow definitions |
| `font` | Font family, size, weight, line height, letter spacing |
| `duration` | Animation durations |
| `ease` | Easing curves |
| `size` | Component sizes: icon sizes, touch targets, avatar sizes |

---

## 25. Component Rules

1. **Every component has exactly four states:** Default, Hover (desktop), Pressed, Disabled. If a component can be in focus (keyboard navigation), it has a fifth state: Focused (indicated by a 2px `accent-primary` outline offset by 2px).

2. **No component has more than two visual weights in a single view.** If a primary button exists on a screen, no more than one other primary button may coexist. Multiple primary actions dilute decision-making.

3. **Touch targets are 44×44px minimum.** Even if the visual element is smaller (e.g., a 24px icon), the tappable area extends to 44×44px via invisible padding.

4. **Text truncation uses ellipsis, never clipping.** Any text that may overflow its container truncates with `…`. Two lines maximum for card titles. One line maximum for list item titles.

5. **Empty states always contain:** An illustration (per the illustration philosophy), a heading (what this space is for), a body sentence (what the user can do), and a primary action button.

---

## 26. Layout Rules

1. **Maximum content width: 720px on desktop.** Content never stretches beyond this.
2. **Minimum horizontal margin: 16px.** Even on the smallest phone.
3. **Cards stack vertically with `space-4` (16px) gap.**
4. **Sections within a screen are separated by `space-8` (32px).**
5. **Screen content scrolls vertically. Never horizontally** — except for the contribution grid and tab bars.
6. **Sticky elements:** Only the top navigation bar and bottom navigation bar are sticky. No other element sticks on scroll.

---

## 27. Interaction Rules

1. **One primary action per screen.** The most important thing a user can do is immediately obvious. It is the only element using the `accent-primary` color in its full, opaque form.
2. **Destructive actions are never red buttons.** Destructive actions use the `error` color only after the first confirmation step. The initial trigger is visually neutral to prevent accidental taps.
3. **No confirmation dialogs for non-destructive actions.** Starting a session, logging water, selecting a mood — these do not require "Are you sure?" They are instantly reversible or non-consequential.
4. **Swiping is always optional.** Every action that can be performed by swiping can also be performed by tapping a visible button. Swipe gestures are progressive enhancements for power users.
5. **Pull-to-refresh is the only refresh mechanism.** There is no visible "refresh" button. Data refreshes automatically in the background (via TanStack Query). Pull-to-refresh exists as a user-initiated override, not as a primary interaction.

---

## 28. Naming Rules (Design Handoff)

All layers, components, and assets follow a strict naming convention for design-to-engineering handoff:

- **Screens:** `screen/{name}` — e.g., `screen/home`, `screen/session-active`
- **Components:** `component/{name}/{variant}/{state}` — e.g., `component/button/primary/default`
- **Icons:** `icon/{name}` — e.g., `icon/play`, `icon/pause`, `icon/check`
- **Illustrations:** `illustration/{context}` — e.g., `illustration/empty-sessions`, `illustration/onboarding-1`

No unnamed layers. No "Frame 47" or "Group 12." Every element has a human-readable name.

---

## 29. Design Principles (Summary)

These five principles are printed on the wall. Every design review begins by asking which principles the work serves.

1. **The interface disappears.** The best version of this app is one the user barely notices. Their attention should be on their work, not on our UI. If someone compliments a specific UI element, we have succeeded. If someone notices the UI during a focus session, we have failed.

2. **One screen, one decision.** Every screen has a single, unambiguous primary action. The user never asks, "What am I supposed to do here?" The answer is always visually obvious.

3. **Warmth over efficiency.** When choosing between the more "efficient" design and the more "human" design, choose human. An extra line of encouraging copy, a softer animation curve, a warmer color — these small choices compound into a product that feels like it was made with care.

4. **Silence is a feature.** The absence of notification badges, alert sounds, and urgent red indicators is intentional. Silence communicates respect. It says: "We trust you to manage your own time."

5. **Earn every pixel.** Nothing decorative. Nothing ornamental. Every element serves a function — informational, navigational, or emotional. If an element's purpose cannot be articulated in one sentence, it is removed.

---

*End of Product Design Bible.*
