# Contributing to PATEEEZ ✨

Thank you for helping make **PATEEEZ** an even better open-source desktop AI companion!

## Quick Development Setup

1. Install **Node.js 20+** on Windows 10/11.
2. Clone and run:
   ```powershell
   git clone https://github.com/despateee/pateeez.git
   cd pateeez
   npm install
   npm start
   ```

## Easy Ways to Contribute

### 1. Add New Star Constellation Formations (`orb.js` & `i18n.js`)
- Star formations map 240 particles into 3D coordinates `(x, y, z)` inside `buildFormationTargets(shape)` in `orb.js`.
- Add your new formation key to `SHAPES_I18N` in `i18n.js` (both `en` and `vi`) so users can preview it in Settings.

### 2. Share Community Skills (`Skills/*.md`)
- A Skill is a clean Markdown file with `# Skill Name`, `> Short 1-line description`, and clear system instructions below.
- Users can drop `.md` skill files directly into `%APPDATA%\pateeez\Skills\` and invoke them via `/skill:<filename>`.

### 3. Add Translations or New Brain Providers
- UI strings and persona prompts live in `i18n.js` and `proactive_engine.js`.
- Multi-Brain streaming adapters live in `main.js`.

## Privacy & Clean Code Rules
- **Zero Personal Data**: Never commit cookies, API keys, `gemini-profile/`, `config.json`, or hardcoded machine paths.
- **Syntax Check Before PR**:
  ```powershell
  node --check main.js
  node --check hud.js
  node --check actions_engine.js
  node --check proactive_engine.js
  node --check i18n.js
  node --check gemini_browser.mjs
  ```
