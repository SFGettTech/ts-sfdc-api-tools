import express from "express";
import { parsePhoneNumberFromString } from "libphonenumber-js";

const app = express();
app.use(express.json());

app.post("/format", (req, res) => {
  try {
    const { phone, region } = req.body || {};
    if (!phone || !String(phone).trim()) {
      return res.json({ e164: null, valid: false, mobile: false, reason: "EMPTY" });
    }

    const stripExt = s => {
      const m = String(s).match(/(?:\bext\b|\bextension\b|x|#)\s*\d{1,6}/i);
      return m ? String(s).slice(0, m.index).trim() : String(s).trim();
    };

    const norm = s => {
      let p = stripExt(s);
      if (p.startsWith("00")) p = "+" + p.slice(2);
      return p.split("").filter((c,i)=> (i===0 && c==="+") || (c >= "0" && c <= "9")).join("");
    };

    const cleaned = norm(phone);
    const pn = parsePhoneNumberFromString(cleaned, region || undefined);

    if (pn && pn.isValid()) {
      const t = pn.getType();
      return res.json({
        e164: pn.number,
        valid: true,
        mobile: t === "MOBILE" || t === "FIXED_LINE_OR_MOBILE",
        regionDetected: pn.country || null,
        reason: "OK"
      });
    }

    const digits = (cleaned.match(/\d/g) || []).join("");
    if (digits.length >= 6 && digits.length <= 15) {
      return res.json({ e164: null, valid: false, mobile: false, fallbackDigits: digits, reason: "FALLBACK" });
    }

    return res.json({ e164: null, valid: false, mobile: false, reason: "NOT_PHONE" });
  } catch (e) {
    res.status(500).json({ e164: null, valid: false, mobile: false, reason: "ERROR", error: String(e) });
  }
});

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`Listening on port ${port}`));
