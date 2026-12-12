# Product-matching eval

**Question:** when DealSathi reads a store's search results, does it keep the product the shopper asked for, and drop variants (Pro, Lite, FE), other sizes, accessories, refurbished units and bundles?

**Why it matters:** a wrong match puts the wrong price in the "cheapest" column, which is the one number shoppers act on. A missed match makes a store look like it doesn't sell the product. Of the two, a wrong match is worse, so precision is the metric to protect.

## Data
- 55 tuning cases: 43 real listing titles from Amazon.in, Flipkart, Croma and Reliance Digital (web search, 12 Dec 2026, and DealSathi's own store read on 11 Dec 2026), plus 5 cases from the unit tests. Each is labelled "same product" or "different" by hand.
- 14 held-out cases from three new products (JBL Tune 770NC, realme Narzo 80 Pro, Galaxy Watch 7), labelled before either matcher was run on them.

## Results (threshold 0.6)

| Matcher | Set | Precision | Recall | Accuracy |
|---|---|---|---|---|
| v1 (shipped) | Tuning, 55 | 86% | 76% | 78% |
| v2 (rule fixes) | Tuning, 55 | 97% | 94% | 95% |
| v1 | Held-out, 14 | 86% | 75% | 79% |
| v2 | Held-out, 14 | 86% | 75% | 79% |

## What failed in v1, by type
- **Colour and marketing words read as variants:** "Ultra Orange" and "Ultra HD" were read as the Ultra model, so the right OnePlus and Samsung TV listings were dropped.
- **Model codes written two ways:** Croma and Flipkart write "WH1000XM4", the query says "WH-1000XM4", so real Sony listings scored 0.
- **Near-identical model codes:** "WF-1000XM4" (earbuds) passed for "WH-1000XM4" (headphones).
- **Bundles and newer models:** "Airdopes 141 ANC + Bassheads 100" and "141 Elite ANC" were kept as the 141 ANC.
- **Size written differently:** "43 inches", "15-inch" and "15.3 inch" didn't match "43 inch" or "15".
- **Size only in a model code:** Flipkart lists both MacBook Air M4 sizes as "MacBook Air M4" with codes MW1G3HN/A (15-inch) and MW123HN/A (13-inch). No word rule can tell them apart.

## What I learned
- v2 fixed every rule-shaped failure in the tuning set, but scored exactly the same as v1 on the held-out set. The new failures were new shapes: a multipack ("Pack of 4"), "Watch7" written as one word, and "BT" for Bluetooth.
- So word rules have reached their limit: each fix covers the cases I've seen, and real store titles keep inventing new formats. One v1 "pass" (dropping a Samsung iSmart TV for a Vista search) was luck: it was dropped for saying "Ultra HD", not for being the wrong series.

## Product call
- Ship v2: it is no worse anywhere and fixes known errors on real listings.
- Next: send only uncertain listings (score 0.4 to 0.85) to a small, cheap LLM for a same-or-different check, and run it on both sets here before shipping. The rule score stays as the fast first pass, so most listings cost nothing.
- Keep a human check on the "cheapest" row until held-out precision is 95% or more, because that row is what shoppers act on.
- Grow the held-out set by 20 new listings each month, since store title formats drift.

Run it: `npm run eval:match`
