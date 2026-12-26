<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/74c71132-0a2d-4c1a-8f69-743503cf3d22

## Run Locally

**Prerequisites:** Node.js (v20+ recommended; tested with v26)

1. Install dependencies:
   `npm install` (or `bun install` if using Bun)
2. Copy environment template and set your `GEMINI_API_KEY`:
   `cp .env.example .env`
   *(The server loads `.env.local` first, then `.env` — either filename works.)*
3. Run the development server:
   `npm run dev`
   Open `http://localhost:3000`

## Production Build & Test

1. Type-check: `npm run lint`
2. Build frontend: `npm run build`
3. Start production server: `npm start` (sets `NODE_ENV=production` automatically)
