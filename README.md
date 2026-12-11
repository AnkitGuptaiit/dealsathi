# DealSathi: an AI shopping friend for India

Tell DealSathi what you want to buy ("best phone under ₹20,000 for camera"). It searches Indian stores in real time, recommends 2 to 4 products with honest trade-offs, and gives one-tap links to compare the price on Amazon, Flipkart, Croma, Reliance Digital, Tata CLiQ, Myntra, AJIO and Nykaa.

This is Phase 1 of a shopping super-app. Later modules: cross-store price compare with real price after card offers, price-drop alerts, quick-commerce basket compare, and a post-purchase tracker. See the PRD for the plan and metrics.

## How it works

- `app/api/chat/route.ts` streams the answer from Claude (`claude-opus-5-5`) with Anthropic's server-side web search, located to India, so prices and models are current.
- The model ends each answer with a small JSON block of picks. `lib/picks.ts` validates it and the UI renders each pick as a price tag.
- Every store button goes through `/go`, which adds your affiliate ID and logs a `click_out` event. Click-outs are the main success metric.
- Prices are shown only when they came from a real search result, with a link to that page.
- With no API key set, the app runs in free **quick mode**: buying tips for common categories and store searches already filtered to the budget in the question. No AI cost.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then add your ANTHROPIC_API_KEY
npm run dev                  # open http://localhost:3000
npm test                     # unit tests for parsing and links
```

## Deploy on Vercel

1. Push this folder to a GitHub repo.
2. In Vercel, "Add New Project" and import the repo.
3. Add environment variables: `ANTHROPIC_API_KEY`, and optionally `AMAZON_ASSOCIATE_TAG` and `FLIPKART_AFFILIATE_ID`.
4. Deploy.

## Cost

Each answer is one Claude call with up to 6 web searches. Set a monthly spend limit in the Claude Console before sharing the link publicly.

## Notes

- Store search URL formats for Croma, Reliance Digital, Tata CLiQ, Myntra, AJIO and Nykaa are best-effort; check them once after deploy.
- Chats are kept only in the user's browser (localStorage).

## Chrome extension

`extension/` is a Manifest V3 Chrome extension. On Amazon.in and Flipkart product pages it shows a small bar with links to the same product on other Indian stores. The side panel (toolbar icon) can summarise reviews with Chrome's built-in on-device model (Prompt API) when the computer supports it, so there is no AI cost. The zipped build is served from `public/dealsathi-extension.zip`; rebuild it with:

```bash
(cd extension && zip -qr ../public/dealsathi-extension.zip . -x '.*')
```
