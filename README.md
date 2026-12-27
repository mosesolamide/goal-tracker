# Goal Tracker

Upload a PDF of your goals. The app turns it into goals, deadlines and milestones, then emails you reminders that keep you moving.

Built with Next.js, TypeScript, Tailwind CSS and Postgres. Claude reads the PDFs and writes the reminders.

## Run it on your computer

1. Copy `.env.example` to `.env.local` and fill it in. Only `DATABASE_URL` is needed to start.
2. `npm install`
3. `npm run dev`, then open http://localhost:3000

The app creates its database tables by itself.

## What each setting switches on

| Setting | Without it |
|---|---|
| `DATABASE_URL` | Nobody can sign up or log in |
| `ANTHROPIC_API_KEY` | PDFs can't be read (goals can be typed in), and reminders use a plain template |
| `EMAIL_FROM` and `RESEND_API_KEY`, or `SMTP_HOST` | No email: no confirmation links, reminders or password resets |

## Deploy on Pxxl

Import the GitHub repository, then add the settings above under the project's **Secrets**. For the database, use a reference:
`DATABASE_URL=${{your-database-name.DATABASE_PRIVATE_URL}}`.

Reminders are sent by the app itself, which checks every minute (`src/lib/scheduler.ts`), so it has to run as a web service that's always on.
Paid Pxxl plans never sleep. No cron job is needed.

## Where things are

| Path | What it does |
|---|---|
| `src/app` | Pages |
| `src/components` | Forms and interface parts |
| `src/lib/actions.ts` | Everything that saves or sends |
| `src/lib/data.ts` | Everything pages read |
| `src/lib/db.ts` | Database connection and tables |
| `src/lib/schedule.ts` | When the next reminder goes out |
| `src/lib/reminders.ts` | Picks the goal and sends the reminder |
| `src/lib/ai.ts` | Reads PDFs and writes reminders |
| `src/emails/templates.ts` | Email design |
