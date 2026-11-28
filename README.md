# Veridian Advisory (placeholder brand)

A multi-page static website: markets, risk quiz, portfolio planner, screener, SIP calculator and an Indian tax estimator (FY 2026-27).

## Run it
Open `index.html` in a browser. For live data, serve it from a local server so the browser allows API calls:

    python3 -m http.server 8000     # then open http://localhost:8000

## Get live market data (free)
1. Create a free account at https://finnhub.io and copy your API key.
2. Paste it into `js/config.js` as `FINNHUB_KEY`. This enables live stocks, ETFs and commodity ETFs.
3. Crypto (CoinGecko) and currencies (Frankfurter) need no key. An optional CoinGecko demo key can go in `COINGECKO_KEY`.

Without a key the site shows clearly labelled sample data. Keys in a static site are visible to visitors; use a small server-side proxy for a public launch.

## Before you publish
- Replace the brand name, logo (in `js/common.js`) and the contact email in `js/config.js`.
- Add your credentials and SEBI registration details to `about.html` and the footer, if you give personalised advice.
- The screener figures in `js/tools.js` are illustrative. Connect a real data source or update them.
- Have a chartered accountant check the tax logic in `js/tax.js`. It leaves out surcharge, senior-citizen slabs and loss carry-forward.

## Structure
- `index.html`, `markets.html`, `tools.html`, `learn.html`, `about.html`, `contact.html`, `disclaimer.html`
- `css/style.css`, `js/common.js`, `js/markets.js`, `js/tax.js`, `js/tools.js`, `js/config.js`
