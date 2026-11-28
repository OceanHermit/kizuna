// キズナ ポータル — 合言葉を知っている人だけが見られるようにする
// （Cloudflare Pages Functions。サイトのすべてのページと画像の前に、この関門を置く）
//
// 入りかたは2つ：
//   1. 合言葉入りのリンクを開く     https://<サイト>/?k=合言葉
//   2. 入口のページで合言葉を入れる
// 一度入ると、その端末では 60日間 入りなおさなくてよい。
//
// 合言葉は Cloudflare の設定（環境変数 SITE_PASSWORD）にだけ置く。
// このファイルやリポジトリには書かない。
// 合言葉を変えると、全員が入りなおしになる（漏れたときはこれで締め出せる）。

const COOKIE = "kz_pass";
const MAX_AGE = 60 * 60 * 24 * 60; // 60日

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);

  // 検索エンジン向けの指示だけは、誰にでも返す
  if (url.pathname === "/robots.txt") {
    return new Response("User-agent: *\nDisallow: /\n", {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const key = String(env.SITE_PASSWORD || "").trim();
  if (!key) {
    // 合言葉が設定されていないときは、だれも通さない（うっかり全公開を防ぐ）
    return page({ status: 503, form: false,
      msg: "ただいま準備中です。\nしばらくしてから、もう一度開いてください。" });
  }
  const token = await digest(key);

  // 1. 合言葉入りのリンク（?k=…）
  if (url.searchParams.has("k")) {
    const given = url.searchParams.get("k");
    url.searchParams.delete("k"); // 合言葉をアドレスバーや履歴に残さない
    const to = url.pathname + url.search;
    if (await same(await digest(given), token)) return enter(to, token);
    return page({ status: 401, to, msg: "リンクの合言葉がちがうようです。\n合言葉を入れてください。" });
  }

  // 2. 入口のページから
  if (request.method === "POST" && url.pathname === "/__enter") {
    const form = await request.formData();
    const to = safePath(form.get("to"));
    if (await same(await digest(form.get("pass")), token)) return enter(to, token);
    return page({ status: 401, to, msg: "合言葉がちがうようです。\nもう一度入れてください。" });
  }

  // 3. すでに入っている人
  const have = readCookie(request.headers.get("cookie"), COOKIE);
  if (have && (await same(have, token))) {
    const res = await next();
    const out = new Response(res.body, res);
    out.headers.set("X-Robots-Tag", "noindex, nofollow");
    out.headers.set("Cache-Control", "private, max-age=0, must-revalidate");
    return out;
  }

  return page({ status: 401, to: url.pathname + url.search });
}

// ---------------------------------------------------------------- 部品
async function digest(s) {
  const data = new TextEncoder().encode("kizuna:v1:" + String(s ?? "").trim());
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// 長さの同じ文字列を、かかる時間が変わらないように比べる
async function same(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function readCookie(header, name) {
  for (const part of String(header || "").split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}

// 入ったあとに戻る先。サイトの中のパスだけを許す（よそのサイトへ飛ばされないように）
function safePath(v) {
  const s = String(v || "/");
  return s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") ? s : "/";
}

function enter(to, token) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: safePath(to),
      "Set-Cookie": `${COOKIE}=${token}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
      "Cache-Control": "no-store",
    },
  });
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// 入口のページ（デザインシステム「キズナ」の色と形）
function page({ status, msg = "", to = "/", form = true }) {
  const body = form ? `
    <form method="post" action="/__enter">
      <input type="hidden" name="to" value="${esc(safePath(to))}">
      <label for="pass">合言葉</label>
      <input id="pass" name="pass" type="password" autocomplete="current-password" required autofocus>
      <button type="submit">ひらく</button>
    </form>
    <p class="note">合言葉は、キズナ担当からお知らせしています。<br>一度ひらくと、この端末では60日間そのまま見られます。</p>` : "";
  const html = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>キズナ</title>
<style>
  :root{--cream:#fbf8f1;--paper:#fff;--leaf:#c7d5b2;--leaf-2:#b7cfa5;--leaf-d:#557a42;--trunk:#a88e78;--bark:#55413b;--bark-2:#6f5b4f}
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--cream);color:var(--bark);
    font-family:"Zen Kaku Gothic New",system-ui,-apple-system,"Hiragino Sans","Yu Gothic",sans-serif;
    letter-spacing:.035em;padding:32px max(20px,env(safe-area-inset-left)) 32px max(20px,env(safe-area-inset-right))}
  main{width:100%;max-width:380px;text-align:center}
  svg{width:64px;height:74px;display:block;margin:0 auto 14px}
  h1{font-size:1.5rem;letter-spacing:.3em;margin:0 0 6px;padding-left:.3em}
  .lead{font-size:.88rem;line-height:2;color:var(--bark-2);margin:0 0 26px}
  .msg{font-size:.85rem;line-height:1.9;background:#fdf8e9;border:1.5px dashed rgba(168,142,120,.55);
    border-radius:12px;padding:12px 16px;margin:0 0 20px;white-space:pre-line}
  form{background:var(--paper);border:1.5px dashed rgba(168,142,120,.55);border-radius:28px 10px 28px 10px;
    padding:26px 22px;display:grid;gap:12px;text-align:left}
  label{font-size:.75rem;font-weight:700;letter-spacing:.2em;color:var(--leaf-d)}
  input[type=password]{font:inherit;font-size:1.05rem;padding:12px 14px;border:1.5px solid #d9cdbc;border-radius:12px;
    background:var(--cream);color:var(--bark);width:100%}
  input:focus-visible,button:focus-visible{outline:3px solid var(--leaf-d);outline-offset:2px}
  button{font:inherit;font-weight:700;font-size:.95rem;min-height:52px;border:0;border-radius:999px;
    background:var(--bark);color:#fff;cursor:pointer;margin-top:4px}
  .note{font-size:.75rem;line-height:2;color:var(--bark-2);margin:18px 0 0}
</style></head>
<body><main>
  <svg viewBox="0 0 24 28" aria-hidden="true"><circle cx="7.5" cy="12.5" r="6.5" fill="#B7CFA5"/><circle cx="16.5" cy="11.5" r="6.5" fill="#C7D5B2"/><circle cx="12" cy="7" r="6.5" fill="#BFD0AA"/><circle cx="12" cy="13" r="5" fill="#C7D5B2"/><path d="M12 15v12M12 21l-4-3.5M12 19l4-3.5" stroke="#A88E78" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>
  <h1>キズナ</h1>
  <p class="lead">キズナクラブの会員と、<br>ご家族のためのページです。</p>
  ${msg ? `<p class="msg" role="alert">${esc(msg)}</p>` : ""}
  ${body}
</main></body></html>`;
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
