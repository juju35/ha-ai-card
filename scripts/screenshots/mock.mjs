// The mock servers of the screenshots and animations: the answers of Ollama's API in REST sensors, a graphics card's
// readings. The clock is fixed, so that a capture only changes when the card does.
export const MIN = 60 * 1000;
export const NOW = new Date(2026, 11, 22, 20, 30).getTime();
const GIB = 1024 ** 3;
const st = (entity_id, state, attributes = {}) => ({ entity_id, state: String(state), attributes, last_changed: new Date(NOW).toISOString() });

export const pageScript = () => `(() => {
  const N = ${NOW};
  const R = Date;
  window.Date = class extends R {
    constructor(...a) { super(...(a.length ? a : [N])); }
    static now() { return N; }
  };
})();`;

const model = (name, size, params, left) => ({ name, model: name, size: size * GIB, details: { parameter_size: params, quantization_level: "Q4_K_M" }, ...(left == null ? {} : { size_vram: size * GIB, expires_at: left === "stays" ? "2318-04-05T00:00:00Z" : new Date(NOW + left * MIN).toISOString() }) });
const LOADED = [model("general:14b", 9.8, "14B", "stays"), model("vision:4b", 3.9, "4B", 3), model("embeddings:latest", 0.7, "0.6B", 4)];
const DISK = [model("general:14b", 9.1, "14B"), model("vision:4b", 3.3, "4B"), model("embeddings:latest", 0.6, "0.6B"), model("coder:32b", 27.6, "32B"), model("small-chat:3b", 2, "3B")];

const server = (id, name, { loaded, mem, total, gpu, temp, power, speed, queue }) => {
  const states = {};
  const roles = {};
  const add = (role, state, attributes) => {
    const e = `sensor.${id}_${role}`;
    states[e] = st(e, state, { friendly_name: `${name} ${role}`, ...attributes });
    roles[role] = e;
  };
  add("models", loaded.length, { models: loaded });
  add("disk", DISK.length, { models: DISK });
  add("memory", mem, { unit_of_measurement: "%" });
  add("gpu", gpu, { unit_of_measurement: "%" });
  add("temperature", temp, { unit_of_measurement: "°C", device_class: "temperature" });
  add("power", power, { unit_of_measurement: "W", device_class: "power" });
  if (speed != null) add("speed", speed, { unit_of_measurement: "tok/s" });
  if (queue != null) add("queue", queue, {});
  return { states, config: { name, ...roles, memory_total: total, load: "script.load_model", unload: "script.unload_model" } };
};

// `scene`: busy, full, idle (nothing in memory), servers (three of them).
export const setup = (s) => {
  const main = {
    busy: { loaded: LOADED, mem: 62, total: 24, gpu: 87, temp: 71, power: 214, speed: 44, queue: 2 },
    full: { loaded: [model("coder:32b", 19.4, "32B", 4), ...LOADED.slice(1, 2)], mem: 98, total: 24, gpu: 99, temp: 84, power: 246, speed: 6, queue: 5 },
    idle: { loaded: [], mem: 4, total: 24, gpu: 0, temp: 38, power: 9 },
  };
  const list =
    s.scene === "servers"
      ? [server("workstation", "Workstation", main.busy), server("nas", "NAS", { loaded: [model("coder:7b", 4.7, "7B", 2)], mem: 64, total: 8, gpu: 3, temp: 52, power: 31 }), server("mini_pc", "Mini PC", { loaded: [], mem: 4, total: 16, gpu: 0, temp: 36, power: 7 })]
      : [server("server", "", main[s.scene] || main.busy)];
  const states = Object.assign({}, ...list.map((x) => x.states), Object.fromEntries(["load_model", "unload_model"].map((k) => [`script.${k}`, st(`script.${k}`, "off")])));
  const config = list.length > 1 ? { servers: list.map((x) => x.config) } : list[0].config;
  return {
    hass: {
      language: "en",
      locale: { language: "en", time_format: "24" },
      config: { unit_system: { temperature: "°C" } },
      areas: {},
      devices: {},
      entities: Object.fromEntries(Object.keys(states).map((id) => [id, { entity_id: id, platform: "rest" }])),
      states,
    },
    config: { ...config, name: undefined, ...s.config },
    open: s.open,
  };
};
