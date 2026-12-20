# Mint Breeze (Trader Edition)

A calm, light, oil-paint impasto glassmorphic Chrome Extension (Manifest V3) that replaces the New Tab page for focused traders.

## Build Steps

1. Install dependencies:
   ```bash
   npm install
   ```
2. Build the production extension bundle (`index.html` + `service-worker.js` + assets):
   ```bash
   npm run build
   ```
3. Type-check strictly:
   ```bash
   npm run lint
   ```

## Load Unpacked in Chrome

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select the generated `dist/` folder.
5. Open a new tab to launch **Mint Breeze (Trader Edition)**.

## Adding API Keys (Optional)

Crypto pairs stream live from **Binance** (`api.binance.com` / `stream.binance.com`) with **no API key required**. Weather uses **Open-Meteo** with **no API key required**.

For forex, gold, stocks, or an external economic calendar feed:

1. Open **Settings → Trading**.
2. Paste your optional API key for:
   - **Twelve Data** (forex, gold, indices, stocks)
   - **Finnhub** (stocks, forex)
   - **Economic Calendar JSON URL & token** (optional feed; manual entry always works offline)
3. All API keys are stored strictly locally inside `chrome.storage.local` and are only sent directly to the chosen data provider.

## Custom Backgrounds

Six impasto oil-paint backgrounds are bundled out of the box. You can also:
- Upload your own wallpaper in **Settings → Appearance** (stored locally in IndexedDB).
- Place 2560px-wide WebP images (<400KB each) in `public/backgrounds/`.

## Disclaimer

Not financial advice. Market data may be delayed or inaccurate.
