# Finance model

Read this before changing anything that touches invoices, payments, debts, sessions' amounts or the daily
close. Code: `apps/api/src/lib/finance.ts`, `apps/api/src/routes/finance.ts`, `apps/api/src/routes/payments.ts`.
User-facing explanation (Persian, with examples): panel → «راهنمای پنل» (`apps/web/src/app/panel/help/page.tsx`).

## Core idea

Each patient has one number, the **balance**:

```
balance = Σ invoice.total (status not CANCELLED/DRAFT) − Σ payment.amount
balance > 0  → بدهکار (owes the clinic)
balance < 0  → بستانکار (prepaid credit; future sessions are deducted from it)
```

`patientFinancialSummary(patientId)` computes it. Everything else is presentation of how payments are spread
over invoices.

### Debit side: `Invoice`

`Invoice.kind`:

| kind | created by | meaning |
|---|---|---|
| `SESSION` | settling an appointment | one session; its single line item = the session's actual amount |
| `DEBT` | «ثبت بدهکاری» in the finance profile | manual debt of any amount (number prefix `DBT-`) |
| `INVOICE` | «صورت‌حساب جدید», «ساخت از جلسات», older data | regular invoice, may cover several sessions |

### Credit side: `Payment` and receipts

- A real-world payment is one **receipt**. When rebalancing has to split it across invoices, the shares are
  separate `Payment` rows that share `Payment.groupId`. A single unsplit payment has `groupId = null`
  (treated as its own receipt).
- A payment row with `invoiceId = null` is unallocated money = the patient's credit (پیش‌پرداخت).
- Methods: `CASH`, `CARD` (کارتخوان), `TRANSFER` (کارت‌به‌کارت), `WALLET`, `ONLINE` (gateway).
- `WalletTransaction` is a separate, opt-in balance (کیف پول). Wallet money is only spent when a payment is
  recorded with method `WALLET`. Day-to-day prepayments use credit, not the wallet.

## The one rule: `rebalancePatient(patientId)`

Call it after **every** change to a patient's invoices, debts, payments or session amounts. Do not link
payments to invoices manually anywhere else. It runs in one transaction:

1. Payments on cancelled/draft invoices are freed (`invoiceId = null`).
2. If an invoice has more payment than its total (e.g. a session amount was lowered), the excess is detached
   (newest payment first, splitting a row if needed) and becomes free credit.
3. Free payments are applied to open invoices, **oldest invoice first, oldest payment first**, splitting rows
   inside the same receipt (`groupId`) when a payment is larger than an invoice's remaining due.
4. `Invoice.paid` and `Invoice.status` (`ISSUED` / `PARTIAL` / `PAID`) are recomputed.
5. `checkDebtAlert()` runs (SMS + admin notification when the balance crosses `finance.debtAlertThreshold`,
   default 6,000,000 Toman; resets when it drops back below).

Invariants that must always hold (verify with SQL after finance changes):

- for every active invoice: `paid == Σ payments linked to it` and `paid <= total`;
- no free credit (`invoiceId = null`) while the same patient has an `ISSUED`/`PARTIAL` invoice;
- no payment linked to a cancelled/draft invoice;
- rebalancing never changes Σ payments or any patient's balance.

## Session amount = therapist karkard = patient charge

`Appointment.price` and `Appointment.therapistAmount` are kept equal: the **actual session amount** is what the
therapist is credited (کارکرد) and what the patient is charged. Default = appointment price, else therapist
`sessionPrice`, else setting `schedule.defaultSessionPrice`.

- Settlement (`POST /finance/settle-appointment`): body `therapistAmount` = actual amount. Creates the
  `SESSION` invoice (or updates it via `syncSessionAmount` if one exists), runs `rebalancePatient` (so prior
  credit is used first), then records the payment, if any, as one unallocated receipt and rebalances again.
  Payment modes: `full` (pay the whole positive balance), `amount` (any amount), `noPayment` (all becomes debt).
- Editing the amount later (daily close cell or appointment form, `PATCH /appointments/:id`) calls
  `syncSessionAmount(appointmentId, amount)`, which rewrites the session's line item and rebalances.
- Therapist earnings (`GET /finance/therapists[/:id]`) sum `therapistAmount` of DONE sessions and are
  independent of whether the patient has paid.

Example: price 700,000; therapist was 30 min late so the session counts as 350,000. Entering 350,000 at
settlement credits the therapist 350,000 and charges the patient 350,000. If the patient had prepaid 700,000,
the remaining 350,000 stays as credit and is used by the next session.

## Receipts in the UI

- `GET /finance/daily` and the patient finance profile return payments grouped by receipt
  (`groupReceipts()`): one row with the summed amount, covered invoice numbers and leftover credit.
- `PATCH /finance/payments/:id` and `DELETE /finance/payments/:id` act on the whole receipt of that row
  (admin and secretary). Edit collapses the shares into one row and rebalances; delete removes all shares
  (refunding the wallet for `WALLET` receipts) and rebalances.
- Online payments (Zibal/Zarinpal callback) and approved card-to-card claims create one unallocated payment
  and rebalance.

## Debts and credit from the finance profile

- «ثبت بدهکاری» → `POST /finance/patients/:id/debts` (DEBT invoice). Edit: `PATCH /finance/debts/:id`
  (lowering below the paid part turns the excess into credit). Delete: `DELETE /finance/debts/:id` sets it
  CANCELLED; any money paid on it becomes credit.
- «ثبت بستانکاری (پیش‌پرداخت)» → `POST /finance/payments` without `invoiceId`. If the patient has open
  debt, it is paid first; the rest stays as credit.
- «ثبت پرداخت» → same endpoint; optional `invoiceId` targets one invoice first, the excess flows on.

## Legacy data migration

`migratePaymentGroups()` runs once at API start (flag setting `system.migrate.paymentGroups`): payment rows
that were split from one receipt by older code (same patient, method, recorder and reference, created within
5 s) get a shared `groupId`; then every patient with invoices or payments is rebalanced. Verified locally:
Σ payments and every balance unchanged.

## Online gateway (Zibal, Zarinpal)

`apps/api/src/routes/payments.ts` + `lib/payment/zibal.ts`, `lib/payment/zarinpal.ts`.
Setting `payment.provider` = `zibal` | `zarinpal` | `off`; `payment.sandbox`; merchants in secret settings
`payment.zibalMerchant` / `payment.merchantId`; `payment.minAmount`.

- Zibal amounts are **Rial** (`toman × 10`). Sandbox uses Zibal's public test merchant `zibal`.
- Flow: `POST /payments/start` creates a `PaymentIntent` (provider, amount in Toman), requests a trackId and
  returns the gateway URL. Zibal calls back `GET /api/payments/callback/:intentId?trackId&success&status`.
  The callback checks the trackId matches the intent, verifies, checks the paid amount, records the payment
  once (repeat callbacks are idempotent) and redirects to `/panel/my/finance?payment=...&pid=...`; staff are
  forwarded from there to the patient's finance tab.
- Zibal requires the server IP (82.115.8.170) to be registered in the Zibal panel, otherwise result 115.
