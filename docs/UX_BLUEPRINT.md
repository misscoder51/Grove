# Grove — UX Blueprint

**Version:** 1.0
**Author:** Lead UX Architect
**Status:** Canonical — All future UI design and frontend engineering derives from this document.
**Dependencies:** Product Requirements Document (FINAL), Software Architecture Document (FINAL), Product Design Bible (FINAL).

---

# Part I — UX Foundations

---

## UX Philosophy

Every screen in Grove answers three questions instantly:

1. **Where am I?** — The screen title and navigation state make the user's location unambiguous.
2. **What can I do?** — Available actions are visible, not hidden behind menus or gestures.
3. **What should I do next?** — The primary action is the most visually prominent element on the screen.

If a screen cannot answer all three questions within 2 seconds of appearing, the screen has failed.

## Navigation Architecture

### Mobile (Primary)

Grove uses a **bottom tab bar** with five tabs:

| Tab | Label | Icon Concept | Destination |
|---|---|---|---|
| 1 | Home | House/shelter | Home screen |
| 2 | Session | Play/circle | Start or resume focus session |
| 3 | Progress | Grid/calendar | Contribution calendar |
| 4 | Friends | Two figures | Friends list and rooms |
| 5 | Profile | Person | User profile and settings |

The Session tab (center) is visually elevated — it is the single most important entry point. It uses the `accent-primary` tint to differentiate from the other four tabs.

**Navigation depth:** No screen is more than 3 taps from the Home tab. If a screen requires more than 3 taps to reach, it is placed incorrectly.

### Tablet

The bottom tab bar is replaced by a **left sidebar** (240px) with the same five sections plus expanded sub-items.

### Desktop

The sidebar expands to show section labels alongside icons. A **contextual right panel** (320px) appears for secondary information (friend activity, room participants).

---

# Part II — Screen Specifications

---

## S-01: Splash Screen

**Screen Purpose:** Provide visual continuity between tapping the app icon and the first interactive screen. Authenticate silently if a valid session exists.

**User Goal:** Get into the app as fast as possible.

**User Emotion:** Anticipation, neutral patience.

**Primary Action:** None. This screen is non-interactive.

**Information Hierarchy:**
1. Grove wordmark (centered)
2. Nothing else. No tagline. No loading bar. No animation beyond a subtle fade-in.

**Required Components:** Wordmark, background (matches `bg-primary`).

**Navigation Behaviour:** Automatically transitions to either Home (valid session) or Onboarding (first launch) or Login (expired session) after authentication check completes.

**Entry Animation:** Instant — this is the first thing rendered.

**Exit Animation:** The wordmark fades out (200ms) while the destination screen fades in beneath it.

**Duration:** Maximum 2 seconds. If auth check takes longer, transition to the destination screen with a skeleton state rather than holding the splash.

**Empty State:** N/A.

**Loading State:** The splash screen itself IS the loading state. No additional indicator.

**Offline Behaviour:** If no network and no cached session, transition to Login with an inline banner: "You're offline. Log in when connected."

**Accessibility:** The wordmark has an accessible label: "Grove. Loading."

**Analytics Events:** `app_launched`, `session_restored` or `session_expired`.

---

## S-02: Onboarding

**Screen Purpose:** Introduce Grove's philosophy to first-time users. Set expectations. This is NOT a feature tour. It is a promise.

**User Goal:** Understand what Grove is and why it is different.

**User Emotion:** Curiosity, openness, first impression forming.

**Primary Action:** Advance to the next onboarding step. Final step: "Get Started" leading to Create Account.

**Structure:** Three screens, swipeable horizontally. A dot indicator at the bottom shows progress. A "Skip" text button appears in the top-right.

**Screen 1 — "Focus, Together"**
- Illustration: A desk with two chairs, a lamp, and rain on a window.
- Headline: "Focus, together."
- Body: "Grove is a quiet space where you and the people you trust hold each other accountable — without saying a word."

**Screen 2 — "Your Progress, Witnessed"**
- Illustration: An open notebook with a grid of filled squares.
- Headline: "Your progress, witnessed."
- Body: "Set goals. Track your time. Watch your consistency grow — one quiet day at a time."

**Screen 3 — "Less App. More Work."**
- Illustration: A closed laptop on a wooden desk with a small plant.
- Headline: "Less app. More work."
- Body: "Grove is designed to get you out of the app and into your work. Spend less time here. Accomplish more out there."
- CTA Button: "Get Started"

**Navigation Behaviour:** Swiping left advances. Swiping right goes back. The dot indicator updates. "Skip" jumps directly to Create Account.

**Entry Animation:** Crossfade from splash. Each swipe uses a horizontal slide with parallax — the illustration moves at 80% the speed of the text, creating depth.

**Exit Animation:** "Get Started" triggers a push navigation to Create Account.

**Empty State:** N/A.

**Loading State:** N/A.

**Offline Behaviour:** Onboarding displays fully offline (all content is bundled). "Get Started" leads to Create Account, which shows the offline banner if no network.

**Accessibility:** Each screen is announced as "Onboarding step [N] of 3. [Headline]. [Body text]." Swipe is supplemented by "Next" and "Previous" buttons for motor impairments.

**Keyboard Behaviour (Desktop):** Left/Right arrow keys navigate between steps. Enter activates "Get Started."

**Analytics Events:** `onboarding_started`, `onboarding_step_viewed(step)`, `onboarding_completed`, `onboarding_skipped(step)`.

**Future Extensibility:** A fourth screen may be added for social proof ("Join 50,000 focused people") once the user base reaches critical mass.

---

## S-03: Create Account

**Screen Purpose:** Register a new user with minimal friction.

**User Goal:** Create an account and start using Grove immediately.

**User Emotion:** Commitment, slight impatience — they want to get to the product, not fill out forms.

**Primary Action:** Submit registration form.

**Secondary Actions:** Navigate to Login ("Already have an account?"). Social login buttons (future: Google, Apple).

**Information Hierarchy:**
1. Screen title: "Create your account"
2. Form fields: Display name, Email, Password
3. Primary button: "Create Account"
4. Secondary link: "Already have an account? Log in"

**Form Fields:**
- **Display name:** Text input. Required. Min 2, max 30 characters. Validated on blur. This is the name shown to friends — not a username.
- **Email:** Email input. Required. Validated on blur (format check) and on submit (uniqueness check).
- **Password:** Password input. Required. Min 8 characters. A strength indicator below the field shows "Weak / Fair / Strong" based on length and character variety. The indicator uses `text-secondary` for weak, `warning` for fair, `success` for strong. An eye icon toggles visibility.

**Required Components:** Text input ×3, password strength indicator, primary button, text link, optional social login buttons.

**Navigation Behaviour:** Back arrow returns to Onboarding (or Login). Successful submission pushes to Home with a brief welcome toast.

**Entry Animation:** Push from right (coming from Onboarding) or crossfade (coming from Login).

**Exit Animation:** Push to left (going to Home on success).

**Empty State:** N/A (form is always shown).

**Loading State:** On submit, the button shows a spinner. Form fields are disabled.

**Success State:** Brief toast: "Welcome to Grove, [Name]." Navigate to Home.

**Failure State:** Inline error below the relevant field. Email already exists: "This email is already registered." Network error: banner at top: "Couldn't connect. Check your connection and try again."

**Error Recovery:** Errors are field-level and specific. The user corrects the field and resubmits. The button re-enables when errors are resolved.

**Offline Behaviour:** The form is visible but the submit button is disabled with a tooltip: "You need internet to create an account." An offline banner appears at the top.

**Accessibility:** Labels are associated with inputs. Error messages are announced by screen readers. Focus moves to the first error field on failed submission.

**Keyboard Behaviour:** Tab cycles through fields. Enter submits the form.

**Mobile Layout:** Single column, full-width form, 24px horizontal margins.

**Tablet Layout:** Form constrained to 420px width, centered.

**Desktop Layout:** Form constrained to 420px width, centered in main area. No sidebar visible on auth screens.

**Micro-interactions:** Password strength indicator animates between states (width and color transition, 200ms). Input focus ring appears on focus (150ms).

**Analytics Events:** `signup_screen_viewed`, `signup_attempted`, `signup_succeeded`, `signup_failed(reason)`.

---

## S-04: Login

**Screen Purpose:** Authenticate a returning user.

**User Goal:** Get back into the app quickly.

**User Emotion:** Habitual return, low patience for friction.

**Primary Action:** Submit login form.

**Secondary Actions:** "Forgot password?" link. "Create an account" link. Social login buttons (future).

**Information Hierarchy:**
1. Screen title: "Welcome back"
2. Form fields: Email, Password
3. "Forgot password?" link (below password field, right-aligned)
4. Primary button: "Log in"
5. Secondary link: "New to Grove? Create an account"

**Navigation Behaviour:** Successful login pushes to Home. "Forgot password?" pushes to Forgot Password. "Create an account" navigates to Create Account (crossfade, no push — they are peers, not parent-child).

**Entry Animation:** Crossfade from Create Account or splash.

**Exit Animation:** Push to Home on success.

**Failure State:** Wrong credentials: "Incorrect email or password." (Never reveal which is wrong — security requirement.) Too many attempts: "Too many attempts. Try again in [X] minutes."

**Offline Behaviour:** Same as Create Account — form visible, button disabled, offline banner.

**Accessibility:** Same patterns as Create Account.

**Analytics Events:** `login_screen_viewed`, `login_attempted`, `login_succeeded`, `login_failed(reason)`.

---

## S-05: Forgot Password

**Screen Purpose:** Allow the user to reset a forgotten password via email.

**User Goal:** Regain access to their account.

**User Emotion:** Mild frustration, wants quick resolution.

**Primary Action:** Submit email to receive a reset link.

**Information Hierarchy:**
1. Screen title: "Reset your password"
2. Body text: "Enter your email and we'll send you a reset link."
3. Email input
4. Primary button: "Send Reset Link"
5. Back link: "Back to Login"

**Success State:** The screen transitions to a confirmation view (same screen, not a new push): Illustration of an envelope. Heading: "Check your email." Body: "We sent a reset link to [email]. It expires in 15 minutes." Link: "Didn't receive it? Resend." This screen is shown regardless of whether the email exists in the system (security requirement — prevents email enumeration).

**Failure State:** Network error only (email existence is never confirmed or denied).

**Offline Behaviour:** Button disabled, offline banner.

**Analytics Events:** `forgot_password_viewed`, `reset_email_sent`, `reset_email_resent`.

---

## S-06: Home

**Screen Purpose:** The user's daily command center. Shows today's status at a glance and provides the fastest path to starting a focus session.

**User Goal:** Understand their day's progress and either start a session or check on friends.

**User Emotion:** Morning motivation or afternoon re-engagement. Should feel grounding, like opening a planner.

**Primary Action:** Start a focus session (the most prominent button on the screen).

**Secondary Actions:** View today's goals, check friend activity, view contribution streak.

**Information Hierarchy:**
1. **Greeting** — "Good morning, [Name]" / "Good afternoon" / "Good evening" (time-of-day contextual). `heading-1`, `text-primary`.
2. **Today's Progress Card** — A card showing:
   - Today's goal (e.g., "Study for 2 hours")
   - Progress bar showing completed vs. target
   - Time focused today in `timer-small` monospace
   - Current streak count with a small flame or ember icon
3. **Start Session Button** — Large, prominent, `accent-primary`. Centered below the progress card. Label: "Start Session" (or "Resume" if a session was paused).
4. **Quick Actions Row** — Small, horizontally scrollable chips: "Log Water", "Log Mood", "Set Goal" (only shown if no goal is set for today).
5. **Friend Activity Section** — Heading: "Friends." A compact list showing which friends are currently focusing: "[Avatar] Sarah — Studying (42 min)". Maximum 3 friends shown. "See all" link if more.

**Required Components:** Greeting text, progress card, primary button, chip row, friend activity list.

**Navigation Behaviour:** Tapping "Start Session" pushes to Start Focus Session (S-07). Tapping a friend's activity row pushes to Friend Profile. Tapping "See all" pushes to Friends list. Tab bar remains visible.

**Entry Animation:** Crossfade from splash/login. Content fades in with a 50ms stagger per section (greeting → progress card → button → chips → friends).

**Exit Animation:** Standard push for forward navigation.

**Empty State (No Goals Set):** The progress card is replaced by an inviting prompt: "Set your first goal for today." A single button: "Create a Goal." Illustration: a small sketch of an open notebook.

**Empty State (No Friends):** The friend activity section shows: "Add friends to see their progress." Button: "Find Friends."

**Loading State:** Skeleton screen matching the layout — rectangular placeholder for progress card, circular placeholders for friend avatars.

**Skeleton State:** Same as loading state.

**Success State:** N/A (Home is informational, not transactional).

**Failure State:** If server data fails to load, cached data from TanStack Query is shown. A subtle banner: "Some data may be outdated. Pull to refresh."

**Offline Behaviour:** Fully functional with cached data. Progress card shows locally tracked time. Friend activity section shows: "Friends are available when online." The "Start Session" button remains fully functional (sessions are local-first).

**Accessibility:** Greeting is the first element announced. Progress card announces: "Today's goal: [goal]. [X] minutes of [Y] minutes completed. Current streak: [N] days." The Start Session button is the first focusable interactive element.

**Keyboard Behaviour (Desktop):** `S` shortcut starts a session. Arrow keys navigate between sections.

**Mobile Layout:** Single column, vertically scrollable. Progress card full-width. Start Session button full-width below the card.

**Tablet Layout:** Progress card occupies the left two-thirds. Friend activity occupies the right third as a side panel.

**Desktop Layout:** Main column: greeting + progress + button. Right contextual panel: friend activity (always visible).

**Micro-interactions:**
- Progress bar animates to current value on load (400ms ease-out).
- Streak count has a subtle glow pulse when the streak is ≥7 days (a very faint `accent-muted` throb, 2-second cycle).
- Pulling down triggers pull-to-refresh with rubber-banding.

**Analytics Events:** `home_viewed`, `session_started_from_home`, `goal_created_from_home`, `friend_activity_tapped`, `water_logged_from_home`, `mood_logged_from_home`.

**Future Extensibility:** A "Suggested Focus Time" insight card may appear here based on analytics ("You focus best at 10 AM — it's 9:55 now.").

---

## S-07: Start Focus Session

**Screen Purpose:** Configure and launch a focus session. This is a brief decision screen, not a complex form.

**User Goal:** Choose what to work on, choose a timer mode, and start.

**User Emotion:** Readiness, intent. They have committed to focusing.

**Primary Action:** Start the session.

**Secondary Actions:** Change activity type, change timer mode, invite a friend.

**Information Hierarchy:**
1. **Activity Selector** — Horizontally scrollable chips: Work, Study, Code, Read, Custom. The last-used activity is pre-selected. Tapping a chip selects it.
2. **Timer Mode Selector** — Three options presented as compact cards:
   - **Pomodoro** — "25 min focus, 5 min break" (configurable in settings).
   - **Countdown** — User sets a custom duration. A time picker appears below.
   - **Stopwatch** — "Open-ended session." No time limit.
3. **Invite Friend (Optional)** — A subtle "Invite a friend" row showing one or two online friends' avatars. Tapping an avatar sends a session invite. Tapping "Invite" opens a friend selector.
4. **Start Button** — Full-width, `accent-primary`: "Start Focusing."

**Required Components:** Chip selector, timer mode cards, time picker (for countdown), friend invite row, primary button.

**Navigation Behaviour:** Back arrow returns to Home. "Start Focusing" pushes to Active Session (S-08). If a friend is invited, the invite is sent as a push notification immediately on start.

**Entry Animation:** Push from bottom (bottom sheet style) on mobile. Modal dialog on tablet/desktop.

**Exit Animation:** On start: the sheet slides down and the Active Session screen fades in from behind. On cancel: sheet slides down, returning to the previous screen.

**Default State:** The screen remembers the user's last activity and timer mode. If the user studied for 45 minutes yesterday using a countdown, the screen pre-fills "Study" and "Countdown: 45 min."

**Empty State:** N/A.

**Loading State:** N/A (all configuration is local).

**Offline Behaviour:** Fully functional. The "Invite Friend" section is hidden when offline (invitations require network).

**Accessibility:** Activity chips are a radio group. Timer modes are a radio group. Screen reader announces: "Start focus session. Selected activity: [Activity]. Timer mode: [Mode]."

**Keyboard Behaviour:** Tab cycles through activity chips, timer modes, and the start button. Enter activates the selected/focused element.

**Mobile Layout:** Bottom sheet covering 70% of the screen. Content vertically stacked.

**Tablet Layout:** Centered modal, 480px wide.

**Desktop Layout:** Centered modal, 480px wide.

**Micro-interactions:** Selecting a chip: the selected chip fills with `accent-muted` background and text changes to `accent-primary` (150ms). Unselected chips return to default. Time picker: scroll wheels with haptic ticks on mobile.

**Analytics Events:** `session_config_viewed`, `activity_selected(type)`, `timer_mode_selected(mode)`, `friend_invited_from_session`, `session_started(activity, mode, duration, with_friend)`.

---

## S-08: Active Session

**Screen Purpose:** The focus screen. The single most important screen in Grove. Everything exists to keep the user in flow.

**User Goal:** Stay focused on their work. The screen should require zero attention.

**User Emotion:** Flow state, calm focus, quiet determination.

**Primary Action:** Complete the session (Pomodoro/Countdown) or stop the session (Stopwatch).

**Secondary Actions:** Pause, cancel, open mini chat (if in a room with a friend).

**Information Hierarchy:**
1. **Timer** — Centered, largest element on screen. `timer` size (48px monospace). Shows elapsed time (stopwatch) or remaining time (countdown/Pomodoro). The colon blinks gently (1s cycle, sinusoidal opacity 0.3↔1.0).
2. **Activity Label** — Below timer. `body-small`, `text-secondary`. "Studying" or "Working" or "Reading."
3. **Goal Progress Bar** — Below activity label. Thin (6px), full width minus margins. Shows progress toward today's goal.
4. **Control Bar** — Bottom of screen, above safe area:
   - Pause/Resume button (icon toggle).
   - Stop button (labeled "End Session" on stopwatch; invisible on countdown/Pomodoro since the timer auto-completes).
   - Cancel button (text, `text-tertiary`: "Cancel" — discards the session without saving).
5. **Friend Presence (if in a room)** — Top of screen. Small avatars (28px) of friends in the room. Below each: their elapsed time in `caption` monospace. Tapping opens the room overlay.

**Required Components:** Timer display, activity label, progress bar, control buttons, friend presence strip (conditional).

**Navigation Behaviour:** The tab bar is hidden during an active session. The status bar shows a subtle `accent-primary` tint to indicate an active session from anywhere in the OS (mobile). Back gesture is disabled — the user must explicitly cancel or end. Navigating away (home button) does not end the session — the timer continues in the background.

**Entry Animation:** Per the Design Bible: surrounding content fades to 30% opacity (400ms), then fades out completely. The timer fades in at center (300ms, offset by 100ms). The colon begins blinking.

**Exit Animation (Session Complete):** Transitions to Session Complete (S-09). The timer pulses, color shifts to accent, and the summary card slides up. See Design Bible §20.

**Exit Animation (Session Cancelled):** Timer fades out (200ms). Previous screen fades in.

**Empty State:** N/A.

**Loading State:** N/A (timer is local).

**Success State:** Timer reaches target → auto-transition to Session Complete.

**Failure State:** N/A (session logic is local).

**Offline Behaviour:** Fully functional. The timer is local. Friend presence indicators show "Offline" if the connection drops. The session continues uninterrupted.

**Focus Detection:** If enabled in settings and the app detects inactivity (screen locked for >2 min, app backgrounded for >5 min), a gentle prompt appears on return: "Still working?" with two buttons: "Yes, continue" and "Pause timer." The prompt uses `bg-tertiary` background and appears as a small card over the timer. It does not auto-pause — the user decides.

**Accessibility:** Timer value is announced every 30 seconds (not continuously). Pause/Resume button announces its current state: "Pause timer" or "Resume timer." Activity label is announced on screen entry: "Focus session active. [Activity]. [Elapsed/Remaining] time."

**Keyboard Behaviour:** `Space` toggles pause/resume. `Escape` opens cancel confirmation.

**Mobile Layout:** Timer centered vertically and horizontally. Control bar pinned to bottom. Friend strip pinned to top.

**Tablet Layout:** Same as mobile. The session screen is always full-screen, even on tablet — no sidebar, no distractions.

**Desktop Layout:** Timer centered in the main area. Sidebar hidden. Right panel hidden. The entire window becomes the session screen. Optionally, a mini-mode: a floating 200×80px window showing only the timer (for users who want to see the timer while working in another app).

**Micro-interactions:**
- Pause: Timer colon stops blinking. Timer text color shifts to `text-secondary` (200ms). A subtle "Paused" label fades in below the timer.
- Resume: Color shifts back, colon resumes blinking.
- Progress bar updates every 60 seconds (smooth animation, 400ms ease-out).
- Friend timer updates arrive every 30 seconds and animate smoothly.

**Analytics Events:** `session_active_viewed`, `session_paused`, `session_resumed`, `session_cancelled`, `session_completed`, `focus_detection_prompted`, `focus_detection_continued`, `focus_detection_paused`.

**Future Extensibility:** Ambient background sounds (rain, library noise, forest) may be added as an opt-in feature on this screen.

---

## S-09: Session Complete

**Screen Purpose:** Celebrate the completed session and prompt a brief reflection (mood, water).

**User Goal:** See their accomplishment, log optional wellness data, and return to their day.

**User Emotion:** Quiet satisfaction. Accomplishment. Calm pride.

**Primary Action:** Dismiss and return to Home.

**Secondary Actions:** Log mood, log water, view contribution grid impact.

**Information Hierarchy:**
1. **Completion Header** — "Session complete." in `heading-1`. Below: the total session duration in `display` monospace with `accent-primary` color.
2. **Session Summary** — A card showing:
   - Activity type
   - Duration
   - Goal progress update ("2h 15m of 3h goal completed today")
   - Streak status ("Day 12")
3. **Contribution Grid Preview** — A small inline rendering of the current week's grid row, showing the newly filled square with its fill animation.
4. **Quick Wellness Prompts (Optional)** — Two small, dismissible prompts:
   - "How are you feeling?" — Mood selector (5 abstract shapes representing a spectrum from low to high energy).
   - "Had any water?" — A tap-to-increment water counter.
5. **Done Button** — Full-width: "Done" — returns to Home.

**Required Components:** Completion text, summary card, mini contribution grid, mood selector, water counter, done button.

**Navigation Behaviour:** "Done" pops the session stack and returns to Home. The tab bar reappears with the return. There is no back navigation — you cannot go back to an active session that has ended.

**Entry Animation:** Per Design Bible: timer pulses, color shifts to accent, summary card slides up from bottom (350ms). Content stagger: summary → contribution preview → wellness prompts (50ms stagger each).

**Exit Animation:** "Done" triggers a crossfade to Home.

**Empty State:** N/A.

**Loading State:** If the server sync for the completed session is still in progress, the summary card shows locally computed data. A tiny spinner near the streak count indicates sync is pending. This is invisible to most users — sync completes in <1 second.

**Success State:** The screen itself is the success state.

**Offline Behaviour:** Fully functional. Session data is stored locally. Sync happens when connectivity returns. The user experience is identical.

**Accessibility:** Completion is announced: "Session complete. [Duration]. [Activity type]. Your streak is [N] days." Mood and water selectors are accessible radio groups.

**Analytics Events:** `session_complete_viewed`, `mood_logged(value)`, `water_logged(count)`, `session_complete_dismissed`.

---

## S-10: Goals

**Screen Purpose:** Central hub for managing daily and weekly goals. Shows active goals and allows creation of new ones.

**User Goal:** Set, track, and complete goals.

**User Emotion:** Intentionality. Planning. Quiet determination.

**Primary Action:** Create a new goal.

**Secondary Actions:** View existing goals, mark goals as complete, switch between daily and weekly views.

**Information Hierarchy:**
1. **Screen Title** — "Goals" in `heading-1`.
2. **Period Toggle** — A segmented control: "Daily" | "Weekly". Defaults to Daily.
3. **Active Goals List** — Each goal card shows:
   - Activity type icon + label (e.g., 📖 "Read for 30 minutes")
   - Progress bar
   - Time remaining / completed
   - Completion indicator (checkmark when done)
4. **Add Goal Button** — A secondary button at the bottom of the list: "+ Add Goal." On an empty state, this becomes the primary action.

**Daily Goal Card Detail:**
- Tappable. Tapping expands the card inline to show:
  - Sessions that contributed to this goal (list of timestamps and durations)
  - "Edit" and "Delete" actions

**Weekly Goal Card Detail:**
- Shows a mini 7-day progress bar (Mon–Sun) with each day's contribution visualized.

**Navigation Behaviour:** Tab bar visible. "Add Goal" pushes to a bottom sheet for goal creation. Tapping a goal expands it inline (no push navigation).

**Entry Animation:** Crossfade tab switch.

**Exit Animation:** Standard tab crossfade.

**Empty State (No Daily Goals):**
- Illustration: Open notebook with a pencil.
- Heading: "No goals for today."
- Body: "Set a goal to give your day direction."
- CTA: "Create a Goal."

**Empty State (No Weekly Goals):**
- Same pattern, copy adjusted: "No weekly goals set."

**Loading State:** Skeleton: 2–3 card placeholders.

**Offline Behaviour:** Fully functional. Goals are created locally and synced.

**Goal Creation Sheet:**
- Activity type selector (chips).
- Duration input (time picker: hours and minutes).
- Period selector: "Today" or "This week."
- Button: "Save Goal."

**Accessibility:** Goals list is a list landmark. Each goal announces: "[Activity type]. [Duration target]. [Progress]." Completion checkmark announces: "[Activity type] goal completed."

**Keyboard Behaviour:** Tab navigates between goals. Enter expands/collapses a goal. `N` shortcut opens the "Add Goal" sheet.

**Mobile Layout:** Single column. Segmented control full-width. Goal cards full-width.

**Tablet Layout:** Same, constrained to 600px centered.

**Desktop Layout:** Main column. The right panel may show a summary of the week's goal completion rates.

**Analytics Events:** `goals_viewed(period)`, `goal_created(activity, duration, period)`, `goal_edited`, `goal_deleted`, `goal_completed`.

---

## S-11: Activity Tracker

**Screen Purpose:** A detailed log of all past sessions. Allows the user to review their history and understand their patterns.

**User Goal:** Reflect on past work. Verify that time was accurately tracked. Find specific past sessions.

**User Emotion:** Reflective, analytical.

**Primary Action:** None — this is a read-heavy screen.

**Secondary Actions:** Filter by activity type. Tap a session for detail.

**Information Hierarchy:**
1. Screen title: "Activity"
2. Filter chips: All, Work, Study, Code, Read, Custom
3. Session list grouped by day:
   - Day header: "Today", "Yesterday", "Monday, Jul 14"
   - Session rows: Activity icon, label, duration, time range (e.g., "2:00 PM – 3:15 PM"), mood (if logged)

**Navigation Behaviour:** Tab bar visible. Tapping a session pushes to a session detail view showing full metadata.

**Loading State:** Skeleton: day header + 3 session row placeholders.

**Empty State:** "No sessions yet. Start your first focus session to see your history here." Button: "Start a Session."

**Offline Behaviour:** Shows all locally cached sessions. A banner if data may be incomplete: "Some older sessions may not be visible offline."

**Pagination:** Infinite scroll with cursor-based pagination. Load 20 sessions at a time. A small spinner appears at the bottom when loading more.

**Analytics Events:** `activity_tracker_viewed`, `activity_filtered(type)`, `session_detail_viewed`.

---

## S-12: Study Timer / Stopwatch / Countdown

These are NOT separate screens. They are timer modes within the Active Session screen (S-08). The mode is selected on the Start Focus Session screen (S-07).

**Pomodoro Mode:**
- Runs 25-minute focus intervals with 5-minute breaks (configurable in settings).
- After focus interval ends: a gentle prompt appears: "Time for a break." Two options: "Start Break" and "Skip Break."
- After break ends: "Ready to focus again?" Two options: "Start Focus" and "End Session."
- After 4 cycles: "You've completed 4 pomodoros. Take a longer break?" Option for a 15-minute long break.
- The interval count is displayed as small dots below the timer (filled = completed, empty = remaining).

**Stopwatch Mode:**
- Counts up indefinitely.
- No auto-stop. User explicitly ends.
- The goal progress bar below provides the reference point: the user can see their progress toward today's goal in real time.

**Countdown Mode:**
- Counts down from the user-selected duration.
- When reaching 0, auto-transitions to Session Complete.
- If the user manually stops early, the partial time is still logged and counted toward their goal.

---

## S-13: Friends

**Screen Purpose:** Manage friend relationships. See who is online and focusing.

**User Goal:** Find friends, see their status, send session invites.

**User Emotion:** Social connection, but quiet. Not a social feed.

**Primary Action:** Tap a friend to view their profile or invite them.

**Secondary Actions:** Send friend request, view requests, search users.

**Information Hierarchy:**
1. Screen title: "Friends"
2. **Search bar** — Top of screen. Searches friends by name. Also allows searching for new users to add.
3. **Pending Requests** — A compact banner if requests exist: "You have [N] friend requests." Tapping pushes to Friend Requests (S-14).
4. **Online Friends** — Section heading: "Focusing Now." List of friends currently in a session. Each row: Avatar, Name, Activity ("Studying"), Duration ("42 min"). A small pulsing dot indicates "live."
5. **All Friends** — Section heading: "All Friends." Alphabetical list. Each row: Avatar, Name, Last active ("Active 2h ago" or "Offline").

**Navigation Behaviour:** Tapping a friend pushes to Friend Profile (S-16). Tapping the search bar focuses it and shows search results inline.

**Empty State (No Friends):**
- Illustration: Two empty chairs facing each other.
- Heading: "It's quiet here."
- Body: "Add friends to focus together and hold each other accountable."
- CTA: "Find Friends" (opens search with user search mode).

**Loading State:** Skeleton: 4–5 friend row placeholders.

**Offline Behaviour:** Shows cached friend list. Status indicators show "Offline" for all friends. Search is disabled (requires network).

**Accessibility:** The friend list is a list landmark. Each friend announces: "[Name]. [Status]. [Activity or last active time]."

**Analytics Events:** `friends_viewed`, `friend_searched`, `friend_profile_opened`.

---

## S-14: Friend Requests

**Screen Purpose:** View and act on incoming and outgoing friend requests.

**User Goal:** Accept or decline incoming requests. Track outgoing requests.

**User Emotion:** Mild social anticipation.

**Primary Action:** Accept a request.

**Secondary Actions:** Decline a request. Cancel an outgoing request.

**Information Hierarchy:**
1. Screen title: "Friend Requests"
2. **Received Tab** / **Sent Tab** — Segmented control.
3. **Received List:** Each row: Avatar, Name, "wants to connect." Two buttons: "Accept" (primary), "Decline" (ghost).
4. **Sent List:** Each row: Avatar, Name, "Request pending." One button: "Cancel" (ghost).

**Accept Animation:** The "Accept" button transforms to a checkmark. The row background briefly glows `accent-muted`. A toast: "You and [Name] are now connected."

**Decline Animation:** The row slides left and fades out (300ms).

**Empty State (No Requests):** "No pending requests." No illustration (this is a transient screen, not a destination).

**Offline Behaviour:** Requests can be viewed from cache. Accept/decline actions are queued and replayed on reconnect.

**Analytics Events:** `friend_requests_viewed`, `friend_request_accepted`, `friend_request_declined`, `friend_request_cancelled`.

---

## S-15: User Profile (Own)

**Screen Purpose:** View and edit the user's own profile. Access settings.

**User Goal:** Update their profile information. Access settings.

**User Emotion:** Self-reflection, maintenance.

**Primary Action:** None — this is a hub screen.

**Secondary Actions:** Edit profile, view settings, view contribution grid, log out.

**Information Hierarchy:**
1. **Profile Header** — Avatar (80px, circular), Display Name, handle/email below in `body-small text-secondary`.
2. **Stats Row** — Three metrics: "Days Focused: [N]" | "Current Streak: [N]" | "Friends: [N]". Displayed in `heading-3` with labels in `caption`.
3. **Mini Contribution Grid** — The user's last 12 weeks of contributions.
4. **Settings Menu** — A list of navigable rows:
   - Edit Profile
   - Theme
   - Notifications
   - Privacy
   - Connected Devices
   - Help & Support
   - Log Out

**Navigation Behaviour:** Tab bar visible. Tapping settings rows pushes to the respective settings screen. "Edit Profile" opens a bottom sheet with editable fields (display name, avatar upload).

**Offline Behaviour:** Profile data served from cache. Edit profile queues changes for sync. Avatar upload requires connectivity.

**Analytics Events:** `profile_viewed`, `profile_edited`, `settings_opened`.

---

## S-16: Friend Profile

**Screen Purpose:** View a friend's public profile: their contribution grid, streaks, and current status.

**User Goal:** Understand their friend's progress. Decide whether to start a session together.

**User Emotion:** Quiet curiosity, supportive interest.

**Primary Action:** "Focus Together" — sends a session invite.

**Secondary Actions:** View their contribution grid. Remove friend.

**Information Hierarchy:**
1. **Profile Header** — Avatar, Name, current status ("Studying right now" or "Last active 2h ago").
2. **Stats Row** — Days Focused, Current Streak (only the stats the friend has chosen to share per privacy settings).
3. **Contribution Grid** — Full 52-week grid showing their activity. Uses the same amber color scale.
4. **Action Button** — "Focus Together" (`accent-primary`). If the friend is already in a session: "Join Session."
5. **Overflow Menu** — Three dots: "Remove Friend", "Block."

**Privacy Constraint:** If the friend has restricted their profile visibility, only their name and avatar are shown. A message: "[Name] keeps their activity private."

**Navigation Behaviour:** Push from Friends list. Back returns to Friends.

**Offline Behaviour:** Cached profile data shown. "Focus Together" button hidden (requires network).

**Analytics Events:** `friend_profile_viewed`, `focus_together_tapped`, `friend_removed`.

---

## S-17: Groups

**Screen Purpose:** Browse and manage study groups.

**User Goal:** View their groups, enter a group room, or create a new group.

**User Emotion:** Communal intent.

**Primary Action:** Enter a group study room.

**Secondary Actions:** Create a group. View group details.

**Information Hierarchy:**
1. Screen title: "Groups"
2. **Active Groups** — Cards showing:
   - Group name
   - Member count ("4 members")
   - Currently active: "[N] focusing now" (if any)
   - Tap to enter
3. **Create Group** — Button or card at the bottom: "+ Create Group"

**Group Card Behaviour:** Tapping a group card pushes to Group Details (S-18).

**Empty State:**
- Illustration: Three desks arranged in a semicircle.
- Heading: "No groups yet."
- Body: "Create a group to focus with your team or classmates."
- CTA: "Create a Group."

**Create Group Sheet:**
- Group name input (required, max 40 characters).
- Group description (optional, max 200 characters).
- Invite members: search + select from friends list.
- Button: "Create Group."
- Maximum group size: 12 members.

**Offline Behaviour:** Groups list from cache. Cannot create or join while offline.

**Analytics Events:** `groups_viewed`, `group_created`, `group_entered`.

---

## S-18: Group Details

**Screen Purpose:** View group information, members, and enter the group study room.

**User Goal:** See who is in the group, who is active, and join the room.

**Primary Action:** "Join Room" — enters the group study room.

**Information Hierarchy:**
1. Group name (`heading-1`), description (`body`, `text-secondary`).
2. **Members List** — Each row: Avatar, Name, Status (focusing/idle/offline).
3. **Join Room Button** — `accent-primary`, full-width.
4. **Group Settings** (if creator/admin) — Edit name, invite members, remove members, delete group.

**Navigation Behaviour:** "Join Room" pushes to Group Study Room (S-19).

**Offline Behaviour:** Cached data shown. "Join Room" hidden.

**Analytics Events:** `group_details_viewed`, `group_room_joined`, `group_member_invited`, `group_left`.

---

## S-19: Group Study Room

**Screen Purpose:** A shared silent focus space for group members. Members see each other's presence, timer, and progress.

**User Goal:** Feel the collective focus energy of the group while working on their own task.

**User Emotion:** Collective determination. Library atmosphere.

**Primary Action:** Focus on work. The session timer runs.

**Information Hierarchy:**
1. **Room Header** — Group name, member count currently in room.
2. **Participant Grid** — Each participant displayed as a card:
   - Avatar (or live camera feed if camera enabled)
   - Name
   - Activity label
   - Timer (updated every 30 seconds)
   - Progress bar (toward their daily goal)
3. **Own Timer** — The user's own active timer, displayed prominently (larger than participant cards).
4. **Chat Toggle** — A small chat bubble icon in the bottom-right. Badge count for unread messages.
5. **Control Bar** — Leave Room, Toggle Camera, End Session.

**Participant Grid Layout:**
- 2 participants: Side by side, equal size.
- 3–4 participants: 2×2 grid.
- 5–6 participants: 2×3 grid.
- 7–12: Scrollable grid, 3 columns.

**Camera Behaviour:** Camera is OFF by default. Toggling camera ON: video feed fades in from black (500ms). Toggling OFF: fades to black, avatar replaces. Video has a permanent subtle vignette per Design Bible.

**Chat Panel:** Slides in from the right on mobile (overlays the room), appears as a fixed right panel on tablet/desktop. Chat is room-scoped. Messages are plain text only. No images, no links (per product philosophy — this is not a messaging app). Messages auto-delete after 24 hours.

**Navigation Behaviour:** "Leave Room" exits to Group Details. The tab bar is hidden while in a room. Leaving the room does NOT end the user's session — the session timer continues.

**Offline Behaviour:** If connection drops, the user's timer continues. Participant data freezes at last known state. A banner: "Connection lost. Your session continues. Reconnecting..." The room auto-reconnects per the architecture doc's reconnection strategy.

**Accessibility:** Participant grid is announced as a list. Each participant: "[Name], [Activity], [Timer], [Progress]." Camera feed is announced: "[Name] has camera on/off."

**Analytics Events:** `room_joined(type: group, groupId)`, `room_left`, `camera_toggled(on/off)`, `chat_opened`, `chat_message_sent`.

---

## S-20: One-to-One Study Room

**Screen Purpose:** A private silent focus space between two friends.

**User Goal:** Mutual accountability with a single trusted friend.

**User Emotion:** Intimate accountability. Like studying across the table from a friend.

This screen behaves identically to the Group Study Room (S-19) with the following differences:

- Participant grid always shows exactly two people: the user and the friend.
- The layout is split vertically: user's card on the bottom half, friend's card on the top half (mobile). Side by side on tablet/desktop.
- "Invite" button is absent (the room is pre-configured for these two people).
- Chat toggle is in the same position.

**Entry Point:** From "Focus Together" on a friend's profile, or from accepting a session invite notification.

**Analytics Events:** `room_joined(type: one_on_one, friendId)`.

---

## S-21: Silent Video Room

This is NOT a separate screen. It is a mode within the Group Study Room (S-19) or One-to-One Study Room (S-20) when camera is enabled.

The only difference from the standard room:
- Participant cards show live video feeds instead of avatars.
- Video quality auto-adjusts based on bandwidth (per architecture doc).
- A "Low Bandwidth" indicator appears if video quality degrades significantly.
- Microphone is permanently disabled. There is no unmute option anywhere in the interface. The mic icon does not exist.

---

## S-22: Chat

**Screen Purpose:** Room-scoped text communication during a focus session.

**User Goal:** Send a quick message to a room participant without breaking focus.

**User Emotion:** Brief, purposeful communication. Not social chatting.

**Primary Action:** Send a message.

**Information Hierarchy:**
1. **Message List** — Chronological. Each message: sender avatar (24px), sender name (`caption`), message text (`body-small`), timestamp (`caption`, `text-tertiary`).
2. **Input Bar** — Text input + send button. Pinned to bottom.

**Constraints:**
- Text only. No images. No files. No emoji picker (the keyboard's native emoji input is allowed).
- Max message length: 280 characters.
- Messages auto-delete after 24 hours. Users are informed of this with a small note at the top of the chat: "Messages disappear after 24 hours."

**Navigation Behaviour:** Chat slides in from the right (mobile) or occupies the right panel (desktop). It can be dismissed by swiping right or tapping outside.

**Empty State:** "Say hello — quietly." (Small text, centered.)

**Offline Behaviour:** Messages cannot be sent offline. The input is disabled with a note: "Chat requires a connection."

**Analytics Events:** `chat_opened`, `chat_message_sent`, `chat_closed`.

---

## S-23: Notifications

**Screen Purpose:** A chronological list of all notifications.

**User Goal:** Review missed notifications and act on them.

**User Emotion:** Catch-up, review.

**Primary Action:** Tap a notification to navigate to its context.

**Information Hierarchy:**
1. Screen title: "Notifications"
2. **Notification List** — Each row:
   - Type icon (friend activity, invite, goal reminder, system)
   - Body text: "Sarah started studying." / "You were invited to focus with David."
   - Timestamp: "2 min ago" / "Yesterday"
   - Read/unread indicator: Unread rows have a small `accent-primary` dot on the left edge.
3. **Mark All Read** — Text button in the header.

**Notification Types:**
- **Friend Activity:** "[Name] started focusing." Tap → Friend Profile.
- **Session Invite:** "[Name] invited you to focus together." Tap → Room join confirmation. Action buttons inline: "Join" / "Decline."
- **Goal Reminder:** "Looks like today's goal is still waiting." Tap → Goals screen.
- **Streak Warning:** "Future you would probably appreciate 30 focused minutes." Tap → Start Session.
- **Weekly Report:** "Your weekly report is ready." Tap → Weekly Report.
- **Friend Request:** "[Name] wants to connect." Tap → Friend Requests.
- **System:** "Welcome to Grove." / "Your password was changed." Non-navigable.

**Navigation Behaviour:** Notifications screen is accessed from a bell icon on the Home screen header. Unread count shown as a small number badge (not a red dot — per Design Bible).

**Empty State:** "You're all caught up." No illustration. Simple and clean.

**Loading State:** Skeleton: 4–5 notification row placeholders.

**Offline Behaviour:** Cached notifications shown. New notifications arrive on reconnect.

**Analytics Events:** `notifications_viewed`, `notification_tapped(type)`, `notifications_marked_read`.

---

## S-24: Search

**Screen Purpose:** Find friends by name or email. Search is not a global content search — it is specifically for finding people.

**User Goal:** Find a specific person to add as a friend.

**User Emotion:** Purpose-driven. Looking for someone specific.

**Primary Action:** Send a friend request.

**Information Hierarchy:**
1. **Search Input** — Auto-focused on entry. Placeholder: "Search by name or email."
2. **Results List** — Each row: Avatar, Name, mutual friends count (if any). Action button: "Add Friend" (or "Pending" if already sent, or "Friends" if already connected).

**Navigation Behaviour:** Search is accessed from the Friends screen's search bar. Results update as the user types (debounced 300ms). Back returns to Friends.

**Empty State (No Results):** "No one found. Check the name or try an email address."

**Offline Behaviour:** Search is disabled offline. A message: "Search requires an internet connection."

**Minimum Query Length:** 2 characters before search executes (prevents overly broad queries).

**Analytics Events:** `search_performed(query_length)`, `friend_request_sent_from_search`.

---

## S-25: Contribution Calendar

**Screen Purpose:** The user's complete activity history visualized as a GitHub-style contribution grid using the amber color scale.

**User Goal:** See their consistency over time. Feel motivated by long streaks. Identify patterns.

**User Emotion:** Pride in consistency. Motivation to maintain the streak. Self-reflection on gaps.

**Primary Action:** None — this is a read-heavy reflection screen.

**Secondary Actions:** Tap a day to see details. Toggle between views.

**Information Hierarchy:**
1. Screen title: "Progress"
2. **Streak Badge** — "Current Streak: [N] days" prominently displayed. Below: "Longest Streak: [N] days."
3. **Contribution Grid** — 52 weeks × 7 days. Horizontally scrollable. Newest day in the bottom-right. Color intensity per Design Bible (four amber levels).
4. **Day Detail (on tap)** — A tooltip or small card below the grid: "[Date]: [Total focused time]. [Activities list]."
5. **Monthly Summary** — Below the grid: a bar chart showing total focused hours per month for the current year.

**Navigation Behaviour:** This is the "Progress" tab in the bottom navigation.

**Entry Animation:** Grid cells fill with the cascade animation (30ms stagger per cell) on first load. Subsequent visits render instantly.

**Empty State (No Activity):**
- Grid is fully empty (all cells use the empty-state surface color).
- Message below: "Start a session to fill your first square."
- CTA: "Start a Session."

**Loading State:** Skeleton: grid-shaped placeholder with shimmer.

**Offline Behaviour:** Fully functional from cached data. Locally tracked sessions appear immediately.

**Accessibility:** Grid is announced as: "Contribution calendar. [Year]. [Month], [Day]: [Duration] of focused time." Each row is navigable. Days without activity announce: "No activity."

**Mobile Layout:** Grid fills full width. Horizontally scrollable (showing ~16 weeks). Monthly chart below, vertically scrollable.

**Tablet/Desktop Layout:** Full 52-week grid visible without scrolling. Monthly chart beside the grid.

**Analytics Events:** `contribution_calendar_viewed`, `contribution_day_tapped(date)`.

---

## S-26: Analytics Dashboard

**Screen Purpose:** Help the user understand their work patterns through meaningful data. No AI advice. Only honest numbers.

**User Goal:** Discover when they are most productive, how their consistency has changed over time, and where their time goes.

**User Emotion:** Self-awareness. Curiosity. Motivated reflection.

**Primary Action:** None — read-only.

**Information Hierarchy:**
1. Screen title: "Analytics"
2. **Period Selector** — "This Week" | "This Month" | "All Time". Segmented control.
3. **Key Metrics Row** — Four compact metric cards:
   - Total Focused Time
   - Average Session Length
   - Goal Completion Rate (%)
   - Current Streak
4. **Best Hours Chart** — A horizontal bar chart showing average focused minutes per hour of day (0–23). Highlights the user's peak hours.
5. **Best Days Chart** — A bar chart showing average focused minutes per day of week (Mon–Sun).
6. **Activity Breakdown** — A simple proportional bar or donut showing time split by activity type (Work: 45%, Study: 30%, Read: 25%).
7. **Trend Line** — A line chart showing weekly total focused time over the last 12 weeks.

**Charts follow Design Bible rules:** No gridlines. Amber palette. `caption` labels. No data point markers on line charts.

**Empty State:** "Complete a few sessions to see your patterns." No charts rendered.

**Loading State:** Skeleton: metric card placeholders + chart area placeholders.

**Offline Behaviour:** Analytics computed from locally cached session data. May be slightly stale.

**Accessibility:** Each metric is announced with label and value. Charts provide a text summary: "Your most productive hours are between 9 AM and 11 AM."

**Analytics Events:** `analytics_viewed(period)`.

---

## S-27: Weekly Reports

**Screen Purpose:** A curated summary of the past week's activity delivered every Sunday evening.

**User Goal:** Reflect on the week. Understand trends without manual analysis.

**User Emotion:** End-of-week reflection. Satisfaction or motivation to improve.

**Primary Action:** Read the report.

**Secondary Actions:** Share the report (future).

**Information Hierarchy:**
1. **Report Header** — "Week of [Date Range]"
2. **Summary Card:**
   - Total focused hours
   - Sessions completed
   - Goals completed / total goals
   - Streak status
3. **Comparison to Previous Week:**
   - "+2 hours from last week" (uses `success` color for improvement, `text-secondary` for no change, `warning` for decline — never `error` for decline, decline is not an error, it is information).
4. **Highlight:** "Your best day was Wednesday — 3 hours of focused studying."
5. **Mini Contribution Grid:** Just this week's row, showing the 7 squares.

**Navigation Behaviour:** Accessed from Notifications (tapping the weekly report notification) or from Analytics > "View Reports."

**Offline Behaviour:** Once the report is fetched, it is cached and viewable offline.

**Analytics Events:** `weekly_report_viewed`.

---

## S-28: Water Tracker

**Screen Purpose:** Allow the user to log water intake throughout the day.

**User Goal:** Stay hydrated. Quick logging with zero friction.

**User Emotion:** Routine self-care. Should feel effortless.

**This is NOT a separate screen on mobile.** Water logging is accessed via:
1. The "Log Water" chip on the Home screen (S-06).
2. The Session Complete screen (S-09).
3. A dedicated settings section to configure the daily target.

**Interaction:** Tapping "Log Water" increments a counter by one glass (250ml default). The counter is visible on the Home screen as a small indicator: "💧 4/8." Tapping the indicator opens a compact bottom sheet showing:
- Today's count: "[N] glasses"
- Daily target: "[N] glasses" (configurable)
- A row of glass icons — filled glasses are `accent-primary`, unfilled are `border-primary`
- Quick actions: "+1" button, "Undo" for the last log.

**Micro-interaction:** On log: the ripple effect per Design Bible (cool blue-gray, 400ms). The counter animates (number tick, 200ms).

**Analytics Events:** `water_logged`, `water_target_changed`.

---

## S-29: Mood Tracker

**Screen Purpose:** Allow the user to log their emotional state. This is for personal reflection, not sharing.

**User Goal:** Record how they feel. Build self-awareness over time.

**User Emotion:** Introspective.

**Like Water Tracker, this is NOT a separate full screen.** It is accessed via:
1. The "Log Mood" chip on the Home screen.
2. The Session Complete screen.
3. The Analytics dashboard shows mood trends over time.

**Interaction:** A compact selector with 5 options, represented as abstract shapes (not emojis — per Design Bible). The spectrum ranges from low energy to high energy. Labels below each: "Drained", "Low", "Steady", "Good", "Energized."

**Selection Behaviour:** Tapping a mood shape selects it (scale 1.1, color shifts to `accent-primary`). Other options dim. A "Save" button is not needed — selection auto-saves after a 500ms debounce.

**Privacy:** Mood data is visible only to the user. It is never shared with friends, groups, or displayed on public profiles. This is stated in the mood tracker's header: "Only you can see this."

**Analytics Events:** `mood_logged(value)`.

---

## S-30: Settings

**Screen Purpose:** Central configuration hub.

**User Goal:** Customize Grove to their preferences.

**User Emotion:** Maintenance. Infrequent visits.

**Information Hierarchy:**
A list of settings categories:

1. **Edit Profile** — Pushes to profile edit sheet.
2. **Appearance** — Theme toggle (Dark/Light/System).
3. **Notifications** — Pushes to Notification Settings (S-31).
4. **Privacy** — Pushes to Privacy Settings (S-32).
5. **Focus Sessions** — Pomodoro duration, break duration, focus detection toggle.
6. **Goals & Tracking** — Default activity types, water intake target.
7. **Connected Devices** — See devices logged in.
8. **Help & Support** — FAQ, contact, feedback.
9. **About** — Version number, licenses, acknowledgments.
10. **Log Out** — Destructive action (requires confirmation: "Are you sure you want to log out?").
11. **Delete Account** — Destructive action (requires password confirmation and a 72-hour grace period).

---

## S-31: Notification Settings

**Screen Purpose:** Control which notifications the user receives.

**User Goal:** Reduce unwanted notifications without losing valuable ones.

**Information Hierarchy:**
A list of toggles:

| Setting | Default | Description |
|---|---|---|
| Friend Activity | ON | "[Name] started studying" |
| Session Invites | ON | When a friend invites you to focus |
| Goal Reminders | ON | Daily reminder if goals are incomplete |
| Streak Warnings | ON | Reminder before streak breaks |
| Weekly Reports | ON | Sunday evening summary |
| Quiet Hours | OFF | Suppress all notifications between configurable times |

**Quiet Hours Configuration:** Two time pickers: "From" and "To" (e.g., 10:00 PM to 8:00 AM).

---

## S-32: Privacy Settings

**Screen Purpose:** Control what friends can see about the user.

**Information Hierarchy:**

| Setting | Default | Options |
|---|---|---|
| Show Activity Status | Friends Only | Everyone / Friends Only / Nobody |
| Show Contribution Grid | Friends Only | Friends Only / Nobody |
| Show Current Streak | Friends Only | Friends Only / Nobody |
| Focus Detection | OFF | ON / OFF (with explanation: "Grove can detect when you step away and offer to pause your timer.") |

---

## S-33: Connected Devices

**Screen Purpose:** Show all devices where the user is logged in.

**User Goal:** Security awareness. Ability to log out remotely.

**Information Hierarchy:**
List of sessions:
- Device type icon (phone/tablet/desktop)
- Device name ("iPhone 16 Pro" / "Chrome on Windows")
- Last active timestamp
- "This device" badge for the current session
- "Log Out" button on all other sessions

---

## S-34: Error Screens

### Network Error (Full Screen)
- Shown when the app cannot load critical data and has no cache.
- Illustration: A disconnected cable sketch.
- Heading: "No connection."
- Body: "Check your internet connection and try again."
- Button: "Try Again."
- This screen is used only as a last resort — all data-bearing screens should fall back to cached data before showing this.

### Server Error
- Shown when the API returns a 5xx error persistently.
- Heading: "Something went wrong on our end."
- Body: "We're looking into it. Your data is safe."
- Button: "Try Again."
- No error code shown to the user. The correlation ID is logged internally.

### Not Found
- Shown when navigating to a resource that does not exist (deleted group, blocked user).
- Heading: "This doesn't exist."
- Body: "It may have been removed or made private."
- Button: "Go Home."

---

## S-35: Maintenance Screen

- Shown during planned downtime.
- Illustration: A desk with a "Be right back" sign.
- Heading: "Grove is resting."
- Body: "We're doing some maintenance. We'll be back shortly."
- No button. No retry. The app checks connectivity every 30 seconds silently and auto-navigates to Home when the server is available.

---

## S-36: Offline Mode Indicator

This is NOT a separate screen. It is a **persistent banner** that appears at the top of any screen when the device is offline.

- Banner background: `bg-tertiary`.
- Text: "You're offline. Changes will sync when connected." in `body-small`, `text-secondary`.
- The banner slides down from behind the status bar (250ms) when connectivity is lost and slides up when connectivity returns.
- The banner is non-dismissible. It disappears only when the network returns.

**Behaviour by screen:**
- Home: Fully functional with cached data. Start Session works.
- Active Session: Fully functional. Timer is local.
- Friends: Cached list. Online status hidden. Search disabled.
- Groups: Cached list. Cannot join rooms.
- Goals: Fully functional. Created locally.
- Contribution Calendar: Cached data. Locally tracked sessions appear.
- Analytics: Locally computed.
- Settings: Fully functional (changes saved locally).
- Notifications: Cached. No new notifications arrive.

---

# Part III — User Flows

---

## F-01: First Launch Flow

```
App installed → Open → Splash (S-01) → Auth check: no session
→ Onboarding (S-02, 3 screens) → Create Account (S-03)
→ Success → Home (S-06, empty state)
→ Prompt: "Set your first goal"
→ Goal Creation Sheet → Goal saved
→ Home (with goal card) → "Start Session" button prominent
```

**Expected Emotion:** Curiosity → Understanding → Commitment → Ready to start.

**Possible Errors:**
- Account creation fails (network) → Error inline, retry available.
- Email already registered → "This email is already registered. Log in?"

---

## F-02: Returning User Flow

```
Open → Splash (S-01) → Auth check: valid session
→ Home (S-06) → Today's progress visible
→ If session was paused → "Resume" button shown instead of "Start Session"
```

**Time to first interaction:** < 2 seconds.

---

## F-03: Creating Goals

```
Home → "Set Goal" chip (or Goals tab → "Add Goal")
→ Goal Creation Sheet
→ Select activity type → Set duration → Select period (Today/This Week)
→ "Save Goal" → Sheet dismisses
→ Goal appears in Home progress card (or Goals list)
```

**Possible Errors:**
- Duration set to 0 → Validation: "Set a duration for your goal."

---

## F-04: Completing Goals

```
User completes focus sessions throughout the day
→ Goal progress bar fills incrementally after each session
→ When total session time ≥ goal duration:
→ Goal card shows completion checkmark (animation per Design Bible)
→ Contribution grid square fills
→ If this completes a streak day → Streak counter increments
→ Toast: "Daily goal completed."
```

**Passive completion:** The user does not manually "complete" a goal. It auto-completes when tracked time meets the target. This is important — manual completion would add friction and enable dishonest tracking.

---

## F-05: Inviting Friends

```
Friends (S-13) → Search (S-24) → Type name or email
→ Results appear → Tap "Add Friend"
→ Button changes to "Pending" → Friend receives notification
→ Toast: "Friend request sent to [Name]."
```

**Alternate path:**
```
Friend Profile (S-16) → Overflow menu → "Invite to Grove" (for friends not on the platform)
→ Share sheet with a personalized invite link
```

---

## F-06: Accepting Friend Invitations

```
Notification received: "[Name] wants to connect"
→ Option A: Tap notification → Friend Requests (S-14) → "Accept"
→ Option B: Open app → Notifications badge → Friend Requests → "Accept"
→ Accept animation plays → Toast: "You and [Name] are now connected."
→ [Name] appears in Friends list
```

---

## F-07: Starting a Focus Session

```
Home (S-06) → "Start Session" button
→ Start Focus Session sheet (S-07)
→ Select activity → Select timer mode → Optional: invite friend
→ "Start Focusing" → Active Session (S-08)
→ Timer starts → UI enters focus mode
```

**Shortcut:** If the user's last session was "Study, Countdown, 45 min", tapping "Start Session" pre-fills these. A "Quick Start" option appears that skips the configuration entirely: "Start studying for 45 min?"

---

## F-08: Joining a Study Room

```
Option A: Friends (S-13) → Friend focusing → "Join" button → Room (S-19/S-20)
Option B: Notification: "[Name] invited you to focus" → "Join" → Room
Option C: Groups (S-17) → Group card → Group Details (S-18) → "Join Room" → Room (S-19)
```

**Joining behaviour:**
1. User taps "Join."
2. If no active session: Start Session sheet appears pre-configured.
3. If active session exists: User joins the room immediately with their current session continuing.

---

## F-09: Completing Sessions

```
Active Session (S-08) → Timer reaches target (countdown/pomodoro)
OR user taps "End Session" (stopwatch)
→ Completion animation plays
→ Session Complete (S-09)
→ Optional: log mood, log water
→ "Done" → Home (S-06) → Progress updated
```

**Session data saved:** Activity type, start time, end time, duration, pauses, mood (if logged), device, timezone.

---

## F-10: Receiving Notifications

```
Push notification arrives (device lock screen / notification shade)
→ User taps notification
→ App opens → Navigates to relevant screen:
  - Friend activity → Friend Profile
  - Session invite → Room join confirmation
  - Goal reminder → Goals or Home
  - Weekly report → Weekly Report
```

**In-app notification:** If the app is open, a banner slides down from the top (per Design Bible) and auto-dismisses after 4 seconds.

---

## F-11: Offline Usage

```
User loses connectivity (airplane mode, poor signal)
→ Offline banner appears on all screens
→ User can:
  - Start sessions (timer is local)
  - Create goals (stored locally)
  - Log water and mood (stored locally)
  - View cached friends, goals, contribution grid, analytics
→ User regains connectivity
→ Offline banner dismisses
→ Local changes sync to server silently
→ TanStack Query refetches stale data in background
→ User sees no interruption
```

---

## F-12: Synchronization

```
Connectivity restored after offline period
→ Mutation queue replays in order:
  1. Session completed (POST /sessions)
  2. Goal created (POST /goals)
  3. Water logged (POST /wellness/water)
  4. Mood logged (POST /wellness/mood)
→ Each mutation succeeds → local cache updated
→ If conflict (Last-Write-Wins) → server version accepted
→ Background queries refetch: contribution grid, friend list, notifications
→ UI updates silently
```

---

## F-13: Updating Profile

```
Profile (S-15) → "Edit Profile"
→ Bottom sheet: Display name input, avatar upload
→ Change name → "Save" → Sheet dismisses → Name updated across all screens
→ Upload avatar → Image picker → Crop → Upload to Cloudinary → Avatar updated
```

**Offline:** Name change saved locally. Avatar upload queued (requires connectivity).

---

## F-14: Changing Privacy Settings

```
Profile → Settings → Privacy (S-32)
→ Toggle "Show Contribution Grid" from "Friends Only" to "Nobody"
→ Immediate effect: no confirmation needed (non-destructive, reversible)
→ Friends can no longer see this user's grid on Friend Profile
```

---

## F-15: Leaving Groups

```
Groups (S-17) → Group Details (S-18) → Overflow menu → "Leave Group"
→ Confirmation: "Leave [Group Name]? You can rejoin later."
→ "Leave" → Group removed from user's list → Redirect to Groups list
→ Other members see: "[Name] left the group." (system message in chat)
```

---

## F-16: Deleting Account

```
Settings → "Delete Account"
→ Warning screen:
  - Heading: "Delete your account?"
  - Body: "This will permanently delete all your data, including sessions, goals, and progress. This cannot be undone."
  - "Your data will be deleted in 72 hours. You can log back in during this period to cancel."
→ Password confirmation input
→ "Delete My Account" button (destructive style)
→ On confirm: logged out → Login screen
→ Within 72 hours: logging in cancels deletion with a toast: "Welcome back. Your account deletion has been cancelled."
→ After 72 hours: all data permanently deleted per privacy requirements.
```

---

## F-17: Recovering Password

```
Login (S-04) → "Forgot password?" → Forgot Password (S-05)
→ Enter email → "Send Reset Link"
→ Confirmation screen shown (regardless of email existence)
→ User opens email → Taps reset link
→ Opens in app (deep link) or web (if web app)
→ Reset Password screen: New password input, Confirm password input
→ "Reset Password" → Success → Login screen with toast: "Password reset. Log in with your new password."
```

---

# Part IV — Edge Cases

---

## E-01: No Internet

- All offline-capable screens render from cache.
- Non-cacheable screens (Search, Room Join) show a simple inline message: "This feature requires internet."
- The "Start Session" button always works.
- The persistent offline banner (S-36) is visible on all screens.

## E-02: Poor Internet

- API requests that take > 5 seconds show a skeleton/spinner but do not fail.
- API requests that take > 15 seconds show an inline error: "Taking longer than usual. Tap to retry."
- Socket.IO reconnects with exponential backoff. Presence data may be stale. Room participant data freezes until reconnected.
- WebRTC degrades video quality automatically. If bandwidth drops below the minimum, video frames freeze and a "Low connection" indicator appears on the participant's card.

## E-03: No Friends

- Home: Friend activity section shows the "Add friends" empty state.
- Rooms: "Focus Together" and room features are hidden or grayed out.
- The core solo experience (timer, goals, contribution grid) is fully functional.

## E-04: No Study History

- Home: Progress card shows "0 minutes today."
- Contribution Grid: Fully empty grid with the "Start a session" prompt.
- Analytics: Empty state: "Complete a few sessions to see your patterns."

## E-05: No Completed Goals

- Goals screen shows "No goals for today" empty state.
- Contribution Grid squares remain at Level 0 (empty).

## E-06: No Notifications

- Notifications screen: "You're all caught up."

## E-07: Camera Unavailable

- If the device has no camera or permission is denied: the "Toggle Camera" button in rooms is replaced by a disabled state with a tooltip: "Camera unavailable."
- The room functions normally — camera is optional.

## E-08: Permission Denied (Notifications)

- If the user denies notification permission: notifications settings show a banner: "Notifications are turned off. Enable them in your device settings to receive reminders."
- A direct link/button to open the device's notification settings.

## E-09: Video Disconnected Mid-Room

- The disconnected participant's video frame fades to their avatar with a "Reconnecting..." label.
- Their timer continues on their device.
- After 30 seconds without reconnection, the participant shows as "Offline" but remains in the room.
- If reconnected, their video feed resumes seamlessly.

## E-10: Battery Saver Mode

- Background timer may be throttled by the OS. A note in settings: "Battery saver mode may affect timer accuracy when the app is in the background."
- The timer resynchronizes when the app is foregrounded (using the session's `startTime` vs. the current time to calculate elapsed duration, bypassing any ticks that were missed).

## E-11: App Restart During Active Session

- On app kill during an active session: the session state (start time, activity, mode) is persisted to local storage.
- On next launch: if a persisted session exists, the user is shown: "You had an active session. Resume or discard?"
  - "Resume" — recalculates elapsed time from `startTime` to now and resumes.
  - "Discard" — deletes the persisted session without saving.
  - If the elapsed time since `startTime` exceeds 4 hours, the session is automatically discarded (assumed the user forgot and the session is invalid).

## E-12: Device Switching

- User starts a session on their phone, opens Grove on their desktop.
- The desktop shows: "Active session on another device." with the timer mirrored (synced via server). No controls are available on the second device — the session is controlled from the originating device only.
- Goals and contribution data sync across devices via the server.

## E-13: Timezone Changes

- Per the PRD: streaks are tied to the 24-hour period of the timezone where the day started.
- If a user flies from New York (UTC-4) to London (UTC+0), their "day" continues in the New York timezone until midnight New York time. The next day begins in London time.
- The user's timezone is updated on the server when detected (via the client reporting `Intl.DateTimeFormat().resolvedOptions().timeZone`).

## E-14: Clock Changes (DST)

- Timers use `performance.now()` or `Date.now()` intervals, which are not affected by clock adjustments.
- The elapsed time calculation is based on `startTime` (absolute timestamp) vs. current time, which handles DST transitions correctly.

---

# Part V — Accessibility Specification

---

## A-01: Screen Reader Support

- Every interactive element has an accessible label.
- Decorative images have `alt=""`.
- Illustrations have descriptive alt text: "Illustration of a quiet desk with a lamp and notebook."
- The timer announces its value every 30 seconds during a session.
- Form errors are announced immediately when they appear.
- Modals and sheets trap focus and announce their title.
- The contribution grid provides cell-by-cell navigation with date and value announcements.

## A-02: Keyboard Navigation (Desktop/Web)

- All interactive elements are focusable via Tab.
- Focus order follows the visual layout top-to-bottom, left-to-right.
- Focus ring: 2px `accent-primary` outline, 2px offset.
- Keyboard shortcuts:
  - `S` — Start session (from Home)
  - `Space` — Pause/resume (during session)
  - `Escape` — Close modal/sheet, cancel session
  - `G` — Go to Goals
  - `P` — Go to Progress
  - `F` — Go to Friends
  - `N` — New goal
  - `?` — Show keyboard shortcut overlay

## A-03: Reduced Motion

- All transitions become instant (0ms) when `prefers-reduced-motion` is active.
- The timer colon does not blink.
- Skeleton shimmers become static.
- Contribution grid renders without cascade animation.
- Screen transitions are cuts, not slides or fades.

## A-04: Large Text

- Layouts accommodate up to 200% text scaling.
- At extreme scales, stat rows reflow from horizontal to vertical stacking.
- Touch targets maintain 44×44px minimum.
- No text truncation at standard scaling. Truncation with ellipsis allowed at ≥150% scaling.

## A-05: One-Handed Usage

- All primary actions are in the bottom 60% of the screen.
- The Start Session button is in the thumb zone.
- Bottom navigation is the primary navigation method.
- No critical actions in the top corners.

## A-06: Color Blindness

- Status (success/warning/error) is never communicated by color alone. Icons and text labels accompany every color indicator.
- The amber/sage/ochre/rose palette maintains distinguishable hue separation under protanopia, deuteranopia, and tritanopia simulation.

---

# Part VI — Analytics Event Catalog

---

All analytics events follow the naming convention: `noun_verb` (lowercase, underscore-separated).

| Event | Trigger | Properties |
|---|---|---|
| `app_launched` | App opens | `source: cold/warm` |
| `session_started` | Focus session begins | `activity, mode, duration, with_friend` |
| `session_completed` | Session reaches goal or user ends | `activity, duration, mode` |
| `session_paused` | User pauses timer | `elapsed` |
| `session_cancelled` | User cancels without saving | `elapsed` |
| `goal_created` | New goal saved | `activity, duration, period` |
| `goal_completed` | Goal auto-completed | `activity, duration` |
| `friend_request_sent` | User sends request | |
| `friend_request_accepted` | User accepts request | |
| `room_joined` | User enters study room | `type: group/one_on_one` |
| `room_left` | User exits room | `duration_in_room` |
| `camera_toggled` | Camera on/off in room | `state: on/off` |
| `water_logged` | Water intake logged | `count` |
| `mood_logged` | Mood recorded | `value` |
| `notification_tapped` | User taps a notification | `type` |
| `contribution_calendar_viewed` | User opens Progress | |
| `analytics_viewed` | User opens Analytics | `period` |
| `weekly_report_viewed` | User opens weekly report | |

**Privacy rule:** No event captures personal content (goal titles, chat messages, friend names). Only structural metadata is tracked.

---

*End of UX Blueprint.*
