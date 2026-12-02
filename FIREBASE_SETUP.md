# CWRVC Suite: Firebase Setup Guide

This connects the hub (`index.html` + the `css/` and `js/` folders) to Firebase. Firebase provides the live database (Cloud Firestore) and, optionally, hosting. Sign-in is handled by the app itself. It takes about 20 minutes, and the free **Spark** plan is enough for this module.

> If `js/config.js` still has the `PASTE_...` placeholder, the app runs in **Demo mode** and saves data only in the browser it's opened in. You can use demo mode to train users first, but demo data is not copied to Firebase.

---

## 1. Create the Firebase project
1. Go to <https://console.firebase.google.com> → **Add project**, e.g. `cwrvc-hub`.
2. Google Analytics: optional, you can switch it off.

## 2. Authentication: not needed
This app doesn't use Firebase Authentication. Usernames and passwords are checked inside the app, and passwords are stored as salted hashes in the `users` collection. Skip the Authentication menu entirely.

## 3. Register the web app and paste the config
1. Go to **Project settings (⚙) → General → Your apps → Web (</>)**, name it `CWRVC Suite`, and click **Register**.
2. Firebase shows a `firebaseConfig = {...}` block. Open `js/config.js` and replace the values in `FIREBASE_CONFIG`:

```js
const FIREBASE_CONFIG = {
  apiKey: "AIza....",
  authDomain: "cwrvc-hub.firebaseapp.com",
  projectId: "cwrvc-hub",
  storageBucket: "cwrvc-hub.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
```
The web `apiKey` is not a secret. Your data is protected by Auth plus the security rules in step 6.

## 4. Create the Firestore database
1. **Build → Firestore Database → Create database**.
2. Location: **asia-southeast1 (Singapore)** is the closest to Manila. This can't be changed later.
3. Start in **production mode**.

## 5. Users and levels are managed inside the app
You don't need to create anything in the console. The first time you sign in as **superadmin**, the app creates the superadmin profile and the default **Staff** level for you.

| Level | Can do |
|---|---|
| **Superadmin** | Everything, including managing users and **database import/export**, plus loading the starter Excel data. It's the built-in account (`superadmin`). |
| **Admin** | Everything, including managing users. **No** database import/export. |
| **Staff** | Receive DR, issue MRIS, physical count, create PRs. You can edit these permissions. |
| **Custom levels** | Add levels such as "Custodian" or "Viewer" in **Users & Levels → + Add level** and tick what each one can do. |

All levels can view dashboards, stock cards and reports.

## 6. Publish the security rules
Go to **Firestore → Rules**, replace everything with the contents of `firestore.rules`, and click **Publish**.

Because there's no Firebase Authentication, the database can't tell who is signed in. User levels are enforced by the app's screens, so the rules are open. They still protect the ledger:
- Transactions **can't be edited or deleted**, only voided.
- Nothing can be posted or voided in a **closed month**.
- Users can't be deleted, only disabled.

⚠ Anyone who copies the config from the page source can read and write the data directly. Keep the app link internal. To lock it down later, turn on Authentication. The app can be switched back.

## 7. Host the app
Open the app through a web address, not by double-clicking the file. Password hashing needs `https://` or `localhost`.

**Option A: Firebase Hosting (recommended)**
```bash
npm install -g firebase-tools
firebase login
mkdir cwrvc-hub && cd cwrvc-hub
# copy index.html, css/ and js/ into a folder named "public"
firebase init hosting        # choose your project, public dir = public, single-page app = No
firebase deploy
```
You get a URL like `https://awong-suite.web.app`. Custom domains can be added under Hosting.

**Option B: quick local test**
```bash
npx serve .      # then open http://localhost:3000
```

## 8. First login: load your data
1. Sign in with username **`superadmin`** and the built-in password.
2. **Change the superadmin password right away** using **🔑 Password** in the top bar. After that, the built-in password no longer works.
3. Go to **Office Supplies Inventory → Load starter data from Excel**. This imports 87 items, and the next PR becomes `ADM2026-029`.
4. Under **👥 Users**, add your admins and staff with a username, name, level and password.
5. Go to **Settings** and review departments, suppliers and signatories.

**Users can:** sign in with a username and password, and change their own password (🔑 Password).
**Admins can:** add users, change a user's level, disable or enable users, and reset forgotten passwords.
Sign-ins stay active for 7 days on a device, or until **Sign out**.

---

## Data structure (for reference)
| Collection | What it holds |
|---|---|
| `os_items` | Item master: code, name, category, unit, unitCost, reorderLevel, maxLevel, active |
| `os_transactions` | One document per DR / MRIS / ADJ / OPEN, with `lines: [{itemId, qty, unitCost}]`, `date`, `period` (YYYY-MM), and void fields |
| `os_purchase_requests` | PRs with lines. Status is computed from DRs linked by `prId`. |
| `os_periods` | Month-end close: `closed`, plus a snapshot of ending balances |
| `os_settings/main` | Company, branch, lists, signatories, PR prefix, cover months |
| `os_counters` | `MRIS-2026`, `PR-2026`, `ADJ-2026` running numbers |
| `users` | One doc per username: name, level, active, salted password hash |
| `app_roles` | Staff and custom levels with their permissions |

Balances are never stored. They're recalculated from the transaction ledger:
**Beginning + DR − MRIS ± ADJ = Ending**, valued at weighted-average cost.
The `os_` prefix keeps this module separate from the future HR (`hr_`) and Finance (`fin_`) collections in the same project.

## Backups
- **Settings → Export database (JSON)** (superadmin) gives you a manual snapshot. **Import database** restores records that are missing, and never overwrites existing ones.
- Automated: on the Blaze plan, use **Firestore → Disaster recovery / Backups**, or schedule `gcloud firestore export`.

## Troubleshooting
| Symptom | Fix |
|---|---|
| "Missing or insufficient permissions" | The rules weren't published (step 6) |
| Saving a past-dated entry fails | That month is closed. Reopen it in Settings. |
| Superadmin built-in password stopped working | Expected after you change it. Use your new password. |
| Can't post a back-dated entry | That month is closed. Reopen it in Settings (admin). |
