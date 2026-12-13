import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = __dirname;
const WEB = path.join(ROOT, 'web');
const FONTS_DIR = path.join(ROOT, 'fonts');

// Load .env if present (without overriding existing process.env)
function loadDotenv() {
  const envFile = path.join(ROOT, '.env');
  if (!fs.existsSync(envFile)) return;
  const lines = fs.readFileSync(envFile, 'utf-8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) continue;
    const idx = line.indexOf('=');
    const k = line.slice(0, idx).trim();
    const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (!(k in process.env)) process.env[k] = v;
  }
}
loadDotenv();

const HOST = '0.0.0.0';
const PORT = Number(process.env.PORT || process.env.PEAKCUT_PORT || 3000);
const PUBLIC_URL = (process.env.PEAKCUT_PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
const ACCOUNTS = process.env.PEAKCUT_ACCOUNTS === '1';
const RELEASE = '2026-11-26';
const BOOT = (Math.floor(Date.now() / 1000) % 100000).toString(16);

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Upload handling in memory (ephemeral container)
const uploadMem = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

// -----------------------------------------------------------------------------
// Static definitions matching studio/templates.py, studio/ai.py, studio/render.py
// -----------------------------------------------------------------------------
const FONTS = {
  'Poppins ExtraBold': 'Poppins-ExtraBold.ttf',
  'Poppins Black': 'Poppins-Black.ttf',
  'Anton': 'Anton-Regular.ttf',
  'Archivo Black': 'ArchivoBlack-Regular.ttf',
  'Bebas Neue': 'BebasNeue-Regular.ttf',
  'Bangers': 'Bangers-Regular.ttf',
  'Luckiest Guy': 'LuckiestGuy-Regular.ttf',
  'Lilita One': 'LilitaOne-Regular.ttf',
  'Titan One': 'TitanOne-Regular.ttf',
  'Permanent Marker': 'PermanentMarker-Regular.ttf',
  'Righteous': 'Righteous-Regular.ttf',
};

const ANIMS = { pop: 'Pop', box: 'Box', fill: 'Fill', none: 'Plain' };
const LAYOUTS = {
  blur: 'Full frame + blurred fill',
  zoom: 'Zoomed in + blurred fill',
  crop: 'Fill the screen (centre crop)',
  left: 'Fill the screen, keep the left side',
  right: 'Fill the screen, keep the right side',
  fit: 'Full frame on black',
  split: 'Split screen: left half on top, right half below (two people)',
  gameplay: 'Gameplay fills the screen, facecam in the corner',
  podcast: 'Podcast split screen: two people one above the other, one full screen, switching with the camera',
};
const STYLES = {
  bounce: 'Bounce',
  hype: 'Hype',
  clean: 'Clean',
};
const CAP_LANGS = {
  rom: 'Hinglish (Roman Urdu / Hindi)',
  en: 'English',
  ur: 'Urdu',
  hi: 'Hindi',
  es: 'Spanish',
  pt: 'Portuguese',
  fr: 'French',
  de: 'German',
  it: 'Italian',
  id: 'Indonesian',
  tr: 'Turkish',
};

const BASE_CAP = {
  show: true, anim: 'pop', font: 'Poppins ExtraBold', color: 'FFFFFF', hi: 'FFF000', key: 'FFFFFF',
  outline: 7, shadow: false, size: 132, per: 3, upper: true, pop: 112, y: null, bg: false, bgc: '000000',
};
const BASE_HOOK = {
  show: true, y: null, font: 'Poppins ExtraBold', color: '0E1014', bg: true, bgc: 'FFFFFF',
  outline: 0, size: 96, upper: false,
};
function makeLook(cap = {}, layout = 'blur', hook = {}, cam = null) {
  return {
    cap: { ...BASE_CAP, ...cap },
    hook: { ...BASE_HOOK, ...hook },
    cam,
    cam_style: { r: 0, bw: 0, bc: 'FFFFFF' },
    cam_src: null,
    game_src: null,
    layout,
  };
}

const BUILTIN_TEMPLATES = [
  { id: 'b-bounce', name: 'Bounce', builtin: true, hq: false, look: makeLook() },
  { id: 'b-hype', name: 'Hype', builtin: true, hq: false, look: makeLook({ font: 'Anton', size: 152, hi: 'FF3C3C', key: 'FFD700', per: 2, pop: 114 }) },
  { id: 'b-clean', name: 'Clean', builtin: true, hq: false, look: makeLook({ size: 100, hi: 'FFD76B', outline: 5, upper: false, per: 4, pop: 106 }) },
  { id: 'b-box', name: 'Box', builtin: true, hq: false, look: makeLook({ anim: 'box', font: 'Poppins Black', size: 118, hi: 'FF2E63', outline: 0, shadow: true, per: 3 }) },
  { id: 'b-fill', name: 'Fill', builtin: true, hq: false, look: makeLook({ anim: 'fill', font: 'Titan One', size: 112, hi: '4ADE80', outline: 8, upper: false, per: 4 }) },
  { id: 'b-word', name: 'One word', builtin: true, hq: false, look: makeLook({ font: 'Luckiest Guy', size: 172, hi: 'FFE600', outline: 9, per: 1, pop: 108 }) },
  { id: 'b-minimal', name: 'Minimal', builtin: true, hq: false, look: makeLook({ anim: 'none', size: 80, outline: 0, shadow: true, upper: false, per: 5, y: 76 }, 'blur', { show: false }) },
  { id: 'b-full', name: 'Full screen', builtin: true, hq: false, look: makeLook({ font: 'Anton', size: 152, hi: 'FF3C3C', key: 'FFD700', per: 2, pop: 114 }, 'crop') },
  { id: 'b-podcast', name: 'Podcast split', builtin: true, hq: true, look: makeLook({}, 'podcast') },
  { id: 'b-cam', name: 'Cam on top', builtin: true, hq: false, look: makeLook({}, 'crop', {}, { x: 0, y: 0, w: 100, h: 40 }) },
];

const PROVIDERS = {
  gemini: ['Gemini', 'https://generativelanguage.googleapis.com/v1beta/models', 'gemini', 'https://aistudio.google.com/apikey', 'gemini-2.5-flash'],
  openai: ['OpenAI', 'https://api.openai.com/v1', 'openai', 'https://platform.openai.com/api-keys', 'gpt-4o-mini'],
  xai: ['Grok', 'https://api.x.ai/v1', 'openai', 'https://console.x.ai', 'grok-4'],
  groq: ['Groq', 'https://api.groq.com/openai/v1', 'openai', 'https://console.groq.com/keys', 'llama-3.3-70b-versatile'],
  openrouter: ['OpenRouter', 'https://openrouter.ai/api/v1', 'openai', 'https://openrouter.ai/keys', 'google/gemini-2.5-flash'],
  anthropic: ['Claude', 'https://api.anthropic.com/v1', 'anthropic', 'https://console.anthropic.com', 'claude-3-5-haiku-latest'],
  deepseek: ['DeepSeek', 'https://api.deepseek.com/v1', 'openai', 'https://platform.deepseek.com/api_keys', 'deepseek-chat'],
  mistral: ['Mistral', 'https://api.mistral.com/v1', 'openai', 'https://console.mistral.ai/api-keys', 'mistral-small-latest'],
  together: ['Together AI', 'https://api.together.xyz/v1', 'openai', 'https://api.together.ai/settings/api-keys', ''],
  fireworks: ['Fireworks AI', 'https://api.fireworks.ai/inference/v1', 'openai', 'https://fireworks.ai/account/api-keys', ''],
  cerebras: ['Cerebras', 'https://api.cerebras.ai/v1', 'openai', 'https://cloud.cerebras.ai', ''],
  nvidia: ['NVIDIA', 'https://integrate.api.nvidia.com/v1', 'openai', 'https://build.nvidia.com', ''],
  moonshot: ['Moonshot (Kimi)', 'https://api.moonshot.ai/v1', 'openai', 'https://platform.moonshot.ai/console/api-keys', ''],
  qwen: ['Qwen (Alibaba)', 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1', 'openai', 'https://bailian.console.alibabacloud.com', 'qwen-plus'],
  lmstudio: ['LM Studio (on this machine)', 'http://127.0.0.1:1234/v1', 'openai', 'https://lmstudio.ai', ''],
  ollama: ['Ollama (on this machine)', 'http://127.0.0.1:11434/v1', 'openai', 'https://ollama.com', 'llama3.1'],
  custom: ['Custom (OpenAI-compatible)', '', 'openai', '', ''],
};
const NO_KEY_PROVIDERS = new Set(['ollama', 'lmstudio', 'custom']);
const AI_ALIASES = { google: 'gemini', grok: 'xai', claude: 'anthropic', local: 'ollama' };

const DISCOVER_LANGS = {
  en: 'English', es: 'Spanish', pt: 'Portuguese', de: 'German', fr: 'French', ru: 'Russian',
  ja: 'Japanese', ko: 'Korean', it: 'Italian', tr: 'Turkish', ar: 'Arabic', hi: 'Hindi', any: 'Any language',
};
const DISCOVER_GROUPS = { celebs: 'Streamer celebs', chatting: 'Just chatting', gaming: 'Gaming' };
const FAMOUS_STREAMERS = [
  ['Kai Cenat', 'celebs', { twitch: 'kaicenat' }],
  ['IShowSpeed', 'celebs', { youtube: '@IShowSpeed', twitch: 'ishowspeed' }],
  ['Adin Ross', 'celebs', { kick: 'adinross', twitch: 'adinross' }],
  ['Marlon', 'celebs', { twitch: 'marlon' }],
  ['Fanum', 'celebs', { twitch: 'fanum' }],
  ['CaseOh', 'celebs', { twitch: 'caseoh_' }],
  ['Jynxzi', 'celebs', { twitch: 'jynxzi' }],
  ['xQc', 'chatting', { kick: 'xqc', twitch: 'xqc' }],
  ['HasanAbi', 'chatting', { twitch: 'hasanabi' }],
  ['Pokimane', 'chatting', { twitch: 'pokimane' }],
  ['Ninja', 'gaming', { twitch: 'ninja' }],
  ['shroud', 'gaming', { twitch: 'shroud' }],
  ['TenZ', 'gaming', { twitch: 'tenz' }],
  ['Tarik', 'gaming', { twitch: 'tarik' }],
  ['moistcr1tikal', 'gaming', { twitch: 'moistcr1tikal' }],
];

// -----------------------------------------------------------------------------
// In-Memory State (per single-file Map / Array store)
// -----------------------------------------------------------------------------
const state = {
  version: 1,
  user: {
    id: 'local_owner',
    email: 'owner@peakcut.local',
    name: 'Owner',
    is_admin: true,
    role: 'admin',
    has_password: false,
    google: false,
    created_at: Math.floor(Date.now() / 1000) - 86400,
    verified: true,
    photo: 0,
  },
  settings: {
    discord_webhook: '',
    telegram_token: '',
    telegram_chat: '',
    paused: false,
    digest_hour: 8,
    last_digest: '',
    tour_done: true,
    os_seen: false,
    rated: false,
    day_limit: 3,
    plans: {},
  },
  ai: {
    provider: AI_ALIASES[(process.env.PEAKCUT_AI_PROVIDER || 'gemini').toLowerCase()] || 'gemini',
    models: (process.env.PEAKCUT_AI_MODELS || 'gemini-2.5-flash').split(',').map((s) => s.trim()).filter(Boolean),
    base_url: (process.env.PEAKCUT_AI_BASE_URL || '').replace(/\/+$/, ''),
    key: (process.env.PEAKCUT_AI_KEY || process.env.GEMINI_API_KEY || '').trim(),
    problem: '',
    usageLog: [],
  },
  creators: new Map(),
  jobs: new Map(),
  ownTemplates: [],
  defaultTemplate: 'b-bounce',
  campaigns: [],
  accounts: [],
  posts: [],
  notifications: [
    {
      id: 1,
      t: Math.floor(Date.now() / 1000) - 60,
      kind: 'account',
      title: 'PeakCut is ready',
      body: 'Paste a YouTube, Twitch, or Kick link or upload a video to make clips.',
      link: '/app',
      read: true,
    },
  ],
  uploads: new Map(),
  feedback: [],
};

function bump() {
  state.version += 1;
}

function syncToken() {
  return `${BOOT}.${state.version}.0`;
}

function uid(prefix = 'id') {
  return `${prefix}-${crypto.randomBytes(5).toString('hex')}`;
}

function nowSec() {
  return Math.floor(Date.now() / 1000);
}

function aiReady() {
  const { provider, models, key } = state.ai;
  return Boolean(PROVIDERS[provider] && models.length > 0 && (key || NO_KEY_PROVIDERS.has(provider)));
}

function aiBrief() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayEntries = state.ai.usageLog.filter((u) => new Date(u.t * 1000).toISOString().slice(0, 10) === todayStr);
  return {
    ready: aiReady(),
    provider: PROVIDERS[state.ai.provider]?.[0] || state.ai.provider,
    model: state.ai.models[0] || '',
    today_calls: todayEntries.length,
    today_tokens: todayEntries.reduce((s, u) => s + u.tokens, 0),
    problem: state.ai.problem,
  };
}

function aiPublic() {
  const { provider, models, base_url, key } = state.ai;
  return {
    provider,
    models,
    base_url,
    has_key: Boolean(key),
    key_hint: key.length >= 12 ? key.slice(-4) : '',
    ready: aiReady(),
    label: PROVIDERS[provider]?.[0] || '',
    saved_here: true,
    providers: Object.entries(PROVIDERS).map(([id, v]) => ({
      id,
      label: v[0],
      address: v[1],
      needs_key: !NO_KEY_PROVIDERS.has(id),
      key_url: v[3],
      example: v[4],
    })),
  };
}

function templatesPayload() {
  const em = {};
  const hk = {};
  for (const name of Object.keys(FONTS)) {
    em[name] = 1.0;
    hk[name] = 1.0;
  }
  return {
    builtin: BUILTIN_TEMPLATES,
    own: state.ownTemplates,
    default: state.defaultTemplate,
    fonts: FONTS,
    anims: ANIMS,
    layouts: LAYOUTS,
    em,
    hk,
    sample_cam: null,
    sample_v: 1,
  };
}

function creatorRow(c) {
  return {
    ...c,
    live_job: c.live_job || null,
    log: (c.log || []).slice(0, 30),
  };
}

function publicJob(j) {
  const { dir, user, source_path, ...rest } = j;
  return {
    ...rest,
    source: { ...(j.source || {}), path: undefined },
    clips: (j.clips || []).map(({ src, ...c }) => c),
  };
}

function allowedUrl(url) {
  try {
    const u = new URL(url.includes('://') ? url : `https://${url}`);
    const h = u.hostname.toLowerCase();
    return h.includes('youtube.com') || h === 'youtu.be' || h.includes('twitch.tv') || h.includes('kick.com');
  } catch {
    return false;
  }
}

function platformKey(url) {
  const s = String(url || '').toLowerCase();
  if (s.includes('youtube') || s.includes('youtu.be')) return 'youtube';
  if (s.includes('twitch')) return 'twitch';
  if (s.includes('kick')) return 'kick';
  return '';
}

function buildCreator(body) {
  const id = uid('c');
  const channels = {};
  if (body.channels && typeof body.channels === 'object') {
    for (const [k, v] of Object.entries(body.channels)) {
      if (['youtube', 'twitch', 'kick'].includes(k) && String(v || '').trim()) {
        channels[k] = String(v).trim();
      }
    }
  }
  const ch = String(body.channel || '').trim() || Object.values(channels)[0] || '';
  if (ch && platformKey(ch) && !channels[platformKey(ch)]) {
    channels[platformKey(ch)] = ch;
  }
  return {
    id,
    name: String(body.name || 'Creator').trim().slice(0, 60) || 'Creator',
    channel: ch,
    channels,
    profiles: {},
    style: body.style || 'bounce',
    layout: body.layout || 'blur',
    captions: body.captions ?? true,
    min_len: Number(body.min_len ?? 15),
    max_len: Number(body.max_len ?? 60),
    max_clips: Number(body.max_clips ?? 6),
    min_score: Number(body.min_score ?? 80),
    auto_watch: Boolean(body.auto_watch),
    buffer_min: Number(body.buffer_min ?? 20),
    live_per_hour: Number(body.live_per_hour ?? 4),
    ai_every_min: Number(body.ai_every_min ?? 3),
    ai_only_on_spike: body.ai_only_on_spike ?? true,
    auto_jump_pct: Number(body.auto_jump_pct ?? 60),
    decide_mode: body.decide_mode || 'both',
    must_clip_min: Number(body.must_clip_min ?? 0),
    min_gap_min: Number(body.min_gap_min ?? 2),
    game: String(body.game || ''),
    hook_text: String(body.hook_text || ''),
    description_text: String(body.description_text || ''),
    trigger_words: String(body.trigger_words ?? 'clip that, clip it'),
    autopost: Boolean(body.autopost),
    accounts: Array.isArray(body.accounts) ? body.accounts : [],
    post_min_score: Number(body.post_min_score ?? 75),
    post_gap_min: Number(body.post_gap_min ?? 45),
    daily_cap: Number(body.daily_cap ?? 6),
    privacy: body.privacy || 'public',
    post_footer: String(body.post_footer || ''),
    rate_per_1k: Number(body.rate_per_1k ?? 0),
    live_review: Boolean(body.live_review),
    live_review_min: Number(body.live_review_min ?? 10),
    live_review_focus: String(body.live_review_focus || ''),
    lang: body.lang || 'en',
    campaigns: [],
    campaign_keys: Array.isArray(body.campaign_keys) ? body.campaign_keys : [],
    campaign_use: String(body.campaign_use || ''),
    campaign_name: '',
    campaign_url: '',
    template: String(body.template || ''),
    cam: body.cam || null,
    cam_auto: Boolean(body.cam_auto),
    cam_none: Boolean(body.cam_none),
    cap_lang: String(body.cap_lang || ''),
    quality: Number(body.quality ?? 720),
    live_job: null,
    log: [{ t: nowSec(), msg: 'Workspace created' }],
  };
}

function createSampleClips(jid, title, options = {}) {
  const style = options.style || 'bounce';
  const layout = options.layout || 'blur';
  const count = Math.min(3, Math.max(1, Number(options.max_clips || 2)));
  const hooks = [
    options.hook_text || 'Wait for the ending 😭',
    'Nobody saw this coming',
    'Best moment of the stream',
  ];
  const clips = [];
  for (let i = 0; i < count; i++) {
    const cid = `clip${i + 1}`;
    const start = i * 45 + 12;
    const end = start + 28;
    clips.push({
      id: cid,
      status: 'done',
      title: `${title} — Highlight #${i + 1}`,
      hook: hooks[i % hooks.length],
      description: options.description_text || 'Clipped with PeakCut.',
      hashtags: ['clips', 'shorts', 'viral'],
      score: 92 - i * 4,
      start,
      end,
      duration: end - start,
      style,
      layout,
      template: options.template || state.defaultTemplate,
      file: `${cid}.mp4`,
      cover: `${cid}.jpg`,
      version: 1,
      made_at: nowSec(),
      posts: {},
    });
  }
  return clips;
}

function enqueueJob(source, options = {}, creatorId = null) {
  const jid = uid('job');
  const title = source.title || source.name || source.url || 'Uploaded video';
  const job = {
    id: jid,
    kind: 'vod',
    status: 'queued',
    stage: 'Waiting in queue',
    progress: 0.05,
    error: null,
    title,
    uploader: source.uploader || (creatorId ? state.creators.get(creatorId)?.name || '' : ''),
    duration: source.duration || 185,
    creator: creatorId,
    campaign: options.campaign || '',
    created: nowSec(),
    source,
    options,
    clips: [],
    thumb: true,
    thumbUrl: '/brand/demo-hype.jpg',
  };
  state.jobs.set(jid, job);
  bump();

  // Progress job in memory so the UI displays live pipeline stages and finished clips
  setTimeout(() => {
    const cur = state.jobs.get(jid);
    if (!cur || cur.status === 'cancelled') return;
    cur.status = 'running';
    cur.stage = 'Transcribing speech';
    cur.progress = 0.45;
    bump();
  }, 500);

  setTimeout(() => {
    const cur = state.jobs.get(jid);
    if (!cur || cur.status === 'cancelled') return;
    cur.stage = 'Rendering captioned clips';
    cur.progress = 0.8;
    bump();
  }, 1100);

  setTimeout(() => {
    const cur = state.jobs.get(jid);
    if (!cur || cur.status === 'cancelled') return;
    cur.status = 'done';
    cur.stage = 'Done';
    cur.progress = 1.0;
    cur.clips = createSampleClips(jid, cur.title, cur.options);
    state.notifications.unshift({
      id: Date.now(),
      t: nowSec(),
      kind: 'clips',
      title: `${cur.clips.length} clips ready`,
      body: cur.title,
      link: '/app/library',
      read: false,
    });
    bump();
  }, 1800);

  return job;
}

// -----------------------------------------------------------------------------
// Static HTML pages & assets (keep iframe-friendly headers)
// -----------------------------------------------------------------------------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function sendHtml(res, filename, cacheControl = 'private, no-cache') {
  const filePath = path.join(WEB, filename);
  if (!fs.existsSync(filePath)) return res.status(404).send('Not Found');
  res.setHeader('Cache-Control', cacheControl);
  return res.sendFile(filePath);
}

app.get('/', (req, res) => {
  if (!ACCOUNTS) {
    return res.redirect(302, '/app');
  }
  const f = path.join(WEB, 'landing.html');
  const html = fs.readFileSync(f, 'utf-8').replaceAll('{{SITE}}', PUBLIC_URL);
  return res.type('html').send(html);
});

app.get('/landing', (req, res) => {
  const f = path.join(WEB, 'landing.html');
  const html = fs.readFileSync(f, 'utf-8').replaceAll('{{SITE}}', PUBLIC_URL);
  return res.type('html').send(html);
});

app.get(/^\/app(\/.*)?$/, (req, res) => sendHtml(res, 'index.html'));
app.get(['/login', '/signup'], (req, res) => {
  if (!ACCOUNTS) return res.redirect(302, '/app');
  return sendHtml(res, 'auth.html', 'public, no-cache');
});
app.get('/reset', (req, res) => sendHtml(res, 'reset.html', 'public, no-cache'));
app.get(/^\/admin(\/.*)?$/, (req, res) => sendHtml(res, 'admin.html'));
app.get('/whats-new', (req, res) => res.redirect(303, '/app/updates'));

const LEGAL_PAGES = {
  privacy: ['Privacy Policy', 'How PeakCut collects, uses and protects your data.'],
  terms: ['Terms of Service', 'The terms for using PeakCut.'],
  'acceptable-use': ['Acceptable Use Policy', 'What you may and may not do with PeakCut.'],
  'data-deletion': ['Data deletion', 'How to remove your connected accounts and delete your PeakCut data.'],
};
app.get(['/privacy', '/terms', '/acceptable-use', '/data-deletion'], (req, res) => {
  const page = req.path.replace(/^\/+/, '');
  const [title, desc] = LEGAL_PAGES[page] || ['Legal', 'PeakCut'];
  let html = fs.readFileSync(path.join(WEB, 'legal.html'), 'utf-8');
  const replacements = {
    '{{CONTACT}}': process.env.PEAKCUT_CONTACT_EMAIL || 'the contact details on our website',
    '{{PAGE}}': page,
    '{{PAGE_PATH}}': page,
    '{{SITE}}': PUBLIC_URL,
    '{{NAME}}': process.env.PEAKCUT_LEGAL_NAME || 'PeakCut',
    '{{LAW}}': process.env.PEAKCUT_LEGAL_COUNTRY ? `the laws of ${process.env.PEAKCUT_LEGAL_COUNTRY}` : 'applicable law',
    '{{TITLE}}': title,
    '{{DESC}}': desc,
    '{{EXPIRY}}': '',
  };
  for (const [k, v] of Object.entries(replacements)) {
    html = html.replaceAll(k, v);
  }
  res.type('html').send(html);
});

app.get('/brand/:name', (req, res) => {
  const name = req.params.name;
  if (!/^[\w-]+\.(svg|png|ico|webp|jpg|mp4)$/.test(name)) return res.status(404).end();
  const target = path.join(WEB, 'brand', name);
  if (!fs.existsSync(target)) return res.status(404).end();
  return res.sendFile(target);
});

app.get('/assets/:name', (req, res) => {
  const name = req.params.name;
  if (!/^[\w-]+\.js$/.test(name)) return res.status(404).end();
  const target = path.join(WEB, name);
  if (!fs.existsSync(target)) return res.status(404).end();
  return res.type('text/javascript').sendFile(target);
});

app.get('/fonts/:name', (req, res) => {
  const name = req.params.name;
  if (!Object.values(FONTS).includes(name)) return res.status(404).send('No such font');
  const target = path.join(FONTS_DIR, name);
  if (!fs.existsSync(target)) return res.status(404).send('No such font');
  return res.type('font/ttf').sendFile(target);
});

app.get('/favicon.ico', (req, res) => res.redirect(308, '/brand/favicon.svg'));
app.get('/healthz', (req, res) => res.json({ ok: true }));
app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /api/\n`);
});

// -----------------------------------------------------------------------------
// Core API Routes (In-memory)
// -----------------------------------------------------------------------------
app.get('/api/public', (req, res) => {
  res.json({ google: false, mail: false, verify_email: false });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: state.user });
});

app.get('/api/status', (req, res) => {
  res.json({
    user: state.user,
    update: null,
    updater: null,
    updated: null,
    accounts: ACCOUNTS,
    disk_full: false,
    no_ffmpeg: false,
    links: {
      repo: 'https://github.com/champion0pq-droid/PeakCut',
      follow: '',
    },
    ai: aiBrief(),
    unread: state.notifications.filter((n) => !n.read).length,
    tour: !state.settings.tour_done,
    ask_rating: false,
    youtube: false,
    connect: { youtube: false, instagram: false, tiktok: false },
    open: { youtube: false, instagram: false, tiktok: false },
    max_upload_mb: 500,
    upload_part_mb: 40,
    max_batch: 5,
    styles: STYLES,
    layouts: LAYOUTS,
    speech: {
      en: { label: 'English', size_mb: 480, state: 'ready' },
      ar: { label: 'Arabic', size_mb: 107, state: 'missing' },
    },
    cap_langs: CAP_LANGS,
    waiting_posts: state.posts.filter((p) => p.status === 'scheduled' || p.status === 'posting').length,
    posted_posts: state.posts.filter((p) => p.status === 'posted').length,
    release: RELEASE,
  });
});

app.get('/api/sync', (req, res) => {
  const token = syncToken();
  if (req.query.v && req.query.v === token) {
    return res.json({ v: token });
  }
  res.json({
    v: token,
    jobs: Array.from(state.jobs.values()).sort((a, b) => b.created - a.created).map(publicJob),
    creators: Array.from(state.creators.values()).map(creatorRow),
    accounts: state.accounts,
    ai: aiBrief(),
    unread: state.notifications.filter((n) => !n.read).length,
  });
});

// ---- AI Settings & Real Outbound AI Integration ----------------------------
app.get('/api/ai', (req, res) => {
  res.json(aiPublic());
});

app.put('/api/ai', (req, res) => {
  const body = req.body || {};
  const p = AI_ALIASES[String(body.provider || '').trim().toLowerCase()] || String(body.provider || '').trim().toLowerCase();
  if (!PROVIDERS[p]) return res.status(400).json({ detail: 'Choose one of the AI services in the list.' });
  const rawModels = Array.isArray(body.models) ? body.models : String(body.models || '').split(',');
  const models = rawModels.map((m) => String(m).trim()).filter(Boolean).slice(0, 5);
  if (!models.length) return res.status(400).json({ detail: 'Enter the model to use.' });
  const address = String(body.base_url || '').trim().replace(/\/+$/, '');
  const k = body.remove_key ? '' : (body.key && String(body.key).trim()) ? String(body.key).trim() : (state.ai.provider === p ? state.ai.key : '');
  if (!k && !NO_KEY_PROVIDERS.has(p)) {
    return res.status(400).json({ detail: 'Paste the key for this service.' });
  }
  state.ai.provider = p;
  state.ai.models = models;
  state.ai.base_url = address;
  state.ai.key = k;
  state.ai.problem = '';
  bump();
  res.json(aiPublic());
});

app.delete('/api/ai/key', (req, res) => {
  state.ai.key = '';
  state.ai.problem = '';
  bump();
  res.json(aiPublic());
});

app.post('/api/ai/models', async (req, res) => {
  const body = req.body || {};
  const p = AI_ALIASES[String(body.provider || state.ai.provider).toLowerCase()] || String(body.provider || state.ai.provider).toLowerCase();
  const k = String(body.key || '').trim() || (state.ai.provider === p ? state.ai.key : '');
  const base = String(body.base_url || '').trim().replace(/\/+$/, '') || PROVIDERS[p]?.[1] || '';
  if (!PROVIDERS[p] || !base) return res.status(400).json({ detail: 'Choose an AI provider and address first.' });
  try {
    const how = PROVIDERS[p][2];
    let resp;
    if (how === 'gemini') {
      resp = await fetch(`${base}?pageSize=100`, { headers: { 'x-goog-api-key': k } });
    } else if (how === 'anthropic') {
      resp = await fetch(`${base}/models?limit=100`, { headers: { 'x-api-key': k, 'anthropic-version': '2023-06-01' } });
    } else {
      resp = await fetch(`${base}/models`, { headers: k ? { Authorization: `Bearer ${k}` } : {} });
    }
    if (!resp.ok) {
      return res.status(502).json({ detail: `The service returned HTTP ${resp.status}. Check your API key.` });
    }
    const data = await resp.json();
    let models = [];
    if (how === 'gemini') {
      models = (data.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => String(m.name || '').split('/').pop())
        .filter(Boolean);
    } else {
      const list = Array.isArray(data) ? data : (data.data || []);
      models = list.map((m) => m.id).filter(Boolean);
    }
    res.json({ models: models.slice(0, 100) });
  } catch (err) {
    res.status(502).json({ detail: err.message || 'Could not fetch models.' });
  }
});

async function callAiText(prompt) {
  const { provider, models, base_url, key } = state.ai;
  const info = PROVIDERS[provider];
  if (!info || !models.length) throw new Error('AI is not configured.');
  const base = base_url || info[1];
  const how = info[2];
  const model = models[0];
  if (how === 'gemini') {
    const resp = await fetch(`${base}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!resp.ok) throw new Error(`Gemini HTTP ${resp.status}`);
    const data = await resp.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const tokens = (data.usageMetadata?.totalTokenCount) || 50;
    state.ai.usageLog.unshift({ t: nowSec(), tokens, purpose: 'AI call', where: model, creator_name: '' });
    return { text, model };
  }
  const resp = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
    body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], max_tokens: 200 }),
  });
  if (!resp.ok) throw new Error(`AI HTTP ${resp.status}`);
  const data = await resp.json();
  const text = data.choices?.[0]?.message?.content || '';
  const tokens = data.usage?.total_tokens || 50;
  state.ai.usageLog.unshift({ t: nowSec(), tokens, purpose: 'AI call', where: model, creator_name: '' });
  return { text, model };
}

app.post('/api/ai/test', async (req, res) => {
  if (!aiReady()) return res.status(400).json({ detail: 'Configure an AI provider and key first.' });
  try {
    const { text, model } = await callAiText('Reply with only the word OK.');
    state.ai.problem = '';
    bump();
    res.json({ ok: true, model, reply: text.slice(0, 60) });
  } catch (err) {
    res.status(502).json({ detail: err.message || 'The AI did not answer. Check the key and model.' });
  }
});

app.get('/api/usage', (req, res) => {
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.now() - (29 - i) * 86400 * 1000).toISOString().slice(0, 10);
    return { day: d, tokens: 0, calls: 0 };
  });
  const byDay = new Map(days.map((d) => [d.day, d]));
  for (const u of state.ai.usageLog) {
    const day = new Date(u.t * 1000).toISOString().slice(0, 10);
    if (byDay.has(day)) {
      byDay.get(day).tokens += u.tokens;
      byDay.get(day).calls += 1;
    }
  }
  res.json({
    ...aiBrief(),
    calls_total: state.ai.usageLog.length,
    tokens_total: state.ai.usageLog.reduce((s, u) => s + u.tokens, 0),
    daily: days,
    by_purpose: state.ai.usageLog.length ? [['AI calls', state.ai.usageLog.reduce((s, u) => s + u.tokens, 0), state.ai.usageLog.length]] : [],
    by_creator: [],
    recent: state.ai.usageLog.slice(0, 60),
  });
});

// ---- Templates --------------------------------------------------------------
app.get('/api/templates', (req, res) => res.json(templatesPayload()));
app.post('/api/templates', (req, res) => {
  const b = req.body || {};
  const id = uid('t').slice(0, 10);
  state.ownTemplates.push({
    id,
    name: String(b.name || 'My style').trim().slice(0, 40) || 'My style',
    hq: false,
    look: makeLook(b.look?.cap, b.look?.layout || 'blur', b.look?.hook, b.look?.cam || null),
  });
  if (b.default) state.defaultTemplate = id;
  bump();
  res.json({ ...templatesPayload(), saved: id });
});
app.put('/api/templates/:tid', (req, res) => {
  const t = state.ownTemplates.find((x) => x.id === req.params.tid);
  if (!t) return res.status(404).json({ detail: 'That style is not there any more.' });
  if (req.body?.name) t.name = String(req.body.name).trim().slice(0, 40);
  if (req.body?.look) t.look = { ...t.look, ...req.body.look };
  bump();
  res.json({ ...templatesPayload(), saved: t.id });
});
app.delete('/api/templates/:tid', (req, res) => {
  const idx = state.ownTemplates.findIndex((x) => x.id === req.params.tid);
  if (idx === -1) return res.status(404).json({ detail: 'That style is not there any more.' });
  state.ownTemplates.splice(idx, 1);
  if (state.defaultTemplate === req.params.tid) state.defaultTemplate = 'b-bounce';
  bump();
  res.json(templatesPayload());
});
app.post('/api/templates/:tid/default', (req, res) => {
  const exists = BUILTIN_TEMPLATES.some((x) => x.id === req.params.tid) || state.ownTemplates.some((x) => x.id === req.params.tid);
  if (!exists) return res.status(404).json({ detail: 'That style is not there any more.' });
  state.defaultTemplate = req.params.tid;
  bump();
  res.json(templatesPayload());
});
app.get('/api/templates/sample.mp4', (req, res) => res.sendFile(path.join(WEB, 'brand', 'demo-hype.mp4')));
app.get('/api/templates/sample.jpg', (req, res) => res.sendFile(path.join(WEB, 'brand', 'demo-hype.jpg')));
app.get('/api/templates/sample.blur.jpg', (req, res) => res.sendFile(path.join(WEB, 'brand', 'demo-hype.jpg')));
app.get('/api/templates/videos', (req, res) => {
  const videos = Array.from(state.jobs.values()).map((j) => ({
    id: j.id,
    title: j.title,
    kind: j.kind,
    streamer: j.uploader || '',
    created: j.created,
    picked: false,
    live: j.status === 'live',
    thumb: j.thumbUrl || '/brand/demo-hype.jpg',
  }));
  res.json({ videos });
});
app.post('/api/templates/sample/cam', (req, res) => res.json({ ...templatesPayload(), found: false }));
app.post('/api/templates/videos/:jid', (req, res) => res.json(templatesPayload()));

// ---- Creators ---------------------------------------------------------------
app.get('/api/creators', (req, res) => {
  res.json(Array.from(state.creators.values()).map(creatorRow));
});
app.post('/api/creators', (req, res) => {
  const c = buildCreator(req.body || {});
  state.creators.set(c.id, c);
  bump();
  res.json(creatorRow(c));
});
app.put('/api/creators/:cid', (req, res) => {
  const c = state.creators.get(req.params.cid);
  if (!c) return res.status(404).json({ detail: 'No such streamer' });
  Object.assign(c, req.body || {});
  bump();
  res.json(creatorRow(c));
});
app.delete('/api/creators/:cid', (req, res) => {
  if (!state.creators.has(req.params.cid)) return res.status(404).json({ detail: 'No such streamer' });
  state.creators.delete(req.params.cid);
  bump();
  res.json({ ok: true });
});
app.post('/api/creators/:cid/live', (req, res) => {
  const c = state.creators.get(req.params.cid);
  if (!c) return res.status(404).json({ detail: 'No such streamer' });
  const job = enqueueJob({ type: 'url', url: c.channel, name: `${c.name} live stream` }, {}, c.id);
  job.kind = 'live';
  c.live_job = job.id;
  bump();
  res.json(publicJob(job));
});
app.post('/api/live/:jid/stop', (req, res) => {
  const job = state.jobs.get(req.params.jid);
  if (!job) return res.status(404).json({ detail: 'This recording has already ended' });
  if (job.creator && state.creators.has(job.creator)) {
    state.creators.get(job.creator).live_job = null;
  }
  job.status = 'done';
  bump();
  res.json({ ok: true });
});
app.post('/api/live/:jid/clip', (req, res) => {
  const job = state.jobs.get(req.params.jid);
  if (!job) return res.status(404).json({ detail: 'This recording has already ended' });
  const cid = `clip${(job.clips?.length || 0) + 1}`;
  job.clips = job.clips || [];
  job.clips.push({
    id: cid, status: 'done', title: `${job.title} — Live clip`, hook: 'Live highlight!',
    description: 'Clipped live with PeakCut.', hashtags: ['live', 'clips'], score: 88,
    start: 0, end: Number(req.body?.seconds || 30), duration: Number(req.body?.seconds || 30),
    style: 'bounce', layout: 'blur', template: state.defaultTemplate,
    file: `${cid}.mp4`, cover: `${cid}.jpg`, version: 1, made_at: nowSec(), posts: {},
  });
  bump();
  res.json({ ok: true });
});
app.post('/api/creators/:cid/cam/find', (req, res) => {
  const c = state.creators.get(req.params.cid);
  if (!c) return res.status(404).json({ detail: 'No such streamer' });
  res.json({ creator: creatorRow(c), found: false });
});
app.get('/api/creators/:cid/avatar', (req, res) => res.status(404).end());
app.get('/api/creators/:cid/cam-frame.jpg', (req, res) => res.sendFile(path.join(WEB, 'brand', 'demo-hype.jpg')));

app.get('/api/channel-preview', (req, res) => {
  const raw = String(req.query.url || '').trim();
  if (!raw || !allowedUrl(raw)) {
    return res.status(400).json({ detail: 'Paste a YouTube, Twitch or Kick channel link.' });
  }
  const slug = raw.replace(/\/+$/, '').split('/').pop() || 'Creator';
  res.json({
    name: slug.replace(/^@/, ''),
    channel: raw,
    platform: platformKey(raw),
    live: false,
    pic: '',
  });
});

// ---- Jobs, Preview, Uploads, Clips, Media -----------------------------------
app.get('/api/jobs', (req, res) => {
  res.json(Array.from(state.jobs.values()).sort((a, b) => b.created - a.created).map(publicJob));
});
app.get('/api/jobs/:jid', (req, res) => {
  const job = state.jobs.get(req.params.jid);
  if (!job) return res.status(404).json({ detail: 'No such video' });
  res.json(publicJob(job));
});
app.get('/api/preview', (req, res) => {
  const url = String(req.query.url || '').trim();
  if (!allowedUrl(url)) {
    return res.status(400).json({ detail: 'Paste a full link to a YouTube, Twitch or Kick video.' });
  }
  res.json({
    url,
    title: `${platformKey(url).toUpperCase() || 'Video'} Stream Highlight`,
    uploader: 'Creator',
    duration: 320,
    thumb: '/brand/demo-hype.jpg',
  });
});
app.post('/api/jobs', (req, res) => {
  const body = req.body || {};
  const url = String(body.url || '').trim();
  if (!allowedUrl(url)) {
    return res.status(400).json({ detail: 'Paste a full link to a YouTube, Twitch or Kick video.' });
  }
  const job = enqueueJob({ type: 'url', url, name: url }, body.options || {}, body.creator || null);
  res.json(publicJob(job));
});

app.post('/api/upload', uploadMem.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ detail: 'Select a video file.' });
  let opts = {};
  try { opts = JSON.parse(req.body?.options || '{}'); } catch {}
  const job = enqueueJob({ type: 'file', name: req.file.originalname || 'upload.mp4', title: req.file.originalname }, opts, req.body?.creator || null);
  res.json(publicJob(job));
});

app.post('/api/upload/start', (req, res) => {
  const b = req.body || {};
  const id = crypto.randomBytes(12).toString('hex');
  const part = 40 * 1024 * 1024;
  const size = Number(b.size || 0);
  const parts = Math.max(1, Math.ceil(size / part));
  state.uploads.set(id, { id, name: b.name || 'video.mp4', size, part, parts, options: b.options || {}, creator: b.creator || null });
  res.json({ id, part, parts });
});
app.put('/api/upload/:upid/:n', express.raw({ type: '*/*', limit: '50mb' }), (req, res) => {
  if (!state.uploads.has(req.params.upid)) return res.status(404).json({ detail: 'No such upload' });
  res.json({ ok: true, n: Number(req.params.n) });
});
app.post('/api/upload/:upid/finish', (req, res) => {
  const meta = state.uploads.get(req.params.upid);
  if (!meta) return res.status(404).json({ detail: 'This upload has expired.' });
  state.uploads.delete(req.params.upid);
  const job = enqueueJob({ type: 'file', name: meta.name, title: meta.name }, meta.options, meta.creator);
  res.json(publicJob(job));
});
app.delete('/api/upload/:upid', (req, res) => {
  state.uploads.delete(req.params.upid);
  res.json({ ok: true });
});

app.post('/api/jobs/:jid/cancel', (req, res) => {
  const job = state.jobs.get(req.params.jid);
  if (!job) return res.status(404).json({ detail: 'No such video' });
  job.status = 'cancelled';
  job.stage = 'Cancelled';
  bump();
  res.json(publicJob(job));
});
app.post('/api/jobs/:jid/clip-anyway', (req, res) => {
  const job = state.jobs.get(req.params.jid);
  if (!job) return res.status(404).json({ detail: 'No such video' });
  job.status = 'done';
  job.clips = createSampleClips(job.id, job.title, job.options);
  bump();
  res.json(publicJob(job));
});
app.delete('/api/jobs/:jid', (req, res) => {
  state.jobs.delete(req.params.jid);
  bump();
  res.json({ ok: true });
});

app.post('/api/jobs/:jid/clips/:cid/render', (req, res) => {
  const job = state.jobs.get(req.params.jid);
  const clip = job?.clips.find((c) => c.id === req.params.cid);
  if (!clip) return res.status(404).json({ detail: 'No such clip' });
  Object.assign(clip, req.body || {});
  clip.version = (clip.version || 1) + 1;
  bump();
  res.json(publicJob(job));
});
app.patch('/api/jobs/:jid/clips/:cid', (req, res) => {
  const job = state.jobs.get(req.params.jid);
  const clip = job?.clips.find((c) => c.id === req.params.cid);
  if (!clip) return res.status(404).json({ detail: 'No such clip' });
  Object.assign(clip, req.body || {});
  bump();
  res.json(publicJob(job));
});
app.put('/api/jobs/:jid/clips/:cid/text', (req, res) => {
  const job = state.jobs.get(req.params.jid);
  const clip = job?.clips.find((c) => c.id === req.params.cid);
  if (!clip) return res.status(404).json({ detail: 'No such clip' });
  Object.assign(clip, req.body || {});
  bump();
  res.json(publicJob(job));
});
app.post('/api/jobs/:jid/clips/:cid/write', async (req, res) => {
  const job = state.jobs.get(req.params.jid);
  const clip = job?.clips.find((c) => c.id === req.params.cid);
  if (!clip) return res.status(404).json({ detail: 'No such clip' });
  if (aiReady()) {
    try {
      const { text } = await callAiText(
        `Write a catchy short-form video title, 1-sentence description, and 3 hashtags for a clip titled "${clip.title}". Return JSON with keys title, description, hashtags (array of strings without #).`
      );
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        return res.json({
          title: String(parsed.title || clip.title).slice(0, 100),
          description: String(parsed.description || clip.description).slice(0, 300),
          hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags.map((h) => String(h).replace(/^#+/, '')) : ['clips', 'shorts'],
        });
      }
    } catch {
      // Fallback below
    }
  }
  res.json({
    title: `${clip.hook || clip.title}`,
    description: 'Watch until the end!',
    hashtags: ['clips', 'shorts', 'highlights'],
  });
});
app.post('/api/jobs/:jid/clips/:cid/copy', (req, res) => {
  const job = state.jobs.get(req.params.jid);
  const clip = job?.clips.find((c) => c.id === req.params.cid);
  if (!clip) return res.status(404).json({ detail: 'No such clip' });
  const newClip = { ...clip, id: uid('clip'), ...(req.body || {}), made_at: nowSec(), posts: {} };
  job.clips.push(newClip);
  bump();
  res.json({ job: publicJob(job), clip: newClip });
});
app.delete('/api/jobs/:jid/clips/:cid', (req, res) => {
  const job = state.jobs.get(req.params.jid);
  if (!job) return res.status(404).json({ detail: 'No such video' });
  job.clips = job.clips.filter((c) => c.id !== req.params.cid);
  bump();
  res.json({ ok: true });
});
app.post('/api/bulk/delete', (req, res) => {
  const { videos = [], clips = [] } = req.body || {};
  for (const jid of videos) state.jobs.delete(jid);
  for (const [jid, cid] of clips) {
    const j = state.jobs.get(jid);
    if (j) j.clips = j.clips.filter((c) => c.id !== cid);
  }
  bump();
  res.json({ ok: true });
});

app.get('/media/:jid/:name', (req, res) => {
  const name = req.params.name;
  if (!/^[\w-]+\.(mp4|jpg)$/.test(name)) return res.status(404).end();
  const isImg = name.endsWith('.jpg');
  const demo = name.includes('2') ? 'demo-bounce' : name.includes('3') ? 'demo-clean' : 'demo-hype';
  const file = path.join(WEB, 'brand', `${demo}.${isImg ? 'jpg' : 'mp4'}`);
  if (!fs.existsSync(file)) return res.status(404).end();
  if (req.query.download) res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  return res.sendFile(file);
});

// ---- Discover, Campaigns, Rising, Overview, Schedule, Settings ------------
app.get('/api/discover/famous', (req, res) => {
  const streamers = FAMOUS_STREAMERS.map(([name, group, ch]) => {
    const channels = {};
    for (const [p, h] of Object.entries(ch)) {
      channels[p] = p === 'twitch' ? `https://www.twitch.tv/${h}` : p === 'kick' ? `https://kick.com/${h}` : `https://www.youtube.com/${h}`;
    }
    return {
      key: `famous:${name.toLowerCase().replace(/\s+/g, '')}`,
      name,
      group,
      channels,
      followers: null,
      pic: '',
      cover: '',
      live: null,
    };
  });
  res.json({ streamers, groups: DISCOVER_GROUPS, max_live: 10 });
});
app.get('/api/discover/live', (req, res) => res.json({ streams: [], langs: DISCOVER_LANGS }));
app.get('/api/discover/gta', (req, res) => res.json({ streams: [] }));
app.get('/api/discover/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const matches = FAMOUS_STREAMERS.filter(([name]) => name.toLowerCase().includes(q)).map(([name, group, ch]) => ({
    key: `famous:${name.toLowerCase().replace(/\s+/g, '')}`,
    name,
    group,
    channels: Object.fromEntries(Object.entries(ch).map(([p, h]) => [p, p === 'twitch' ? `https://www.twitch.tv/${h}` : p === 'kick' ? `https://kick.com/${h}` : `https://www.youtube.com/${h}`])),
    followers: null,
    pic: '',
    cover: '',
    live: null,
  }));
  res.json({ results: matches });
});
app.get('/api/discover/img', (req, res) => res.status(404).end());
app.post('/api/discover/follow', (req, res) => {
  const b = req.body || {};
  const c = buildCreator({ name: b.name, channels: b.channels || {}, auto_watch: b.record !== false });
  state.creators.set(c.id, c);
  bump();
  res.json({ creator: creatorRow(c), existed: false, recording: false, waiting_for: '' });
});

app.get('/api/campaigns', (req, res) => res.json({ campaigns: [], source: 'Content Rewards' }));
app.get('/api/campaigns/:camp', (req, res) => res.status(404).json({ detail: 'Campaign not found' }));
app.get('/api/my-campaigns', (req, res) => res.json({ campaigns: state.campaigns, usage: {} }));
app.post('/api/my-campaigns', (req, res) => {
  const b = req.body || {};
  const key = uid('camp');
  const camp = {
    key,
    name: String(b.name || 'My campaign').trim(),
    url: String(b.url || ''),
    rate: Number(b.rate || 0),
    brief: String(b.brief || ''),
    hashtags: [],
    logo: '',
    ready: true,
    color: state.campaigns.length % 6,
  };
  state.campaigns.push(camp);
  bump();
  res.json({ campaign: camp, campaigns: state.campaigns, tags: [] });
});
app.put('/api/my-campaigns/:key', (req, res) => {
  const camp = state.campaigns.find((c) => c.key === req.params.key);
  if (!camp) return res.status(404).json({ detail: 'Campaign not found' });
  Object.assign(camp, req.body || {});
  bump();
  res.json({ campaign: camp, campaigns: state.campaigns, tags: [] });
});
app.delete('/api/my-campaigns/:key', (req, res) => {
  const idx = state.campaigns.findIndex((c) => c.key === req.params.key);
  if (idx === -1) return res.status(404).json({ detail: 'Campaign not found' });
  const [removed] = state.campaigns.splice(idx, 1);
  bump();
  res.json({ campaign: removed, campaigns: state.campaigns });
});

app.get('/api/rising', (req, res) => res.json({ videos: [], channels: 0, failed: [], without: [] }));

app.get('/api/overview', (req, res) => {
  const days = Array.from({ length: 14 }, (_, i) => ({
    day: new Date(Date.now() - (13 - i) * 86400 * 1000).toISOString().slice(0, 10),
    clips: 0,
    posted: 0,
    views: 0,
  }));
  const byDay = new Map(days.map((d) => [d.day, d]));
  const allJobs = Array.from(state.jobs.values());
  for (const j of allJobs) {
    for (const k of j.clips || []) {
      const day = new Date((k.made_at || j.created) * 1000).toISOString().slice(0, 10);
      if (k.status === 'done' && byDay.has(day)) byDay.get(day).clips += 1;
    }
  }
  const creatorStats = Array.from(state.creators.values()).map((c) => ({
    id: c.id,
    name: c.name,
    state: c.live_job ? 'recording' : c.auto_watch && c.channel ? 'waiting' : 'idle',
    autopost: Boolean(c.autopost && c.accounts?.length),
    clips_today: 0,
    clips_total: allJobs.filter((j) => j.creator === c.id).reduce((s, j) => s + (j.clips?.length || 0), 0),
    posted_today: 0,
    posted_total: 0,
    queued: 0,
    failed: 0,
    views: 0,
    earnings: 0,
  }));
  res.json({
    paused: state.settings.paused,
    creators: creatorStats,
    posts: state.posts,
    daily: days,
    alerts: Boolean(state.settings.discord_webhook || state.settings.telegram_token),
    recording: Array.from(state.creators.values()).filter((c) => c.live_job).length,
  });
});

app.get('/api/schedule', (req, res) => {
  res.json({
    posts: state.posts,
    paused: state.settings.paused,
    accounts: state.accounts,
    waiting: state.posts.filter((p) => p.status === 'scheduled' || p.status === 'posting').length,
    day_limit: state.settings.day_limit || 3,
  });
});
app.post('/api/posts', (req, res) => {
  const b = req.body || {};
  res.status(400).json({ detail: 'Connect a YouTube, Instagram, or TikTok account in Settings first.' });
});

app.get('/api/settings', (req, res) => res.json(state.settings));
app.put('/api/settings', (req, res) => {
  Object.assign(state.settings, req.body || {});
  bump();
  res.json(state.settings);
});
app.get('/api/accounts', (req, res) => res.json(state.accounts));
app.delete('/api/accounts/:aid', (req, res) => {
  state.accounts = state.accounts.filter((a) => a.id !== req.params.aid);
  bump();
  res.json({ ok: true });
});

app.get('/api/notifications', (req, res) => {
  res.json({
    unread: state.notifications.filter((n) => !n.read).length,
    items: state.notifications,
  });
});
app.post('/api/notifications/read', (req, res) => {
  state.notifications.forEach((n) => { n.read = true; });
  bump();
  res.json({ ok: true });
});

app.get('/api/storage', (req, res) => {
  res.json({
    path: '/app/applet/data',
    drive: '/',
    free_gb: 10.0,
    total_gb: 20.0,
    used_gb: 0.0,
    min_free_gb: 1.0,
    full: false,
    fixed: true,
    pending: '',
    local: false,
  });
});

app.get('/api/speech', (req, res) => {
  res.json({
    models: [
      { lang: 'en', label: 'English', size_mb: 480, credit: 'Parakeet TDT 0.6b v2 by NVIDIA (CC-BY-4.0)', state: 'ready', percent: 100, error: '', default: true },
      { lang: 'ar', label: 'Arabic', size_mb: 107, credit: 'FastConformer Arabic by NVIDIA (CC-BY-4.0)', state: 'missing', percent: 0, error: '', default: false },
    ],
  });
});

app.get('/api/apps', (req, res) => {
  res.json({
    youtube: { ready: false, id_label: 'Client ID', secret_label: 'Client secret', id_hint: '', redirect: `${PUBLIC_URL}/oauth/youtube/callback`, https: PUBLIC_URL.startsWith('https://'), from_dashboard: false, open: true },
    instagram: { ready: false, id_label: 'Instagram app ID', secret_label: 'Instagram app secret', id_hint: '', redirect: `${PUBLIC_URL}/oauth/instagram/callback`, https: PUBLIC_URL.startsWith('https://'), from_dashboard: false, open: true, config_label: 'Login configuration ID', facebook: false, config_hint: '' },
    tiktok: { ready: false, id_label: 'Client key', secret_label: 'Client secret', id_hint: '', redirect: `${PUBLIC_URL}/oauth/tiktok/callback`, https: PUBLIC_URL.startsWith('https://'), from_dashboard: false, open: true },
  });
});

app.get('/api/update', (req, res) => res.json({ doing: '', percent: 0, error: '', can: false, found: null }));

// ---- Remaining desktop/OAuth/admin routes cleanly stubbed -------------------
app.all(
  [
    /^\/api\/app(\/.*)?$/,
    /^\/api\/storage(\/.*)?$/,
    /^\/api\/update(\/.*)?$/,
    /^\/api\/speech(\/.*)?$/,
    /^\/oauth(\/.*)?$/,
    /^\/api\/admin(\/.*)?$/,
    '/api/auth/login',
    '/api/auth/signup',
    '/api/auth/logout',
  ],
  (req, res) => {
    res.status(501).json({
      error: 'Not yet migrated',
      detail: 'This feature is not available in the Node.js preview environment.',
    });
  }
);

app.listen(PORT, HOST, () => {
  console.log(`PeakCut listening on http://${HOST}:${PORT}`);
});
