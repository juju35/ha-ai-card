# ha-ai-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-ai-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-ai-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-ai-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-ai-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-ai-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-ai-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-ai-card)](https://github.com/juju35/ha-ai-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-ai-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/images/icon.svg" alt="Local AI Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-ai-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://localai.io"><img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/images/localai_monitor.png" alt="LocalAI" height="48"></a>&nbsp;&nbsp;
  <a href="https://ollama.com"><img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/images/ollama.png" alt="Ollama" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.home-assistant.io/integrations/glances/"><img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/images/glances.png" alt="Glances" height="48"></a>
</p>

The server that runs your **AI models at home**: what fills the video memory, the models loaded and the time they have left, the graphics card, and what waits on the disk.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-ai-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Local AI](#screenshots) | `custom:ai-card` | The video memory with a piece per model, each model with its size, its time left and a button to unload it, the graphics card, the speed and the queue, and the models on disk. |
| [Local AI mini](#local-ai-mini) | `custom:ai-mini-card` | The memory, the speed and the queue; the memory of up to three servers. |

| Answering | Several servers |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-busy.png" alt="Answering" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-servers.png" alt="Several servers" width="400"> |

## Features

- **Video memory**: how full it is, and one bar with a piece per model, so you see which one takes the room
- **Models in memory**: their size, what they are for, and the time left before the server unloads them
- **On disk**, foldable: the models that are not loaded, with the ones that **fit** in the free memory and the ones that are **too big** for the card
- **Load and unload** with a tap, through your own scripts or REST commands
- **Graphics card**: its use, temperature and power; the **speed** in tokens per second and the requests **waiting**, when a sensor gives them
- **Several servers**: a ring each with its memory and its state; a tap shows one
- **Memory full**: the card and its header turn red — answers get slow when a model spills over
- **Illustrated header**: the desk, the screen and the computer; its lights follow the server, the screen sleeps when nothing is loaded; night with a dark theme
- **Mini card**: the memory, the speed and the queue, or the memory of each server; its zoom button opens the full card in place
- **Tap** a tile or a figure to open its entity's details
- Visual editor for both cards, light and dark themes, 22 languages, no external dependency

## Supported integrations

LocalAI Monitor is found by itself; the others take a few lines of YAML:

| | Integration | What the cards show |
|:---:|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/images/localai_monitor.png" alt="LocalAI Monitor" width="16"> | [LocalAI Monitor](https://github.com/loryanstrant/HA-LocalAI-Monitor) | The models running and installed, the memory |
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/images/ollama.png" alt="Ollama" width="16"> | [Ollama](https://ollama.com) (through [REST](https://www.home-assistant.io/integrations/rest/) sensors, see [Ollama](#ollama)) | The models in memory with their size and time left, the models on disk |
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/images/glances.png" alt="Glances" width="16"> | [Glances](https://www.home-assistant.io/integrations/glances/) (built in) | The graphics card: its memory, use and temperature |
| | [Any sensor](https://www.home-assistant.io/integrations/template/) (by hand) | The power, the speed, the queue |

## Prerequisites

- Home Assistant 2024.8 or later
- A server that tells what it runs: LocalAI, or Ollama through a REST sensor
- The size of the video memory (`memory_total`), for the shares and what fits

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-ai-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-ai-card` — Type: **Dashboard**
3. Open **Local AI Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you: `/local/community/ha-ai-card/ha-ai-card.js`.

### Manual

1. Download `ha-ai-card.js` and the `ha-ai-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-ai-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/ha-ai-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

One server is set in the visual editor; `servers` and `busy` are YAML only:

```yaml
# LocalAI Monitor: everything found by itself
type: custom:ai-card

# Ollama, with the graphics card read by Glances
type: custom:ai-card
models: sensor.ollama_models
disk: sensor.ollama_disk
memory: sensor.server_gpu_memory_usage
memory_total: 24
gpu: sensor.server_gpu_processor_usage
temperature: sensor.server_gpu_temperature
power: sensor.server_plug_power
load: rest_command.ollama_load
unload: rest_command.ollama_unload

# Several servers
type: custom:ai-card
servers:
  - name: Workstation
    models: sensor.workstation_models
    memory_total: 24
  - name: NAS
    models: sensor.nas_models
    memory_total: 8

# The mini card
type: custom:ai-mini-card
models: sensor.ollama_models
memory_total: 24
```

| Option | Type | Default | Description |
|---|---|---|---|
| `device` | string or list |  | The LocalAI Monitor servers to show; by default all of them |
| `models` | string | found | The models in memory: a sensor whose `models` or `running_models` attribute lists them |
| `disk` | string | found | The models on disk: the same, in `models` |
| `memory` | string | found | The video memory in use: % or an amount; without it, the sizes of the models add up |
| `memory_total` | number or string | found | The size of the video memory (GiB), or its sensor |
| `gpu` | string |  | The use of the graphics card (%) |
| `temperature`, `power` | string |  | Its temperature and its power |
| `speed` | string |  | The speed, in tokens per second |
| `queue` | string |  | The requests waiting |
| `busy` | string |  | A binary sensor that is on while the server answers; by default, the use of the card or the queue tell — **YAML only** |
| `load`, `unload` | string |  | A script, or an action such as `rest_command.ollama_load`: it gets the model's name in `model`. Without it, no button |
| `busy_above` | number | `15` | *Answering* from this use of the graphics card (%) |
| `full_above` | number | `95` | *Memory full* from this level (%) |
| `servers` | list |  | Several servers: each takes a `name` and the options above from `models` to `unload` — **YAML only** |
| `title` | string | `Local AI` | Card title |
| `show_title` | boolean | `true` | Show the title |
| `show_subtitle` | boolean | `true` | The line under the title |
| `navigation_path` | string | | A tap on the header opens this dashboard path |
| `illustration` | boolean | `true` | The illustrated header (`false`: the classic header) |
| `illustration_theme` | string | `auto` | `auto` (follows the Home Assistant theme: night with a dark theme, day with a light theme), `day` or `night` |
| `animations` | boolean | `true` | The header's animations. `false` stops everything that moves in this card, its transitions too |
| `zoom` | boolean | `true` | Mini card: the zoom button |
| `language` | string | Home Assistant's | Advanced: one of the [languages](#translations) |

Both cards take every option; the mini card uses the ones of its sections once zoomed in. Only `zoom` is its own.

### Ollama

Its API tells what is in memory (`/api/ps`) and on disk (`/api/tags`). In `configuration.yaml`, with your server's address:

```yaml
rest:
  - resource: http://192.168.1.10:11434/api/ps
    scan_interval: 30
    sensor:
      - name: Ollama models
        unique_id: ollama_models
        value_template: "{{ value_json.models | count }}"
        json_attributes: [models]
  - resource: http://192.168.1.10:11434/api/tags
    scan_interval: 3600
    sensor:
      - name: Ollama disk
        unique_id: ollama_disk
        value_template: "{{ value_json.models | count }}"
        json_attributes: [models]

rest_command:
  ollama_load:
    url: http://192.168.1.10:11434/api/generate
    method: post
    content_type: application/json
    payload: '{"model": "{{ model }}"}'
    timeout: 120
  ollama_unload:
    url: http://192.168.1.10:11434/api/generate
    method: post
    content_type: application/json
    payload: '{"model": "{{ model }}", "keep_alive": 0}'

# The lists are long: the recorder does not need them
recorder:
  exclude:
    entities:
      - sensor.ollama_models
      - sensor.ollama_disk
```

### A notification

The card only shows while it is open. For a message on the phone when the graphics card overheats, an automation next to it, with your own entities:

```yaml
automation:
  - alias: AI server too hot
    triggers:
      - trigger: numeric_state
        entity_id: sensor.server_gpu_temperature
        above: 85
        for: "00:05:00"
    actions:
      - action: notify.notify
        data:
          message: "The AI server's graphics card is at {{ states('sensor.server_gpu_temperature') }} °C"
```

## Screenshots

| On disk | Memory full | At rest |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-disk.png" alt="On disk" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-full.png" alt="Memory full" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-idle.png" alt="At rest" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-disk-dark.png" alt="On disk, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-full-dark.png" alt="Memory full, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-idle-dark.png" alt="At rest, dark" width="400"> |

| Narrow |
|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-narrow.png" alt="Narrow" width="300"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-narrow-dark.png" alt="Narrow, dark" width="300"> |

| Answering, dark | Several servers, dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-busy-dark.png" alt="Answering, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-servers-dark.png" alt="Several servers, dark" width="400"> |

### Animations

**Answering**: the computer's light pulses. At rest nothing moves. All still with `animations: false`, or when the system asks for reduced motion.

| Answering |
|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-answering.gif" alt="Answering" width="320"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-answering-dark.gif" alt="Answering, dark" width="320"> |

### Local AI mini

| Answering | Memory full | Several servers |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-mini-busy.png" alt="Answering" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-mini-full.png" alt="Memory full" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-mini-servers.png" alt="Several servers" width="320"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-mini-busy-dark.png" alt="Answering, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-mini-full-dark.png" alt="Memory full, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-mini-servers-dark.png" alt="Several servers, dark" width="320"> |

| Zoomed in |
|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-mini-zoom.png" alt="Zoomed in" width="320"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-ai-card/main/screenshots/ai-mini-zoom-dark.png" alt="Zoomed in, dark" width="320"> |

## How it works

- **A model's size** is the video memory it takes when the server says so (`size_vram` of Ollama, `vram_estimate_bytes` of LocalAI Monitor, an estimate), else its size on disk
- **Other uses**: what the memory sensor counts beyond the models — the desktop, the context, another program
- **Too big**: the file alone is larger than the video memory. **Fits**: it is smaller than what is free; the context takes some more, so a close fit may spill over
- **The time left** comes from Ollama's `expires_at`; a model kept for good says *stays loaded*
- **What a model is for** (chat, images, code, voice, search) is read in its name
- **Answering**: the graphics card is used beyond `busy_above`, or requests wait; another program that uses the card looks the same, unless you give `busy`
- **The buttons** only call what you set in `load` and `unload`; the list follows at the sensor's next reading

## Development

```bash
npm install
npm run build        # stamps the version of package.json into dist/ha-ai-card.js
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests
npm run screenshots  # renders the cards with mock data into screenshots/ (and the GIFs, needs ffmpeg)
```

The source is split into ES modules under `src/shared/` (entry `src/shared/index.js`) and the card in `src/ai-card.js`; `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built files to the release, which is where the Marketplace installs them from. The screenshots are rendered by the **Screenshots** workflow on each pull request and committed to its branch by the screenshots bot.

### Releasing

1. Bump `version` in `package.json` and run `npm install` so that `package-lock.json` follows
2. Add a `## <version> - <date>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-ai-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog sections as notes, and attaches `ha-ai-card.js` and its translation files

## Translations

The card's texts follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-ai-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
