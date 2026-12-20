# Savings Club

![React](https://img.shields.io/badge/React-BBFF39?style=flat-square) ![TypeScript](https://img.shields.io/badge/TypeScript-151815?style=flat-square) ![Vite](https://img.shields.io/badge/Vite-151815?style=flat-square) ![Monthly savings](https://img.shields.io/badge/Monthly%20savings-151815?style=flat-square)

Track monthly contributions and compare administrator and member views of a savings club ledger.

## Try a monthly payment

1. Select the administrator with `01000000000` and PIN `0000`.
2. Record a fictional contribution and compare the balance before and after the entry.
3. Use `01000000001` and PIN `1234` for the member view. Refresh to restore the starting ledger.

> [!NOTE]
> Entries live in memory. The public PINs only switch roles. No money moves and no payment processor is connected.

## Run locally

Use Node.js 22.13+ or 24 and npm. From the repository root, run

```bash
npm ci --legacy-peer-deps
npm run dev
```

Open the URL printed in the terminal. Run `npm run build` to create a production build.

## Explore the code

- [Ledger service](./services/dataService.ts)
- [Member dashboard](./components/MemberDashboard.tsx)

---

[More projects by Mohit](https://github.com/mohitdevbd?tab=repositories)
