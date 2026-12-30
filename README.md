<div align="center">

<img src="./docs/media/hero_banner.png" width="100%" alt="PATEEEZ — Living 1,680-Star WebGL2 AI Desktop Companion for Windows" />

<br />

[**🇬🇧 English**](./README.md) · [**🇻🇳 Tiếng Việt**](./README.vi.md) · [**⬇️ Download `PATEEEZ-Setup-1.0.0.exe`**](https://github.com/despateee/pateeez/releases/latest) · [**🧩 Custom Skills**](#-teach-it-new-skills-in-30-seconds)

[![Platform](https://img.shields.io/badge/Windows-10%20%2F%2011%20(x64)-0078D6?style=flat-square&logo=windows)](https://github.com/despateee/pateeez/releases/latest)
[![Release](https://img.shields.io/badge/Release-v1.0.0-38bdf8?style=flat-square)](https://github.com/despateee/pateeez/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=flat-square)](./LICENSE)
[![Renderer](https://img.shields.io/badge/Engine-WebGL2%20Astra%202.0%20(1%2C680%20Stars)-c084fc?style=flat-square)](#-webgl2-astra-20--1680-stars-not-a-flat-icon)
[![Multi-Brain](https://img.shields.io/badge/Brains-Gemini%20Web%20%240%20%7C%20Ollama%20%7C%20Cloud%20SSE-fbbf24?style=flat-square)](#-pick-your-own-brain-0-free-to-local-offline)

</div>

---

## 👋 The Honest Backstory

I built **PATEEEZ** because I got genuinely tired of alt-tabbing out of AutoCAD, VS Code, or a PDF ten times an hour just to ask an AI a two-second question — and I didn't want another bloated browser window hogging half my monitor.

I wanted something that actually **feels alive** on Windows: a weightless little constellation of stars that minds its own business at the edge of my screen while I work, peeks over at my mouse when I glide past, translates any highlighted line in `0.3 seconds`, disappears completely the moment I queue into a League of Legends match, and comes back after the game to either hype my Pentakill or roast my 0/7 Yasuo.

No SaaS subscription. No cloud middleman reading your cookies. Just install one `.exe`, sign in with your own Google account (or hook up local Ollama / your own API key), and it's yours.

---

## ✨ WebGL2 "Astra 2.0" — 1,680 Stars, Not a Flat Icon

<p align="center">
  <img src="./docs/media/showcase_orb_skins.png" width="100%" alt="PATEEEZ WebGL2 Astra 2.0 Skins & Surface Adaptation" />
</p>

Instead of shipping a heavy 3D library, PATEEEZ runs a custom zero-dependency **WebGL2 GLSL shader (`orb_gl.js`)** rendering **1,680+ GPU nano-stars** with HDR bloom, depth-of-field bokeh, curl-noise stardust trails, and a volumetric plasma core:

- **Auto Light / Dark Surface Adaptation**: Samples the brightness right behind the orb. Over dark AutoCAD/IDE themes it glows like deep-space starlight; glide over white Chrome, Word, or Excel pages and it shifts smoothly into crisp **Sapphire Crystal** — zero muddy grey halos.
- **5 Light Material Skins & 4 Idle Forms**: Switch between **Astra Silver**, **Obsidian Prism** *(iridescent titanium)*, **JARVIS Arc**, **Nebula**, and **Hextech Rift**, across 4 geometric forms (*Star Swarm*, *JARVIS Core*, *Quantum Black Hole*, *Fireflies*).
- **Auto Edge-Dock Crescent**: Stay focused on your drawing or code for 45 seconds and PATEEEZ gently tucks itself into a slim glowing crescent at the right edge of your screen so it never blocks your viewport. Move your cursor near it and it blooms right back out.
- **Respects Your GPU**: Drops to Eco 24 FPS when idle, and pauses `requestAnimationFrame` completely (**`0.0%` CPU / GPU**) whenever it hides during fullscreen games.

---

## 👀 A Living Desktop Creature — 44 Scenario-Linked Expressions

<p align="center">
  <img src="./docs/media/showcase_living_faces.png" width="100%" alt="PATEEEZ 44 Living Expressions & 360-Degree Cursor Tracking" />
</p>

Every single one of the **44 expressions** is wired to a real living state machine (`life_engine.js`) with internal **energy**, **affinity**, and **temper** — no random spam:

- **True 360° Cursor Tracking (`👀 Peek`)**: Minimalist Astra/EVE vertical light-eyes (`||` + `—`) smoothly rotate in 3D to follow your mouse anywhere on screen. Move slowly and it watches curiously; **whip your mouse back and forth too fast** and it still tries to keep up while squinting inward (`\ /`), warming amber → crimson red, popping a pulsing **`💢`** vein, and grumbling until you slow back down.
- **Touch Physics**: Gently pet the orb and it melts (`🥺 → 💖 → 🐱`). Shake it too hard and it gets dizzy (`😵 → 😅 → 🙈`); shake it twice in a row and it gets grumpy (`😠`) and dodges to another corner.
- **4-Stage AFK Sleep Cycle**: Gradually glances around → yawns (`😪`) → dozes off (`💤`) → deep midnight moon (`🌙`). Rush your mouse near it while sleeping and it wakes up startled (`😮 → 🥺`).
- **Gaming Stealth & Post-Match Coach**: Vanishes 100% during matches (League of Legends, VALORANT, CS2, Dota 2, PUBG, etc.) — zero overlay intrusion, Riot Vanguard-safe — then returns on the post-game screen to celebrate Wins (`🌪️ Yasuo Q`, `💎 Mastery 7`, `🔥 PENTAKILL`, `🏆`) or roast/comfort Losses (`❓ Ping ? → 😢 → 💖`) with non-repeating commentary.

---

## 🪟 Real Frosted VisionOS Liquid Glass — Readable Even at 38%

<p align="center">
  <img src="./docs/media/showcase_frosted_hud.png" width="100%" alt="PATEEEZ Real Frosted Liquid Glass HUD & Alt+Q Instant Translate" />
</p>

Standard transparent Electron windows on Windows look messy at low opacity because raw sharp lines from apps behind them stab right through the text. PATEEEZ uses a persistent native Win32 bridge (`win_ctl.ps1`) to capture and optically frost the exact desktop slice behind the HUD and whisper bubbles in ~6 ms — giving you **true frosted refraction** with clean rounded pills, pointer-tracked specular rim highlights, and an opacity slider (`15%–95%`) that stays crisp on both dark CAD drawings and pure white documents.

---

## ⚡ Daily Superpowers Built Into Your Muscle Memory

| Feature | Shortcut / Trigger | What Actually Happens |
| :--- | :---: | :--- |
| **Spotlight Command Bar** | `Alt + Space` *(or `Win + Y`)* | Summons a slim frosted pill bar at bottom-center. Chat in quick floating whisper bubbles or expand the full multi-session Chat Hub. |
| **0.3s Instant Translate** | `Alt + Q` | Highlight text in *any* app and tap `Alt + Q`. Instant translation bubble pops beside your cursor in ~0.3s with **1-Click Paste Back**, **TTS (`🔊`)**, and **`✨ AI Polish`**. |
| **Precision Loupe Snip** | `Alt + S` | Freezes screen with crosshair guides, glowing L-brackets, pixel readout (`W × H px`), and a **2.5× circular Zoom Loupe** for exact CAD / UI / table crops. |
| **Drop-to-Orb Vortex** | Drag & drop onto Orb | Drop images, PDFs, or text straight into the orb — stars pull into a swirling black hole and stage 1-tap actions. |
| **Holographic Media Sphere** | Ask AI to generate an image | The orb blooms outward into a feathered, 3D-tilting image sphere framed by orbiting starlight (with Save / Open / Fit controls). |
| **Natural Reminders** | Settings → *Reminders* or chat | Type a short note (*"take meds"*, *"submit CAD"*) daily/interval/once — PATEEEZ turns it into a natural, in-character remark instead of a robotic alarm. |
| **Super-Smart Live Vision** | Settings → *Brain* or `/smart` | Opt-in ambient mode on a **dedicated silent tab & separate model picker** — periodically glances at your screen (skipping unchanged frames) and reacts like a real friend sitting beside you. |
| **Hands-Free Voice** | `Alt + V` | Live inline timer pill + audio-reactive orb waveform. |
| **2-Hour Rest Tug** | Configurable (`30–180m`) | Gently reminds you to stretch & rest your eyes — complete with a playful starlight hand nudge when you've been grinding too long. |
| **Bilingual EN / VN** | Header `EN \| VN` button | Full native English & Vietnamese UI, personalities, pronouns, and TTS. |

---

## 🧠 Pick Your Own Brain ($0 Free to Local Offline)

```mermaid
flowchart LR
    U["Your Windows Desktop"] --> ORB["WebGL2 Astra 2.0 Orb<br/>1,680 Stars · 44 Living Expressions"]
    U --> HUD["Frosted Liquid Glass HUD<br/>Alt+Space · Alt+Q · Alt+S · Alt+V · /Slash"]
    HUD --> R["Multi-Brain Router"]
    R --> W["1. Google Gemini Web ($0 Default)<br/>100% Local Profile · Auto-Detects Your Tier Models"]
    R --> O["2. Local Ollama / LM Studio<br/>100% Offline & Private"]
    R --> C["3. Cloud SSE Streaming (<0.4s)<br/>Gemini API · OpenAI · DeepSeek · OpenRouter"]
```

- **Google Gemini Web (`$0`, Default):** Log in once in your own isolated local Chrome/Edge/Brave profile. Cookies stay **100% on your PC** — zero third-party proxy servers. Automatically detects the exact models unlocked on your Google account, and streams generated images directly into the orb.
- **Local Ollama / LM Studio (`$0` Offline):** Point to `http://127.0.0.1:11434` and run `Qwen`, `Llama`, `Gemma`, or `DeepSeek` completely offline.
- **Cloud API (`SSE`):** Plug in your own Gemini, OpenAI, DeepSeek, OpenRouter, or custom OpenAI-compatible key for sub-second streaming.

---

## 🚀 Quick Install

### Option 1 — 1-Click Windows Installer *(Easiest)*
1. Grab **`PATEEEZ-Setup-1.0.0.exe`** from [**GitHub Releases**](https://github.com/despateee/pateeez/releases/latest).
2. Run setup → pick your bot's name, personality (*Playful, JARVIS, Chill, Tsundere, Blunt, Hyper*), and sign in to Google (or skip to Ollama/API).
3. Press **`Alt + Space`** anywhere — you're live.

### Option 2 — Build & Hack From Source
**Requirements:** Windows 10/11 (x64) and [Node.js 20+](https://nodejs.org/).

```powershell
git clone https://github.com/despateee/pateeez.git
cd pateeez
npm install

# Run live from source
npm start

# Package standalone NSIS installer -> dist/PATEEEZ-Setup-1.0.0.exe
npm run dist:win
```

---

## 🧩 Teach It New Skills in 30 Seconds

Open **Settings → General → Memory & Skills** and click **`🧩 Skills`** (opens `%APPDATA%\pateeez\Skills\`). Drop any Markdown file in there:

```markdown
# CAD Layer Auditor
> Checks AutoCAD layer naming and print weight conventions.

Act as a Senior BIM/CAD Lead. Review the pasted layer list or screenshot and flag non-ISO naming, wrong lineweights, or non-ByLayer overrides concisely.
```

Type **`/`** inside the PATEEEZ bar — `/skill:cad_layer_auditor` is instantly ready to run!

---

## 🤝 Contributing & License

Pull requests are genuinely welcome — whether it's a new star expression in `orb.js`, a cooler shader skin in `orb_gl.js`, community `.md` skills, or new translations in `i18n.js`. See [CONTRIBUTING.md](./CONTRIBUTING.md).

If PATEEEZ made your desktop feel a little more alive, dropping a **⭐ Star** helps more indie builders find it!

Released under the [MIT License](./LICENSE) © 2026 [despateee](https://github.com/despateee).
