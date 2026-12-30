const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('pateeez', {
  // File path extraction helper for Electron 32-45+ Drag & Drop
  getFilePath: (file) => {
    try {
      if (webUtils && typeof webUtils.getPathForFile === 'function') {
        const p = webUtils.getPathForFile(file);
        if (p) return p;
      }
    } catch (_) {}
    return (file && file.path) || '';
  },

  // Orb window APIs
  orbClick: () => ipcRenderer.send('orb:click'),
  orbDrag: (data) => ipcRenderer.send('orb:drag', data),
  orbShaken: () => ipcRenderer.send('orb:shaken'),
  orbPetted: () => ipcRenderer.send('orb:petted'),
  orbStartled: () => ipcRenderer.send('orb:startled'),
  orbFilesDropped: (payload) => ipcRenderer.invoke('orb:files-dropped', payload),
  orbMediaClose: () => ipcRenderer.send('orb:media-close'),
  orbMediaOpen: (filePath) => ipcRenderer.send('orb:media-open', filePath),
  orbMediaSave: (filePath) => ipcRenderer.invoke('orb:media-save', filePath),
  onOrbCursor: (cb) => ipcRenderer.on('orb:cursor', (_e, pt) => cb(pt)),
  onOrbState: (cb) => ipcRenderer.on('orb:state', (_e, data) => cb(data)),
  onOrbLife: (cb) => ipcRenderer.on('orb:life', (_e, data) => cb(data)),
  onOrbConfig: (cb) => ipcRenderer.on('orb:config', (_e, cfg) => cb(cfg)),
  onOrbMedia: (cb) => ipcRenderer.on('orb:media', (_e, data) => cb(data)),
  onOrbTimer: (cb) => ipcRenderer.on('orb:timer', (_e, data) => cb(data)),
  onOrbAudio: (cb) => ipcRenderer.on('orb:audio', (_e, data) => cb(data)),
  onOrbZen: (cb) => ipcRenderer.on('orb:zen', (_e, data) => cb(data)),
  onOrbSfx: (cb) => ipcRenderer.on('orb:sfx', (_e, data) => cb(data)),

  // Region Snipping Overlay APIs (Alt+S)
  snipDone: (data) => ipcRenderer.send('snip:done', data),
  snipCancel: () => ipcRenderer.send('snip:cancel'),
  onSnipInit: (cb) => ipcRenderer.on('snip:init', (_e, data) => cb(data)),

  // Toast / Live-Streaming Speech Bubble + 0.3s Alt+Q AI Polish + Paste-Back & Bilingual TTS
  toastDismiss: () => ipcRenderer.send('toast:dismiss'),
  toastSnooze: (mins) => ipcRenderer.send('toast:snooze', mins),
  toastOpenHud: () => ipcRenderer.send('toast:open-hud'),
  toastOpenChat: () => ipcRenderer.send('toast:open-chat'),
  toastAiPolish: () => ipcRenderer.send('toast:ai-polish'),
  pasteToLastApp: (text) => ipcRenderer.invoke('win:paste-back', text),
  notifySpeaking: (speaking) => ipcRenderer.send('voice:speaking', Boolean(speaking)),
  onToastShow: (cb) => ipcRenderer.on('toast:show', (_e, data) => cb(data)),
  onToastStream: (cb) => ipcRenderer.on('toast:stream', (_e, data) => cb(data)),
  onToastConfig: (cb) => ipcRenderer.on('toast:config', (_e, cfg) => cb(cfg)),
  onToastSurface: (cb) => ipcRenderer.on('toast:surface', (_e, data) => cb(data)),

  // HUD Spotlight Bar, Multi-Brain, Slash/Skills, Custom Hotkeys, Bilingual EN/VN & GitHub Updates
  closeHud: () => ipcRenderer.send('hud:close'),
  setHudMode: (mode) => ipcRenderer.send('hud:resize-mode', mode),
  setShape: (shape) => ipcRenderer.send('hud:set-shape', shape),
  snooze: (mins) => ipcRenderer.send('hud:snooze', mins),
  openExternal: (url) => ipcRenderer.send('open:external', url),
  openLocalPath: (p) => ipcRenderer.send('open:local-path', p),
  startRegionSnip: () => ipcRenderer.invoke('hud:start-snip'),
  pickAttachmentFiles: () => ipcRenderer.invoke('hud:pick-files'),
  saveTempMedia: (payload) => ipcRenderer.invoke('hud:save-temp-media', payload),
  sendVoiceAudioLevel: (level) => ipcRenderer.send('hud:voice-level', Number(level) || 0),
  showImagesInOrb: (images) => ipcRenderer.invoke('hud:show-images-in-orb', images),
  testTalk: () => ipcRenderer.invoke('hud:test-talk'),
  testNews: () => ipcRenderer.invoke('hud:test-news'),
  testRestTug: () => ipcRenderer.invoke('hud:test-rest-tug'),
  previewPersona: () => ipcRenderer.invoke('hud:preview-persona'),
  runCommand: (payload) => ipcRenderer.invoke('hud:run-command', payload),
  fastTranslate: (payload) => ipcRenderer.invoke('hud:fast-translate', payload),
  getSessions: () => ipcRenderer.invoke('hud:sessions-get'),
  newSession: () => ipcRenderer.invoke('hud:session-new'),
  selectSession: (id) => ipcRenderer.invoke('hud:session-select', id),
  deleteSession: (id) => ipcRenderer.invoke('hud:session-delete', id),
  clearAllMemories: () => ipcRenderer.invoke('hud:memories-clear'),
  openMemoryFolder: () => ipcRenderer.invoke('hud:memory-open-folder'),
  getMemoryInfo: () => ipcRenderer.invoke('hud:memory-info'),
  openSkillsFolder: () => ipcRenderer.invoke('hud:skills-open-folder'),
  listSkills: () => ipcRenderer.invoke('hud:skills-list'),
  geminiLogin: () => ipcRenderer.invoke('hud:gemini-login'),
  geminiHideBrowser: () => ipcRenderer.invoke('hud:gemini-hide'),
  geminiLogout: () => ipcRenderer.invoke('hud:gemini-logout'),
  pinLogin: (pinned) => ipcRenderer.send('hud:pin-login', pinned),
  geminiNew: () => ipcRenderer.invoke('hud:gemini-new'),
  listModels: (force) => ipcRenderer.invoke('hud:list-models', Boolean(force)),
  selectModel: (payload) => ipcRenderer.invoke('hud:select-model', payload),
  listOllamaModels: (url) => ipcRenderer.invoke('hud:ollama-list', url),
  updateHotkeys: (hotkeys) => ipcRenderer.invoke('hud:update-hotkeys', hotkeys),
  checkUpdate: () => ipcRenderer.invoke('hud:check-update'),
  toggleZenManual: () => ipcRenderer.invoke('hud:toggle-zen'),
  reviewMatch: (payload) => ipcRenderer.invoke('hud:review-match', payload),
  getStatus: () => ipcRenderer.invoke('hud:get-status'),
  saveConfig: (partial) => ipcRenderer.invoke('hud:save-config', partial),
  saveProfile: (updates) => ipcRenderer.invoke('hud:save-profile', updates),
  setAutoLaunch: (enabled) => ipcRenderer.invoke('hud:set-autolaunch', enabled),
  quit: () => ipcRenderer.invoke('hud:quit'),
  onHudOpened: (cb) => ipcRenderer.on('hud:opened', (_e, data) => cb(data)),
  onHudStatus: (cb) => ipcRenderer.on('hud:status', (_e, data) => cb(data)),
  onHudOrbShape: (cb) => ipcRenderer.on('hud:orb-shape', (_e, data) => cb(data)),
  onHudProactive: (cb) => ipcRenderer.on('hud:proactive', (_e, data) => cb(data)),
  onHudSwitchTab: (cb) => ipcRenderer.on('hud:switch-tab', (_e, data) => cb(data)),
  onHudSessionsUpdated: (cb) => ipcRenderer.on('hud:sessions-updated', (_e, data) => cb(data)),
  onHudStreamChunk: (cb) => ipcRenderer.on('hud:stream-chunk', (_e, data) => cb(data)),
  onHudStageContext: (cb) => ipcRenderer.on('hud:stage-context', (_e, data) => cb(data)),
  onHudToggleVoice: (cb) => ipcRenderer.on('hud:toggle-voice', (_e, data) => cb(data)),
  onHudMemoryUpdated: (cb) => ipcRenderer.on('hud:memory-updated', (_e, data) => cb(data)),
  onHudSurface: (cb) => ipcRenderer.on('hud:surface', (_e, data) => cb(data)),
});
