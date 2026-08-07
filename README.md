# XAUUSD Trading Journal

A static dark-theme trading journal for XAUUSD traders. It runs entirely in the browser and saves trades with LocalStorage.

## Features

- Dashboard with net P/L, win rate, profit factor, and expectancy
- Add, edit, search, and delete trades
- Screenshot upload with browser-side OCR to pre-fill one trade or import multiple closed XAUUSD trades
- Weekly category filter and weekly summary export
- Automatic statistics
- Excel workbook export
- Browser-only saving with LocalStorage
- GitHub Pages-ready static files

The screenshot reader works best with clear order/history screenshots that show readable text such as symbol, ticket number, lot size, entry, close, open time, and profit. If it detects multiple closed XAUUSD trades, it imports them directly into the journal and skips duplicate ticket numbers.

## Host on GitHub Pages

1. Create a new GitHub repository.
2. Upload `index.html`, `styles.css`, and `app.js` to the repository root.
3. In GitHub, open **Settings > Pages**.
4. Set **Source** to `Deploy from a branch`.
5. Choose your main branch and `/root`, then save.

GitHub will provide a public Pages URL after the deployment finishes.
