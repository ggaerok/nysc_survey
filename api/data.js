// 관리자 키가 맞을 때만 구글 시트(CSV)를 내려주는 서버 함수.
// 관리자 키: Vercel > Settings > Environment Variables 의 ADMIN_KEY
const crypto = require("crypto");

const SHEET_CSV =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vTC7b8-x4NortvicFYHJOy0pXbyZvRmzKOt5f77ZCJB-MkImf6uBWEEaK1DP9uG3oaTFBAuExE3TWWd/pub?output=csv";

// 사람이 보는 시트 주소 (관리자 키가 맞을 때만 응답 헤더로 전달)
const SHEET_VIEW =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vTC7b8-x4NortvicFYHJOy0pXbyZvRmzKOt5f77ZCJB-MkImf6uBWEEaK1DP9uG3oaTFBAuExE3TWWd/pubhtml";

function sameKey(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const adminKey = process.env.ADMIN_KEY;
  if (!adminKey) return res.status(500).json({ error: "not-configured" });

  const given = req.headers["x-admin-key"] || "";
  if (!given || !sameKey(given, adminKey)) {
    await new Promise((r) => setTimeout(r, 600)); // 무차별 입력 늦추기
    return res.status(401).json({ error: "unauthorized" });
  }

  try {
    const r = await fetch(SHEET_CSV + "&_=" + Date.now());
    if (!r.ok) throw new Error("sheet " + r.status);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("X-Sheet-Url", SHEET_VIEW);
    return res.status(200).send(await r.text());
  } catch (e) {
    return res.status(502).json({ error: "sheet-failed" });
  }
};
