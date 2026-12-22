// Deploy separately from the static GitHub Pages site. The public endpoint is read-only.
const designs = new Map([
  ["terminal", "Terminal"],
  ["classic", "Classic Terminal"],
  ["personal", "Personal"],
]);
const headers = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  "X-Content-Type-Options": "nosniff",
};
const page = (content, status = 200) =>
  new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Portfolio appearance</title><h1>Portfolio appearance</h1>' +
      content,
    {
      status,
      headers: { ...headers, "Content-Type": "text/html;charset=utf-8" },
    },
  );
function redirect(location, cookie) {
  return new Response(null, {
    status: 303,
    headers: { ...headers, Location: location, "Set-Cookie": cookie },
  });
}
const cookie = (value, age) =>
  "__Host-portfolio=" +
  value +
  "; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
  age;
const random = () => crypto.randomUUID() + crypto.randomUUID();
async function digest(value) {
  const data = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return btoa(String.fromCharCode(...new Uint8Array(data)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}
async function current(db) {
  const row = await db
    .prepare("SELECT design FROM appearance WHERE id=1")
    .first();
  return designs.has(row?.design) ? row.design : "terminal";
}

const worker = {
  async fetch(request, env) {
    const { pathname, origin, searchParams } = new URL(request.url);
    const get = request.method === "GET";
    if (get && pathname === "/design") {
      return Response.json(
        { design: await current(env.DB) },
        { headers: { ...headers, "Access-Control-Allow-Origin": "*" } },
      );
    }
    if (
      !env.GITHUB_CLIENT_ID ||
      !env.GITHUB_CLIENT_SECRET ||
      !/^\d+$/.test(env.OWNER_ID)
    )
      return page("Sign-in is unavailable.", 503);
    const token = request.headers
      .get("Cookie")
      ?.match(/(?:^|;\s*)__Host-portfolio=([^;]+)/)?.[1];
    const callback = origin + "/callback";
    if (get && pathname === "/login") {
      const state = random(),
        verifier = random();
      const params = new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        redirect_uri: callback,
        state,
        scope: "",
        code_challenge: await digest(verifier),
        code_challenge_method: "S256",
      });
      return redirect(
        "https://github.com/login/oauth/authorize?" + params,
        cookie(state + "." + verifier, 600),
      );
    }
    if (get && pathname === "/callback") {
      const [state, verifier] = token?.split(".") ?? [];
      const code = searchParams.get("code");
      if (!state || !verifier || state !== searchParams.get("state") || !code)
        return page("Invalid sign-in. <a href='/login'>Try again</a>", 403);
      const exchange = await fetch(
        "https://github.com/login/oauth/access_token",
        {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new URLSearchParams({
            client_id: env.GITHUB_CLIENT_ID,
            client_secret: env.GITHUB_CLIENT_SECRET,
            redirect_uri: callback,
            code,
            code_verifier: verifier,
          }),
        },
      );
      const auth = exchange.ok ? await exchange.json() : null;
      if (!auth?.access_token) return page("Sign-in failed.", 403);
      const identity = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: "Bearer " + auth.access_token,
          "User-Agent": "portfolio-appearance",
          Accept: "application/vnd.github+json",
        },
      });
      if (!identity.ok || String((await identity.json()).id) !== env.OWNER_ID)
        return page("Owner access required.", 403);
      const session = random();
      await env.DB.prepare(
        "INSERT OR REPLACE INTO admin_session(id,digest,expires) VALUES(1,?,?)",
      )
        .bind(await digest(session), Date.now() + 600000)
        .run();
      return redirect("/admin", cookie(session, 600));
    }
    if (pathname !== "/admin") return page("Unknown page.", 404);
    const session =
      token &&
      (await env.DB.prepare(
        "SELECT id FROM admin_session WHERE id=1 AND digest=? AND expires>?",
      )
        .bind(await digest(token), Date.now())
        .first());
    if (!session)
      return get
        ? page('<a href="/login">Sign in with GitHub</a>')
        : page("Sign in first.", 403);
    if (get) {
      const active = await current(env.DB);
      return page(
        "<p>Current default is " +
          designs.get(active) +
          '. Visitors who picked their own theme keep it.</p><form method="post">' +
          Array.from(
            designs,
            ([id, label]) =>
              '<button name="design" value="' +
              id +
              '">Set ' +
              label +
              "</button>",
          ).join(" ") +
          "</form>",
      );
    }
    if (request.method !== "POST" || request.headers.get("Origin") !== origin)
      return page("Access denied.", 403);
    const value = new URLSearchParams(await request.text()).get("design");
    if (!designs.has(value)) return page("Unknown theme.", 400);
    const result = await env.DB.prepare(
      "UPDATE appearance SET design=? WHERE id=1 AND EXISTS (SELECT id FROM admin_session WHERE id=1 AND digest=? AND expires>?)",
    )
      .bind(value, await digest(token), Date.now())
      .run();
    if (!result.meta.changes) return page("Sign in again.", 403);
    await env.DB.prepare("DELETE FROM admin_session WHERE digest=?")
      .bind(await digest(token))
      .run();
    const response = page(
      "<p>Saved. New visitors will see " +
        designs.get(value) +
        ".</p><a href='/admin'>Manage again</a>",
    );
    response.headers.set("Set-Cookie", cookie("", 0));
    return response;
  },
};

export default worker;
