import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
const source = (file) => readFileSync(new URL("../registration/" + file, import.meta.url), "utf8");
const doc = source("simular.html");
const script = source("simular.js");
function setup(hash = "") {
  const { window } = new JSDOM(doc, {
    url: "https://demo.example.test/simular.html" + hash,
    runScripts: "outside-only",
  });
  const $ = (id) => window.document.getElementById(id);
  window.AbortSignal = AbortSignal;
  const calls = [];
  window.fetch = async (path, init) => {
    const posted = JSON.parse(init.body);
    calls.push([path, posted]);
    assert.equal(init.method, "POST");
    const response = path.endsWith("demo") ? { demo: "a".repeat(43) } : { visitor: "ana" };
    return Response.json({ simulated: true, access_authorized: false, ...response });
  };
  window.eval(script);
  return { $, calls, window, next: () => $("next").onclick() };
}
test("issue, accept once, check both example codes and stop before biometrics", async () => {
  const { $, next, calls, window } = setup();
  await next();
  await next();
  assert.equal(calls.length, 1);
  await next();
  await next();
  assert.equal($("progress").value, 5);
  await next();
  assert.equal($("error").hidden, false);
  for (let i = 0; i < 2; i++) {
    $("fill").click();
    await next();
  }
  assert.equal($("progress").value, 7);
  assert.match($("view").textContent, /Face Liveness/);
  assert.deepEqual(calls, [
    ["/api/guest/demo", { visitor: "ana", hours: 4 }],
    ["/api/guest/redeem", { demo: "a".repeat(43) }],
  ]);
  assert.doesNotMatch(script, /getUserMedia|localStorage|sessionStorage/);
  window.close();
});
test("opening a shared link clears the fragment and waits for explicit consent", async () => {
  const { window, calls, next, $ } = setup("#demo=" + "a".repeat(43));
  assert.equal(window.location.hash, "");
  assert.equal(calls.length, 0);
  await next();
  assert.equal($("progress").value, 4);
  window.close();
});
test("real token is never consumed as a test code", () => {
  const { $, calls, window } = setup("#invite=" + "a".repeat(43));
  assert.equal($("next"), null);
  assert.equal(calls.length, 0);
  window.close();
});
