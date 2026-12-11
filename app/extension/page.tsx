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
        <h1>Compare prices without leaving the product page.</h1>
        <p>
          On any Amazon.in or Flipkart product page, DealSathi shows a small panel with one-tap links to the same
          product on Flipkart, Amazon, Croma, Reliance Digital, Tata CLiQ and Vijay Sales.
        </p>
        <img src="/extension-amazon.png" alt="DealSathi panel on an Amazon product page, with links to other stores" className="shot" />
        <p>
          Click the DealSathi icon to open the side panel. If your computer supports Chrome&apos;s built-in AI, it can
          also summarise the page&apos;s reviews into pros and cons. That runs on your computer, so nothing is sent to a
          server.
        </p>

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
          <li>Open a product on Amazon.in or Flipkart. The DealSathi panel appears at the bottom right.</li>
        </ol>

        <h2>Privacy</h2>
        <p>
          DealSathi reads the product name, price and reviews on Amazon.in and Flipkart product pages only, to build
          store links and the optional summary. It sends no data to any server and has no account. Store links may
          include an affiliate ID, which can earn DealSathi a small commission at no cost to you.
        </p>
      </main>
    </div>
  );
}
