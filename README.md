<p align="center">
  <img src="assets/savry-logo.png" alt="Savry — Save smart. Spend savvy." width="260">
</p>

# Savry — Pocket Money & Savings Tracker

**Tagline:** Save smart. Spend savvy.

## Problem statement

Built for **IAIB 2026** under the **MoneyWise: Pocket Money and Savings Tracker** problem statement (Financial Literacy category). Students often receive pocket money or small gifts and lose track of day-to-day spending on snacks, travel, and supplies, making it hard to save toward a specific goal.

## What it does

Savry is a lightweight, mobile-first web app that helps students log pocket money coming in and going out, see where their money goes, set a savings goal with a target date, and get clear daily saving tips—all directly in the browser with no login or server.

## Live demo

[add GitHub Pages link]

## Features

- **F1 — Add entry with validation:** Log Money in or Money out with date, category, amount (₹), and optional note, with instant inline validation.
- **F2 — Saved history:** View all transactions newest-first, persisted in browser `localStorage`.
- **F3 — Edit and delete:** Edit any entry in the form or delete it via an in-page confirmation dialog with immediate UI updates.
- **F4 — Filter and search:** Filter the history list by type, category, date range, and keyword search without changing dashboard totals.
- **F5 — Goal and dashboard:** Track Total received, Total spent, Current balance, Spending by category chart, and savings goal progress bar.
- **F6 — Smart alerts:**
  - **Alert A (Date-based daily saving):** Shows how much to save per day to reach your goal by the target date (or warns if the date is today or has passed).
  - **Alert B (Category share):** Highlights your top spending category and warns when a single category reaches 40% or more.
  - **Alert C (Balance warning):** Alerts you if total spending exceeds total money received.
- **First-visit welcome pop-up:** Welcome pop-up asks for a name, saved only in the browser.

## How the numbers are calculated

- **Saved so far:** `Current balance = Total received − Total spent` (stored internally as integer paise to avoid floating-point rounding errors).
- **Goal progress (%):** `clamp(floor(balance / target × 100), 0, 100)` — rounded down so 100% is shown only when the goal is actually reached.
- **Days left:** `targetDate − today` in whole calendar days using local `YYYY-MM-DD` dates.
- **Daily saving needed:** `ceil((target − balance) / daysLeft)` rounded up to the next whole rupee.
- **Category share:** `round(categorySpent / totalSpent × 100)` for all Money out transactions.

## AI disclosure and tools used

**AI tools and app builders**

- **Google Antigravity** (AI app builder), using **<<< exact model name shown in Antigravity >>>**: generated the app code (HTML, CSS and JavaScript) from my build specification.
- **Claude by Anthropic**: planning, build specification, logo and icon design, welcome pop-up prompt, README review, and video script help.

I wrote the problem plan and requirements, reviewed the AI output, tested the app, and chose the final features myself.

**Libraries and fonts**

- **Chart.js v4** (local build in `vendor/chart.umd.min.js`): spending-by-category chart.
- **Poppins** font (Google Fonts, with system font fallback).

**Other tools**

- **GitHub**: code hosting.
- **Vercel**: live app hosting.

All sample data is fictional. No API keys, passwords or secrets are used.

## Tools and libraries used

- **Google Antigravity** (AI app builder) using **Gemini Hydrogen (Medium)**
- **Claude by Anthropic** (planning, logo design, and build specification)
- **Chart.js v4** (local UMD build in `vendor/chart.umd.min.js`)
- **Poppins** font (Google Fonts, with system font fallback)
- **GitHub** and **GitHub Pages**

No API keys or secrets are used.

## How to run locally

1. Download or clone the repository.
2. Open `index.html` directly in any modern browser.
3. Optional: open `tests.html` in your browser to run the calculation and validation unit tests.

## Data and privacy

Savry saves your data only in your browser (`localStorage`). No data is sent to any server, and no personal details are collected. Use fictional data for this demo.

## Possible next steps

- Monthly spending budget limits
- No-spend streak tracker
- AI money coach tips
