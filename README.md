# CWRVC Hub
© AJWONG. All rights reserved.

A hub with several business systems behind one login:
- Office Supplies Inventory
- Asset Inventory Management
- HR System (coming soon)
- Finance System (coming soon)
- Users & Levels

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

## Adding the next module (HR / Finance)
1. Create `js/hr.js` with a `viewHR(r)` page function and an `HR_ACT` actions object, then call `Object.assign(ACT, HR_ACT)` at the end of the file.
2. Add `<script src="js/hr.js"></script>` before `app.js` in `index.html`.
3. In `app.js` → `render()`, route `#/hr` to `viewHR`. In `store.js` → `COL`, add its Firestore collections, e.g. `hr_employees`.
