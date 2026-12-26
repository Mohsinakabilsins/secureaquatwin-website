# Supabase setup for the PDA dashboard

Without these settings the dashboard still works and keeps alerts, reports and the event log in the browser only.
With them, everyone on the team sees the same records and signs in with a real account.

## 1. Project
Create a project at supabase.com. In the SQL Editor, run `schema.sql`. It makes three tables (`staff`, `incidents`, `events`),
turns on row level security, and adds a trigger so every new sign-up becomes a **Viewer**.

## 2. Settings
Add these two to the hosting project (Vercel: Settings > Environment Variables), and to `.env.local` when working on your own computer:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_KEY=sb_publishable_xxx
```

Both are safe in a browser: the publishable key only reaches the data that the rules in `schema.sql` allow, and the secret key is never used here.

## 3. Roles
Supabase > Table Editor > `staff`: change a person's `role` to `Operator` or `Analyst`. Only an Operator can acknowledge and close
alerts; an Analyst can load readings and switch wells and sensors; a Viewer can look at everything and change nothing.
Nobody can change their own role: the rules block it.

## What the rules allow
| Table | Read | Write |
|---|---|---|
| `staff` | any signed-in user | only your own row, and not the role |
| `incidents` | any signed-in user | new alert: Operator and Analyst; changes: Operator |
| `events` | any signed-in user | any signed-in user, insert only, under their own account |

The event log has no update or delete rule, so no dashboard user can change or remove an entry once written (the project owner still can, inside Supabase). Each entry also carries the
SHA-256 of itself and the one before it, so the Check the log button finds any change made in the database directly.
