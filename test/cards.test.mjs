import assert from "node:assert/strict";
import { test } from "node:test";
import { MIN, NOW, setup } from "../scripts/screenshots/mock.mjs";
import { fakeNode, load } from "./load.mjs";

const x = load({ now: NOW });
const { cards } = x;
const json = (v) => JSON.parse(JSON.stringify(v));
const settle = () => new Promise((r) => setTimeout(r, 0));
const st = (entity_id, state, attributes = {}) => ({ entity_id, state: String(state), attributes, last_changed: new Date(NOW).toISOString() });

// The mock home of a scene, its recorder answering, its calls recorded.
const home = (scene, over = {}) => {
  const { hass, config } = setup({ scene });
  const calls = [];
  const h = { ...hass, themes: { darkMode: false }, calls, callService: async (...a) => calls.push(a), ...over };
  return { hass: h, config };
};
// A card whose shadow root answers every selector with a node; the recorder's answers in.
const make = async (tag, scene, over = {}, more = {}) => {
  const { hass, config } = home(scene, more);
  const card = new cards[tag]();
  card.attachShadow();
  const nodes = {};
  // No <ha-card> yet at each draw: the whole card is written, for the tests to read.
  card.shadowRoot.querySelector = (s) => (s === "ha-card" ? null : (nodes[s] ||= fakeNode()));
  card.setConfig({ type: `custom:${tag}`, ...config, ...over });
  card.hass = hass;
  for (let i = 0; i < 4; i++) await settle();
  return card;
};
const html = (card) => card.shadowRoot.innerHTML;
const open = (card, key) => {
  card._open = { [key]: true };
  card._render();
  return html(card);
};

test("both cards are registered, with their editors and a picker entry", () => {
  for (const tag of ["ai-card", "ai-mini-card"]) {
    assert.ok(x.customElements.get(tag), tag);
    assert.ok(x.customElements.get(`${tag}-editor`), `${tag}-editor`);
  }
  assert.deepEqual(json(x.window.customCards.map((c) => c.type)), ["ai-card", "ai-mini-card"]);
});

test("translations: every language has every English key and placeholder", () => {
  const en = x.CD_I18N.en;
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const [lang, table] of Object.entries(x.CD_I18N))
    for (const k of Object.keys(en)) {
      assert.ok(table[k], `${lang}.${k}`);
      assert.equal(holes(table[k]), holes(en[k]), `${lang}.${k}`);
    }
  assert.equal(Object.keys(x.CD_I18N).length, 22);
});

test("every editor field has its label", () => {
  for (const tag of ["ai-card", "ai-mini-card"]) {
    const ed = new (x.customElements.get(`${tag}-editor`))();
    ed.setConfig({ type: `custom:${tag}` });
    ed.hass = home("busy").hass;
    const names = ed.children[0].schema.flatMap((s) => (s.schema ? s.schema.map((y) => y.name) : [s.name]));
    for (const n of names) assert.ok(x.CD_I18N.en[`ed_${n}`] || x.RC_I18N.en[`ed_${n}`], n);
    assert.equal(new Set(names).size, names.length);
  }
});

test("charter: no filled button, tiles with a 10 px radius, a 90 px header", async () => {
  const css = html(await make("ai-card", "busy"));
  const rule = (sel) => css.match(new RegExp(`(?:^|[}\\s])${sel.replace(/[.()]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
  assert.match(rule(".btn"), /background: transparent/);
  assert.match(rule(".btn"), /border: 1px solid/);
  assert.match(rule(".ct"), /border-radius: 10px/);
  assert.match(rule(".banner"), /height: 90px/);
});

test("the dark theme: a night scene; `illustration_theme: day` keeps the day; no animation when asked", async () => {
  const dark = { themes: { darkMode: true } };
  assert.match(html(await make("ai-card", "busy", {}, dark)), /class="banner night"/);
  assert.doesNotMatch(html(await make("ai-card", "busy", { illustration_theme: "day" }, dark)), /class="banner night"/);
  assert.match(html(await make("ai-card", "busy")), /<animate/);
  assert.doesNotMatch(html(await make("ai-card", "busy", { animations: false })), /<animate/);
  assert.doesNotMatch(html(await make("ai-card", "busy", { illustration: false })), /class="banner/);
});

test("nothing new, no redraw", async () => {
  const card = await make("ai-card", "busy");
  let draws = 0;
  const paint = card._paint;
  card._paint = function (...a) {
    draws++;
    return paint.apply(this, a);
  };
  for (let i = 0; i < 5; i++) card.hass = { ...card._hass };
  assert.equal(draws, 0);
  card.connectedCallback();
  x.window.tick();
  assert.equal(draws, 0);
  card.disconnectedCallback();
});

test("every scene in every language and both sizes: no undefined, NaN or missing text", async () => {
  for (const scene of ["busy", "full", "idle", "servers"])
    for (const tag of ["ai-card", "ai-mini-card"])
      for (const language of ["en", "fr", "de", "ru", "el"]) {
        const out = html(await make(tag, scene, { language }));
        assert.doesNotMatch(out.replace(/<style>[\s\S]*?<\/style>/, ""), /undefined|NaN|\[object|\{[a-z]\}/, `${tag} ${scene} ${language}`);
      }
});

test("mini card: three figures at most, and the zoom to the full card", async () => {
  const card = await make("ai-mini-card", "busy");
  assert.ok((html(card).match(/class="fg"/g) || []).length <= 3);
  card._zoomed = true;
  card._sig = null;
  card._render();
  assert.match(html(card), /class="fold"/);
});

test("nothing found: the hint, never an error", async () => {
  const card = await make("ai-card", "busy", { models: undefined, memory: undefined }, { states: {}, entities: {}, devices: {} });
  assert.match(html(card), /class="hint"/);
});

const GIB = 1024 ** 3;

test("the servers: by hand, one from the config's own entities, LocalAI Monitor by itself", () => {
  assert.deepEqual(json(x.aiServers({ states: {} }, { models: "sensor.m", memory_total: 24 })), [{ models: "sensor.m", memory_total: 24, id: "s0", name: "" }]);
  assert.equal(x.aiServers({ states: {} }, { servers: [{ name: "A", models: "sensor.a" }, { name: "empty" }, null] }).length, 1);
  const states = {};
  const entities = {};
  for (const [id, key] of [["sensor.nas_running_models", "running_models"], ["sensor.nas_resources", "resources"], ["sensor.nas_installed_models", "installed_models"], ["sensor.nas_version", "version"]]) {
    states[id] = st(id, 1);
    entities[id] = { entity_id: id, device_id: "d", platform: "localai_monitor", translation_key: key };
  }
  const hass = { states, entities, devices: { d: { id: "d", name: "NAS" } } };
  assert.deepEqual(json(x.aiServers(hass, { gpu: "sensor.gpu" })), [{ id: "d", name: "NAS", models: "sensor.nas_running_models", memory: "sensor.nas_resources", disk: "sensor.nas_installed_models", gpu: "sensor.gpu" }]);
});

test("the entities read: ids only, neither the actions nor the numbers", () => {
  assert.deepEqual(json(x.aiUsed([{ models: "sensor.m", memory_total: 24, load: "rest_command.load" }, { models: "sensor.n", memory_total: "sensor.t" }])), ["sensor.m", "sensor.n", "sensor.t"]);
});

test("the models: Ollama's and LocalAI's lists, the largest first, what they are for", () => {
  const until = new Date(NOW + 3 * MIN).toISOString();
  const list = json(x.aiModels(st("s", 2, { models: [{ name: "nomic-embed-text:latest", size_vram: 0.5 * GIB, expires_at: until }, { name: "qwen3:14b", size: 9 * GIB, details: { parameter_size: "14.8B", quantization_level: "Q4_K_M" } }] })));
  assert.deepEqual(list.map((m) => [m.name, m.kind, m.size, m.note]), [["qwen3:14b", "chat", 9, "14.8B · Q4_K_M"], ["nomic-embed-text", "embed", 0.5, ""]]);
  assert.equal(list[1].until, NOW + 3 * MIN);
  assert.equal(x.aiModels(st("s", 1, { models: [{ name: "a", expires_at: "2318-04-05T00:00:00Z" }] }))[0].until, Number.POSITIVE_INFINITY);
  assert.equal(x.aiModels(st("s", 1, { running_models: [{ id: "llava-7b.gguf", vram_estimate_bytes: 4 * GIB }] }))[0].kind, "vision");
  assert.deepEqual(json(x.aiModels(st("s", 0, { models: [] }))), []);
  assert.equal(x.aiModels(st("s", 3)), null);
  assert.equal(x.aiModels(st("s", "unavailable", { models: [] })), null);
});

test("the memory: a % and a size, an amount, LocalAI's attributes, the models alone", () => {
  assert.deepEqual(json(x.aiMemory(st("s", 50, { unit_of_measurement: "%" }), 24, [])), { pct: 50, used: 12, total: 24, free: 12 });
  assert.equal(Math.round(x.aiMemory(st("s", 12288, { unit_of_measurement: "MiB" }), 24, []).pct), 50);
  assert.equal(Math.round(x.aiMemory(st("s", 1, { unit_of_measurement: "GB" }), 24, []).used * 100), 93);
  assert.equal(x.aiMemory(st("s", 25, { unit_of_measurement: "%", total_memory: 8 * GIB, used_memory: 2 * GIB }), undefined, []).total, 8);
  assert.deepEqual(json(x.aiMemory(undefined, 16, [{ size: 4 }])), { pct: 25, used: 4, total: 16, free: 12 });
  assert.equal(x.aiMemory(st("s", 40, { unit_of_measurement: "%" }), undefined, []).used, null);
  assert.equal(x.aiMemory(undefined, undefined, null), null);
  assert.equal(x.aiMemory(undefined, st("t", 16, { unit_of_measurement: "GiB" }), []).total, 16);
});

test("one server: the memory, the models with their time left, the card, the queue", async () => {
  const card = await make("ai-card", "busy");
  const h = html(card);
  assert.match(h, /class="bpt">Answering</);
  assert.match(h, /62 <small>%/);
  assert.match(h, /stays loaded/);
  assert.match(h, /3 min left/);
  assert.match(h, /9\.1 GiB free/);
  assert.match(h, /44 tok\/s/);
  const disk = open(card, "disk");
  assert.match(disk, /Too big/);
  assert.match(disk, /2 GiB · fits/);
  assert.equal(disk.match(/data-do="load"/g).length, 1, "neither the one too big nor the ones loaded");
});

test("load and unload: a script with the model's name, or an action", async () => {
  const card = await make("ai-card", "busy");
  card._act("unload", "vision:4b");
  assert.deepEqual(json(card._hass.calls), [["script", "turn_on", { entity_id: "script.unload_model", variables: { model: "vision:4b" } }]]);
  const rest = await make("ai-card", "busy", { load: "rest_command.ollama_load", unload: undefined });
  assert.doesNotMatch(html(rest), /data-do="unload"/);
  rest._act("load", "small-chat:3b");
  assert.deepEqual(json(rest._hass.calls), [["rest_command", "ollama_load", { model: "small-chat:3b" }]]);
});

test("several servers: a ring each, a tap shows one, its actions go to it", async () => {
  const card = await make("ai-card", "servers");
  assert.equal(html(card).match(/class="ring /g).length, 3);
  assert.match(html(card), /1 of 3 answering/);
  card._act("server", "s1");
  card._render();
  assert.match(html(card), /coder:7b/);
  assert.doesNotMatch(html(card), /general:14b/);
});

test("full, at rest, and not answering", async () => {
  assert.match(html(await make("ai-card", "full")), /class="bpt">Memory full</);
  assert.match(html(await make("ai-card", "idle")), /class="bpt">At rest</);
  const { hass } = home("busy");
  const states = Object.fromEntries(Object.keys(hass.states).map((id) => [id, st(id, "unavailable")]));
  assert.match(html(await make("ai-card", "busy", {}, { states })), /does not answer/);
});

test("a server that lists no model says nothing about them", async () => {
  assert.doesNotMatch(html(await make("ai-card", "busy", { models: undefined, disk: undefined })), /No model loaded/);
});

test("a model's name is escaped", async () => {
  const { hass } = home("busy");
  const states = { ...hass.states, "sensor.server_models": st("sensor.server_models", 1, { models: [{ name: "<img src=x>", size: GIB }] }) };
  assert.doesNotMatch(html(await make("ai-card", "busy", {}, { states })), /<img src=x>/);
});
