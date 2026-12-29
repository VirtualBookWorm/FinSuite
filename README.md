# FinSuite — Personal Finance & Expense Utility

A clean, privacy-first, offline-ready single-page web application for personal financial planning and group expense splitting. Zero login required.

## Features

- **Home**: Overview and quick navigation across all tools.
- **Investment & SIP Calculator**: Combined Monthly SIP + One-Time Lumpsum projection with annual step-up, month-level tenure flexibility, and post-tax capital gains estimation across Equity (LTCG/STCG), Debt, Liquid, Commodities, and custom rates.
- **Loan & EMI Calculator**:
  - *Loan Eligibility*: Home, Car, Education, and Personal loan presets using FOIR and CIBIL credit score tiers.
  - *EMI Calculator*: Monthly EMI calculation with principal/interest breakdown chart and year-by-year amortization schedule.
- **Split Expenses (Offline)**: Local browser `localStorage` expense tracker with Equal, Exact, and Percentage splits, simplified settlement plan, storage usage monitor, cleanup controls, and CSV/PDF export.

## Deployment (Cloudflare Pages)

1. Push this repository to GitHub or GitLab.
2. In the **Cloudflare Dashboard**, go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select this repository with the following build settings:
   - **Framework preset**: `None`
   - **Build command**: *(leave blank)*
   - **Build output directory**: `/`
4. Click **Save and Deploy**.

## Author

- **Aritra Banerjee** — [contact.abanerjee@gmail.com](mailto:contact.abanerjee@gmail.com)

## License

All rights reserved. See `LICENSE` for details.