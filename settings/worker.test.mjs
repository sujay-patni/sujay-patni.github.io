import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "./worker.mjs";

test("only the authenticated owner can set the visitor default", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const env = {
    OWNER_ID: "42",
    GITHUB_CLIENT_SECRET: "fake",
    GITHUB_CLIENT_ID: "fixture",
    DB: {
      prepare(sql) {
        const build = (...args) => ({
          first: () => db.prepare(sql).get(...args),
          run: () => ({ meta: db.prepare(sql).run(...args) }),
          bind: build,
        });
        return build();
      },
    },
  };
  const origin = "https://settings.example";
  const call = (path, init) =>
    worker.fetch(new Request(origin + path, init), env);
  const current = async () => (await (await call("/design")).json()).design;
  const cookie = (res) => res.headers.get("set-cookie").split(";")[0];
  assert.equal(await current(), "terminal");
  assert.equal(
    (await call("/admin", { method: "POST", body: "design=personal" })).status,
    403,
  );
  assert.equal((await call("/callback?state=x&code=test")).status, 403);
  let id = 77;
  t.mock.method(globalThis, "fetch", async (url) =>
    Response.json(
      url.endsWith("/user") ? { id } : { access_token: "test-only" },
    ),
  );
  async function login() {
    const login = await call("/login");
    const state = new URL(login.headers.get("location")).searchParams.get(
      "state",
    );
    return call("/callback?code=test&state=" + state, {
      headers: { cookie: cookie(login) },
    });
  }
  assert.equal((await login()).status, 403);
  id = 42;
  let session = cookie(await login());
  const save = (value, site = origin) =>
    call("/admin", {
      method: "POST",
      headers: { Cookie: session, Origin: site },
      body: "design=" + value,
    });
  assert.equal(
    (await save("personal", "https://elsewhere.example")).status,
    403,
  );
  assert.equal((await save("invalid")).status, 400);
  assert.equal((await save("personal")).status, 200);
  assert.equal(await current(), "personal");
  session = cookie(await login());
  assert.match(
    await (await call("/admin", { headers: { Cookie: session } })).text(),
    /Classic Terminal/,
  );
  assert.equal((await save("classic")).status, 200);
  assert.equal(await current(), "classic");
  session = cookie(await login());
  db.exec("UPDATE admin_session SET expires=0");
  assert.equal((await save("terminal")).status, 403);
});
