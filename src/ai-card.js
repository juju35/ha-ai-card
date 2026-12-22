/**
 * ai-card / ai-mini-card: the server that runs your AI models at home, illustrated: what fills the video memory, the models
 * loaded and the time they have left, the graphics card, and the models on disk.
 * https://github.com/juju35/ha-ai-card
 */

// ── Banner ───────────────────────────────────────────────────────────────────
// The scene: the desk, the screen and the computer; violet when it answers, red when the memory is full, dark at rest.
const aiScene = (state) => ({ night, animate, uid }) => {
  const glow = { busy: "#8b5cf6", full: "#ff6b5e", idle: "#5b8def" }[state] || "#6b7688";
  const rest = state === "asleep" || state === "offline" || state === "none";
  const desk = aiDesk({ night, uid, glow, screen: rest ? aiAsleep() : aiChat(glow) });
  // The machine's halo breathes while it answers.
  const pulse = animate && state === "busy" ? `<rect x="306" y="17.400" width="49" height="1.800" fill="#fff" opacity="0">${rcAnim("opacity", "0;.8;0", 1.6)}</rect>` : "";
  return {
    sky: night ? "linear-gradient(#1a1f33,#272a45)" : "linear-gradient(#e9e6fb,#f7f5ff)",
    back: "",
    box: "150 4 230 80",
    room: desk + pulse,
    ground: night ? "#5b4632" : "#c49a68",
  };
};

const AI_TONE = { busy: "violet", full: "red", idle: "blue", asleep: "grey", offline: "grey" };

// ── Card ─────────────────────────────────────────────────────────────────────
class AiCard extends RcSceneCard {
  static tag = "ai-card";
  static i18n = CD_I18N;
  static defaults = { busy_above: 15, full_above: 95, illustration: true, illustration_theme: "auto", show_subtitle: true, animations: true };

  static getStubConfig() {
    return {};
  }

  _roles() {
    return this._find(() => aiServers(this._hass, this._config));
  }

  _used(r) {
    return aiUsed(r);
  }

  // A server's readings: { state, models, mem, gpu… }.
  _server(s) {
    const c = this._config;
    const st = (id) => this._st(id);
    const models = aiModels(st(s.models));
    const size = typeof s.memory_total === "string" && s.memory_total.includes(".") && st(s.memory_total) ? st(s.memory_total) : s.memory_total;
    const mem = aiMemory(st(s.memory), size, models);
    const read = Object.fromEntries(["gpu", "temperature", "power", "speed", "queue"].map((k) => [k, rcNum(st(s[k]))]));
    const busy = s.busy ? st(s.busy)?.state === "on" : (read.gpu ?? 0) >= c.busy_above || (read.queue ?? 0) > 0;
    const state = !models && !mem ? "offline" : mem?.pct >= c.full_above ? "full" : busy ? "busy" : models && !models.length ? "asleep" : "idle";
    return { ids: s, id: s.id, name: s.name, read, models, mem, state, disk: aiModels(st(s.disk)) };
  }

  _model(r, now) {
    const c = this._config;
    const base = { none: false, name: c.title || this._t("title"), icon: "mdi:brain", now };
    if (!r.length) return { ...base, none: true, state: "none", hint: this._t("none"), scene: aiScene("none") };
    const servers = r.map((s) => this._server(s));
    if (servers.every((s) => s.state === "offline")) return { ...base, state: "offline", hint: this._t("offline_hint"), scene: aiScene("offline") };
    const cur = servers.find((s) => s.id === this._pick) || servers.find((s) => s.state !== "offline");
    const busy = servers.filter((s) => s.state === "busy").length;
    // Several servers: the busiest gives the state.
    const state = ["full", "busy", "idle", "asleep"].find((k) => servers.some((s) => s.state === k));
    return { ...base, servers, cur, busy, state, scene: aiScene(state) };
  }

  _status(m) {
    if (m.servers?.length > 1 && m.state === "busy") return this._t("busy_of", { a: this._fmt(m.busy), b: this._fmt(m.servers.length) });
    return this._t(`st_${m.state}`);
  }

  _sub(m) {
    if (m.hint) return "";
    // A server that does not list its models says nothing about them.
    if (!m.servers.some((s) => s.models)) return "";
    const n = m.servers.reduce((t, s) => t + (s.models?.length ?? 0), 0);
    return n ? this._t("loaded", { n: this._fmt(n) }) : this._t("empty");
  }

  _gib(v) {
    return `${this._fmt(v, v < 100 && Math.abs(v - Math.round(v)) > 0.05 ? 1 : 0)} GiB`;
  }

  _body(m) {
    const { cur, servers } = m;
    this._current = cur.id;
    const several = servers.length > 1;
    if (cur.state === "offline") return `${this._rings(m)}<div class="hint">${rcEsc(this._t("offline_hint"))}</div>`;
    const mem = cur.mem;
    const of = mem?.used == null ? "" : mem.total ? this._t("of", { a: this._gib(mem.used), b: this._gib(mem.total) }) : this._gib(mem.used);
    const head = several
      ? this._rings(m) + this._title(cur.name || this._t("memory"), of)
      : mem?.pct == null
        ? this._title(this._t("memory"), of)
        : `<div class="vm"><div><span class="mut">${rcEsc(this._t("memory"))}</span><b>${rcEsc(this._fmt(mem.pct))} <small>%</small></b></div><span class="mut">${rcEsc(of)}</span></div>`;
    const list = cur.models || [];
    const free = !several && mem?.free != null ? this._t("free", { a: this._gib(mem.free) }) : "";
    const loaded = list.length ? `${several ? "" : this._title(this._t("in_memory"), free)}<div class="stack${several ? " first" : ""}">${list.map((x) => this._modelTile(x, cur, m.now)).join("")}</div>` : cur.models ? `<div class="hint">${rcEsc(this._t("empty"))}</div>` : "";

    const v = cur.read;
    const unit = (k) => this._st(cur.ids[k])?.attributes?.unit_of_measurement || "";
    const figs = [
      ["gpu", "violet"],
      ["temperature", this._heat(v.temperature, unit("temperature"))],
      ["power", ""],
    ]
      .filter(([k]) => v[k] != null)
      .map(([k, tone]) => this._fig(this._t(k), this._fmt(v[k]), unit(k), tone, "", cur.ids[k]));
    const tiles = [];
    if (v.speed != null) tiles.push(this._tile("mdi:speedometer", `${this._fmt(v.speed)} ${unit("speed") || "tok/s"}`, this._t("speed"), "violet", cur.ids.speed));
    if (v.queue != null) tiles.push(this._tile("mdi:tray-full", this._fmt(v.queue), this._t("queue"), v.queue > 0 ? "blue" : "grey", cur.ids.queue));
    return `${head}${this._share(cur)}${loaded}${this._figs(figs)}${tiles.length ? `<div class="gap">${this._grid(tiles)}</div>` : ""}${this._disk(cur)}`;
  }

  _heat(v, unit) {
    const c = /F/.test(unit) ? ((v - 32) * 5) / 9 : v;
    return c >= 83 ? "red" : c >= 70 ? "amber" : "green";
  }

  // The memory as one bar: a piece per model, then what the rest of the machine takes.
  _share({ mem, models }) {
    if (!mem || (mem.pct == null && !mem.total)) return "";
    const total = mem.total || (mem.used != null && mem.pct ? (mem.used / mem.pct) * 100 : null);
    const parts = total ? (models || []).filter((x) => x.size).map((x) => ({ tone: x.tone, name: x.name, pct: (x.size / total) * 100 })) : [];
    const sum = parts.reduce((t, x) => t + x.pct, 0);
    const rest = (mem.pct ?? 0) - sum;
    if (rest > 1) parts.push({ tone: "grey", name: this._t("other"), pct: rest });
    // The sizes are estimates: they never overflow the bar.
    const k = sum > 100 ? 100 / sum : 1;
    return `<div class="vb" role="img" aria-label="${rcEsc(`${this._t("memory")}: ${this._fmt(mem.pct ?? sum)} %`)}">${parts.map((x) => `<span class="t-${x.tone}" title="${rcEsc(x.name)}" style="width:${(x.pct * k).toFixed(1)}%"></span>`).join("")}</div>`;
  }

  // A model in memory: what it is, its size, the time left, and the button that frees it.
  _modelTile(x, server, now) {
    const left = x.until == null ? "" : x.until === Number.POSITIVE_INFINITY ? this._t("stays") : x.until > now ? this._t("left", { t: this._dur(x.until - now) }) : "";
    const eject = server.ids.unload ? `<button class="btn eject" data-do="unload" data-arg="${rcEsc(x.id)}" data-k="unload-${rcEsc(x.id)}" aria-label="${rcEsc(this._t("unload", { n: x.name }))}" title="${rcEsc(this._t("unload", { n: x.name }))}"><ha-icon icon="mdi:eject"></ha-icon></button>` : "";
    return this._tile(x.icon, x.name, x.note || this._t(`k_${x.kind}`), x.tone, server.ids.models, `${x.size == null && !left ? "" : this._val(x.size == null ? "" : this._gib(x.size), left)}${eject}`);
  }

  // The models on disk, but for those already in memory; a button loads the ones that fit.
  _disk({ disk, models, mem, ids }) {
    if (!disk?.length) return "";
    const size = disk.reduce((t, x) => t + (x.size ?? 0), 0);
    const word = [this._t("models", { n: this._fmt(disk.length) }), size ? this._gib(size) : ""].filter(Boolean).join(" · ");
    return this._fold("disk", this._t("on_disk"), word, () => {
      const list = disk.filter((x) => !models?.some((y) => y.id === x.id));
      if (!list.length) return `<div class="hint">${rcEsc(this._t("all_in"))}</div>`;
      return list
        .map((x) => {
          const big = x.size != null && mem?.total != null && x.size > mem.total;
          const fits = !big && x.size != null && mem?.free != null && x.size <= mem.free;
          const state = [x.size == null ? x.note || this._t(`k_${x.kind}`) : this._gib(x.size), fits ? this._t("fits") : ""].filter(Boolean).join(" · ");
          const end = big ? `<span class="tag">${rcEsc(this._t("too_big"))}</span>` : ids.load ? this._btn("load", this._t("load"), "", x.id) : "";
          return this._tile(x.icon, x.name, state, "grey", ids.disk, end);
        })
        .join("");
    });
  }

  // Several servers: a ring each, a tap shows one.
  _rings({ servers, cur }) {
    if (servers.length < 2) return "";
    const len = 2 * Math.PI * 24;
    return `<div class="rings">${servers
      .map((s, i) => {
        const pct = s.mem?.pct;
        const tone = AI_TONE[s.state];
        const text = pct == null ? "–" : `${this._fmt(pct)} %`;
        return `<button class="ring t-${tone}${s === cur ? " on" : ""}" data-do="server" data-arg="${rcEsc(s.id)}" data-k="server-${rcEsc(s.id)}" aria-pressed="${s === cur}"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="24" class="r0"/><circle cx="30" cy="30" r="24" class="r1" stroke-dasharray="${((len * (pct ?? 0)) / 100).toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 30 30)"/><text x="30" y="34.500" text-anchor="middle">${rcEsc(text)}</text></svg><span class="cn">${rcEsc(s.name || this._t("server", { n: this._fmt(i + 1) }))}</span><span class="cs">${rcEsc(this._t(`st_${s.state}`))}</span></button>`;
      })
      .join("")}</div>`;
  }

  // One server: its memory, speed and queue, else its card's readings. Several: their memory.
  _figures(m) {
    if (m.hint) return [];
    const { cur, servers } = m;
    if (servers.length > 1) return servers.slice(0, 3).map((s, i) => this._fig(s.name || this._t("server", { n: this._fmt(i + 1) }), s.mem?.pct == null ? "–" : this._fmt(s.mem.pct), s.mem?.pct == null ? "" : "%", AI_TONE[s.state], this._t(`st_${s.state}`)));
    const v = cur.read;
    const unit = (k) => this._st(cur.ids[k])?.attributes?.unit_of_measurement || "";
    const list = [];
    if (cur.mem?.pct != null) list.push(this._fig(this._t("memory_short"), this._fmt(cur.mem.pct), "%", AI_TONE[cur.state] === "grey" ? "" : AI_TONE[cur.state], "", cur.ids.memory || cur.ids.models));
    for (const k of ["speed", "queue", "gpu", "temperature", "power"]) if (v[k] != null) list.push(this._fig(this._t(k), this._fmt(v[k]), unit(k), "", "", cur.ids[k]));
    if (cur.models && list.length < 3) list.splice(1, 0, this._fig(this._t("models_short"), this._fmt(cur.models.length), "", "", "", cur.ids.models));
    return list.slice(0, 3);
  }

  // `load` and `unload`: a script, or an action (`rest_command.ollama_unload`); both get the model's name.
  _act(action, arg) {
    if (action === "server") {
      this._pick = arg;
      return;
    }
    const s = this._roles().find((x) => x.id === this._current);
    const call = String(s?.[action] || "");
    const i = call.indexOf(".");
    if (i < 1) return;
    if (this._st(call) && call.startsWith("script.")) rcCall(this._hass, "script", "turn_on", { entity_id: call, variables: { model: arg } });
    else rcCall(this._hass, call.slice(0, i), call.slice(i + 1), { model: arg });
  }

  static styles = `${RcSceneCard.base}
    ha-card.lvl-busy { --c: var(--violet); } ha-card.lvl-idle { --c: var(--blue); } ha-card.lvl-full { --c: var(--red); }
    .vm { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; margin: 12px 2px 0; } .vm b { display: block; font-size: 32px; line-height: 1.1; letter-spacing: -.02em; color: var(--primary-text-color); } .vm small { font-size: 16px; font-weight: 500; }
    .vb { display: flex; gap: 2px; height: 22px; margin-top: 8px; border-radius: 6px; overflow: hidden; background: color-mix(in srgb, var(--primary-text-color) 12%, transparent); } .vb span { background: var(--t); min-width: 3px; } .vb .t-grey { opacity: .5; }
    .vb + .sh, .rings + .sh { margin-top: 12px; }
    .stack.first { margin-top: 10px; } .gap { margin-top: 8px; }
    .eject { padding: 0; width: 34px; height: 34px; justify-content: center; flex: none; }
    .tag { flex: none; padding: 3px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; border: 1px solid color-mix(in srgb, var(--primary-text-color) 30%, transparent); color: var(--secondary-text-color); }
    .rings { display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 8px; margin-top: 12px; }
    .ring { all: unset; box-sizing: border-box; cursor: pointer; min-width: 0; display: flex; flex-direction: column; align-items: center; padding: 10px 6px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); box-shadow: inset 0 0 0 1.5px transparent; } .ring.on { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--violet) 70%, transparent); } .ring:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
    .ring svg { width: 60px; height: 60px; margin-bottom: 4px; } .ring circle { fill: none; stroke-width: 6; } .r0 { stroke: color-mix(in srgb, var(--primary-text-color) 12%, transparent); } .r1 { stroke: var(--t); } .ring text { font-size: 13px; font-weight: 700; fill: var(--primary-text-color); } .ring .cn, .ring .cs { max-width: 100%; }
  `;
}

// ── Editor ───────────────────────────────────────────────────────────────────
const aiSensor = (name, device_class) => ({ name, selector: { entity: { domain: "sensor", ...(device_class ? { device_class } : {}) } } });
const aiPct = (name) => ({ name, selector: { number: { min: 1, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } } });
const aiSchema = (booleans) => (lang) => [
  { name: "device", selector: { device: { multiple: true } } },
  aiSensor("models"),
  aiSensor("disk"),
  aiSensor("memory"),
  { name: "memory_total", selector: { number: { min: 0, max: 4096, step: 0.5, mode: "box", unit_of_measurement: "GiB" } } },
  aiSensor("gpu"),
  aiSensor("temperature", "temperature"),
  aiSensor("power", "power"),
  aiSensor("speed"),
  aiSensor("queue"),
  { name: "load", selector: { entity: { domain: "script" } } },
  { name: "unload", selector: { entity: { domain: "script" } } },
  aiPct("busy_above"),
  aiPct("full_above"),
  { name: "title", selector: { text: {} } },
  { name: "navigation_path", selector: { navigation: {} } },
  ...rcBooleans(...booleans),
  { name: "illustration_theme", selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((value) => ({ value, label: rcT(CD_I18N, lang, `ed_illustration_theme_${value}`) })) } } },
  ...rcAdvanced(CD_I18N, lang, "language"),
];
const AI_HELPERS = ["device", "models", "disk", "memory", "memory_total", "load", "unload", "busy_above", "full_above", "zoom", "language"];
const AI_BOOLEANS = ["show_title", "show_subtitle", "illustration", "animations"];

rcRegister(AiCard, rcEditor({ card: AiCard, helpers: AI_HELPERS, schema: aiSchema(AI_BOOLEANS) }), "Local AI Card", "The server that runs your AI models: the video memory by model, the graphics card and the models on disk");

class AiMiniCard extends rcMini(AiCard, "ai-mini-card", "") {}

rcRegister(AiMiniCard, rcEditor({ card: AiMiniCard, helpers: AI_HELPERS, schema: aiSchema([...AI_BOOLEANS, "zoom"]) }), "Local AI Mini Card", "Your AI server at a glance: memory, speed and queue, with a zoom to the full card");
