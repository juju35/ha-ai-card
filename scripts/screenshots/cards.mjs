// Renders the ai cards with mock data, and saves the README screenshots.
// Usage: npm install && npm run build && node scripts/screenshots/cards.mjs
// Renders ai-busy, ai-servers, ai-disk, ai-full, ai-idle, ai-narrow, ai-mini-busy, ai-mini-full, ai-mini-servers and
// ai-mini-zoom, each with its -dark twin (the GIFs: animations.mjs).
import { pair, shoot } from "./harness.mjs";
import { pageScript, setup } from "./mock.mjs";

// Stills: animations: false stills the header, so a capture only changes when the card does.
const still = (file, s) => pair(file, { ...s, config: { animations: false, ...s.config } });
await shoot({
  prefix: "ai",
  tag: "ai-card",
  shots: [
    ...still("busy", { scene: "busy" }),
    ...still("servers", { scene: "servers" }),
    ...still("disk", { scene: "busy", open: '[data-fold="disk"]' }),
    ...still("full", { scene: "full" }),
    ...still("idle", { scene: "idle" }),
    ...still("narrow", { scene: "busy", width: 300 }),
  ],
  setup,
  ws: pageScript(),
});
await shoot({
  prefix: "ai-mini",
  tag: "ai-mini-card",
  shots: [
    ...still("busy", { scene: "busy" }),
    ...still("full", { scene: "full" }),
    ...still("servers", { scene: "servers" }),
    ...still("zoom", { scene: "busy", open: '.zoom', zoom: true }),
  ],
  setup,
  ws: pageScript(),
});
