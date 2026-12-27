# Design prompt

Paste everything below the line into your AI design or coding tool (Claude, v0, Lovable, etc.).
Replace `[App name]` first.

---

Design the web app UI for **[App name]**, a goal tracker for young people in tech (students, junior devs, designers, founders, roughly 18–30).

## What the app does
1. The user uploads a PDF that summarises their goals.
2. The app reads it and turns it into a clear list of goals, each with a deadline and milestones. The user checks and edits this list before saving.
3. The app emails the user motivational reminders based on those goals ("This month you said you'd ship your portfolio. 12 days left. Nail the design this week.").
4. The user can check off milestones, see progress, and change how often and in what tone they get reminders.

## Stack
- Next.js (App Router) + TypeScript + Tailwind CSS v4. No other UI library unless I ask.
- Reusable components in `src/components`, pages in `src/app`.
- Mobile-first and fully responsive. Most users will open it from a reminder email on their phone.

## The number one rule: easy to navigate and use
- A first-time user goes from landing page to "goals saved" in **3 steps or fewer**: sign up → upload PDF → confirm goals.
- **One main action per screen**, shown as a single filled button. Secondary actions are outlined or text buttons.
- Navigation has **4 items at most**: Dashboard, Goals, Reminders, Settings. Sidebar on desktop, bottom tab bar on mobile. Always show the user where they are (active state).
- Plain labels, no jargon: "Upload your goals", not "Ingest document".
- Every empty state says what to do next and gives the button for it.
- Every action gives clear feedback: loading states, success toasts, friendly error messages that say how to fix the problem.
- No hidden features behind icons without labels. No hamburger menus on desktop.

## Screens to design
1. **Landing page**: one-line headline, a short "how it works" in 3 steps with icons, one CTA ("Upload your goals — it's free"), and an example reminder email as social proof.
2. **Sign up / Log in**: email + password, plus "Continue with Google". Short and centred.
3. **Upload**: large drag-and-drop area for the PDF, file size limit shown, upload progress, then a "Reading your goals…" state.
4. **Review goals**: the extracted goals as editable cards (title, deadline, milestones, "why this matters"). User can edit, delete or add a goal, then press one button: "Looks good, start my reminders".
5. **Dashboard**: greeting, "This week's focus" card at the top (the nearest deadline), progress rings or bars per goal, days-left countdowns, next reminder date.
6. **Goal detail**: milestones as a checklist, progress bar, deadline, history of reminders sent for this goal.
7. **Reminders**: frequency (daily / weekly / smart — more often near deadlines), day and time picker, tone picker shown as 3 cards with a sample message each (Gentle, Coach, Tough love), a "Send me a test email" button, and a clear pause / unsubscribe toggle.
8. **Settings**: profile, email address, time zone, delete account and data.
9. **Reminder email template**: simple, readable on mobile, one goal per email, a progress line, one button ("Update my progress"), and an unsubscribe link in the footer.

## Visual style
- Clean, modern, calm and motivating. Not corporate, not childish. Think Linear or Notion, with a bit more energy.
- Light mode by default, with dark mode support.
- One accent colour (an energetic but readable colour such as indigo or emerald) used only for main actions and progress. Neutral greys for everything else.
- System font stack or Inter. Clear heading sizes, body text at least 16px, line-height around 1.5.
- Generous spacing, rounded corners (around 12px), soft shadows only on cards.
- Use status colours consistently: on track = green, close deadline = amber, overdue = red. Always pair colour with text or an icon.

## Accessibility
- WCAG AA contrast, visible focus rings, everything usable with a keyboard.
- Tap targets at least 44px. Form fields have visible labels, not only placeholders.
- Respect `prefers-reduced-motion`. Keep animations short and subtle.

## Output
- Start with the shared layout (navigation, page shell) and the design tokens (colours, spacing, radius) in `globals.css` using Tailwind v4's `@theme`.
- Then build each screen in the order above, using realistic sample data (e.g. "Ship my portfolio site — due Jan 31 — 2 of 4 milestones done").
- Keep components small and named clearly (`GoalCard`, `UploadDropzone`, `TonePicker`, `ProgressRing`, `EmptyState`).
- Don't connect a backend yet. Use mock data in `src/lib/mock-data.ts` so I can click through every screen.
