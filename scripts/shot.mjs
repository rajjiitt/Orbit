import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fs from "node:fs";

const [url, out, w = "1440", h = "1000", seedPath, delay = "1400"] = process.argv.slice(2);
if (!url || !out) {
  console.error("usage: node scripts/shot.mjs <url> <out.png> [width] [height] [seed.json] [delayMs]");
  process.exit(1);
}

const port = 9300 + Math.floor(Math.random() * 400);
const profile = join(tmpdir(), `orbit-shot-${Date.now()}`);
const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--mute-audio",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    `--window-size=${w},${h}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForDevtools() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error("DevTools did not start");
}

const wsUrl = await waitForDevtools();
const ws = new WebSocket(wsUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

let id = 0;
const pending = new Map();
const problems = [];
ws.onmessage = (msg) => {
  const data = JSON.parse(msg.data);
  if (data.id && pending.has(data.id)) {
    const { resolve, reject } = pending.get(data.id);
    pending.delete(data.id);
    data.error ? reject(new Error(data.error.message)) : resolve(data.result);
  } else if (data.method === "Runtime.exceptionThrown") {
    problems.push(`EXCEPTION: ${data.params.exceptionDetails?.exception?.description ?? data.params.exceptionDetails?.text}`);
  } else if (data.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(data.params.type)) {
    problems.push(`CONSOLE ${data.params.type}: ${data.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 400)}`);
  }
};

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: Number(w),
  height: Number(h),
  deviceScaleFactor: 1,
  mobile: false,
});

if (seedPath) {
  const seed = fs.readFileSync(seedPath, "utf8");
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `try { localStorage.setItem("orbit.demo.v1", ${JSON.stringify(seed)}); } catch (e) {}`,
  });
}

if (process.env.ORBIT_THEME) {
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `try { localStorage.setItem("orbit-theme", ${JSON.stringify(process.env.ORBIT_THEME)}); } catch (e) {}`,
  });
}

await send("Page.navigate", { url });
await sleep(Number(delay));

if (process.env.ORBIT_KEYS === "palette") {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "k", code: "KeyK", windowsVirtualKeyCode: 75, modifiers: 2 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "k", code: "KeyK", windowsVirtualKeyCode: 75, modifiers: 2 });
  await sleep(500);
}

const { result } = await send("Runtime.evaluate", {
  expression: "Math.max(document.body.scrollHeight, document.documentElement.scrollHeight)",
  returnByValue: true,
});
const height2 = Math.min(Math.max(result.value, Number(h)), 12000);

const shot = await send("Page.captureScreenshot", {
  format: "png",
  captureBeyondViewport: true,
  clip: { x: 0, y: 0, width: Number(w), height: height2, scale: 1 },
});
fs.writeFileSync(out, Buffer.from(shot.data, "base64"));
console.log(`saved ${out} (${w}x${height2})`);
if (problems.length) console.log(problems.slice(0, 8).join("\n"));

ws.close();
chrome.kill();
process.exit(0);
