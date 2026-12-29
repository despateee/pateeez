/* PATEEEZ V2.2 — Gaming Stealth Detector & Non-Repeating Post-Match Victory/Defeat Coach
 * Zero-intrusion in-game shield + Riot LoL Local Live Client API + Local Windows OCR + 12-Angle Anti-Repetition Engine.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const { getIdentity, buildPersonaSystemPrompt } = require('./proactive_engine');
const { normalizeLang } = require('./i18n');

// Known PC game executables -> display name (lowercase process name without .exe)
const KNOWN_GAMES = {
  'league of legends': 'League of Legends',
  'valorant-win64-shipping': 'VALORANT',
  'valorant': 'VALORANT',
  'cs2': 'Counter-Strike 2',
  'csgo': 'CS:GO',
  'dota2': 'Dota 2',
  'tslgame': 'PUBG',
  'r5apex': 'Apex Legends',
  'narakabladepoint': 'Naraka: Bladepoint',
  'genshinimpact': 'Genshin Impact',
  'yuanshen': 'Genshin Impact',
  'starrail': 'Honkai: Star Rail',
  'zenlesszonezero': 'Zenless Zone Zero',
  'marvel-win64-shipping': 'Marvel Rivals',
  'deltaforceclient-win64-shipping': 'Delta Force',
  'overwatch': 'Overwatch 2',
  'fortniteclient-win64-shipping': 'Fortnite',
  'fc24': 'EA FC 24',
  'fc25': 'EA FC 25',
  'fifa23': 'FIFA 23',
  'fczf': 'FC Online',
  'fifa4zf': 'FC Online',
  'fconline': 'FC Online',
  'gta5': 'GTA V',
  'gtav': 'GTA V',
  'rdr2': 'Red Dead Redemption 2',
  'witcher3': 'The Witcher 3',
  'eldenring': 'Elden Ring',
  'b1-win64-shipping': 'Black Myth: Wukong',
  'cyberpunk2077': 'Cyberpunk 2077',
  'bg3': "Baldur's Gate 3",
  'bg3_dx11': "Baldur's Gate 3",
  'helldivers2': 'Helldivers 2',
  'rainbowsix': 'Rainbow Six Siege',
  'rainbowsix_vulkan': 'Rainbow Six Siege',
  'rustclient': 'Rust',
  'project8': 'Deadlock',
  'palworld-win64-shipping': 'Palworld',
  'rocketleague': 'Rocket League',
  'robloxplayerbeta': 'Roblox',
  'minecraft.windows': 'Minecraft',
  'osu!': 'osu!',
  'crossfire': 'CrossFire',
  'audition': 'Audition',
  'cod': 'Call of Duty',
  'wow': 'World of Warcraft',
  'diablo iv': 'Diablo IV',
  'hearthstone': 'Hearthstone',
  'pathofexile': 'Path of Exile',
  'pathofexile_x64': 'Path of Exile',
  'warframe.x64': 'Warframe',
  'destiny2': 'Destiny 2',
  'left4dead2': 'Left 4 Dead 2',
  'hades': 'Hades',
  'hades2': 'Hades II',
  'hollow_knight': 'Hollow Knight',
  'stardew valley': 'Stardew Valley',
  'terraria': 'Terraria',
  'among us': 'Among Us',
  'fallguys_client_game': 'Fall Guys',
  'pubglite-win64-shipping': 'PUBG',
  'arenabreakoutinfinite': 'Arena Breakout',
  'lethal company': 'Lethal Company',
  'phasmophobia': 'Phasmophobia',
  'deadbydaylight-win64-shipping': 'Dead by Daylight',
  'brawlhalla': 'Brawlhalla',
};

const LAUNCHER_NAMES = {
  steam: 'Steam',
  epicgameslauncher: 'Epic Games',
  riotclientux: 'Riot Client',
  'battle.net': 'Battle.net',
  ubisoftconnect: 'Ubisoft Connect',
  eadesktop: 'EA App',
  garena: 'Garena',
};

const LOL_CLIENT_PROCS = new Set(['leagueclientux', 'leagueclient', 'leagueclientuxrender']);

// Process names watched by the <2ms Win32 PROC_MATCH background scanner
const WATCHED_GAME_PROCS = [
  ...Object.keys(KNOWN_GAMES),
  ...Array.from(LOL_CLIENT_PROCS),
  ...Object.keys(LAUNCHER_NAMES),
];

// Window classes strongly indicating a running PC game engine (Vanguard-safe!)
const GAME_WINDOW_CLASSES = new Set([
  'riotwindowclass',
  'unrealwindow',
  'unitywndclass',
  'valve001',
  'sdl_app',
  'glfw30',
  'cryengine',
  'd3dproxywindow',
  'frostbite',
  'redengine',
]);

const BROWSER_PROCS = new Set([
  'chrome', 'msedge', 'brave', 'firefox', 'opera', 'vivaldi', 'browser', 'waterfox', 'arc',
]);

const TITLE_GAME_PATTERNS = [
  { re: /^league of legends\s*\(tm\)\s*client/i, name: 'League of Legends', proc: 'league of legends', isLol: true },
  { re: /^valorant\b/i, name: 'VALORANT', proc: 'valorant' },
  { re: /^counter-strike\s*2\b/i, name: 'Counter-Strike 2', proc: 'cs2' },
  { re: /^dota\s*2\b/i, name: 'Dota 2', proc: 'dota2' },
  { re: /^genshin impact\b/i, name: 'Genshin Impact', proc: 'genshinimpact' },
  { re: /^honkai:\s*star rail\b/i, name: 'Honkai: Star Rail', proc: 'starrail' },
  { re: /^wuthering waves\b/i, name: 'Wuthering Waves', proc: 'client-win64-shipping' },
  { re: /^pubg\b/i, name: 'PUBG', proc: 'tslgame' },
  { re: /^apex legends\b/i, name: 'Apex Legends', proc: 'r5apex' },
  { re: /^fc online\b|^ea sports fc\b/i, name: 'FC Online', proc: 'fconline' },
  { re: /^elden ring\b/i, name: 'Elden Ring', proc: 'eldenring' },
  { re: /^black myth:\s*wukong\b/i, name: 'Black Myth: Wukong', proc: 'b1-win64-shipping' },
  { re: /^minecraft\b/i, name: 'Minecraft', proc: 'minecraft' },
  { re: /^roblox\b/i, name: 'Roblox', proc: 'robloxplayerbeta' },
  { re: /^naraka:\s*bladepoint\b/i, name: 'Naraka: Bladepoint', proc: 'narakabladepoint' },
  { re: /^overwatch\b/i, name: 'Overwatch 2', proc: 'overwatch' },
  { re: /^marvel rivals\b/i, name: 'Marvel Rivals', proc: 'marvel-win64-shipping' },
  { re: /^fortnite\b/i, name: 'Fortnite', proc: 'fortniteclient-win64-shipping' },
];

const LOL_LOBBY_SHAPES = [
  'lol', 'yasuo_q', 'lol_mastery', 'yasuo_w', 'zed_r', 'lux_r',
  'yasuo_r', 'leesin_r', 'ahri_e', 'teemo_r', 'jinx_r', 'darius_r',
  'thresh_q', 'ezreal_r', 'lol_ping', 'lol_penta', 'lol_baron',
];

// Map any LoL champion name to its iconic animated Star Constellation skill!
function mapLolChampionToShape(championName = '', seed = 0) {
  const c = String(championName || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!c) return LOL_LOBBY_SHAPES[Math.abs(seed) % LOL_LOBBY_SHAPES.length];
  if (c.includes('yasuo') || c.includes('yone')) {
    const yas = ['yasuo_q', 'yasuo_w', 'yasuo_r', 'lol_mastery'];
    return yas[Math.abs(seed) % yas.length];
  }
  if (c.includes('leesin') || c.includes('aurelion') || c.includes('shyvana') || c.includes('smolder')) return 'leesin_r';
  if (c.includes('zed') || c.includes('akali') || c.includes('talon') || c.includes('kennen') || c.includes('shen')) return 'zed_r';
  if (c.includes('lux') || c.includes('velkoz') || c.includes('xerath') || c.includes('viktor') || c.includes('seraphine')) return 'lux_r';
  if (c.includes('ahri') || c.includes('evelynn') || c.includes('rakan') || c.includes('syndra')) return 'ahri_e';
  if (c.includes('teemo') || c.includes('shaco') || c.includes('twitch') || c.includes('singed') || c.includes('cassiopeia')) return 'teemo_r';
  if (c.includes('jinx') || c.includes('tristana') || c.includes('ziggs') || c.includes('corki') || c.includes('rumble')) return 'jinx_r';
  if (c.includes('darius') || c.includes('draven') || c.includes('olaf') || c.includes('sion') || c.includes('garen') || c.includes('aatrox') || c.includes('mordekaiser')) return 'darius_r';
  if (c.includes('thresh') || c.includes('pyke') || c.includes('blitzcrank') || c.includes('nautilus') || c.includes('viego') || c.includes('hecarim')) return 'thresh_q';
  if (c.includes('ezreal') || c.includes('ashe') || c.includes('varus') || c.includes('caitlyn') || c.includes('vayne') || c.includes('kaisa') || c.includes('jhin')) return 'ezreal_r';
  if (c.includes('chogath') || c.includes('khazix') || c.includes('kassadin') || c.includes('belveth') || c.includes('malzahar')) return 'lol_baron';
  return seed % 2 === 0 ? 'lol' : 'lol_mastery';
}

// Productivity / browser / media apps that should NOT be classified as games even in fullscreen
const NON_GAME_PROCS = new Set([
  'chrome', 'msedge', 'brave', 'firefox', 'opera', 'vivaldi', 'browser', 'waterfox', 'arc',
  'vlc', 'mpc-hc64', 'mpc-hc', 'potplayermini64', 'potplayer', 'mpv', 'wmplayer', 'video.ui',
  'acad', 'sketchup', 'rhino', 'revit', 'blender', '3dsmax', 'cinema 4d', 'lumion', 'enscape', 'd5_render',
  'code', 'antigravity', 'cursor', 'devenv', 'idea64', 'pycharm64', 'webstorm64', 'windowsterminal', 'powershell', 'cmd',
  'explorer', 'winword', 'excel', 'powerpnt', 'onenote', 'acrobat', 'foxitpdfreader', 'sumatrapdf',
  'photoshop', 'illustrator', 'afterfx', 'premiere', 'figma', 'canva',
  'zalo', 'discord', 'slack', 'teams', 'zoom', 'telegram', 'messenger',
  'obs64', 'mstsc', 'anydesk', 'teamviewer', 'photos', 'applicationframehost', 'searchhost', 'shellexperiencehost',
  'leagueclientux', 'leagueclient', 'riotclientux', 'steam', 'steamwebhelper', 'epicgameslauncher', 'battle.net',
  'pateeez', 'electron',
]);

function classifyGameForeground(fg) {
  if (!fg || fg.isSelf) {
    return { isGame: false, isPostGameLobby: false, isLolClient: false, isGameLauncher: false, gameName: '', proc: '' };
  }
  const proc = String(fg.proc || '').trim().toLowerCase();
  const cls = String(fg.cls || '').trim().toLowerCase();
  const title = String(fg.title || '').trim();
  const lowTitle = title.toLowerCase();

  // 1. Riot League of Legends IN-GAME window (works even if Vanguard strips ProcessName!)
  if (
    proc === 'league of legends' ||
    cls === 'riotwindowclass' ||
    /^league of legends\s*\(tm\)\s*client/i.test(title)
  ) {
    return { isGame: true, isPostGameLobby: false, isLolClient: false, isLolGame: true, isGameLauncher: false, gameName: 'League of Legends', proc: 'league of legends' };
  }

  // 2. Riot League Client (Lobby / Champ Select / Post-Game Scoreboard)
  if (
    LOL_CLIENT_PROCS.has(proc) ||
    cls === 'rclient' ||
    (!BROWSER_PROCS.has(proc) && lowTitle === 'league of legends')
  ) {
    return { isGame: false, isPostGameLobby: true, isLolClient: true, isLolGame: false, isGameLauncher: false, gameName: 'League of Legends', proc: proc || 'leagueclientux' };
  }

  // 3. Popular PC Game Launchers -> universal Gaming Controller expression!
  if (LAUNCHER_NAMES[proc]) {
    return { isGame: false, isPostGameLobby: false, isLolClient: false, isLolGame: false, isGameLauncher: true, gameName: LAUNCHER_NAMES[proc], proc };
  }

  // 4. Exact known game process match
  if (KNOWN_GAMES[proc]) {
    return { isGame: true, isPostGameLobby: false, isLolClient: false, isLolGame: false, isGameLauncher: false, gameName: KNOWN_GAMES[proc], proc };
  }

  // 5. Window Title match (excluding web browsers so YouTube/Twitch tabs never false-trigger!)
  if (!BROWSER_PROCS.has(proc) && !NON_GAME_PROCS.has(proc) && title) {
    for (const pat of TITLE_GAME_PATTERNS) {
      if (pat.re.test(title)) {
        return {
          isGame: true,
          isPostGameLobby: false,
          isLolClient: false,
          isLolGame: Boolean(pat.isLol),
          isGameLauncher: false,
          gameName: pat.name,
          proc: proc || pat.proc,
        };
      }
    }
  }

  // 6. Unreal / Unity / Java / Game Engine Window Class match (even in Windowed mode or under anti-cheat!)
  if (proc === 'javaw' && lowTitle.includes('minecraft')) {
    return { isGame: true, isPostGameLobby: false, isLolClient: false, isLolGame: false, isGameLauncher: false, gameName: 'Minecraft', proc };
  }
  if (proc === 'client-win64-shipping' && /wuthering|wuwa/i.test(lowTitle)) {
    return { isGame: true, isPostGameLobby: false, isLolClient: false, isLolGame: false, isGameLauncher: false, gameName: 'Wuthering Waves', proc };
  }
  if (/-win64-shipping$/i.test(proc) && !NON_GAME_PROCS.has(proc)) {
    return { isGame: true, isPostGameLobby: false, isLolClient: false, isLolGame: false, isGameLauncher: false, gameName: title || proc.replace(/-win64-shipping$/i, ''), proc };
  }
  if (cls && GAME_WINDOW_CLASSES.has(cls) && !NON_GAME_PROCS.has(proc)) {
    return { isGame: true, isPostGameLobby: false, isLolClient: false, isLolGame: false, isGameLauncher: false, gameName: title || proc || 'PC Game', proc: proc || cls };
  }

  // 7. Universal fallback: fullscreen app outside known productivity tools/browsers/media players (works even when proc is hidden by anti-cheat!)
  const shellClasses = new Set(['progman', 'workerw', 'shell_traywnd', 'shell_secondarytraywnd', 'cabinetwclass']);
  if (fg.fullscreen && !NON_GAME_PROCS.has(proc) && !shellClasses.has(cls) && (proc || title)) {
    return { isGame: true, isPostGameLobby: false, isLolClient: false, isLolGame: false, isGameLauncher: false, gameName: title || fg.proc || 'PC Game', proc: proc || 'fullscreen_game' };
  }

  return { isGame: false, isPostGameLobby: false, isLolClient: false, isLolGame: false, isGameLauncher: false, gameName: '', proc: '' };
}

// Classify background running game / LoL processes from Win32 PROC_MATCH (detects games even when alt-tabbed!)
function classifyRunningGames(runningProcs = []) {
  const set = new Set((Array.isArray(runningProcs) ? runningProcs : []).map((s) => String(s || '').trim().toLowerCase()));
  const lolInGame = set.has('league of legends');
  const lolClientRunning = set.has('leagueclientux') || set.has('leagueclient') || set.has('leagueclientuxrender');
  let activeGameProc = lolInGame ? 'league of legends' : '';
  let activeGameName = lolInGame ? 'League of Legends' : '';

  if (!activeGameProc) {
    for (const p of set) {
      if (KNOWN_GAMES[p]) {
        activeGameProc = p;
        activeGameName = KNOWN_GAMES[p];
        break;
      }
    }
  }

  let activeLauncher = '';
  for (const p of set) {
    if (LAUNCHER_NAMES[p]) {
      activeLauncher = LAUNCHER_NAMES[p];
      break;
    }
  }

  return {
    lolInGame,
    lolClientRunning,
    activeGameProc,
    activeGameName,
    activeLauncher,
    anyRunning: Boolean(activeGameProc || lolClientRunning || activeLauncher),
  };
}

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function detectOutcomeFromOcr(ocrText) {
  const norm = stripDiacritics(ocrText).toUpperCase().replace(/\s+/g, ' ').trim();
  if (!norm || norm.length < 4) return { outcome: null, matched: '' };

  const winPatterns = [
    /\bVICTORY\b/,
    /\bCHIEN THANG\b/,
    /\bWINNER WINNER CHICKEN DINNER\b/,
    /\bCHICKEN DINNER\b/,
    /\bMATCH VICTORY\b/,
    /\bYOU WIN\b/,
    /\bBOOYAH\b/,
    /\b1ST PLACE\b/,
    /\bTOP\s*#?1\b/,
    /\bTHANG CUOC\b/,
    /\bQUAN QUAN\b/,
    /\bMATCH MVP\b/,
  ];
  const lossPatterns = [
    /\bDEFEAT\b/,
    /\bTHAT BAI\b/,
    /\bMATCH DEFEAT\b/,
    /\bYOU LOSE\b/,
    /\bTHUA CUOC\b/,
    /\bBETTER LUCK NEXT TIME\b/,
    /\bGAME OVER\b/,
    /\bYOU DIED\b/,
  ];

  for (const re of winPatterns) {
    const m = norm.match(re);
    if (m) return { outcome: 'win', matched: m[0] };
  }
  for (const re of lossPatterns) {
    const m = norm.match(re);
    if (m) return { outcome: 'loss', matched: m[0] };
  }
  return { outcome: null, matched: '' };
}

// Official Riot League of Legends Local Live Client Data API (read-only 127.0.0.1:2999)
function fetchLolLiveStats() {
  return new Promise((resolve) => {
    const req = https.get(
      {
        hostname: '127.0.0.1',
        port: 2999,
        path: '/liveclientdata/allgamedata',
        rejectUnauthorized: false,
        timeout: 1100,
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          resolve(null);
          return;
        }
        let body = '';
        res.on('data', (c) => {
          body += c;
          if (body.length > 400000) res.destroy();
        });
        res.on('end', () => {
          try {
            const j = JSON.parse(body);
            const activeName = j?.activePlayer?.summonerName || j?.activePlayer?.riotIdGameName || '';
            const players = Array.isArray(j?.allPlayers) ? j.allPlayers : [];
            const me =
              players.find((p) => p.summonerName === activeName || p.riotIdGameName === activeName) ||
              players[0] ||
              null;
            const scores = me?.scores || {};
            const events = Array.isArray(j?.events?.Events) ? j.events.Events : [];
            const endEv = events.find((e) => e.EventName === 'GameEnd');
            const resultRaw = String(endEv?.Result || '').toLowerCase();
            const outcome = resultRaw === 'win' ? 'win' : resultRaw === 'lose' ? 'loss' : null;
            const myNames = new Set([activeName, me?.summonerName, me?.riotIdGameName].filter(Boolean));
            let multikillMax = 0;
            let baronKills = 0;
            let dragonKills = 0;
            for (const ev of events) {
              if (ev.EventName === 'Multikill' && (!myNames.size || myNames.has(ev.KillerName))) {
                multikillMax = Math.max(multikillMax, Number(ev.KillStreak || 0));
              } else if (ev.EventName === 'BaronKill') baronKills += 1;
              else if (ev.EventName === 'DragonKill') dragonKills += 1;
            }
            const gameTimeSec = Math.round(Number(j?.gameData?.gameTime || 0));
            const gameMode = String(j?.gameData?.gameMode || 'CLASSIC');
            const champion = me?.championName || '';
            const level = Number(j?.activePlayer?.level || me?.level || 0);
            const kills = Number(scores.kills || 0);
            const deaths = Number(scores.deaths || 0);
            const assists = Number(scores.assists || 0);
            const cs = Number(scores.creepScore || 0);
            const wardScore = Math.round(Number(scores.wardScore || 0));
            const kdaRatio = ((kills + assists) / Math.max(1, deaths)).toFixed(2);
            const multiTag = multikillMax >= 5 ? ' · 🔥 PENTAKILL!' : multikillMax === 4 ? ' · Quadra Kill' : multikillMax === 3 ? ' · Triple Kill' : '';
            const statsSummary = champion
              ? `${champion} (${gameMode}${level ? ` Lv${level}` : ''}) · KDA ${kills}/${deaths}/${assists} (${kdaRatio}) · ${cs} CS · ${Math.max(1, Math.round(gameTimeSec / 60))}m${wardScore ? ` · Ward ${wardScore}` : ''}${multiTag}`
              : `KDA ${kills}/${deaths}/${assists} · ${cs} CS · ${Math.max(1, Math.round(gameTimeSec / 60))}m${multiTag}`;
            resolve({
              champion,
              level,
              kills,
              deaths,
              assists,
              cs,
              kdaRatio,
              multikillMax,
              baronKills,
              dragonKills,
              gameMode,
              gameTimeSec,
              outcome,
              statsSummary,
            });
          } catch (_) {
            resolve(null);
          }
        });
      }
    );
    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
  });
}

// 12 distinct rotating commentary angles so match reviews NEVER feel repetitive!
const COMMENTARY_ANGLES = [
  { id: 'esports_caster', vi: 'Bình luận viên Esports VCS/LCK sôi động, phân tích pha highlight quyết định', en: 'Hype Esports Caster breaking down the clutch turning point' },
  { id: 'tactical_coach', vi: 'HLV chiến thuật sắc sảo, chấm điểm macro/KDA và chỉ ra 1 điểm mạnh + 1 điểm tối ưu', en: 'Sharp Tactical Coach evaluating macro, KDA, 1 strength & 1 upgrade' },
  { id: 'hype_teammate', vi: 'Đồng đội cạ cứng ngồi cạnh gõ vai ăn mừng hoặc vỗ vai kéo tinh thần', en: 'Ride-or-die duo teammate celebrating or hyping the comeback' },
  { id: 'cheeky_net_friend', vi: 'Bạn thân ngồi quán net bên cạnh cà khịa cực duyên dựa trên bảng điểm thật', en: 'Cheeky LAN-cafe bestie playfully teasing the real scoreboard stats' },
  { id: 'martial_master', vi: 'Sư phụ võ lâm chấm điểm công lực, thao tác tay và tâm pháp trận vừa rồi', en: 'Martial Arts Grandmaster grading mechanics, discipline & focus' },
  { id: 'press_interview', vi: 'Phóng viên phỏng vấn nhanh sau trận đấu như trên sân khấu Chung Kết Thế Giới', en: 'Post-match stage interviewer asking a witty press-conference line' },
  { id: 'war_commander', vi: 'Tướng quân tổng kết chiến dịch ngắn gọn, hào khí và cực ngầu', en: 'Tactical Field Commander delivering an epic campaign debrief' },
  { id: 'anime_narrator', vi: 'Giọng kể chuyện cao trào như kết tập anime shonen cực cuốn', en: 'Shonen Anime Narrator closing an unforgettable tournament episode' },
  { id: 'data_analyst', vi: 'Chuyên gia số liệu chấm điểm thang 10 kèm nhận xét ngắn gọn sắc lẹm', en: 'Data Analyst giving a crisp /10 performance grade from the stats' },
  { id: 'chill_coffee', vi: 'Phong thái điềm tĩnh nhâm nhi cà phê rút kinh nghiệm cực chill', en: 'Calm coffee-break reflection praising steady growth' },
  { id: 'legend_chronicler', vi: 'Người chép sử ghi danh khoảnh khắc trận đấu bằng ngôn từ ngắn gọn đầy khí chất', en: 'Mythic Chronicler etching the match into desktop folklore' },
  { id: 'arcade_announcer', vi: 'Giọng máy game thùng arcade chấm rank S/A/B và combo cảm xúc', en: 'Retro Arcade Announcer awarding rank grade & hype combo score' },
];

function buildFallbackPool(lang, game, durMin, stats, id) {
  const g = game || (lang === 'en' ? 'that match' : 'trận vừa rồi');
  const st = stats ? ` (${stats})` : durMin > 0 ? (lang === 'en' ? ` (${durMin}m)` : ` (${durMin} phút)`) : '';
  const { userCall, selfRef, selfCap } = id;

  if (lang === 'en') {
    return {
      win: [
        { id: 'ew1', text: `Clean W in **${g}**${st}! That macro patience paid off big time, ${userCall} — definitely an S-tier closeout!` },
        { id: 'ew2', text: `**${g}** conquered${st}! Opponents probably need a break after running into you today, ${userCall}.` },
        { id: 'ew3', text: `Press conference time, ${userCall}: how does it feel carrying **${g}**${st} like it was a warm-up lobby?` },
        { id: 'ew4', text: `Mission accomplished in **${g}**${st}! Crisp tempo, zero panic — grab a sip of water before queuing the next victory!` },
        { id: 'ew5', text: `S-Rank locked in on **${g}**${st}! Your mechanics were dialed all the way up that round, ${userCall}.` },
        { id: 'ew6', text: `Victory secured in **${g}**${st}! That felt like the finale of a tournament arc — pure clutch energy, ${userCall}!` },
        { id: 'ew7', text: `Another trophy on the shelf from **${g}**${st}! Solid discipline all match — your future self approves, ${userCall}.` },
        { id: 'ew8', text: `Boom — **${g}** wrapped up with a W${st}! Smooth execution from start to finish, ${userCall}!` },
      ],
      loss: [
        { id: 'el1', text: `Tough break in **${g}**${st}, ${userCall}. Shrug off the tilt, stretch your wrists 20s — the comeback match is gonna hit way harder!` },
        { id: 'el2', text: `**${g}** didn't go our way${st}, ${userCall}, but every rough match sharpens your reads. Hydrate and run it back calmer!` },
        { id: 'el3', text: `Even World Champions drop a game in **${g}**${st}, ${userCall}. Reset your mental — next queue is your redemption arc!` },
        { id: 'el4', text: `Rough lobby in **${g}**${st}! Take a quick breath, ${userCall}; you kept fighting till the end and that's already better than half the server.` },
        { id: 'el5', text: `Chalk **${g}**${st} up as paid training data, ${userCall}. Fix one tiny habit from that round and watch the next scoreboard flip!` },
        { id: 'el6', text: `Not the ending we wanted in **${g}**${st}, ${userCall}, so take 1 minute off-screen to recharge your aim before requeuing!` },
        { id: 'el7', text: `**${g}** tested your patience${st}, ${userCall}. Shake it off — cold mind beats tilted enemies every single time.` },
        { id: 'el8', text: `Close chapter on **${g}**${st}, ${userCall}. Grab water, drop your shoulders, and go collect your LP back next game!` },
      ],
      done: [
        { id: 'ed1', text: `Solid **${g}** session${st}, ${userCall}! Welcome back — sip some water and rest your eyes for 20 seconds.` },
        { id: 'ed2', text: `Back from **${g}**${st}! Hope you snagged some clean wins, ${userCall} — I kept the desktop spotless while you played.` },
        { id: 'ed3', text: `Session wrapped on **${g}**${st}, ${userCall}! Stretch your fingers a bit — ready whenever you need me.` },
      ],
    };
  }

  return {
    win: [
      { id: 'vw1', text: `Quá cháy luôn ${userCall} ơi! Húp trọn chiến thắng **${g}**${st} — nhịp xử lý quả này xứng đáng chấm 9.5/10 luôn!` },
      { id: 'vw2', text: `Chúc mừng ${userCall} chốt hạ **${g}**${st} cực gọn! Đối thủ trận này chắc đang ngồi soi lại lịch sử đấu hoang mang lắm đây.` },
      { id: 'vw3', text: `Phóng viên ${id.botName} phỏng vấn nóng: cảm giác gánh team thắng **${g}**${st} mượt như lụa thế nào hả ${userCall}?` },
      { id: 'vw4', text: `Chiến dịch **${g}**${st} toàn thắng! Giữ cái đầu lạnh thế này thì chuỗi thắng còn kéo dài nữa — làm ngụm nước ăn mừng đi ${userCall}!` },
      { id: 'vw5', text: `Rank S+ cho ván **${g}**${st} vừa rồi luôn ${userCall}! Kỹ năng lẫn nhịp đánh đều sắc nét, quá đỉnh!` },
      { id: 'vw6', text: `Nâng cúp trận **${g}**${st} thôi ${userCall}! Kết trận đẹp như cao trào tập cuối anime, ${selfRef} ngồi ngoài xem mà nổ sao luôn!` },
      { id: 'vw7', text: `Ghi danh bảng vàng **${g}**${st}! Đánh chắc tay không hoảng loạn chút nào — phong độ hôm nay của ${userCall} uy tín thật sự.` },
      { id: 'vw8', text: `Bùm — thắng giòn giã **${g}**${st}! Thả lỏng cổ tay 15 giây giữ phong độ rồi muốn làm tiếp ván nữa hay nghỉ tay đây ${userCall}?` },
    ],
    loss: [
      { id: 'vl1', text: `Tiếc nhẹ ván **${g}**${st} nha ${userCall}! Đừng để cay cú kéo tụt phong độ — hít sâu uống ngụm nước, ván sau mình đòi cả gốc lẫn lãi!` },
      { id: 'vl2', text: `Thua 1 kèo **${g}**${st} không nói lên gì đâu ${userCall}. Coi như ván làm nóng tay, rút nhẹ 1 bài học macro rồi trận tới lật kèo cực gắt!` },
      { id: 'vl3', text: `Tuyển thủ vô địch thế giới còn có ván sẩy chân ở **${g}**${st} mà ${userCall}! Xả hơi 1 phút cho đầu mát lại rồi quay lại trả đũa nha.` },
      { id: 'vl4', text: `Trận **${g}**${st} vừa rồi hơi căng thật ${userCall} ơi, nhưng tinh thần đánh tới phút cuối đáng khen! Đứng dậy vươn vai phát cho đỡ mỏi.` },
      { id: 'vl5', text: `Ghi sổ nợ ván **${g}**${st} lại đó ${userCall}! Cái đầu lạnh luôn thắng đối thủ đang tự mãn — nghỉ mắt 20 giây rồi phục thù cực cháy!` },
      { id: 'vl6', text: `Chưa phải kết cục đẹp ở **${g}**${st}, nhưng thua sớm để sửa nhịp còn hơn chủ quan. ${selfCap} vẫn chấm điểm nỗ lực của ${userCall} cực cao!` },
      { id: 'vl7', text: `Ván **${g}**${st} đội hình/nhịp đấu hơi bất lợi xíu thôi ${userCall}. Rửa mặt hoặc làm ngụm nước mát đi, chuỗi thắng mới bắt đầu từ ván sau!` },
      { id: 'vl8', text: `Khép lại ván **${g}**${st} thật nhẹ nhàng nha ${userCall}! Không tilt là đã thắng nửa ván kế tiếp rồi đó.` },
    ],
    done: [
      { id: 'vd1', text: `Vừa làm xong kèo **${g}**${st} rồi hả ${userCall}? Hôm nay thắng giòn hay cần ${selfRef} cổ vũ hồi mana đây — nhớ làm ngụm nước nha!` },
      { id: 'vd2', text: `Chào mừng ${userCall} trở lại từ mặt trận **${g}**${st}! Trong lúc ${userCall} chiến game ${selfRef} đã đứng im tàng hình không làm phiền tí nào đó.` },
      { id: 'vd3', text: `Xong phiên **${g}**${st} rồi nè ${userCall}! Vươn vai thả lỏng cổ tay chút nha, cần đánh giá bảng điểm cứ gõ \`/match\` nhé.` },
    ],
  };
}

class GameCoachManager {
  constructor({ historyPath }) {
    this.historyPath = historyPath;
    this.history = this._loadHistory();
  }

  _loadHistory() {
    try {
      if (this.historyPath && fs.existsSync(this.historyPath)) {
        const j = JSON.parse(fs.readFileSync(this.historyPath, 'utf-8'));
        return {
          matches: Array.isArray(j.matches) ? j.matches : [],
          usedAngles: Array.isArray(j.usedAngles) ? j.usedAngles : [],
          usedFallbackIds: Array.isArray(j.usedFallbackIds) ? j.usedFallbackIds : [],
        };
      }
    } catch (_) {}
    return { matches: [], usedAngles: [], usedFallbackIds: [] };
  }

  _saveHistory() {
    if (!this.historyPath) return;
    try {
      fs.mkdirSync(path.dirname(this.historyPath), { recursive: true });
      fs.writeFileSync(this.historyPath, JSON.stringify(this.history, null, 2), 'utf-8');
    } catch (_) {}
  }

  pickFreshAngle() {
    const used = new Set(this.history.usedAngles || []);
    let avail = COMMENTARY_ANGLES.filter((a) => !used.has(a.id));
    if (!avail.length) {
      this.history.usedAngles = [];
      avail = COMMENTARY_ANGLES;
    }
    const chosen = avail[Math.floor(Math.random() * avail.length)];
    this.history.usedAngles.push(chosen.id);
    if (this.history.usedAngles.length >= COMMENTARY_ANGLES.length) {
      this.history.usedAngles = [chosen.id];
    }
    this._saveHistory();
    return chosen;
  }

  pickNonRepeatingFallback({ gameName, outcome, durationMin, statsSummary, profile }) {
    const id = getIdentity(profile || {});
    const lang = id.lang;
    const pool = buildFallbackPool(lang, gameName, durationMin, statsSummary, id);
    const bucket = outcome === 'win' ? pool.win : outcome === 'loss' ? pool.loss : pool.done;
    const usedSet = new Set(this.history.usedFallbackIds || []);
    let fresh = bucket.filter((item) => !usedSet.has(item.id));
    if (!fresh.length) {
      // Reset only this bucket's IDs so we cycle cleanly without repeating back-to-back
      const bucketIds = new Set(bucket.map((b) => b.id));
      this.history.usedFallbackIds = (this.history.usedFallbackIds || []).filter((x) => !bucketIds.has(x));
      fresh = bucket;
    }
    const chosen = fresh[Math.floor(Math.random() * fresh.length)];
    this.history.usedFallbackIds.push(chosen.id);
    this._saveHistory();
    return chosen.text;
  }

  buildMatchReviewPrompt({ gameName, outcome, durationMin, statsSummary, ocrSnippet, profile, angle }) {
    const id = getIdentity(profile || {});
    const isEn = id.lang === 'en';
    const sys = buildPersonaSystemPrompt(profile || {}, [], { bubbleReply: true });
    const recentReplies = (this.history.matches || [])
      .slice(-10)
      .map((m, idx) => `${idx + 1}. "${String(m.reply || '').replace(/\s+/g, ' ').slice(0, 140)}"`)
      .join('\n');

    const outcomeLabel =
      outcome === 'win'
        ? isEn ? 'VICTORY (WON)' : 'CHIẾN THẮNG (THẮNG)'
        : outcome === 'loss'
        ? isEn ? 'DEFEAT (LOST)' : 'THẤT BẠI (THUA)'
        : isEn ? 'MATCH FINISHED (determine Win/Loss from the screenshot if visible)' : 'VỪA XONG TRẬN (tự nhìn ảnh bảng điểm xác định Thắng hay Thua)';

    if (isEn) {
      return (
        `${sys}` +
        `[POST-MATCH GAMING COACH TASK]\n` +
        `- Game: ${gameName || 'PC Game'}\n` +
        `- Result: ${outcomeLabel}\n` +
        `- Match duration: ${durationMin > 0 ? `${durationMin} min` : 'Unknown'}\n` +
        (statsSummary ? `- Live Stats: ${statsSummary}\n` : '') +
        (ocrSnippet ? `- Visible screen text: ${ocrSnippet.slice(0, 320)}\n` : '') +
        `- Commentary angle for THIS match ONLY: ${angle.en}\n` +
        (recentReplies
          ? `- STRICT ANTI-REPETITION RULE: Below are your previous post-match messages. You MUST NOT reuse their opening phrases, metaphors, jokes, or sentence structure:\n${recentReplies}\n`
          : '') +
        `Instructions: Carefully inspect the attached post-match/scoreboard screenshot (if present) and real stats (champion/agent, KDA, score, damage, rank, win/loss). ` +
        `Write a 100% fresh, vivid 2–3 sentence celebration (if Win) or encouraging/witty debrief (if Loss) that explicitly evaluates the match performance. Keep it punchy and never repeat past lines!`
      );
    }

    return (
      `${sys}` +
      `[NHIỆM VỤ CHÚC MỪNG & ĐÁNH GIÁ TRẬN ĐẤU GAME]\n` +
      `- Tựa game: ${gameName || 'Game PC'}\n` +
      `- Kết quả: ${outcomeLabel}\n` +
      `- Thời lượng: ${durationMin > 0 ? `${durationMin} phút` : 'Chưa rõ'}\n` +
      (statsSummary ? `- Thông số thực tế: ${statsSummary}\n` : '') +
      (ocrSnippet ? `- Chữ đọc được trên màn hình: ${ocrSnippet.slice(0, 320)}\n` : '') +
      `- Góc nhìn bình luận RIÊNG cho trận này: ${angle.vi}\n` +
      (recentReplies
        ? `- LUẬT CẤM LẶP LẠI TUYỆT ĐỐI: Dưới đây là các câu bạn đã nói ở những trận trước. CẤM lặp lại cách mở câu, phép ẩn dụ, câu đùa hay cấu trúc tương tự:\n${recentReplies}\n`
        : '') +
      `Yêu cầu: Quan sát thật kỹ ảnh màn hình/bảng điểm đính kèm (nếu có) cùng thông số thực (tướng/nhân vật, KDA, tỉ số, sát thương, MVP, thắng hay thua). ` +
      `Viết đúng 2–3 câu tiếng Việt thật mới lạ, cuốn hút: nếu Thắng thì chúc mừng bùng nổ + khen đúng điểm sáng trận đấu; nếu Thua thì động viên/cà khịa có tâm + góp ý 1 điểm để trận sau lật kèo!`
    );
  }

  recordCelebration({ game, outcome, durationMin, statsSummary, angle, reply }) {
    const clean = String(reply || '').trim();
    if (!clean) return;
    this.history.matches.push({
      at: new Date().toISOString(),
      game: game || 'Game',
      outcome: outcome || 'done',
      durationMin: Math.round(durationMin || 0),
      statsSummary: statsSummary || '',
      angle: angle?.id || 'custom',
      reply: clean.slice(0, 320),
    });
    if (this.history.matches.length > 40) {
      this.history.matches = this.history.matches.slice(-40);
    }
    this._saveHistory();
  }
}

module.exports = {
  classifyGameForeground,
  classifyRunningGames,
  detectOutcomeFromOcr,
  fetchLolLiveStats,
  mapLolChampionToShape,
  GameCoachManager,
  COMMENTARY_ANGLES,
  WATCHED_GAME_PROCS,
  LOL_LOBBY_SHAPES,
};
