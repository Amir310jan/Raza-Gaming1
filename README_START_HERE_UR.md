# RAZA GAMING — Fresh Vercel + Google Sheets Setup

## Is package mein
- `index.html` — web app frontend
- `api/index.mjs` — Vercel server-side bridge (Google Apps Script URL browser mein expose nahi hota)
- `Code.gs` — Google Apps Script backend
- `vercel.json` — Vercel configuration
- `.env.example` — environment variable ka naam

## A. Fresh Google database banayein
1. `https://script.google.com` kholein.
2. **New project** banayein.
3. Project ke `Code.gs` mein is ZIP ka `Code.gs` poora paste karke Save karein.
4. Function dropdown se `setupSystemFresh` select karein aur **Run** karein.
5. Google permission maange to apne account se Allow karein.
6. Execution log mein nayi spreadsheet ka URL aur temporary Admin password show hoga. Spreadsheet ID script properties mein save ho jayegi.
7. Is function ko dobara run na karein — har run par ek aur nayi blank spreadsheet banegi.

Temporary login:
- Username: `Admin`
- Password: `ChangeMe123!`

First login ke baad Admin Panel → Change Password se password zaroor badlein.

## B. Apps Script Web App deploy karein
1. **Deploy → New deployment**.
2. Type: **Web app**.
3. Execute as: **Me**.
4. Who has access: **Anyone**.
5. Deploy karein, authorization complete karein, aur `/exec` URL copy karein.
6. Code mein change ke baad **Deploy → Manage deployments → Edit → New version → Deploy** use karein.

`/exec` ko browser mein kholne par API health JSON nazar aana chahiye. App actions POST request se hoti hain.

## C. Vercel par upload
1. ZIP extract karein.
2. `RAZA_GAMING_VERCEL` folder ke andar ki files GitHub repository ke root mein upload karein (ZIP ko ZIP ki tarah upload na karein).
3. Vercel mein us repository ko import karein.
4. Vercel Project → Settings → Environment Variables mein add karein:
   - Name: `GAS_WEB_APP_URL`
   - Value: aapka naya Apps Script `/exec` URL
   - Environment: Production, Preview, Development (jo use karte hain)
5. Save ke baad **Deployments → Redeploy** karein.
6. Website khol kar `Admin / ChangeMe123!` se login karein, phir password badlein aur dealer accounts create karein.

## Important notes
- Yeh setup ek **nayi spreadsheet** banata hai. Purani spreadsheet ko delete nahi karta aur uska data import nahi karta.
- Vercel `GAS_WEB_APP_URL` ko server-side rakhta hai; ise `index.html` mein paste na karein.
- Existing app core: login, admin/dealer accounts, entry save, history, prize rates, result entry, hourly summary aur dealer PDF.
- Dealer device-approval workflow, complete edit/delete workflow, plus-based prize matching, and full-day combined ledger/PDF are not implemented in this package. Prize formulas/categories ko production mein use karne se pehle aapke exact rules ke mutabiq test karna zaroori hai.
- Google Apps Script web app URL public endpoint hota hai. App ke login/session checks use karein; deployment URL ko private password na samjhein.
