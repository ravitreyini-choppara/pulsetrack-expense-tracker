# PulseTrack — Real-Time Expense Tracker

A responsive mini-project for tracking personal expenses. Built with **HTML, CSS and vanilla JavaScript**—no framework, package installation, or API key required.

## Features

- Add expenses with name, amount, category, date and optional note
- Dashboard cards for total spent, transaction count, daily average and top category
- Category breakdown donut chart and daily spending activity chart
- Search transactions and filter by category
- Delete an individual expense or clear all saved data
- Export monthly transactions to CSV
- Browser `localStorage` persistence
- Live UI refresh after changes and cross-tab syncing through the browser `storage` event
- Responsive layout for desktop and mobile screens
- Demo records on first launch so the dashboard is not empty

## Run locally

1. Download or clone this repository.
2. Open `index.html` in a modern browser.
3. Add, search, filter and export expenses.

No `npm install` or build step is needed.

## Publish using GitHub Pages

1. Create a new public repository named `pulsetrack-expense-tracker`.
2. Upload `index.html`, `style.css`, `app.js`, and `README.md` to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Choose the `main` branch and `/ (root)`, then save.
6. Wait for the Pages deployment to finish. GitHub will show the published URL in Settings → Pages.

## How the real-time behavior works

The dashboard recalculates immediately after an expense is added or deleted. Data is saved in the browser's `localStorage`. If the same site is open in another tab of the same browser, the `storage` event syncs changes between tabs.

**Important:** This is a client-side learning project, not a multi-user cloud application. Data stays in that browser and is not shared across devices or accounts. A future version could use Firebase or a backend for authenticated multi-user syncing.

## Project structure

```text
pulsetrack-expense-tracker/
├── index.html
├── style.css
├── app.js
├── README.md
└── LICENSE
```

## Suggested GitHub description

A responsive real-time expense tracker built with HTML, CSS and JavaScript. Features live dashboard summaries, category charts, search and filters, CSV export, local storage persistence, and cross-tab synchronization.

## Topics

`expense-tracker` `javascript` `html` `css` `dashboard` `frontend` `github-pages` `localstorage`

## Future improvements

- Firebase Authentication and cloud database
- Monthly budgets and budget alerts
- Edit existing transactions
- Unit tests and accessibility audit
