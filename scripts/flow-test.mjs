import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fs from "node:fs";

const seed = fs.readFileSync(new URL("./seed-demo.json", import.meta.url), "utf8");
const port = 9700 + Math.floor(Math.random() * 200);
const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${join(tmpdir(), `orbit-flow-${Date.now()}`)}`,
    "--window-size=1400,900",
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
const pageErrors = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) {
    const p = pending.get(d.id);
    pending.delete(d.id);
    d.error ? p.reject(new Error(d.error.message)) : p.resolve(d.result);
  } else if (d.method === "Runtime.exceptionThrown") {
    pageErrors.push(d.params.exceptionDetails?.exception?.description ?? "exception");
  }
};

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });

async function ev(expression) {
  const { result, exceptionDetails } = await send("Runtime.evaluate", {
    expression: `(async () => { ${expression} })()`,
    awaitPromise: true,
    returnByValue: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? "eval failed");
  return result.value;
}

async function waitFor(expr, desc, timeout = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await ev(`${HELPERS} return Boolean(${expr});`)) return;
    await sleep(300);
  }
  throw new Error(`timeout waiting for ${desc}`);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `try { if (!localStorage.getItem("orbit.demo.v1")) localStorage.setItem("orbit.demo.v1", ${JSON.stringify(seed)}); } catch (e) {}`,
});

const HELPERS = `
  const byText = (sel, text) => Array.from(document.querySelectorAll(sel)).find((el) => el.textContent.trim().includes(text));
  const setValue = (el, value) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const projectCards = () => Array.from(document.querySelectorAll('a[aria-label^="Open "]'));
  const cardMenu = (card) => card.closest(".card").querySelector('span[aria-label="Project actions"]').closest("button");
`;

const results = [];
async function step(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (e) {
    results.push({ name, ok: false, detail: e.message });
    console.log(`FAIL  ${name} — ${e.message.split("\n")[0]}`);
  }
}

async function goto(path, wait = 2500) {
  await send("Page.navigate", { url: `http://localhost:3050${path}` });
  await sleep(wait);
}

await goto("/app/projects", 4000);

await step("demo workspace loads projects", async () => {
  await waitFor(`document.querySelectorAll('a[aria-label^="Open "]').length >= 3`, "project cards");
  const count = await ev(`return document.querySelectorAll('a[aria-label^="Open "]').length;`);
  return `${count} project links`;
});

await step("create project via modal", async () => {
  await ev(`${HELPERS} byText("button", "New project").click(); return true;`);
  await waitFor(`document.getElementById("new-project-name")`, "create modal", 8000);
  await ev(`${HELPERS}
    setValue(document.getElementById("new-project-name"), "Test flow project");
    setValue(document.getElementById("new-project-desc"), "Created by an automated flow test.");
    return true;`);
  await sleep(250);
  await ev(`${HELPERS} byText("button", "Create project").click(); return true;`);
  await waitFor(`location.pathname.startsWith("/app/projects/")`, "project detail route");
  await waitFor(`document.querySelector('input[aria-label="Project name"]')`, "detail title input");
  const path = await ev(`return location.pathname;`);
  const title = await ev(`return document.querySelector('input[aria-label="Project name"]').value;`);
  if (title !== "Test flow project") throw new Error(`title mismatch: ${title}`);
  const stored = await ev(`${HELPERS} return JSON.parse(localStorage.getItem("orbit.demo.v1")).projects.some((p) => p.name === "Test flow project");`);
  if (!stored) throw new Error("project not persisted");
  return `created at ${path}`;
});

await step("autosave description", async () => {
  await waitFor(`document.getElementById("proj-desc")`, "description field");
  await ev(`${HELPERS} setValue(document.getElementById("proj-desc"), "Autosaved description from test."); return true;`);
  await waitFor(
    `JSON.parse(localStorage.getItem("orbit.demo.v1")).projects.find((x) => x.name === "Test flow project")?.description === "Autosaved description from test."`,
    "description persisted",
  );
  return "debounced save persisted";
});

await step("rename on blur", async () => {
  await ev(`${HELPERS}
    const input = document.querySelector('input[aria-label="Project name"]');
    input.focus();
    setValue(input, "Renamed flow project");
    return true;`);
  await sleep(200);
  await ev(`${HELPERS}
    const input = document.querySelector('input[aria-label="Project name"]');
    input.blur();
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    return true;`);
  await waitFor(
    `JSON.parse(localStorage.getItem("orbit.demo.v1")).projects.some((p) => p.name === "Renamed flow project")`,
    "rename persisted",
  );
  return "renamed";
});

await step("duplicate from card menu", async () => {
  await goto("/app/projects");
  await waitFor(`document.querySelectorAll('a[aria-label^="Open "]').length >= 4`, "four cards");
  const before = await ev(`return document.querySelectorAll('a[aria-label^="Open "]').length;`);
  await ev(`${HELPERS} cardMenu(projectCards()[0]).click(); return true;`);
  await waitFor(`byText(".menu-item", "Duplicate")`, "duplicate menu item", 8000);
  await ev(`${HELPERS} byText(".menu-item", "Duplicate").click(); return true;`);
  await waitFor(`document.querySelectorAll('a[aria-label^="Open "]').length === ${before + 1}`, "duplicated card");
  return `${before} → ${before + 1}`;
});

await step("delete duplicate", async () => {
  await waitFor(
    `Boolean(projectCards().find((a) => a.getAttribute("aria-label").includes("copy")))`,
    "copy card",
  );
  await ev(`${HELPERS} cardMenu(projectCards().find((a) => a.getAttribute("aria-label").includes("copy"))).click(); return true;`);
  await waitFor(`byText(".menu-item", "Delete")`, "delete item", 8000);
  await ev(`${HELPERS} byText(".menu-item", "Delete").click(); return true;`);
  await waitFor(`byText("button", "Delete permanently")`, "confirm dialog", 8000);
  await ev(`${HELPERS} byText("button", "Delete permanently").click(); return true;`);
  await waitFor(`!JSON.parse(localStorage.getItem("orbit.demo.v1")).projects.some((p) => p.name.endsWith("copy"))`, "copy removed");
  return "duplicate deleted";
});

await step("command palette navigates", async () => {
  await ev(`window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true })); return true;`);
  await waitFor(`document.querySelector('[role="dialog"][aria-label="Search"]')`, "palette", 8000);
  await ev(`${HELPERS} setValue(document.querySelector('[role="dialog"] input'), "slides"); return true;`);
  await waitFor(`byText("button", "Open Slides")`, "slides result", 8000);
  await ev(`${HELPERS} byText("button", "Open Slides").click(); return true;`);
  await waitFor(`location.pathname === "/app/tools/slides"`, "slides route");
  return "ctrl+k → Slides";
});

await step("AI setup state is honest", async () => {
  await waitFor(`byText("button", "Build outline")`, "generate button");
  const disabled = await ev(`${HELPERS} const b = byText("button", "Build outline"); return b.disabled || b.hasAttribute("disabled");`);
  const copy = await ev(`return document.body.innerText.includes("AI provider not connected");`);
  if (!disabled) throw new Error("generate button enabled without provider");
  if (!copy) throw new Error("missing honest setup copy");
  return "disabled + setup notice";
});

await step("theme toggle persists", async () => {
  await ev(`${HELPERS} document.querySelector('button[aria-label="Switch to light mode"]').click(); return true;`);
  await sleep(400);
  const theme = await ev(`return document.documentElement.getAttribute("data-theme");`);
  const stored = await ev(`return localStorage.getItem("orbit-theme");`);
  if (theme !== "light" || stored !== "light") throw new Error(`theme=${theme} stored=${stored}`);
  return "light mode";
});

await step("custom select changes value", async () => {
  await goto("/app/tools/slides", 5000);
  await waitFor(`document.querySelector('[role="combobox"]')`, "select trigger");
  const before = await ev(`return document.querySelector('[role="combobox"]').textContent.trim();`);
  await ev(`document.querySelector('[role="combobox"]').click(); return true;`);
  await waitFor(`document.querySelector('[role="listbox"]')`, "listbox");
  await ev(`
    const list = document.querySelector('[role="listbox"]');
    list.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    return true;`);
  await sleep(120);
  await ev(`
    const list = document.querySelector('[role="listbox"]');
    list.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    return true;`);
  await waitFor(`!document.querySelector('[role="listbox"]')`, "listbox closed");
  const after = await ev(`return document.querySelector('[role="combobox"]').textContent.trim();`);
  if (before === after) throw new Error(`value unchanged: ${after}`);
  return `${before} → ${after}`;
});

await step("right-click context menu", async () => {
  await goto("/app/projects", 4500);
  await waitFor(`document.querySelectorAll('a[aria-label^="Open "]').length >= 3`, "cards");
  await ev(`
    const card = document.querySelector('a[aria-label^="Open "]').closest(".card");
    card.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, clientX: 240, clientY: 320 }));
    return true;`);
  await waitFor(`byText(".menu-item", "Duplicate")`, "context menu", 6000);
  await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); return true;`);
  await waitFor(`!document.querySelector('[role="menu"]')`, "context menu closed", 6000);
  return "opens on right-click, closes on escape";
});

await step("dashboard prompt seeds tool", async () => {
  await goto("/app", 5000);
  await waitFor(`document.querySelector('textarea[aria-label="Creative prompt"]')`, "prompt composer");
  const prompt = "A quiet launch film for a monochrome studio";
  await ev(`${HELPERS} setValue(document.querySelector('textarea[aria-label="Creative prompt"]'), ${JSON.stringify(prompt)}); return true;`);
  await sleep(250);
  await ev(`document.querySelector('button[aria-label="Start creating with the selected tool"]').click(); return true;`);
  await waitFor(`location.pathname === "/app/tools/writer"`, "writer route");
  await waitFor(`document.getElementById("f-topic")?.value.includes("monochrome studio")`, "prompt seeded");
  return "composer → writer with prompt";
});

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} flow checks passed`);
if (pageErrors.length) console.log("page exceptions:", pageErrors.slice(0, 3));
ws.close();
chrome.kill();
process.exit(failed.length ? 1 : 0);
