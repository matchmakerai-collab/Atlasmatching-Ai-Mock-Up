<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1ix3kBqaQnwxB1c7_WSGuCllhlmMuF5Za

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. No API key is needed: the app uses mock scoring only (`services/geminiService.ts`) and makes no Gemini calls.
   If you add real Gemini calls, do not put the key in `.env.local` — Vite inlines environment variables into the client bundle, so the key must stay behind a backend proxy. `.env*` files are gitignored and must never be committed.
3. Run the app:
   `npm run dev`
