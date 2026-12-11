// Sample answer used when ANTHROPIC_API_KEY is not set, so the UI can be tried
// without a key. Product names are placeholders and carry no prices on purpose.
export const DEMO_REPLY = `**This is a demo answer.** Add an API key to get live recommendations with current prices.

For a phone under ₹20,000 with a good camera, here's how I'd shortlist:

1. **Sample Phone A**: strong main camera in daylight and good stabilisation. Downside: average low-light shots.
2. **Sample Phone B**: best battery life in the range. Downside: camera is a step behind A.
3. **Sample Phone C**: cleanest software and fast updates. Downside: slower charging.

Tap a store below to compare current prices.

\`\`\`picks
[{"name":"Sample Phone A 8GB 128GB","why":"Best daylight camera in the budget","stores":["amazon","flipkart"]},
 {"name":"Sample Phone B 8GB 128GB","why":"Two-day battery","stores":["amazon","flipkart","croma"]},
 {"name":"Sample Phone C 6GB 128GB","why":"Clean software, long update promise","stores":["flipkart","reliance"]}]
\`\`\``;
