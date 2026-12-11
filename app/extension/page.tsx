import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "DealSathi Chrome extension",
  description: "Find the same product on other Indian stores in one tap, right from Amazon.in and Flipkart.",
};

export default function ExtensionPage() {
  return (
    <div className="shell">
      <header className="bar">
        <Link href="/" className="mark" style={{ color: "#fff", textDecoration: "none" }}>
          DealSathi
        </Link>
      </header>
      <main className="thread doc">
        <h1>See every store&apos;s price on one page.</h1>
        <p>
          Stores don&apos;t share live prices with other websites, so the free DealSathi extension reads them in your
          own browser. Once it&apos;s installed:
        </p>
        <ul>
          <li>
            Search on <Link href="/">dealsathi.vercel.app</Link> and see Amazon, Flipkart, Croma and Reliance Digital
            prices for the same product side by side, cheapest first.
          </li>
          <li>
            Open any product on Amazon.in or Flipkart and a small box shows what the other stores charge for it, with a
            link to buy there.
          </li>
          <li>
            Click the DealSathi icon to open the side panel. If your computer supports Chrome&apos;s built-in AI, it can
            summarise the page&apos;s reviews into pros and cons, on your computer.
          </li>
        </ul>

        <h2>Install it (2 minutes)</h2>
        <ol>
          <li>
            <a href="/dealsathi-extension.zip" download>
              Download the extension
            </a>{" "}
            and unzip it.
          </li>
          <li>
            In Chrome, open <code>chrome://extensions</code> and turn on Developer mode (top right).
          </li>
          <li>Click Load unpacked and choose the unzipped folder.</li>
          <li>Come back to this site and search for a product, or open a product on Amazon.in or Flipkart. If you installed an older version, remove it first.</li>
        </ol>

        <h2>Privacy</h2>
        <p>
          When you search, the extension opens each store&apos;s normal search page in your browser, the same way you
          would, and reads the product names and prices. Croma&apos;s page opens briefly in a minimised window because it
          only shows prices after loading. Results stay in your browser for 10 minutes and are never sent to our
          server. There is no account. Store links may include an affiliate ID, which can earn DealSathi a small
          commission at no cost to you.
        </p>
      </main>
    </div>
  );
}
