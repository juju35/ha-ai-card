// ── Local AI server ──────────────────────────────────────────────────────────
// The servers and their readings: the models in memory with their size and the time they have left, the video memory, the
// models on disk. Pure functions, shared by the full and the mini card, and read by the tests.
import { rcGone, rcLabel, rcNum, rcPool } from "./scene-card.js";

const AI_GIB = 1024 ** 3;

// The entities a server is made of, in the config; the numbers `memory_total` and the actions `load` and `unload` go with
// them.
const AI_ROLES = ["models", "memory", "gpu", "temperature", "power", "speed", "queue", "busy", "disk"];
const AI_KEYS = [...AI_ROLES, "memory_total", "load", "unload"];

// LocalAI Monitor's sensors, by their translation key or their name.
const AI_KNOWN = { models: /\brunning models\b/, memory: /\bresources\b/, disk: /\binstalled models\b/ };

// The servers: those of `servers`, else the one the config's own entities describe, else each LocalAI Monitor device.
export const aiServers = (hass, config) => {
  const own = (list) => list.map((s, i) => ({ ...Object.fromEntries(AI_KEYS.filter((k) => s[k] != null && s[k] !== "").map((k) => [k, s[k]])), id: `s${i}`, name: s.name || "" })).filter((s) => s.models || s.memory);
  if (Array.isArray(config.servers) && config.servers.length) return own(config.servers.filter((s) => s && typeof s === "object"));
  if (config.models || config.memory) return own([{ ...config, name: "" }]);
  const found = new Map();
  for (const id of rcPool(hass, config, ["sensor"], (x) => hass.entities?.[x]?.platform === "localai_monitor")) {
    const label = rcLabel(hass, id);
    const role = Object.keys(AI_KNOWN).find((k) => AI_KNOWN[k].test(label));
    if (!role) continue;
    const dev = hass.entities?.[id]?.device_id || "";
    if (!found.has(dev)) found.set(dev, { id: dev, name: hass.devices?.[dev]?.name_by_user || hass.devices?.[dev]?.name || "" });
    found.get(dev)[role] ||= id;
  }
  // A graphics card's or an energy plug's readings go with the only server.
  const extra = found.size === 1 ? Object.fromEntries(AI_KEYS.filter((k) => config[k]).map((k) => [k, config[k]])) : {};
  return [...found.values()].filter((s) => s.models || s.memory).map((s) => ({ ...s, ...extra }));
};

export const aiUsed = (servers) => servers.flatMap((s) => AI_ROLES.concat("memory_total").map((k) => s[k])).filter((id) => typeof id === "string" && id.includes("."));

// What a model is for, from its name: its icon and colour.
const AI_KINDS = [
  ["embed", /embed|bge|minilm|e5-|rerank/, "mdi:vector-polyline", "cyan"],
  ["vision", /vision|llava|moondream|-vl|vl[:-]|minicpm-v|pixtral/, "mdi:image-search", "blue"],
  ["code", /cod(e|er|estral)|starcoder/, "mdi:code-tags", "green"],
  ["voice", /whisper|piper|tts|bark|parakeet|kokoro/, "mdi:microphone", "amber"],
  ["image", /stable-?diffusion|sdxl|flux|dreamshaper/, "mdi:image", "amber"],
];
const aiKind = (name) => {
  const k = AI_KINDS.find(([, re]) => re.test(name.toLowerCase()));
  return k ? { kind: k[0], icon: k[2], tone: k[3] } : { kind: "chat", icon: "mdi:brain", tone: "violet" };
};

// The models of a sensor: Ollama's /api/ps and /api/tags (`models`), LocalAI Monitor's `running_models` and
// `models`: [{ id, name, note, size (GiB), until (ms; Infinity when it stays), kind, icon, tone }], the largest
// first. Null when the sensor has no list.
export const aiModels = (st) => {
  if (rcGone(st)) return null;
  const a = st.attributes || {};
  const list = [a.running_models, a.models].find(Array.isArray);
  if (!list) return null;
  return list
    .map((x) => (typeof x === "string" ? { name: x } : x))
    .filter((x) => x && (x.name || x.model || x.id))
    .map((x) => {
      const id = String(x.model || x.name || x.id);
      const bytes = Number(x.size_vram || x.vram_estimate_bytes || x.size) || 0;
      const until = x.expires_at ? new Date(x.expires_at).getTime() : Number.NaN;
      return {
        id,
        name: id.split("/").at(-1).replace(/:latest$/, "").replace(/\.gguf$/i, ""),
        note: [x.details?.parameter_size, x.details?.quantization_level].filter(Boolean).join(" · "),
        size: bytes ? bytes / AI_GIB : null,
        // Kept for good: Ollama says so with a date centuries away.
        until: Number.isFinite(until) ? (until - Date.now() > 3650 * 864e5 ? Number.POSITIVE_INFINITY : until) : null,
        ...aiKind(id),
      };
    })
    .sort((p, q) => (q.size ?? 0) - (p.size ?? 0));
};

// An amount of memory in GiB.
const AI_UNITS = { B: AI_GIB, KiB: 1024 ** 2, MiB: 1024, GiB: 1, TiB: 1 / 1024, kB: AI_GIB / 1e3, MB: AI_GIB / 1e6, GB: AI_GIB / 1e9, TB: AI_GIB / 1e12 };
const aiGib = (st) => {
  const v = rcNum(st);
  const u = AI_UNITS[st?.attributes?.unit_of_measurement];
  return v == null || !u ? null : v / u;
};

// A server's video memory, in GiB: { pct, used, total, free } — from its sensor (% or an amount) and its size, else from
// the models loaded. Null when nothing is known.
export const aiMemory = (st, size, models) => {
  const a = st?.attributes || {};
  const total = (typeof size === "number" || (typeof size === "string" && size.trim() !== "") ? Number(size) : aiGib(size)) || Number(a.total_memory) / AI_GIB || null;
  const sum = (models || []).reduce((t, m) => t + (m.size ?? 0), 0);
  const v = rcNum(st);
  const pct = v != null && a.unit_of_measurement === "%" ? v : null;
  const used = aiGib(st) ?? (Number(a.used_memory) / AI_GIB || (pct != null && total ? (pct * total) / 100 : pct == null && models ? sum : null));
  const share = pct ?? (used != null && total ? (used / total) * 100 : null);
  if (share == null && used == null) return null;
  return { pct: share == null ? null : Math.min(100, share), used, total, free: used != null && total ? Math.max(0, total - used) : null };
};
// ── Drawings ─────────────────────────────────────────────────────────────────
// The scene of the header, by day and by night: `glow`, the colour of the machine's lights.
// The shelf, the screen (`screen`: what it shows), the computer and the mug.
export const aiDesk = ({ night, uid, glow, screen }) =>
  `<defs><linearGradient id="${uid}1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night ? "#1a1f33" : "#e9e6fb"}"/>
    <stop offset="1" stop-color="${night ? "#272a45" : "#f7f5ff"}"/></linearGradient><linearGradient id="${uid}1s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2540"/>
    <stop offset="1" stop-color="#141a2c"/></linearGradient><radialGradient id="${uid}1g"><stop offset="0" stop-color="${glow}" stop-opacity=".45"/>
    <stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>
    <g transform="translate(58 0)"><rect x="186" y="26" width="56" height="3" fill="${night ? "#3a3f5c" : "#cfc8ee"}"/><rect x="190" y="12" width="5" height="14" fill="#e2703a"/>
    <rect x="196" y="9" width="4" height="17" fill="#1f7f95"/><rect x="201" y="13" width="6" height="13" fill="#d9a62e"/><path d="M208 26L212 12L216 13L212 26Z" fill="#6d5bd0"/>
    <path d="M225 26L223.5 19H234.5L233 26Z" fill="#c9774a"/><path d="M229 19Q222 14 221 8Q228 10 229 17Q230 8 237 6Q236 14 229 19" fill="#5aa35a"/></g>
    <ellipse cx="333" cy="48" rx="62" ry="46" fill="url(#${uid}1g)"/><rect x="216" y="33" width="74" height="42" rx="3" fill="#1b202a"/>
    <rect x="218.5" y="35.5" width="69" height="36" rx="1" fill="url(#${uid}1s)"/><path d="M249 75H257L259 82H247Z" fill="#3a424f"/>
    <rect x="238" y="82" width="30" height="2" rx="1" fill="#3a424f"/>${screen}<defs><linearGradient id="${uid}2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#39414e"/>
    <stop offset="1" stop-color="#1d222b"/></linearGradient><linearGradient id="${uid}2g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262d42"/>
    <stop offset="1" stop-color="#12161f"/></linearGradient></defs>
    <g transform="translate(302 84) scale(0.98)"><rect x="0" y="-72" width="66" height="69" rx="3" fill="url(#${uid}2)" stroke="${night ? "#565f6e" : "#1a1f27"}" stroke-width="1"/>
    <rect x="6" y="-3" width="9" height="3" fill="#0d1015"/><rect x="51" y="-3" width="9" height="3" fill="#0d1015"/><rect x="4" y="-68" width="50" height="61" rx="1.5" fill="url(#${uid}2g)"/>
    <rect x="4" y="-68" width="50" height="1.8" fill="${glow}"/><rect x="8" y="-63" width="34" height="27" rx="1" fill="#1b2a2a"/><circle cx="21" cy="-52" r="7.5" fill="#2f3846"/>
    <circle cx="21" cy="-52" r="5.8" fill="#12161d" stroke="${glow}" stroke-width="1"/>
    <path d="M21 -57V-47M16 -52H26M17.5 -55.5L24.5 -48.5M24.5 -55.5L17.5 -48.5" stroke="#55606f" stroke-width="1"/><rect x="32" y="-61" width="1.8" height="19" fill="${glow}" opacity="1"/>
    <rect x="35" y="-61" width="1.8" height="19" fill="${glow}" opacity="0.75"/><rect x="38" y="-61" width="1.8" height="19" fill="${glow}" opacity="1"/>
    <rect x="41" y="-61" width="1.8" height="19" fill="${glow}" opacity="0.75"/><rect x="7" y="-36" width="44" height="14" rx="2" fill="#4a5362"/>
    <rect x="7" y="-36" width="44" height="2.5" fill="${glow}"/><circle cx="18" cy="-28" r="5" fill="#161b23"/><circle cx="34" cy="-28" r="5" fill="#161b23"/>
    <path d="M18 -32.5V-23.5M13.5 -28H22.5M14.8 -31.2L21.2 -24.8M21.2 -31.2L14.8 -24.8" stroke="#7b8696" stroke-width="1"/><circle cx="18" cy="-28" r="1.5" fill="${glow}"/>
    <path d="M34 -32.5V-23.5M29.5 -28H38.5M30.8 -31.2L37.2 -24.8M37.2 -31.2L30.8 -24.8" stroke="#7b8696" stroke-width="1"/><circle cx="34" cy="-28" r="1.5" fill="${glow}"/>
    <rect x="42" y="-31" width="7" height="6" fill="#2a313c"/><rect x="7" y="-18" width="44" height="10" rx="1" fill="#0f1319"/>
    <path d="M12 -13H24M28 -13H34" stroke="#3b4553" stroke-width="1.5"/><rect x="57" y="-68" width="6" height="61" rx="1" fill="#2a313c"/><circle cx="60" cy="-64" r="1.5" fill="#7ee2a8"/>
    <path d="M58 -56H62" stroke="#0f1319" stroke-width="1"/><path d="M58 -53H62" stroke="#0f1319" stroke-width="1"/><path d="M58 -50H62" stroke="#0f1319" stroke-width="1"/>
    <path d="M58 -47H62" stroke="#0f1319" stroke-width="1"/><path d="M58 -44H62" stroke="#0f1319" stroke-width="1"/><path d="M58 -41H62" stroke="#0f1319" stroke-width="1"/>
    <path d="M58 -38H62" stroke="#0f1319" stroke-width="1"/><path d="M58 -35H62" stroke="#0f1319" stroke-width="1"/><path d="M58 -32H62" stroke="#0f1319" stroke-width="1"/>
    <path d="M58 -29H62" stroke="#0f1319" stroke-width="1"/><path d="M58 -26H62" stroke="#0f1319" stroke-width="1"/><path d="M58 -23H62" stroke="#0f1319" stroke-width="1"/>
    <path d="M58 -20H62" stroke="#0f1319" stroke-width="1"/><path d="M58 -17H62" stroke="#0f1319" stroke-width="1"/><path d="M58 -14H62" stroke="#0f1319" stroke-width="1"/>
    <path d="M58 -11H62" stroke="#0f1319" stroke-width="1"/></g><rect x="196" y="74" width="10" height="10" rx="1.5" fill="#d97757"/>
    <path d="M206 76q5 0 4 3.5t-4 3" stroke="#d97757" stroke-width="1.6" fill="none"/><path d="M199 71q-2 -3 0 -5M203 71q-2 -3 0 -5" stroke="#b7b2c9" stroke-width="1" fill="none"/>`;
// The screen: a question, and its answer being written.
export const aiChat = (glow) =>
  `<rect x="254" y="39" width="29" height="8" rx="3" fill="#33507c"/><path d="M257 43H279" stroke="#a9c4ee" stroke-width="1.5"/>
    <rect x="223" y="50" width="42" height="17" rx="3" fill="${glow}" opacity=".9"/><path d="M227 54.5H260M227 58.5H255M227 62.5H243" stroke="#fff" stroke-width="1.5"/>
    <rect x="245" y="61" width="2" height="3.5" fill="#fff"/>`;
// The screen, asleep.
export const aiAsleep = () =>
  `<path d="M240 52q4 4 8 0M256 52q4 4 8 0M248 60h8" stroke="#7f8fb0" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <text x="266" y="50" font-size="8" font-weight="700" fill="#7f8fb0" font-family="Inter,sans-serif">z</text><text x="272" y="45" font-size="6" font-weight="700" fill="#7f8fb0" font-family="Inter,sans-serif">z</text>`;
