# SAVRY — Build Specification (final, with animation)

Paste this whole file into Google Antigravity as the build brief. Put the `assets/` folder (logo and icon files) in the project first.

---

## 0. Instructions to the builder (read first)

You are building a complete, working, mobile-friendly web app called **Savry** for a student competition (IAIB 2026, problem statement **MoneyWise: Pocket Money and Savings Tracker**, category Financial Literacy).

- Do not ask questions. Where something is unclear, follow this document. Where this document is silent, choose the simplest option and write it in the README.
- Plan first, then build, then **test in the browser** at 360 x 640 (small phone) and 1280 x 800 (laptop). Walk through the checklist in section 14 and fix everything that fails.
- The judges mark: six mandatory features (36), correct results and validation (12), how well the app solves the problem (12), design and mobile experience (12), code and GitHub repo (10), video (13), extras (5). **A simple app that works perfectly beats a fancy app with bugs.** Finish every mandatory feature and test it before adding anything optional.

## 1. Competition rules the app MUST follow

1. Runs in a browser on **laptop and phone**. Judges may test on a small phone screen. No horizontal scrolling at 320 px width.
2. **No login, no sign-up, no backend server.** Anyone with the live link can open and use it.
3. Data is saved **in the browser** (localStorage). Records must still be there after refresh or reopening the browser.
4. **Fictional sample data only.** Never ask for or store real personal details (no name, phone, email, bank details). Show a small notice in the footer: "Savry saves your data only in this browser. Use fictional data for this demo."
5. No passwords, API keys or secrets anywhere in the code or the public repo. The app uses no API at all.
6. "This week" means the last 7 days including today and the 6 days before it (not used heavily in this problem, but use this definition if a weekly figure is ever shown).
7. All tools, libraries, fonts and AI tools used must be listed in the README.
8. The live link must work in a private/incognito window and stay live until 27 December 2026.

## 2. Tech stack (keep it simple)

- **Plain HTML, CSS and JavaScript.** No React, no build step, no backend. It must open by double-clicking `index.html` and also work on GitHub Pages.
- **Chart.js** (v4, UMD build) for the chart. Download the file into `/vendor/chart.umd.min.js` and load it locally so the app works even if a CDN is slow. Wrap chart code in try/catch; if Chart.js fails to load, show the same data as a simple text list so nothing breaks.
- **Font:** Poppins from Google Fonts with fallback `system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`. The app must still look fine if the font fails to load.
- localStorage only. Wrap every read and write in try/catch. If storage is blocked or full, show a visible message: "Your browser is blocking saved data, so changes will be lost on refresh."
- No frameworks, no analytics, no tracking, no external requests apart from the font.

### Suggested file structure

```
savry/
├── index.html
├── css/style.css
├── js/
│   ├── storage.js      (load/save transactions and goal, safe parsing)
│   ├── calc.js         (PURE functions: totals, category shares, daily saving, date maths)
│   ├── validate.js     (form validation functions)
│   ├── charts.js       (Chart.js rendering and fallback)
│   └── app.js          (state, events, render)
├── vendor/chart.umd.min.js
├── assets/             (logo and icons, provided)
├── README.md
└── .gitignore
```

Keep the calculation functions in `calc.js` pure (no DOM access, they take data in and return values), so they are easy to test. Add a small `tests.html` page that runs assertions for the test cases in section 12 and prints PASS/FAIL.

## 3. Brand and visual design

**Name:** Savry  **Tagline:** Save smart. Spend savvy.

**Logo (final):** Goal Ring: a rounded green tile containing a white progress ring and a light-green tick. Files provided in `assets/`:
- `savry-icon.svg`, `icon-512.png`, `icon-192.png`, `apple-touch-icon.png`, `favicon-32.png`
- `savry-logo.svg` / `savry-logo.png` (icon + "savry" wordmark + tagline)

**Where to use the logo**
- `<link rel="icon">` and `apple-touch-icon` in `<head>` using the icon files.
- App header (top-left): icon (36 px) + the word "savry" as text (Poppins 800, dark green). **No tagline in the header on phones.** On screens 900 px and wider, show the tagline next to it.
- Footer: small icon and "Savry".
- The full logo is only for the README.

**Colors (CSS variables)**
```
--green-900: #14532D;  /* headings, wordmark */
--green-700: #15803D;
--green-600: #16A34A;  /* primary buttons, progress bar */
--green-500: #22C55E;
--green-200: #BBF7D0;
--green-50:  #F0FDF4;  /* soft backgrounds */
--red-500:   #EF4444;  /* money out */
--amber-500: #F59E0B;  /* warning alerts */
--ink:       #0F172A;  /* body text */
--muted:     #64748B;
--line:      #E2E8F0;
--bg:        #F8FAFC;
--card:      #FFFFFF;
```
Money in = green with a "+" sign. Money out = red with a "−" sign. Never rely on color alone: always show the sign and the word "In" or "Out".

**Style:** clean, flat, rounded cards (radius 16 px), soft 1 px borders, light shadow only on cards. Large, readable numbers. Currency is always shown as `₹` with Indian digit grouping (₹1,25,000.50). Use `Intl.NumberFormat('en-IN')`. Show decimals only when the amount has paise.

**Mobile-first rules**
- `<meta name="viewport" content="width=device-width, initial-scale=1">`
- Single column on phones. Two columns from 900 px width.
- Every button, input and select is at least 44 px high. Input font-size is at least 16 px (prevents zoom on iPhones).
- Nothing overflows horizontally at 320 px. Long notes wrap. Tables are not used for history; use stacked list rows.
- Respect `prefers-reduced-motion`.

## 4. Page layout

Order on phone (top to bottom); on laptop, put the form and history in the right column.

1. **Header** (logo, and a "Menu" with Load sample data / Reset all data)
2. **Alerts** (F6)
3. **Goal card** with progress bar (F5)
4. **Summary cards:** Total received, Total spent, Balance (F5)
5. **Spending by category chart** (F5)
6. **Add transaction form** (F1) (also used for editing)
7. **History with filters** (F2, F3, F4)
8. **Footer notice**

A sticky "+ Add" floating button on phones scrolls to the form and focuses the first field.

## 5. Data model

```js
// Transaction
{
  id: string,          // crypto.randomUUID() with a fallback
  date: "YYYY-MM-DD",  // local date, stored as text
  type: "in" | "out",
  category: string,
  amountPaise: integer,// store money as integer paise to avoid float errors (₹10.50 = 1050)
  note: string,        // optional, max 100 chars
  createdAt: number    // Date.now()
}

// Goal
{ name: string (optional, max 40), targetPaise: integer, targetDate: "YYYY-MM-DD" }
```

localStorage keys: `savry.transactions.v1` and `savry.goal.v1`.

**Safe loading:** parse JSON in try/catch. If the data is corrupted or not an array, start with an empty list and do not crash. Skip any record that fails basic validation.

**Categories**
- Money in: Pocket money, Gift, Other income
- Money out: Snacks, Food, Travel, Books, Entertainment, Other
- Category choices depend on the selected type (In/Out). When the user switches type, reset the category to the first valid option.

## 6. DATE HANDLING (very important, a common bug source)

- Use **local dates**. Never use `new Date("YYYY-MM-DD")` for maths, because it is parsed as UTC and can be off by one day in India.
- Parse a `YYYY-MM-DD` string into `(year, month, day)` and build `Date.UTC(y, m-1, d)` for both dates, then divide the difference by 86,400,000 to get whole days.
- `today()` returns the local date as `YYYY-MM-DD` built from `getFullYear/getMonth/getDate`.
- A date is valid only if the parsed year, month and day round-trip exactly (so 2026-02-31 is rejected).
- Display dates as `12 Dec 2026`.

## 7. Features (all six are mandatory)

### F1: Add an entry (form with validation)

Fields: **Date**, **Money in / out** (two big toggle buttons or radios), **Category**, **Amount (₹)**, **Note (optional)**. Button: "Add transaction".

Validation (check on submit, show an error message under each bad field in red, set `aria-invalid`, move focus to the first bad field, and do not save until all are valid):
- Date: required. Must be a real calendar date. Reject future dates ("Date can't be in the future"). Reject dates before 1 Jan 2020.
- Type: required.
- Category: required and must belong to the chosen type.
- Amount: required. Must be a number greater than 0. Reject blank, 0, negative, text, `e` notation (like 1e3), and more than 2 decimal places. Maximum ₹1,00,00,000.
- Note: trim spaces. Maximum 100 characters. Show a live counter.
- Reject a form where everything is blank with clear messages, not a crash.

After a successful add: clear the form (keep today's date and the last chosen type), show a short success message ("Transaction added") in a polite `aria-live` region, and re-render everything.

Default date = today. Set the date input's `max` to today.

### F2: Saved history

- List **all** records, **newest first** (sort by date descending, then `createdAt` descending).
- Each row shows: date, category, note (if any), a type label (In/Out), amount with sign and color, and **Edit** and **Delete** buttons.
- Data is loaded from localStorage on page load, so it survives refresh and reopening.
- Empty state: "No transactions yet. Add your first one, or load sample data." with a "Load sample data" button.

### F3: Edit and delete

- **Edit** loads the record into the same form (button changes to "Save changes", a "Cancel" button appears, and the form scrolls into view). Validation is identical to adding.
- **Delete** asks for confirmation with an in-page confirm box (not `window.confirm`) saying "Delete this transaction?" with Delete and Cancel.
- After any add, edit or delete, **everything updates immediately**, without reloading: history, totals, chart, goal progress and alerts. Achieve this with one `render()` function that rebuilds the UI from the current state. Never patch parts of the UI separately.
- If the record being edited is deleted, leave edit mode.

### F4: Filter and search

In the history section provide:
- Type filter: All / In / Out
- Category filter (all categories, grouped by type)
- Date range: **From** and **To** date inputs. If From is after To, show "From date must be on or before To date" and do not filter.
- Search box that matches note text and category (case-insensitive, trims spaces).
- "Clear filters" button.
- A line like "Showing 5 of 14 transactions". If nothing matches: "No transactions match these filters."

Filters apply to the **history list only**. The dashboard (totals, chart, alerts, goal) always uses all records. Say this under the filter heading in small text: "Filters change the list only, not your totals."

### F5: Goal and dashboard

**Goal form:** Goal name (optional), Target amount (₹, greater than 0), Target date (must be today or later). Buttons: "Save goal" and, once saved, "Clear goal". Validate like F1. The "today or later" rule applies only when saving the form: when loading saved data, **keep** a goal whose date has passed and show the passed-date alert. Example: ₹2,000 by 31 Jan for "Headphones".

**Definition (write this in the README and show it in the UI as small text):** *Saved so far = current balance = total received − total spent.*

**Dashboard shows:**
1. **Total received** (sum of all "in")
2. **Total spent** (sum of all "out")
3. **Current balance** = received − spent. If negative, show it in red with the minus sign.
4. **Spending by category chart:** a doughnut (or bar) chart of "out" transactions grouped by category, all time. Show a legend or list with each category's amount and percentage next to the chart. Empty state: "Add an expense to see your chart." When data changes, destroy the old chart before creating a new one (no duplicate charts, no stuck canvases).
5. **Goal progress:** a progress bar plus text like `₹900 of ₹2,000 · 45%` and the target date and days left. Progress = clamp(balance / target × 100, 0, 100), rounded **down** with `Math.floor`, so it never shows 100% before the goal is reached. If balance is 0 or negative, the bar is empty. When the goal is reached, show "Goal reached 🎉" in green. If no goal is set: "Set a savings goal to track your progress."

The progress bar must have `role="progressbar"` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax`.

### F6: Smart alerts (at least two; build all three below)

Alerts are recomputed on every `render()` from the current data and today's date. They must change when the data changes. Show each as a colored card with an icon and text, inside an `aria-live="polite"` region.

**Alert A (date-based): daily saving needed**
- `remaining = target − balance` (in paise), `daysLeft = (targetDate − today)` in whole days.
- If no goal: "Set a savings goal to get a daily saving target."
- If `remaining <= 0`: "You've reached your goal. Great work!"
- Else if `daysLeft < 0`: "Your goal date has passed. You're ₹X short. Set a new date."
- Else if `daysLeft == 0`: "Your goal date is today. You're ₹X short."
- Else: `perDay = ceil(remaining / daysLeft)` in whole rupees, and show:
  **"Save ₹55 a day to reach your goal in 20 days."**
  Use "1 day" (singular) when `daysLeft` is 1.
- Document in the README: days left = target date minus today in calendar days, and the daily amount is rounded up to the next rupee.

**Alert B: category share**
- `totalSpent` = sum of all "out". Find the category with the largest spend.
- Message: **"Snacks are 45% of your spending."** (use the real category name and `Math.round` of the percentage).
- If there are no expenses: "Add an expense to see where your money goes."
- If the top category is 40% or more, style this alert as a warning (amber); otherwise as info (neutral).
- If two categories tie, show the one that comes first alphabetically.

**Alert C: balance warning**
- If balance is negative: "You've spent ₹X more than you've received." (red)
- If balance is 0 or positive, do not show this alert.

## 8. Sample data and reset (for judges and the demo video)

- A **Load sample data** button (in the menu and in the empty state) adds about 12 fictional transactions spread across the last 3 weeks **relative to today's date** (so date-based alerts work whenever the app is opened). It must ask before replacing existing data: "This will replace your current data. Continue?" (in-page dialog).
- Sample data should produce a balance of about ₹900 and Snacks as the biggest category (about 45%), with one expense on today's date or yesterday.
- Sample goal: "Headphones", ₹2,000, due 20 days from today.
- **Reset all data** button with a confirmation dialog. It clears transactions and the goal.
- All names and notes in the sample data are fictional, like "Samosa", "Metro card", "Notebook".

## 9. Accessibility and quality

- Every input has a visible `<label>`. Errors are linked with `aria-describedby`.
- Visible focus outline on all interactive elements. Full keyboard use.
- Text contrast meets WCAG AA.
- Use semantic HTML: `header`, `main`, `section`, `form`, `button`.
- **Security:** never insert user text with `innerHTML`. Use `textContent` or create elements, so a note like `<script>` is shown as plain text.
- No console errors on load or during use.

## 9B. Animation (required, but never at the cost of correctness)

Data must be correct and visible the instant it changes. Animation only decorates the change.

- Use plain CSS transitions and keyframes, no animation libraries. Small changes 150 to 300 ms, progress bar and chart up to 600 ms, logo intro up to 1.4 s. No looping animations and no loading splash.
- **Logo (once, on load):** tile pops in, ring draws, then tick draws. Use `assets/savry-icon-animated.svg` inline in the header; if that file is missing, build the same effect from `savry-icon.svg`.
- **Progress bar:** width grows smoothly to the new value.
- **Chart:** Chart.js animation of 500 ms.
- **Alerts:** fade and slide in; brief highlight when the text changes.
- **Summary cards:** quick scale pulse when a value changes. No count-up numbers.
- **History rows:** only the added or edited row fades in and highlights; a deleted row fades out. Search and filters must not replay animations.
- **Form, buttons, dialogs:** error messages fade in, small shake on invalid submit, pressed state on buttons, dialogs fade and scale in.
- **Goal reached:** the badge pops once.
- With `prefers-reduced-motion: reduce`, turn animation off (including Chart.js) and show final states at once.

## 10. Code quality (10 marks for code and repo)

- Clear file structure as in section 2. Short comments on non-obvious logic only.
- Named constants for categories, limits and storage keys. No magic numbers.
- No dead code, no unused files, no leftover test data.
- `.gitignore` with `.DS_Store`, `node_modules/`, `.env`.
- Consistent naming and formatting.

## 11. README.md (required for the submission)

Create a README with these sections:
1. **Savry** with the logo at the top (`assets/savry-logo.png`) and the tagline.
2. **Problem statement:** MoneyWise, Financial Literacy, IAIB 2026 (one short paragraph).
3. **What it does** and who it helps (students managing pocket money).
4. **Live demo:** link placeholder `[add GitHub Pages link]`.
5. **Features:** list F1 to F6 with one line each, plus the three alerts.
6. **How the numbers are calculated:** saved so far = balance; progress %; daily saving formula; days-left definition; category share.
7. **Screenshots:** placeholders for a phone view, a laptop view, the form with validation errors, and the alerts. (The user will add the real images.)
8. **Tools and libraries used:** Google Antigravity (AI app builder), the AI model it used, Claude by Anthropic (planning, logo design and the build brief), Chart.js v4, Poppins font (Google Fonts), GitHub and GitHub Pages. Include a line: "No API keys or secrets are used."
9. **How to run locally:** open `index.html`.
10. **Data and privacy:** saved only in the browser, fictional data only.
11. **Possible next steps:** monthly budget, no-spend streak, AI money coach.

## 12. Test cases (the app must pass all; put the calculation ones in `tests.html`)

Assume today is **12 Dec 2026**.

| # | Test | Expected |
|---|------|----------|
| 1 | Submit the empty form | Errors on date (if cleared), category and amount; nothing saved |
| 2 | Amount = -50 / 0 / "abc" / "1e3" / 10.555 | Each rejected with a clear message |
| 3 | Date = 31 Feb 2026 / a future date | Rejected |
| 4 | Add In ₹1,500 Pocket money; Out ₹270 Snacks, ₹150 Travel, ₹120 Books, ₹60 Entertainment | Received ₹1,500; Spent ₹600; Balance ₹900 |
| 5 | Same data, category shares | Snacks 45%, Travel 25%, Books 20%, Entertainment 10% |
| 6 | Alert B with test 4 data | "Snacks are 45% of your spending." |
| 7 | Goal ₹2,000 by 1 Jan 2027 with balance ₹900 | Progress 45%; remaining ₹1,100; days left 20; **"Save ₹55 a day to reach your goal in 20 days."** |
| 8 | Delete the Snacks expense | Balance, chart, progress and both alerts change immediately |
| 9 | Edit the Travel amount from ₹150 to ₹300 | All numbers and alerts update immediately |
| 10 | Refresh the page / close and reopen the tab | All data and the goal are still there |
| 11 | Filter by Out + Books + date range | Only matching rows; totals unchanged |
| 12 | From date after To date | Message shown; list not filtered |
| 13 | Goal date = today with a shortfall | "Your goal date is today. You're ₹X short." |
| 14 | Goal date in the past (set via old data) | "Your goal date has passed..." message, no crash, no negative days |
| 15 | Balance above the target | Progress 100%; "You've reached your goal." |
| 16 | No expenses yet | Chart empty state; no divide-by-zero; no "NaN" anywhere |
| 17 | Spent more than received | Balance in red; Alert C shown; progress bar empty |
| 18 | Note containing `<b>hi</b>` | Displayed as plain text |
| 19 | Corrupt localStorage value | App starts empty, no crash |
| 20 | 320 px wide screen | No horizontal scroll; all buttons reachable |
| 21 | Add a transaction | Totals, balance, progress and alerts are correct at once (no count-up) |
| 22 | Reduce motion turned on | No animation; every feature still works |
| 23 | Type in the search box | List filters without replaying animations |

Never show `NaN`, `undefined`, `Infinity` or `-0` anywhere.

## 13. Optional bonus (build ONLY after everything above passes all tests)

In this order, and only if time allows: monthly spending budget, no-spend streak, savings milestone badges. Do not start these early. Bonus is worth at most 5 marks.

## 14. Final acceptance checklist (verify in the browser and report results)

- [ ] F1 Add form works and rejects blank, negative, zero, impossible, future dates and bad amounts
- [ ] F2 History shows newest first and survives refresh
- [ ] F3 Edit and delete work, and totals, chart, progress and alerts update instantly
- [ ] F4 Type, category, date range and search filters work; clear filters works
- [ ] F5 Goal form, three summary numbers, chart and progress bar work
- [ ] F6 Alert A (dated), Alert B and Alert C change with the data
- [ ] Works at 360 px and 1280 px; no horizontal scroll at 320 px
- [ ] Logo and favicon show correctly; the header icon and "savry" text are correct
- [ ] Sample data and reset work
- [ ] Opens with no login and no network (other than the font)
- [ ] Animations from section 9B work, none delay data, none loop
- [ ] No console errors; no secrets in the repo
- [ ] README complete; all tools and libraries listed
- [ ] Runs from GitHub Pages in a private/incognito window

When you finish, give a short summary of what you built, anything you chose differently from this brief, and the result of each test case.

## 15. Deployment steps for the owner (not for the builder)

1. Create a **public** GitHub repository named `savry`.
2. Upload all files (the root of the repo has `index.html`).
3. In the repository: Settings → Pages → Source: "Deploy from a branch" → branch `main`, folder `/ (root)` → Save.
4. Wait about 1 to 2 minutes. The live link will be `https://<username>.github.io/savry/`.
5. Open the live link in an incognito window and test every feature on a phone.
6. Add real screenshots to the README. Keep the site live until 27 December 2026.
7. Submit the repository link, live link and video link before **19 December 2026, 11:59 PM IST**.
