/* PATEEEZ V1.0 AI Radar News Engine — Live Daily Hot AI Updates (Zero API Key, 5 Top Sources) */
const fs = require('fs');
const path = require('path');

const REFRESH_TTL_MS = 2 * 60 * 60 * 1000;

const SOURCES = [
  { name: 'TechCrunch AI', type: 'rss', url: 'https://techcrunch.com/category/artificial-intelligence/feed/' },
  { name: 'The Verge AI', type: 'atom', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml' },
  { name: 'Google AI', type: 'rss', url: 'https://blog.google/technology/ai/rss/' },
  { name: 'OpenAI', type: 'rss', url: 'https://openai.com/news/rss.xml' },
  {
    name: 'HN AI Hot',
    type: 'hn',
    url: 'https://hn.algolia.com/api/v1/search_by_date?query=AI+OR+OpenAI+OR+Gemini+OR+Claude+OR+Anthropic+OR+DeepSeek&tags=story&numericFilters=points>75&hitsPerPage=12',
  },
];

const HOT_KEYWORDS = [
  /gpt-?\d|openai|sora|o3|o4|chatgpt/i,
  /gemini|deepmind|veo|notebooklm|google ai/i,
  /claude|anthropic|sonnet|opus/i,
  /deepseek|qwen|llama|mistral|grok|xai/i,
  /agent|mcp|coding|cursor|copilot|windsurf/i,
  /3d|render|video|image|flux|midjourney|world model|robotics/i,
  /release|launch|announc|open[- ]source|breakthrough|benchmark|chip|nvidia/i,
];

function decodeEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;|&apos;/g, "'")
    .replace(/&#8217;|&#x2019;/g, "'")
    .replace(/&#8216;|&#x2018;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#8211;|&#8212;/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssOrAtom(xml, sourceName) {
  const items = [];
  const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
  for (const b of blocks.slice(0, 12)) {
    const titleM = b.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (!titleM) continue;
    const title = decodeEntities(titleM[1]);
    if (!title || title.length < 12) continue;

    let url = '';
    const atomLink = b.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i)
      || b.match(/<link[^>]+href=["']([^"']+)["']/i);
    const rssLink = b.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    if (atomLink) url = decodeEntities(atomLink[1]);
    else if (rssLink) url = decodeEntities(rssLink[1]);
    if (!url || !/^https?:\/\//i.test(url)) continue;

    const dateM = b.match(/<(pubDate|published|updated)[^>]*>([\s\S]*?)<\/\1>/i);
    const ts = dateM ? Date.parse(decodeEntities(dateM[2])) : Date.now();
    const publishedAt = Number.isFinite(ts) ? ts : Date.now();

    items.push({ id: `${sourceName}:${url}`, title, url, source: sourceName, publishedAt, points: 0 });
  }
  return items;
}

function scoreItem(item, now) {
  const ageHours = Math.max(0.2, (now - item.publishedAt) / 3600000);
  let score = Math.max(0, 100 - ageHours * 1.4);
  for (const rx of HOT_KEYWORDS) {
    if (rx.test(item.title)) score += 14;
  }
  if (item.source === 'OpenAI' || item.source === 'Google AI') score += 10;
  if (item.points > 0) score += Math.min(35, item.points / 15);
  return Math.round(score);
}

class AiNewsEngine {
  constructor(cachePath) {
    this.cachePath = cachePath || path.join(__dirname, 'ai_news_cache.json');
    this.cache = this._loadCache();
    this.refreshPromise = null;
  }

  _loadCache() {
    try {
      if (fs.existsSync(this.cachePath)) {
        const j = JSON.parse(fs.readFileSync(this.cachePath, 'utf-8'));
        return {
          lastFetchMs: j.lastFetchMs || 0,
          items: Array.isArray(j.items) ? j.items : [],
          announcedIds: Array.isArray(j.announcedIds) ? j.announcedIds : [],
        };
      }
    } catch (_) {}
    return { lastFetchMs: 0, items: [], announcedIds: [] };
  }

  _saveCache() {
    try {
      if (this.cache.announcedIds.length > 180) {
        this.cache.announcedIds = this.cache.announcedIds.slice(-180);
      }
      fs.mkdirSync(path.dirname(this.cachePath), { recursive: true });
      fs.writeFileSync(this.cachePath, JSON.stringify(this.cache, null, 2), 'utf-8');
    } catch (_) {}
  }

  async _fetchSource(src) {
    const r = await fetch(src.url, {
      headers: { 'User-Agent': 'Mozilla/5.0 PATEEEZ-Radar/1.0' },
      signal: AbortSignal.timeout(7000),
    });
    if (!r.ok) return [];
    if (src.type === 'hn') {
      const j = await r.json();
      return (j.hits || [])
        .filter((h) => h.title && (h.url || h.objectID))
        .map((h) => ({
          id: `HN:${h.objectID}`,
          title: decodeEntities(h.title),
          url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
          source: 'HN AI Hot',
          publishedAt: h.created_at_i ? h.created_at_i * 1000 : Date.now(),
          points: h.points || 80,
        }));
    }
    const text = await r.text();
    return parseRssOrAtom(text, src.name);
  }

  async refresh(force = false) {
    const now = Date.now();
    if (this.refreshPromise) return this.refreshPromise;
    if (!force && this.cache.items.length > 0 && now - this.cache.lastFetchMs < REFRESH_TTL_MS) {
      return this.cache.items;
    }
    this.refreshPromise = (async () => {
      try {
        const results = await Promise.allSettled(SOURCES.map((s) => this._fetchSource(s)));
        const merged = [];
        const seenTitle = new Set();
        for (const res of results) {
          if (res.status !== 'fulfilled') continue;
          for (const item of res.value) {
            const norm = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 48);
            if (!norm || seenTitle.has(norm)) continue;
            seenTitle.add(norm);
            merged.push({ ...item, score: scoreItem(item, now) });
          }
        }
        if (merged.length > 0) {
          merged.sort((a, b) => b.score - a.score);
          this.cache.items = merged.slice(0, 40);
          this.cache.lastFetchMs = now;
          this._saveCache();
        }
      } catch (_) {
      } finally {
        this.refreshPromise = null;
      }
      return this.cache.items;
    })();
    return this.refreshPromise;
  }

  async getNextUnannounced({ markAnnounced = true } = {}) {
    await this.refresh(false);
    const items = this.cache.items || [];
    if (!items.length) return null;
    const announced = new Set(this.cache.announcedIds || []);
    let pick = items.find((x) => !announced.has(x.id));
    if (!pick) {
      await this.refresh(true);
      const fresh = (this.cache.items || []).find((x) => !announced.has(x.id));
      pick = fresh || this.cache.items[0];
    }
    if (pick && markAnnounced && !announced.has(pick.id)) {
      this.cache.announcedIds.push(pick.id);
      this._saveCache();
    }
    return pick;
  }

  async getTopDigest(limit = 5) {
    await this.refresh(false);
    return (this.cache.items || []).slice(0, limit);
  }
}

module.exports = { AiNewsEngine };
