# Village Snacks Shop Management System

A complete, secure, real-time web application and responsive platform designed for multi-partner village snacks & sweets businesses with remote owner monitoring and dedicated shop employee terminals.

---

## 🌟 Key Capabilities & Accountability Architecture

1. **Dual Accountability Accounting Model**:
   - **Important Daily Items (Classification 1)**: Fresh milk sweets, khoya, paneer, and premium perishables (Item A, Item D) reconciled daily. Formula: `Net Accounted Quantity = Issued Quantity - Returned Quantity`.
   - **Weekly Account Items (Classification 2)**: Namkeen, packaged chips, biscuits, rusks, and bottled drinks (Item B, Item C, Item E, Item F, Item G) calculated and settled at the weekend: `Sold Quantity = (Issued + Previous Stock) - Returned - Remaining Unsold - Damaged`.
2. **Item Issue / Distribution Voucher System**:
   - Items handed over to the employee are recorded in an Issue Cart with real-time stock deduction, printable receipts, and timestamps.
   - **Issue is NOT treated as a sale.** Sales and closing collections are reconciled separately.
3. **Item Returns Accounting**:
   - Returned stock is credited back to shop inventory and deducted from closing calculations.
4. **Point of Sale (POS) Counter**:
   - Supports customer name/phone, discounts, item lines, and instant printable/downloadable customer invoice slips.
   - Multiple payment options: Physical Cash, UPI / QR, Card, and Credit.
5. **Multi-Partner (Brothers) Governance**:
   - Distinct partner accounts with configurable profit-sharing percentages, investment tracking, and verification/rejection controls over employee closings.
6. **Expense Tracking**:
   - Categorized expenses (Rent, Electricity, Transport, Purchases, Wages, Repairs, Packaging, Misc) with owner approval workflows.
7. **Security & Permanent Audit Trail**:
   - Every login, issue, return, sale, expense, price change, and closing verification is saved to an immutable audit table.
8. **Real-time Live Synchronization**:
   - WebSocket broadcast channel pushes instant updates across partner mobile devices and computers.
9. **Export Engine**:
   - 1-click exports to PDF closing vouchers, Excel (`.xlsx`) multi-sheet audits, and CSV reports.

---

## 🚀 Quick Start Guide

### 1. Requirements
- Node.js (v18+)
- npm (v9+)

### 2. Running the Application
The application is pre-built and running on port `5000`:

```bash
cd village-snacks-shop
node server.js
```

Open your browser at:
👉 **`http://localhost:5000`**

---

## 🔑 Pre-Configured Accounts for Demonstration

| Role | Username | Password | Notes |
|---|---|---|---|
| **Partner / Brother 1** | `ramesh` | `password123` | 40% Profit Share, Full Partner Controls |
| **Partner / Brother 2** | `suresh` | `password123` | 30% Profit Share, Remote Dashboard |
| **Partner / Brother 3** | `mahesh` | `password123` | 30% Profit Share, Remote Dashboard |
| **Shop Attendant** | `ramu` | `password123` | Counter POS, Issue Cart, Daily/Weekly Closing |

*(You can also use the one-click demo buttons on the login screen to switch roles instantly!)*

---

## 🛠️ System Architecture

- **Backend**: Express.js + better-sqlite3 with WAL mode + WebSockets (`ws`) + JWT authentication + bcrypt password hashing.
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS + Lucide Icons + jsPDF + SheetJS (XLSX).
- **Database**: Embedded SQLite with strict foreign keys, relational constraints, and audit logs.
