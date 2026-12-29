<div align="center">

<img src="./assets/icon.png" width="96" height="96" alt="PATEEEZ Star Orb" />

# ✨ PATEEEZ

**A Living 240-Star Constellation AI Desktop Companion for Windows 10/11**

*Borderless Star Swarm · 0.3s Zero-Click Highlight Translator · Screen Snipping (`Alt+S`) · Hands-Free Voice (`Alt+V`) · Multi-Brain ($0 Gemini Web / Local Ollama / Cloud SSE) · Auto-Learning Markdown Memory*

[**🇬🇧 English**](./README.md) · [**🇻🇳 Tiếng Việt**](./README.vi.md) · [**⬇️ Download Latest `.exe`**](https://github.com/despateee/pateeez/releases/latest)

[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011-0078D6?style=flat-square&logo=windows)](https://github.com/despateee/pateeez/releases)
[![Version](https://img.shields.io/badge/Release-v2.2.0-38bdf8?style=flat-square)](https://github.com/despateee/pateeez/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=flat-square)](./LICENSE)
[![Multi-Brain](https://img.shields.io/badge/AI-Gemini%20Web%20%240%20%7C%20Ollama%20%7C%20OpenAI%20%7C%20DeepSeek-a855f7?style=flat-square)](#multi-brain-architecture)

</div>

---

## 🌟 Why PATEEEZ?

Most AI desktop apps sit trapped inside a heavy rectangular browser tab. **PATEEEZ** lives directly on your Windows desktop as a **weightless, borderless 240-star living constellation** with VisionOS smoked liquid-glass HUDs:

- **✨ Translucent Star-Woven Constellation UI & Click-Away Dismiss**: Every command bar, panel, and compact reminder bubble is woven from translucent starry mist & 4-point diamond stars matching the Orb, stays unobtrusively docked at the screen edge, and dismisses the instant you click anywhere else.
- **🎮 Gaming Stealth Mode & Non-Repeating Post-Match Coach (`/match`)**: Completely hides itself while you play PC games (LoL, VALORANT, CS2, Dota 2, PUBG, Apex, etc.) so it never intrudes on gameplay, then celebrates & uniquely reviews your Victory/Defeat scoreboard after matches via local Windows OCR & Riot Live Client stats — with 12 rotating commentary angles and history tracking so lines never repeat!
- **⚡ `Alt + Q` — `0.3s` Zero-Click Hybrid Translator**: Highlight text in *any* app (PDF, Chrome, Word, IDE, Discord) and press `Alt + Q`. Within **`~0.3 seconds`**, PATEEEZ flies beside your cursor with an instant translation bubble (`Foreign → Your Language`, or `Native → English/Vietnamese`), complete with **1-Click Paste Back to App**, **TTS Speak (`🔊`)**, and **`✨ AI Polish`** for deep rewriting.
- **✂️ `Alt + S` — Instant Region Snipping & Vision**: Crop any corner of a UI, error log, math table, or CAD drawing to OCR, debug, or extract numbers on the spot.
- **🕳️ Black-Hole File Drop (`Drop-to-Orb`)**: Drag & drop images, PDFs, or code files straight into the floating star orb — its stars swirl into a gravitational vortex and stage smart 1-tap actions.
- **🎙️ `Alt + V` — Hands-Free Voice & Audio-Reactive Waveform**: Speak naturally; the star constellation pulses to your live voice amplitude and streams answers back.
- **🧠 Zero-Effort Folder-Backed Memory (`Memory/`) & Community Skills (`Skills/`)**: Passively remembers active project files and personal preferences into human-editable Markdown (`%APPDATA%\pateeez\Memory\`), and loads custom `.md` community skills via `/skill:<name>`!
- **🌐 Native Bilingual UI (`English 🇬🇧 ↔ Tiếng Việt 🇻🇳`)**: Auto-detects your Windows locale on first launch with a 1-click live `EN | VN` toggle in the header.

---

## 🧠 Multi-Brain Architecture

```mermaid
flowchart LR
    U["Windows Desktop User<br/>(EN / VN)"] --> ORB["240-Star Living Orb<br/>4 Avatar Forms · 28 Star Expressions"]
    U --> IN["Global Senses<br/>Alt+Space HUD · Alt+Q 0.3s Translate · Alt+S Snip · Alt+V Voice · /Slash"]
    IN --> ROUTER["Multi-Brain Router"]
    ROUTER --> W["1. Google Gemini Web ($0 Default)<br/>Login-Once Local CDP · AI Image Bloom"]
    ROUTER --> L["2. Local AI (100% Offline)<br/>Ollama & LM Studio"]
    ROUTER --> C["3. Cloud SSE Streaming (<0.4s)<br/>Gemini API · OpenAI · DeepSeek · OpenRouter"]
```

| Brain Mode | Cost | Highlights |
| :--- | :---: | :--- |
| **1. Google Gemini Web *(Default)*** | **$0 Free** | Sign in once with your Google account (100% local Chrome/Edge/Cốc Cốc/Brave profile). Auto-discovers models in your Google tier + blooms AI-generated images directly inside the star sphere! |
| **2. Local AI (`Ollama` / `LM Studio`)** | **$0 Offline** | Connects to `http://127.0.0.1:11434` (or custom port). 100% private & offline (`Qwen`, `Llama`, `Gemma`, `DeepSeek`). |
| **3. Cloud API (`SSE Streaming`)** | **BYO Key** | Ultra-low-latency `<0.4s` token streaming with **Gemini API**, **OpenAI**, **DeepSeek**, **OpenRouter**, or any OpenAI-compatible endpoint. |

---

## ⌨️ Default Global Shortcuts *(100% Customizable in Settings)*

| Shortcut | Action |
| :--- | :--- |
| **`Alt + Space`** *(or `Win + Y`)* | Summon PATEEEZ to cursor & open the Smoked-Glass Spotlight Bar |
| **`Alt + Q`** | **Zero-Click `0.3s` Instant Translate** on any highlighted text + `Paste to App` / `✨ AI Polish` |
| **`Alt + S`** | Freeze screen & crop any region to ask, OCR, or debug |
| **`Alt + V`** | Hands-free Voice Microphone (auto-submits on pause or `Enter`) |
| **`/` *(inside Spotlight Bar)*** | Open `/Slash` Command Palette (`/snip`, `/pomo 25`, `/translate`, `/mem`, `/skills`, `/zen`, `/skill:...`) |

---

## 🚀 Installation

### Option A — 1-Click Windows Installer (Recommended for Everyone)
1. Download **`PATEEEZ-Setup-2.1.0.exe`** from [**GitHub Releases**](https://github.com/despateee/pateeez/releases/latest).
2. Run the installer — PATEEEZ will appear in the bottom-right corner of your screen as a living star constellation and create a Desktop shortcut + optional Windows Startup entry.

### Option B — Run & Build from Source (For Developers)
**Prerequisites:** Windows 10/11 (x64) and [Node.js 20+](https://nodejs.org/).

```powershell
git clone https://github.com/despateee/pateeez.git
cd pateeez
npm install

# Run in development mode
npm start

# Package standalone NSIS Windows installer (dist/PATEEEZ-Setup-2.1.0.exe)
npm run dist:win
```

---

## 🧩 Extending with Custom `Skills/` & `Memory/`

Open Settings → **Brain, Memory & GitHub** → click **`🧩 Skills`** (opens `%APPDATA%\pateeez\Skills\`).
Drop any `.md` file into that folder:

```markdown
# Rust Security Auditor
> Reviews Rust snippets for unsafe blocks, panics, and lifetime bugs.

Act as a Senior Rust Security Engineer. Point out potential panics, unwrap() risks, and ownership improvements with minimal idiomatic fixes.
```

Type **`/`** in the PATEEEZ bar — `/skill:rust_security_auditor` appears immediately!

---

## 🤝 Contributing & License

Contributions — new star constellation shapes (`orb.js`), community `.md` skills, or new translations (`i18n.js`) — are super welcome! Check out [CONTRIBUTING.md](./CONTRIBUTING.md).

Released under the [MIT License](./LICENSE) © 2026 [despateee](https://github.com/despateee).
