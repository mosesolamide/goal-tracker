# Design guide

A blueprint for building the goal tracker yourself. It covers how the app should look and flow.
It contains no app code. Build the screens in the order listed in section 5.

---

## 1. The rules (check every screen against these)

1. **3 steps to value.** A new user goes Sign up → Upload PDF → Confirm goals, then lands on the Dashboard.
2. **One main button per screen.** It's the only filled (coloured) button. Everything else is outlined or plain text.
3. **4 menu items, never more:** Dashboard · Goals · Reminders · Settings.
4. **Always show where the user is.** Highlight the active menu item.
5. **Plain words.** "Upload your goals", not "Import document".
6. **No dead ends.** Every empty screen says what to do next and has a button for it.
7. **Always give feedback.** Show a loading state while waiting, a toast after saving, and an error message that says how to fix the problem.
8. **Mobile first.** People will open the app from a reminder email on their phone.

---

## 2. Visual style

### Colours

| Name | Light mode | Dark mode | Use it for |
|---|---|---|---|
| Page background | `#F7F7F9` | `#0D0E12` | Behind everything |
| Surface | `#FFFFFF` | `#16181D` | Cards, sidebar, inputs |
| Subtle | `#F1F2F5` | `#1E2027` | Hover states, empty progress bars, tip boxes |
| Border | `#E4E5EA` | `#2A2D36` | Card and input borders, dividers |
| Text | `#16171D` | `#F2F3F5` | Headings and body text |
| Muted text | `#5D6170` | `#A0A4B0` | Descriptions, hints, labels on stats |
| **Brand (indigo)** | `#4F46E5` | `#4F46E5` | Main buttons, progress, active menu item, links |
| Brand hover | `#4338CA` | `#5B54EA` | Main button on hover |
| Brand soft | `#EEF2FF` | `#23224A` | Active menu background, highlight boxes |
| Success | `#15803D` on `#DCFCE7` | `#4ADE80` on `#12301C` | "On track" |
| Warning | `#B45309` on `#FEF3C7` | `#FBBF24` on `#3A2A0C` | "Due soon" (14 days or less) |
| Danger | `#B91C1C` on `#FEE2E2` | `#F87171` on `#3B1414` | "Overdue", errors, delete |

Use only **one** accent colour (indigo). Use it for actions and progress, nothing else.
Never show status with colour alone. Always add an icon or a word ("Overdue").

### Type
- **Font:** Inter (from Google Fonts), or the system font.
- **Page title:** 28–30px, semibold, slightly tight letter-spacing.
- **Section title:** 18px, semibold.
- **Body:** 16px, line-height 1.5. Never go smaller than 16px for body text.
- **Small / hints:** 14px, muted colour.

### Shape and spacing
- **Corner radius:** 12px on cards, 8px on buttons and inputs, fully round on badges.
- **Shadows:** soft and only on cards (`0 1px 2px` + `0 4px 16px` at about 5% black).
- **Spacing scale:** 4 · 8 · 12 · 16 · 24 · 32 · 48px. Use 16px inside small cards and 24px inside big cards.
- **Max content width:** about 1000px on desktop. Forms are narrower, about 720px.

### Motion
- Keep it short: 150–300ms, ease-out.
- Turn animation off when the user has "reduce motion" switched on.

---

## 3. Layout

### Desktop (1024px and wider)
```
┌──────────────┬──────────────────────────────────────────┐
│ ◎ Goal Tracker│                                          │
│              │   Page title                              │
│ ▣ Dashboard  │   Short description                       │
│ ○ Goals      │                                          │
│ ○ Reminders  │   ┌──────────────────────────────────┐   │
│ ○ Settings   │   │  Content cards                   │   │
│              │   └──────────────────────────────────┘   │
│ [↑ Upload new│                                          │
│    goals]    │                                          │
│              │                                          │
│ (T) Tobi     │                                          │
│  tobi@...    │                                          │
└──────────────┴──────────────────────────────────────────┘
  sidebar 256px         main area, centred, max ~1000px
```

### Mobile (under 1024px)
```
┌─────────────────────────┐
│ ◎ Goal Tracker  ↑ Upload │  ← top bar, 56px, sticks to top
├─────────────────────────┤
│ Page title               │
│                          │
│ ┌──────────────────────┐ │
│ │ Cards, full width    │ │
│ └──────────────────────┘ │
│                          │
├─────────────────────────┤
│  ⌂     ◎     🔔     ⚙   │  ← bottom tab bar, 64px tall,
│ Dash  Goals Remind Settn │    icon + label, sticks to bottom
└─────────────────────────┘
```
Leave space at the bottom of the page so the tab bar doesn't cover content.

**Sign up, Upload and Review** don't show the menu, only the logo. This keeps new users focused on finishing setup.

---

## 4. Components to make first

| Component | What it looks like |
|---|---|
| **Button** | 4 types: *Primary* (filled indigo, white text), *Secondary* (white with border), *Ghost* (text only), *Danger* (red tint). At least 44px tall. Shows a small spinner while loading. |
| **Card** | Surface background, 1px border, 12px corners, soft shadow. |
| **Input / Select / Textarea** | 44px tall, label **above** (never only a placeholder), hint text below in muted 14px, red border and message on error. |
| **Status badge** | Round pill with an icon and a word: On track (green), Due soon (amber), Overdue (red), Done (indigo). |
| **Progress bar** | 8px tall, rounded. Grey track, coloured fill matching the status. |
| **Progress ring** | 64px circle showing a percentage in the middle. Used on goal cards. |
| **Empty state** | Dashed border box with a round icon, a title, one sentence and one button. |
| **Toast** | Small card that appears at the bottom centre with a ✓ or ⚠ icon and a close ×, then disappears after 4 seconds. |
| **Toggle switch** | For "Reminders on/off". Indigo when on, grey when off. |
| **Step indicator** | `① ── ② ── ③` with labels. Finished steps are filled with a ✓, the current step is outlined. |

---

## 5. Screens (build in this order)

### 5.1 Landing page `/`
```
[Logo]                                [Log in] [Sign up]

 ✦ Built for people in tech
 You wrote your goals down.          ┌ Example email ──────┐
 Now actually hit them.              │ 12 days left on your│
 Upload your goals as a PDF...       │ portfolio           │
                                     │ Hey Tobi, ...       │
 [ Upload your goals — it's free → ] │ ▓▓▓▓░░░░ 2 of 4     │
 No card needed. Takes 2 minutes.    │ [Update my progress]│
                                     └─────────────────────┘
──────────────── How it works ────────────────
 [1 Upload your goals] [2 Check what we found] [3 Get reminders]
 ✓ Pick your tone  ✓ More reminders near deadlines  ✓ Pause any time
                  [ Get started ]
```
On mobile, the example email goes **under** the headline.

### 5.2 Sign up / Log in `/signup`, `/login`
- Card centred on the page, about 400px wide.
- Title "Create your account" with the line "Then upload your goals. It takes 2 minutes."
- **[Continue with Google]** (secondary button), then a "or" divider, then Email and Password fields, then **[Create account]** (primary).
- Bottom line: "Already have an account? Log in".
- After sign up → `/upload`. After log in → `/dashboard`.

### 5.3 Upload `/upload` (step 2 of 3)
```
 ✓ ── ② ── ③
 Upload your goals
 Add the PDF with your goals. You can edit everything next.

 ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
 │            (↑)                 │
 │     Drag your PDF here         │   ← dashed border,
 │     PDF only · up to 10 MB     │     turns indigo on drag-over
 │       [ Choose a file ]        │
 └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘

 Tips for the best results (grey box)
 ✓ One goal per line or heading
 ✓ Add a deadline ("by March" is fine)
 ✓ Say why it matters
```
**States to design:**
- **Uploading:** file name, file size and a progress bar.
- **Reading:** "Reading your goals…" with a spinner and "This takes a few seconds."
- **Error:** red box under the dropzone that says what went wrong and how to fix it, for example "That file isn't a PDF. Export your goals as a PDF and try again."

### 5.4 Review goals `/review` (step 3 of 3)
- Highlight box at the top: "✦ We found 3 goals in your PDF. Check the details, then start your reminders."
- One card per goal, with these fields: **Goal** (text) · **Deadline** (date picker) · **Why it matters** (2-line textarea) · **Milestones** (a list of inputs, each with an ×, plus "+ Add milestone").
- "Remove" (ghost, red) in the top corner of each card.
- Under the cards: **[+ Add another goal]** (secondary, full width).
- **Main button stuck to the bottom of the screen:** "Looks good, start my reminders" → toast "Goals saved" → `/dashboard`.
- If a goal has no title, show an error toast and put the cursor in that field.

### 5.5 Dashboard `/dashboard`
```
 Hey Tobi 👋
 Here's where you stand this week.

 ┌ This week's focus (indigo-tinted header) ───────────┐
 │ Ship my portfolio site                  [Due soon]  │
 │ 📅 Due 28 Dec · 12 days left                        │
 │ ┌ Next step: Build the site in Next.js ┐ (grey box) │
 │ ▓▓▓▓▓▓▓▓░░░░░░░░  2 of 4                            │
 │ [ Update progress ]                                 │
 └─────────────────────────────────────────────────────┘

 [◎ Active goals 3] [✓ Milestones 8/15] [🔔 Next reminder Mon 21 Dec, 08:00]

 Your goals                                    See all →
 [(50%) Ship my portfolio...  ›] [(25%) Solve 60 DSA...  ›]
 [(33%) AWS certificate...    ›] [(100%) 4 blog posts... ›]
```
- **Focus goal:** the unfinished goal with the nearest deadline (overdue goals come first).
- The stat cards are 3 across on desktop and stack on mobile. "Next reminder" links to Reminders.
- Goal cards show a progress ring, the title, "2 of 4 milestones · 12 days left" and a status badge. The whole card is clickable.

### 5.6 Goals list `/goals`
- Title "Goals", with "Sorted by deadline, nearest first." and **[↑ Upload new PDF]** (secondary) on the right.
- Section "In progress (3)": full-width rows with the title, 📅 due date and days left, a status badge, a progress bar and "2/4 done".
- Section "Completed (1)" uses the same rows, underneath.
- **Empty state:** "You don't have any goals yet" + [Upload your goals].

### 5.7 Goal detail `/goals/[id]`
```
 ← All goals
 Ship my portfolio site                     [Due soon]
 📅 Due Monday, 28 Dec 2026 · 12 days left

 Milestones                          │ ┌ Why this matters ┐
 ▓▓▓▓▓▓░░░░  2 of 4 done             │ │ I'm applying for │
 ┌─────────────────────────────────┐ │ │ frontend roles...│
 │ ☑ Pick 3 best projects (strike) │ │ └──────────────────┘
 │ ☑ Finish the design             │ │   (sidebar on desktop,
 │ ☐ Build the site in Next.js     │ │    goes below on mobile)
 │ ☐ Deploy and share the link     │ │
 └─────────────────────────────────┘ │
 Reminders sent
 [Tue 15 Dec · 12 days left on your portfolio · preview text...]
```
- Each milestone row is at least 56px tall, and the **whole row** is tappable.
- Ticking a milestone updates the progress bar and shows the toast "Nice — 'Build the site' done."
- **Empty reminders state:** "No reminders yet. Your first one goes out on your next reminder day."

### 5.8 Reminders `/reminders`
Put these in order from top to bottom:
1. **On/off card** (at the top so it's easy to find): a toggle with "Reminders are on · We email you at tobi@...". When paused, the card turns amber and the line reads "You won't get emails until you turn this back on".
2. **How often:** 3 radio cards. *Smart* (recommended: weekly, then more often near a deadline) · *Weekly* · *Daily*. Then **Day** (hide it for Daily) and **Time**, with the hint "In your time zone. Change".
3. **Tone:** 3 cards side by side (stacked on mobile), each with a sample line:
   - *Gentle:* "Small steps count. Could you find 30 minutes this week?"
   - *Coach:* "12 days left. Design's done — block two evenings and get the homepage live."
   - *Tough love:* "You said December. No more planning — ship it this week."
   The selected card gets an indigo border, a tinted background and a ✓.
4. **"See what you'll get"** card: [Send me a test email] (secondary) and a "preview it here" link.
5. **[Save changes]** (primary), at the bottom right on desktop and full width on mobile.

When reminders are paused, grey out sections 2–4.

### 5.9 Settings `/settings`
- **Profile card:** First name ("Used to greet you in reminders"), Email ("Where your reminders go"), Time zone (dropdown), then [Save changes].
- **Delete account card** (red title, faint red border): explains what gets deleted and that it can't be undone, then [Delete my account] (danger).
  - Clicking it shows a red confirmation box inside the card: **[Yes, delete everything]** and **[Keep my account]**. Never delete on the first click.

### 5.10 Reminder email
```
┌───────────────────────────────────────┐
│ ● Goal Tracker                         │
├───────────────────────────────────────┤
│ Hey Tobi,                              │
│ You said December is when the          │
│ portfolio ships. The design is done... │
│ ┌ grey box ──────────────────────────┐ │
│ │ Your goal · 12 days left           │ │
│ │ Ship my portfolio site             │ │
│ │ ▓▓▓▓▓▓▓░░░░░░░                     │ │
│ │ 2 of 4 milestones done             │ │
│ └────────────────────────────────────┘ │
│ This week: Block two evenings and...   │
│ [ Update my progress ]                 │
├───────────────────────────────────────┤
│ Change how often · Unsubscribe (small) │
└───────────────────────────────────────┘
```
- Max width 520px. Cover one goal per email and include one button.
- **Subject line:** short and specific, for example "12 days left on your portfolio".
- Email apps ignore most CSS, so build the email with inline styles and tables. React Email makes this easier.

---

## 6. Accessibility checklist
- [ ] Text contrast is at least 4.5:1. The colours in section 2 already pass.
- [ ] A visible focus ring (2px indigo outline) when tabbing with the keyboard.
- [ ] Everything works with the keyboard alone.
- [ ] Tap targets are at least 44×44px.
- [ ] Every input has a visible label.
- [ ] Errors are announced to screen readers and explain how to fix the problem.
- [ ] Icons that sit next to text are hidden from screen readers. Icon-only buttons have an `aria-label`.
- [ ] Respect "reduce motion".

## 7. Suggested sample data for building
Use made-up data until the backend exists:
- **Ship my portfolio site.** Due 28 Dec. 2 of 4 milestones done. Status: due soon.
- **Solve 60 DSA problems.** Due 31 Jan. 1 of 4 done. Status: on track.
- **Get the AWS Cloud Practitioner certificate.** Due 10 Dec. 1 of 3 done. Status: overdue.
- **Publish 4 technical blog posts.** Due 31 Mar. 4 of 4 done. Status: done.
