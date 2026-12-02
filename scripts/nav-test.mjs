import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fs from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3081";
const seed = fs.readFileSync(new URL("./seed-demo.json", import.meta.url), "utf8");
const port = 9500 + Math.floor(Math.random() * 300);
const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${join(tmpdir(), `orbit-nav-${Date.now()}`)}`,
    "--window-size=1440,900",
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const page = (await res.json()).find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error("devtools unavailable");
}

const ws = new WebSocket(await wsUrl());
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = rej;
});

let id = 0;
const pending = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) {
    const p = pending.get(d.id);
    pending.delete(d.id);
    d.error ? p.reject(new Error(d.error.message)) : p.resolve(d.result);
  }
};

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });

async function evaluate(expression) {
  const { result } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.value;
}

await send("Page.enable");
await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `try { localStorage.setItem("orbit.demo.v1", ${JSON.stringify(seed)}); } catch (e) {}`,
});

// Click a nav link and measure: highlight applied + URL changed.
const clickAndTime = (href, containerSelector) => `
(async () => {
  const box = document.querySelector(${JSON.stringify(containerSelector)});
  const link = box?.querySelector('a[href="${href}"]');
  if (!link) return { error: "link not found" };
  const t0 = performance.now();
  link.click();
  let highlightAt = -1, urlAt = -1;
  const active = () =>
    link.getAttribute("aria-current") === "page" ||
    link.className.includes("nav-item-active") ||
    (link.closest("nav")?.querySelector('a[aria-current="page"]') === link);
  const path = ${JSON.stringify(href)};
  for (let i = 0; i < 300; i++) {
    await new Promise((r) => requestAnimationFrame(r));
    if (highlightAt < 0 && (active() || (link.closest(".grid") && link.className.includes("text-accent")))) highlightAt = performance.now() - t0;
    if (urlAt < 0 && location.pathname === path) urlAt = performance.now() - t0;
    if (highlightAt >= 0 && urlAt >= 0) break;
  }
  return { highlightMs: Math.round(highlightAt), urlMs: Math.round(urlAt), path: location.pathname };
})()`;

async function run(label, viewport, container, href, startPath) {
  await send("Emulation.setDeviceMetricsOverride", { width: viewport.w, height: viewport.h, deviceScaleFactor: 2, mobile: viewport.w < 600 });
  await send("Page.navigate", { url: BASE + startPath });
  await sleep(2500);
  // skip onboarding if demo landed there
  await evaluate(`(() => { const b = [...document.querySelectorAll("button")].find((x) => /skip/i.test(x.textContent)); b?.click(); return Boolean(b); })()`);
  await sleep(1200);
  if (startPath !== "/app") {
    await send("Page.navigate", { url: BASE + startPath });
    await sleep(2200);
  }
  const r = await evaluate(clickAndTime(href, container));
  console.log(label, JSON.stringify(r));
  return r;
}

await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: BASE + "/app" });
await sleep(3000);
await evaluate(`(() => { const b = [...document.querySelectorAll("button")].find((x) => /skip/i.test(x.textContent)); b?.click(); return Boolean(b); })()`);
await sleep(1500);

console.log("desktop:", JSON.stringify(await evaluate(clickAndTime("/app/projects", "aside"))));
await sleep(1500);
console.log("desktop2:", JSON.stringify(await evaluate(clickAndTime("/app/activity", "aside"))));

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: BASE + "/app" });
await sleep(3000);
console.log("mobile:", JSON.stringify(await evaluate(clickAndTime("/app/settings", "nav[aria-label='Primary']"))));
await sleep(1500);
console.log("mobile2:", JSON.stringify(await evaluate(clickAndTime("/app/projects", "nav[aria-label='Primary']"))));

ws.close();
chrome.kill();
process.exit(0);
