# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/vanilla JS, no build step. Installable PWA (manifest + service worker) so it can be added to the phone's home screen and work offline. Data stored on-device (localStorage), with JSON export/import for backup. Hosted on GitHub Pages (user's account: asjad12890). Tested locally first.

## Users

One person (the owner) tracking their own money in Pakistan, on their phone, usually right after spending or receiving money, sometimes mid-trip with friends. Also reviews history on occasion ("which month did I spend most?").

## Product Purpose

A personal money ledger: one total balance, money in (with source) and money out (with destination/category), friend debts, and group trips where the owner manages a shared trip wallet. Success = entering a transaction takes seconds, and the owner always knows their balance, who owes whom, and how their spending trends.

## Positioning

Built for how this owner actually handles money with friends: they often hold the group's trip money. The trip wallet is separate from their own balance, sponsors (e.g. Dad) top it up without sharing in deficits, and overspend is resolved by asking "who paid?" and how it is split, rather than forcing equal shares.

## Capabilities and Constraints

- Currency: PKR (Rs) only.
- One total account. No separate wallets/transfers.
- Every entry has an editable date (owner back-fills past entries); a starting balance is set once.
- Transactions: in (from where) / out (to where, category), notes.
- Debts per friend: "lent" (money leaves balance), "borrowed" (money enters balance), repayments move money back. Running net per friend.
- Trips:
  - Solo trip: a date-range label grouping normal transactions (e.g. "Trip to Murree").
  - Group trip: own wallet. Owner's deposit leaves owner's balance; friends' and sponsors' deposits do not. Members and deposits can be added at any time.
  - Expenses come out of the trip wallet. If the wallet is short (or someone pays directly), the app asks who paid; that out-of-pocket part is either covered by the payer (a treat, no debt) or split among chosen members (equal or custom amounts). Splits create debts.
  - Deposits are NOT equalised between members.
  - Sponsors (not on the trip) never share deficits or receive leftovers.
  - Ending a trip: the owner decides how the leftover is distributed (custom amounts per member; owner's share returns to owner's balance).
- Stats: this month day-by-day spending and daily average; lifetime history (highest-spend month, lifetime average per day/month, categories, income sources). Timeline of all money flow with filters.

## Product Principles

1. Entry speed first: adding a transaction from the home screen in a few taps.
2. Real cash truth: the balance reflects money actually in the owner's hands; lending and trip deposits reduce it until returned.
3. Owner decides splits: never impose equal shares; offer them as a shortcut.
4. Private and offline: nothing leaves the device unless exported.
