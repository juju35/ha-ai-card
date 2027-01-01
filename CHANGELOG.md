# Changelog

## 1.0.3 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.0.2 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.
- The card follows a light / dark switch at once, instead of waiting for its next change.
- When a value changes, the card is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 1.0.1 - 2026-12-26

### Fixes
- The dashboard no longer jumps back up when the card is drawn again.

## 1.0.0 - 2026-12-22

### Features
- **Local AI Card** (`custom:ai-card`): the server that runs your AI models at home, illustrated: the **video memory** with a piece per model, the **models loaded** with their size and time left.
- **On disk**, foldable: what fits and what is too big, with **load and unload** buttons through your own scripts or REST commands.
- The graphics card's use, temperature and power, the speed and the queue.
- **Several servers**: a ring each, a tap shows one.
- **Illustrated header**: the desk and the computer, whose lights follow the server; night with a dark theme.
- **Auto-discovery** of LocalAI Monitor; Ollama through REST sensors, with the example in the README.
- **Local AI Mini Card** (`custom:ai-mini-card`): the memory, the speed and the queue, or the memory of each server, with a zoom to the full card.
- Visual editor for both cards, light and dark themes, 22 languages.
