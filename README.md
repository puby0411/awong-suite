# CWRVC Suite
© AJWONG. All rights reserved.

A suite with several business systems behind one login:
- Office Supplies Inventory
- Asset Inventory Management
- HR System (201 files, time logs, leave, payroll, self-service)
- Purchasing (requisition → canvass → PO → receiving → supplier invoice → payment voucher)
- Accounting System (water billing & collection, other-income invoices, receivables, daily operations expense)
- Users & Levels (with branch access and module access per user)
- Branch Management (main admin: all branches; branch admins: their own branches)

## Folder layout
```
index.html               page shell; loads the CSS and scripts in order
css/styles.css           all styling (screen + print)
js/config.js             Firebase connection (the file to edit when changing projects)
js/defaults.js           default settings: company, lists, signatories, asset branches & categories
js/utils.js              formatting / date helpers
js/store.js              data store, login, user levels & permissions, Firebase + demo backends
js/state.js              form & filter state for each screen
js/supplies-engine.js    supplies ledger: Beginning + DR − MRIS ± ADJ = Ending, weighted-average cost, reorder
js/hub-views.js          top bar, login, dashboard, Coming Soon pages, Users & Levels
js/supplies-views.js     Office Supplies screens
js/fixed-assets.js       Asset Inventory Management (register, verification, depreciation)
js/hr-engine.js          HR rules (PH 2026 defaults), daily time record and payroll computation
js/hr-views.js           HR screens: dashboard, 201, time logs, leave, payroll, settings, My HR
js/erp-common.js          report periods (monthly/quarterly/annual/range), document numbers, generic report table/print/Excel, VAT & EWT
js/purchasing.js         Purchasing screens, reports and actions
js/accounting.js         Accounting: water accounts, meter reading & billing, ORs, receivables, invoices, expenses, categories, reports
js/period-reports.js     period reports added to Office Supplies, Assets and HR
js/branches.js           Branch Management, per-user branch access, top-bar branch switcher
js/print.js              printable forms (MRIS, receiving report, PR, reports)
js/export.js             Excel export
js/actions.js            button / form actions
js/app.js                events, router, rendering (must load last)
firestore.rules          paste into Firebase console → Firestore → Rules
assets_import.json       one-time asset data (Superadmin: Office Supplies → Settings → Import database)
```

The scripts share one global scope and **must load in the order listed in `index.html`**.
`app.js` starts the app, so it stays last.

## Run
- Local: `npx serve` in this folder, then open http://localhost:3000. Don't open index.html by double-clicking it.
- Hosting: copy everything except the `.md`, `.rules` and `.json` files into Firebase Hosting's `public` folder, then run `firebase deploy`.

## Adding another module
1. Create `js/<module>.js` with a `view<Module>(r)` page function and an actions object merged with `Object.assign(ACT, …)`.
2. Add its `<script>` tag before `app.js` in `index.html` and route `#/<module>` in `app.js` → `render()`.
3. In `store.js`: add its collections to `COL` and `COL_MOD`, the module to `MODULES` / `MOD_DEFAULT`, and its permissions to `PERMS` / `PERM_MOD`. Add rules for the new collections in `firestore.rules`.

## Water tariff
The tariff loaded at setup is a **sample**. Before generating real bills, enter CWRVC's approved rates in Accounting → Settings (minimum charge per class plus consumption blocks). The senior citizen discount (5% for meters in the senior's name, ≤30 m³/month, RA 9994) and the late penalty (default 10%) can be changed there too.

## HR statutory values
The defaults in `js/hr-engine.js` are the rates in force as of Dec 2026: SSS 15% (EE 5%/ER 10%, MSC ₱5,000–₱35,000, EC ₱10/₱30), PhilHealth 5% (₱10,000–₱100,000), Pag-IBIG 2% (₱10,000 cap), the BIR TRAIN withholding tables (2023 onwards), and the holidays from Proclamations 1006 (2026) and 1427 (2027). They are all editable in **HR → HR Settings**.
