export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const forwarded = req.headers["x-forwarded-for"];
  const ip =
    (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : null) ||
    req.headers["x-real-ip"] ||
    "unknown";

  const entry = {
    ip,
    path: String(req.body?.path || "/").slice(0, 120),
    userAgent: String(req.headers["user-agent"] || "").slice(0, 200),
    country: req.headers["x-vercel-ip-country"] || "unknown",
    createdAt: new Date().toISOString(),
  };

  console.log("VISIT_LOG", JSON.stringify(entry));
  return res.status(204).end();
}
