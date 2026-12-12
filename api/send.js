export default async function handler(req, res) {
  const base = ["https:", "", "omer-web.omerjl3423.workers.dev", "api"].join("/");
  const act = req.query.act || "send";
  const target = act === "send" ? `${base}/send` : `${base}/${act}${req.url.includes("?") ? "?" + req.url.split("?")[1] : ""}`;
  const headers = { "Content-Type": "application/json" };
  if (req.headers["x-admin-pass"]) headers["x-admin-pass"] = req.headers["x-admin-pass"];
  const r = await fetch(target, {
    method: req.method,
    headers,
    body: req.method === "POST" ? JSON.stringify(req.body || {}) : undefined
  });
  const data = await r.json();
  return res.status(r.status).json(data);
}

