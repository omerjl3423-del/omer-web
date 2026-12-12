export default {
  async fetch(request, env) {
    const ADMIN_PASS = "Omer2026!";
    const url = new URL(request.url);
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, x-admin-pass", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    if (url.pathname === "/api/send" && request.method === "POST") {
      const { name, contact, service, message } = await request.json();
      const kod = "OS-" + Math.floor(1000 + Math.random() * 9000);
      if (env.DB) {
        await env.DB.prepare("INSERT INTO mesajlar (name, contact, service, message, takip_kodu, durum) VALUES (?, ?, ?, ?, ?, 'Alındı')").bind(name, contact, service, message, kod).run();
      }
      if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
        const text = `🚀 Yeni Sipariş [${kod}]\n👤 İsim: ${name}\n📱 İletişim: ${contact}\n🛠️ Hizmet: ${service}\n💬 Mesaj: ${message}`;
        const tgUrl = ["https:", "", "api.telegram.org", "bot" + env.TELEGRAM_BOT_TOKEN, "sendMessage"].join("/");
        await fetch(tgUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text }) });
      }
      return Response.json({ ok: true, kod }, { headers: cors });
    }

    if (url.pathname === "/api/track" && request.method === "GET") {
      const kod = (url.searchParams.get("kod") || "").trim().toUpperCase();
      const row = await env.DB.prepare("SELECT name, service, durum, takip_kodu FROM mesajlar WHERE takip_kodu = ?").bind(kod).first();
      return Response.json({ ok: !!row, data: row }, { headers: cors });
    }

    if (url.pathname === "/api/scan" && request.method === "GET") {
      let target = (url.searchParams.get("url") || "").trim();
      if (!target.startsWith("http")) target = "https://" + target;
      try {
        const res = await fetch(target, { method: "HEAD", redirect: "follow" });
        const h = res.headers;
        const checks = {
          https: target.startsWith("https://"),
          hsts: !!h.get("strict-transport-security"),
          csp: !!h.get("content-security-policy"),
          xframe: !!h.get("x-frame-options"),
          xcontent: !!h.get("x-content-type-options")
        };
        const score = Object.values(checks).filter(Boolean).length * 20;
        return Response.json({ ok: true, score, checks, server: h.get("server") || "Gizli" }, { headers: cors });
      } catch {
        return Response.json({ ok: false }, { headers: cors });
      }
    }

    if (url.pathname === "/api/admin" && request.method === "POST") {
      if (request.headers.get("x-admin-pass") !== ADMIN_PASS) return Response.json({ ok: false }, { status: 401, headers: cors });
      const { action, id, durum } = await request.json();
      if (action === "list") {
        const { results } = await env.DB.prepare("SELECT * FROM mesajlar ORDER BY id DESC").all();
        return Response.json({ ok: true, results }, { headers: cors });
      }
      if (action === "status") {
        await env.DB.prepare("UPDATE mesajlar SET durum = ? WHERE id = ?").bind(durum, id).run();
        return Response.json({ ok: true }, { headers: cors });
      }
      if (action === "delete") {
        await env.DB.prepare("DELETE FROM mesajlar WHERE id = ?").bind(id).run();
        return Response.json({ ok: true }, { headers: cors });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
