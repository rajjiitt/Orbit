import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fs from "node:fs";

const seed = fs.readFileSync(new URL("./seed-demo.json", import.meta.url), "utf8");
const port = 9800 + Math.floor(Math.random() * 100);
const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless=new", "--disable-gpu", "--no-first-run", `--remote-debugging-port=${port}`, `--user-data-dir=${join(tmpdir(), `orbit-inspect-${Date.now()}`)}`, "--window-size=1400,900", "about:blank"],
  { stdio: "ignore" },
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let url;
for (let i = 0; i < 60 && !url; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    url = list.find((t) => t.type === "page")?.webSocketDebuggerUrl;
  } catch {}
  if (!url) await sleep(250);
}
const ws = new WebSocket(url);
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
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });

await send("Page.enable");
await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `try { if (!localStorage.getItem("orbit.demo.v1")) localStorage.setItem("orbit.demo.v1", ${JSON.stringify(seed)}); } catch (e) {}`,
});
await send("Page.navigate", { url: "http://localhost:3050/app" });
await sleep(7000);
const { result } = await send("Runtime.evaluate", {
  expression: `(() => {
    const link = Array.from(document.querySelectorAll("a")).find((a) => a.textContent.trim() === "Settings");
    if (!link) return "not found";
    const cs = getComputedStyle(link);
    return { cls: link.className, bg: cs.backgroundColor, border: cs.border, outline: cs.outline, shadow: cs.boxShadow, html: link.outerHTML.slice(0, 400) };
  })()`,
  returnByValue: true,
});
console.log(JSON.stringify(result.value, null, 2));
const shot = await send("Page.captureScreenshot", {
  format: "png",
  clip: { x: 0, y: 640, width: 280, height: 250, scale: 2 },
});
fs.writeFileSync("C:/Users/WIN10~1/AppData/Local/Temp/orbit-sidebar-crop.png", Buffer.from(shot.data, "base64"));
console.log("crop saved");
ws.close();
chrome.kill();
