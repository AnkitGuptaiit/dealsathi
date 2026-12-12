# DealSathi: an AI shopping friend for India

Search once and see the same product's price on Amazon, Flipkart, Croma and Reliance Digital side by side, cheapest first. Ask the assistant (`/assistant`) when you don't know what to buy yet.

This is Phase 1 of a shopping super-app. Later modules: real price after card offers, price-drop alerts, quick-commerce basket compare, and a post-purchase tracker. See the PRD for the plan and metrics.

## Product decisions and evals

- **Trust over coverage.** A price shows only when it came from a real store result, with a link. A wrong match is worse than a missed one, because it puts a false number in the "cheapest" column, so precision is the metric protected first.
- **Matching eval.** 55 hand-labelled store listings plus 14 held out for products the matcher never saw (`evals/match`, run with `npm run eval:match`).

| Matcher | Set | Precision | Recall | Accuracy |
|---|---|---|---|---|
| v1 | Tuning, 55 | 86% | 76% | 78% |
| v2 (current) | Tuning, 55 | 97% | 94% | 95% |
| v1 and v2 | Held-out, 14 | 86% | 75% | 79% |

Rule fixes help only on title formats already seen. Next: send uncertain listings (score 0.4 to 0.85) to a small model for a same-or-different check, and ship it only if it beats v2 on both sets. Details in `evals/match/RESULTS.md`.

- **North-star metric:** click-outs per search, logged by `/go`.

## How the price compare works

Stores don't let other websites read their pages, and the free routes (affiliate APIs) need approval and sales first. So prices are read by the DealSathi Chrome extension, in the shopper's own browser:

- The home page (`app/page.tsx`) talks to the extension through `lib/extension.ts` (Chrome `externally_connectable`, fixed extension ID via the manifest `key`).
- `extension/src/background.js` searches all four stores at once. Amazon, Flipkart and Reliance Digital send results in their HTML, so an offscreen page fetches and parses them (`offscreen.js`). Croma builds results with JavaScript, so it is opened in a minimised window and read with `chrome.scripting`.
- `extension/src/extract.js` reads cards (name, price, link, image). `extension/src/match.js` keeps only listings that are the same product: model numbers and sizes must match, and variant words (Pro, Plus, FE) or accessories (case, cover) count against a listing.
- On Amazon.in and Flipkart product pages, `content.js` shows the other stores' prices in a small box.
- Results are cached for 10 minutes in session storage. Nothing goes to a server.

Limits: store page layouts change, so readers need upkeep (tests in `extension/test`). A store can ask for a robot check, in which case DealSathi shows a link to that store's search instead. Bank and exchange offers aren't included.

## How the assistant works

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
