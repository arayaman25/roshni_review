# ROSHNI ELECTRONICS · Review Assistant

A small web app that helps your customers write an honest Google review from
their own answers, then sends them to your Google Maps review page.

**It is 100% free to run.** Reviews are generated in the customer's browser
from their answers — no AI service, no API key, no per-review cost.
(You can optionally upgrade to AI-generated reviews later; see the last section.)

---

## Deploy to Vercel (free) — about 5 minutes

### One-time setup
1. Create a free account at https://vercel.com (sign in with GitHub is easiest).
2. Create a free account at https://github.com if you don't have one.

### Option A — deploy from GitHub (recommended)
1. Create a new repository on GitHub (e.g. `roshni-review-assistant`).
2. Upload all the files in this folder to the repository
   (on github.com: **Add file → Upload files**, drag everything in, commit).
3. In Vercel, click **Add New → Project**, pick the repository, and click **Deploy**.
   Vercel auto-detects Vite. No settings needed.
4. Done. You get a URL like `https://roshni-review-assistant.vercel.app`.

### Option B — deploy from your computer with one command
```bash
npm install
npx vercel
```
Follow the prompts (all defaults are fine). Run `npx vercel --prod` to publish.

---

## After deploying

- Open the URL on your phone and run through it once to test.
- Make a QR code of the URL (any free QR generator) and print it for your
  billing counter: *"Scan to leave us a Google review."*
- The **Post on Google** button opens your review page:
  `https://maps.app.goo.gl/c4mjbAwAqEqDiCSi7`
  If this ever changes, edit `GOOGLE_REVIEW_URL` at the top of `src/App.jsx`.

## Run locally (optional)
```bash
npm install
npm run dev
```
Then open http://localhost:5173

---

## Optional upgrade: AI-generated reviews

Out of the box the app uses a built-in generator (free forever). If you want
reviews written by Claude instead (more natural variety), you can switch it on
without changing any code:

1. Get an API key from https://console.anthropic.com (this is pay-per-use;
   each review costs a tiny fraction of a rupee).
2. In your Vercel project: **Settings → Environment Variables**, add
   `ANTHROPIC_API_KEY` with your key, then redeploy.

That's it. The app detects the key automatically (via `api/generate.js`) and
starts using AI. Remove the variable to go back to the free generator. The key
stays on the server and is never visible to visitors.

## Important note on reviews

Google's review box cannot be pre-filled by a link, so the flow is:
customer copies the draft → taps **Post on Google** → pastes and submits.
Customers should always check and edit the draft so the review reflects their
real experience — the app reminds them of this on the final screen.
