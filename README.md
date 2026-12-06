# Tech Assist

A multi-page web application with a public website and a role-based support workspace.
It runs in VS Code with no build step.

## Run it in VS Code
1. Open the `techassist-pro` folder in VS Code.
2. Install the **Live Server** extension, right-click `index.html` and choose **Open with Live Server**.
   (Without an extension: run `python3 -m http.server 5500` in the folder and open http://localhost:5500.)
3. The public website works immediately. To create accounts, open **#/signup** (the *Create account* tab). The first time, the page shows a short **connect your backend** box: paste your Supabase project URL and anon key and click *Save and connect*. (You can also put them in `js/config.js`.)

## Pages
Accounts: `#/login` `#/signup` `#/reset-password` (opened from the email link)
Public: `#/` `#/platform` `#/solutions` `#/pulse` `#/pulse/<slug>` `#/knowledge` `#/knowledge/<slug>` `#/pricing` `#/about` `#/contact` `#/privacy` `#/terms` `#/login` `#/signup`
Workspace: `#/app/dashboard` `new-ticket` `tickets` `tickets/<id>` `assistant` `devices` `knowledge` `announcements` `team` `analytics` `settings` `notifications`

## Edit the content
All website copy, guides, briefings, prices and FAQs are in `js/content.js`. Prices and the contact email are placeholders.

## Go live with Supabase
1. Create a Supabase project. In the SQL editor run, in order: `sql/schema.sql`, `sql/schema_v2.sql`, `sql/migration_hardening.sql`, `sql/migration_v3_site.sql`.
2. Paste the project URL and anon key into the box on the sign-up page (or into `js/config.js`), then reload.
3. Enable email confirmation in Authentication settings.
   The first account you create becomes the administrator of a new organisation; invite everyone else from the Team page.
4. Deploy the functions in `supabase/functions` with the Supabase CLI and set their secrets.
   The billing functions use Stripe, which does not support Ghana-registered businesses directly: replace them with Paystack before taking payments.

## Deploy to Vercel
1. Push this folder to a GitHub repo (or run `npx vercel` in it).
2. In Vercel, import the repo. Leave the framework as **Other**; `vercel.json` already sets the build command and the `public` output folder.
3. Add Environment Variables (Production, Preview and Development): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and optionally `AI_FUNCTION`. See `.env.example`. Use the public **anon** key only.
4. Deploy. The build copies only the website files into `public/`, writes `js/config.js` from those variables, and refuses a `service_role` key. `sql/`, `supabase/` and `agent/` are never published.
5. In Supabase > Authentication > URL Configuration, set **Site URL** to your Vercel URL and add it (and `https://*.vercel.app` if you use previews) to **Redirect URLs**. Without this, email-confirmation and password-reset links will not return to your site.
6. Changed a variable? Redeploy, because values are baked in at build time.

Local preview of the production build: `npm run build`, then serve the `public` folder.

## Before real customers
Replace the draft privacy and terms text with lawyer-reviewed versions, keep secret keys out of `js/config.js`,
and test with two separate organisations to confirm their data stays separate.
