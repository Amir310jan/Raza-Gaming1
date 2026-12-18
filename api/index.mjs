
Loading older messages…
main page pe ye sub file hai hmtl json sub api ka folder to show nh ho raha baqi sub files bahir hai screen pe
Samajh gaya. Masla yahi ho sakta hai: api folder GitHub par upload nahi hua ya uske andar index.mjs nahi hai.

Aap yeh karein:

GitHub repository ke main page par Add file click karein.

Create new file select karein.

File name mein bilkul yeh likhein:

api/index.mjs

4. Abhi code khud se mat likhein.

Mujhe GitHub repository ka screenshot bhej dein. Main aapko complete index.mjs code dunga jo seedha paste karna hoga.

kaha pe hai ye to new bana raha hai
Haan, Create new file se nayi file ban rahi hai. Abhi usay create mat karein.

Aap GitHub repository ke main page par wapas jayein.

Green Code button ke paas jo Add file hai, us par click karein.

Upload files select karein.

Apne computer mein extracted ZIP folder open karein.

api naam ka folder dhoondein.

Agar api folder nahi mil raha, mujhe extracted folder ka screenshot bhej dein. Main aapko exact jagah bata dunga.

ha usme index.mjs hai
Achha! Ab api folder ke andar index.mjs mojood hai.

Ab yeh karein:

GitHub repository mein Add file → Upload files par click karein.

Apne computer se poora api folder select karke upload karein.

Commit changes par click karein.

Vercel open karein → RAZA GAMING → Deployments.

Latest deployment ke saamne three dots ... → Redeploy.

Phir website refresh karke login try karein.

Agar phir bhi error aaye to mujhe screenshot bhej dein.

file ka code yaha paste kro
Yeh raha api/index.mjs ka complete code. GitHub mein isi file ko open karke purana code delete karein aur yeh poora code paste karein.


const ALLOWED = new Set([
  "login", "logout", "addDealer", "listDealers", "setDealerActive",
  "adminResetDealerPassword", "changePassword", "saveDraft", "getDraft",
  "clearDraft", "saveEntry", "getHistory", "savePrizeRates",
  "getPrizeRates", "saveResult", "getHourlySummary", "getDealerReport"
]);

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      ok: false,
      error: "Method not allowed"
    });
  }

  const gasUrl = process.env.GAS_WEB_APP_URL;

  if (!gasUrl) {
    return res.status(500).json({
      ok: false,
      error: "GAS_WEB_APP_URL is missing in Vercel Environment Variables."
    });
  }

  try {
    const payload =
      typeof req.body === "string"
        ? JSON.parse(req.body)
        : req.body;

    if (
      !payload ||
      !ALLOWED.has(String(payload.fn || "")) ||
      !Array.isArray(payload.args)
    ) {
      return res.status(400).json({
        ok: false,
        error: "Invalid API request."
      });
    }

    const upstream = await fetch(gasUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload),
      redirect: "follow"
    });

    const raw = await upstream.text();

    let result;

    try {
      result = JSON.parse(raw);
    } catch (error) {
      return res.status(502).json({
        ok: false,
        error: "Google Apps Script returned an unexpected response. Check deployment settings."
      });
    }

    return res.status(upstream.ok ? 200 : upstream.status).json(result);

  } catch (error) {
    return res.status(502).json({
      ok: false,
      error: error?.message || "Connection failed."
    });
  }
}

Ab:

GitHub mein Commit changes karein.

Vercel → Deployments open karein.

Latest deployment ko Redeploy karein.

Website par login dobara try karein.

Phir jo result aaye uska screenshot bhej dein.





