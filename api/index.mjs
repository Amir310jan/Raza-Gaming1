
const ALLOWED = new Set([
  "login",
  "logout",
  "addDealer",
  "listDealers",
  "setDealerActive",
  "adminResetDealerPassword",
  "changePassword",
  "saveDraft",
  "getDraft",
  "clearDraft",
  "saveEntry",
  "getHistory",
  "savePrizeRates",
  "getPrizeRates",
  "saveResult",
  "getHourlySummary",
  "getDealerReport"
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
      error: "GAS_WEB_APP_URL is missing."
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

    const response = await fetch(gasUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload),
      redirect: "follow"
    });

    const raw = await response.text();

    let result;

    try {
      result = JSON.parse(raw);
    } catch {
      return res.status(502).json({
        ok: false,
        error: "Google Apps Script response is not JSON."
      });
    }

    return res.status(200).json(result);

  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: error.message || "API connection failed."
    });
  }
}
