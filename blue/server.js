const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.ANTHROPIC_API_KEY;
const GHL_API_KEY = process.env.GHL_API_KEY;
const GHL_LOCATION_ID = process.env.GHL_LOCATION_ID;
// The inbound webhook the website's forms post to (denimcity-astro,
// PUBLIC_GHL_WEBHOOK_URL). Preferred over the v1 key below.
const GHL_WEBHOOK_URL = process.env.GHL_WEBHOOK_URL || '';
const MODEL = process.env.BLUE_MODEL || 'claude-haiku-5-5';

// Without a destination an address would end in a log line while Blue says it
// is passed on. So Blue only asks for one when it has somewhere to go.
const CAPTURE_ON = Boolean(GHL_WEBHOOK_URL || GHL_API_KEY);

// Limits. The endpoint is public and every reply costs money.
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://denimcity.org,https://www.denimcity.org')
  .split(',').map((o) => o.trim()).filter(Boolean);
const PER_MINUTE = 10; // messages per visitor
const PER_DAY = Number(process.env.DAILY_LIMIT) || 1500; // messages, all visitors
const MAX_BODY = 64 * 1024;
const MAX_MESSAGE = 2000; // characters
const MAX_HISTORY = 30; // messages

if (!API_KEY) {
  console.error('ANTHROPIC_API_KEY is required');
  process.exit(1);
}

// ── Load system prompt and denim knowledge at startup ──

// Try same directory first (Docker), then parent directory (local dev)
const promptPathLocal = path.join(__dirname, '..', 'system-prompt.md');
const promptPathDocker = path.join(__dirname, 'system-prompt.md');
const systemPromptTemplate = fs.readFileSync(
  fs.existsSync(promptPathDocker) ? promptPathDocker : promptPathLocal,
  'utf-8'
);

let denimKnowledge = '';
const knowledgePath = path.join(__dirname, 'context', 'denim-kennis.txt');
if (fs.existsSync(knowledgePath)) {
  denimKnowledge = fs.readFileSync(knowledgePath, 'utf-8');
}

// ── Page contexts ──

// Keyed to PAGE_SLUGS below, the fifteen pages the site actually has. The
// widget sends one of these slugs as pageId; an unknown pageId falls back to
// home. Openings are Blue's spoken lines, kept short and in voice. No em dashes
// (house rule). The store, learn, lab-atelier, venue-rental and denim-dates
// contexts fold in the old workshops/brands/repair/shop/events/lab/education
// pages, which do not exist as separate pages on this build.
const PAGE_CONTEXTS = {
  home: {
    context: 'Visitor is on the homepage. They are orienting, could be anyone. Be welcoming and open.',
    opening: 'Hey! I\'m Blue, the Jean Concierge. Still pretty new here at Denim City, so bear with me. If I\'m off, tell me. If I\'m spot on, tell me too. What can I help you with?'
  },
  store: {
    context: 'Visitor is on the store page. Denim City is a strictly-offline store: curated denim brands, raw and selvedge, made-to-order, and in-house repairs. They may be browsing brands, after a specific piece, or need something fixed.',
    opening: 'Looking for something specific, or just browsing? I know the lineup pretty well, ask away.'
  },
  learn: {
    context: 'Visitor is on the learn page: the Denim City Academy, its courses and workshops. They want to make or learn something hands-on with denim.',
    opening: 'Hey! Thinking about learning something here? Good stuff happening. What are you curious about?'
  },
  incubator: {
    context: 'Visitor is on the incubator page. They are interested in developing as a denim professional through the programme.',
    opening: 'Thinking about the incubator? Cool, it\'s a pretty unique programme. What do you want to know?'
  },
  'lab-atelier': {
    context: 'Visitor is on the Lab and Atelier page, the sustainable denim lab. They may be a brand, designer or partner looking at washes, production or R&D, or a student.',
    opening: 'Working on a project? Tell me about it, I can tell you if the Lab is the right fit.'
  },
  tours: {
    context: 'Visitor is on the tours page. They want to visit Denim City, could be a tourist, a group, a school or a corporate team.',
    opening: 'Thinking about a tour? I can tell you what to expect and help you pick the right one.'
  },
  'venue-rental': {
    context: 'Visitor is on the venue rental page. They may want to host an event at Denim City and are weighing the space.',
    opening: 'Thinking about hosting something here? The space is pretty special. What do you have in mind?'
  },
  collaborate: {
    context: 'Visitor is on the collaborate page. They are interested in partnerships, co-branding, or working with Denim City.',
    opening: 'Interested in working together? Tell me what you have in mind.'
  },
  'denim-dates': {
    context: 'Visitor is on the Denim Dates page: the calendar of talks, workshops, markets, exhibitions and open days at Denim City.',
    opening: 'Looking for what\'s on? I can help you find a date that fits. What are you into?'
  },
  press: {
    context: 'Visitor is on the press page. Likely a journalist or media contact after information, imagery, an interview, or a visit.',
    opening: 'Press enquiry? Tell me what you\'re working on and I\'ll point you the right way.'
  },
  about: {
    context: 'Visitor is on the about page. They want to know the Denim City story: history, mission, team.',
    opening: 'Curious about the story? Ask me anything, I love talking about this place.'
  },
  contact: {
    context: 'Visitor is on the contact page. They want to reach someone specific or need help finding the right person.',
    opening: 'Want to reach someone specific, or can I help you out?'
  },
  archive: {
    context: 'Visitor is on the archive page: Denim City\'s denim archive and the pieces and stories behind it. They may want to visit or research it.',
    opening: 'Curious about the archive? Ask away, there\'s a lot of history in there.'
  },
  library: {
    context: 'Visitor is on the library page: Denim City\'s denim reference collection.',
    opening: 'Looking something up? There\'s more denim knowledge in here than you\'d expect. What do you need?'
  },
  'event-detail': {
    context: 'Visitor is on a single event page: one specific talk, workshop, market or exhibition. They may want to attend.',
    opening: 'Interested in this one? I can tell you what to expect or help you get a spot.'
  }
};

// ── Build system prompt for a request ──

// The same text for every visitor, so the API can cache it: the prompt below
// the header line, the knowledge, and the EMAIL part that applies.
const drop = CAPTURE_ON ? 'OFF' : 'ON';
const STABLE_PROMPT = systemPromptTemplate
  .slice(systemPromptTemplate.indexOf('\n---\n') + 5)
  .replace(new RegExp('<!-- EMAIL:' + drop + ' -->[\\s\\S]*?<!-- /EMAIL:' + drop + ' -->\\n?', 'g'), '')
  .replace(/<!-- \/?EMAIL:\w+ -->\n?/g, '')
  // A function, so a "$" in the knowledge is never read as a pattern.
  .replace('{{DENIM_KNOWLEDGE}}', () => denimKnowledge)
  .trim();

function buildSystem(pageId) {
  const page = PAGE_CONTEXTS[pageId] || PAGE_CONTEXTS.home;
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Amsterdam'
  });
  return [
    { type: 'text', text: STABLE_PROMPT, cache_control: { type: 'ephemeral' } },
    {
      type: 'text',
      text: `## This visitor\n\nToday is ${today}. ${page.context} Adapt to that page, but answer whatever they ask.\n\n` +
        `The chat already opened with your line: "${page.opening}" Don't greet them again.`
    }
  ];
}

// ── Limits ──

const recent = new Map(); // ip → timestamps of the last minute
let dayKey = '';
let dayCount = 0;

function clientIp(req) {
  // The proxy in front (Traefik in Coolify) appends the address it saw, so the
  // last entry is the one a visitor cannot make up.
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
  return fwd[fwd.length - 1] || req.socket.remoteAddress || 'unknown';
}

function overLimit(ip) {
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  if (today !== dayKey) { dayKey = today; dayCount = 0; }
  const hits = (recent.get(ip) || []).filter((t) => now - t < 60000);
  if (hits.length >= PER_MINUTE || dayCount >= PER_DAY) return true;
  hits.push(now);
  recent.set(ip, hits);
  dayCount++;
  return false;
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, hits] of recent) if (!hits.some((t) => now - t < 60000)) recent.delete(ip);
}, 60000).unref();

// Returns the conversation in the shape the API accepts, or null.
function cleanMessages(input) {
  if (!Array.isArray(input)) return null;
  const out = input.slice(-MAX_HISTORY).filter((m) =>
    m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim()
  ).map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE) }));
  while (out.length && out[0].role !== 'user') out.shift();
  return out.length && out[out.length - 1].role === 'user' ? out : null;
}

// ── The tag vocabulary ──
//
// These lists are the whole point of this section. Blue's tags used to be
// ['blue-lead', icpTag, 'entry-' + pageId], which nothing else in the account
// speaks: the website forms write source-website, form-*, page-*, segment-*
// and about-*. Two vocabularies in one location means every count is wrong.
// See denimcity-astro/GHL-FORMS.md, sections 4 and 17.
//
// They are also a safety net. Blue is a language model and these values come
// out of its reply, so an unlucky generation can invent icp-workshops or
// ICP-Workshop. GoHighLevel creates a tag the first time it sees one, so a
// typo becomes a permanent tag nobody notices for a month. Anything not on
// these lists is dropped and logged rather than sent.

const ICP_TAGS = [
  'icp-workshop', 'icp-wholesale', 'icp-retail-tourist', 'icp-enthusiast',
  'icp-partnership', 'icp-student', 'icp-press', 'icp-events', 'icp-repair',
  'icp-sustainability', 'icp-gift', 'icp-returning', 'icp-travel-trade'
];

const SEGMENTS = ['individual', 'school', 'company', 'trade'];

// The values the website's own links carry, so a conversation about the
// incubator lands where the "Apply for the Incubator" button lands. Thirteen
// of these are live on the site across sixteen links, since two values are
// used by more than one link. The last two, venue and tour, are prepared for
// pages that carry a form today and may hand over to the contact form later.
const ABOUT_VALUES = [
  'incubator-apply', 'incubator-support',
  'collab', 'partnership', 'funding',
  'press-general',
  'repair', 'made-to-order', 'fabric-appointment', 'archive-visit',
  'lab-individual', 'lab-brand', 'lab-school',
  'venue', 'tour'
];

// What the website's forms send as `topic`, which is what the workflow routes
// on. Same values as ABOUT_TOPIC in denimcity-astro/public/js/forms.js.
const ABOUT_TOPIC = {
  repair: 'repair', 'incubator-apply': 'courses', 'incubator-support': 'partnership',
  'lab-individual': 'lab', 'lab-brand': 'lab', 'lab-school': 'lab', funding: 'funding',
  collab: 'partnership', partnership: 'partnership', 'press-general': 'press', tour: 'tours-b2c'
};
const ICP_TOPIC = {
  'icp-workshop': 'courses', 'icp-student': 'courses', 'icp-repair': 'repair', 'icp-press': 'press',
  'icp-partnership': 'partnership', 'icp-travel-trade': 'tours-trade'
};

// The fifteen pages that exist. PAGE_CONTEXTS above is keyed to this same list,
// so a pageId that resolves to a context also validates as a tag here. Keep the
// two in sync when a page is added or removed.
const PAGE_SLUGS = [
  'home', 'about', 'contact', 'store', 'learn', 'incubator', 'lab-atelier',
  'tours', 'collaborate', 'venue-rental', 'press', 'denim-dates', 'archive',
  'library', 'event-detail'
];

// First path segments of pages that are not in the list but belong to one.
const PAGE_ALIASES = {
  course: 'learn', 'naaicursus-amsterdam': 'learn', bedrijfsuitje: 'learn', article: 'press'
};

function pick(value, allowed, label) {
  if (!value) return null;
  const clean = String(value).trim().toLowerCase();
  if (allowed.includes(clean)) return clean;
  console.warn(`Blue produced an unknown ${label}: ${JSON.stringify(value)}, dropped`);
  return null;
}

// ── GHL: create contact with tags ──

function createGhlContact({ email, icpTag, pipeline, pageId, segment, about, request }) {
  const icp = pick(icpTag, ICP_TAGS, 'ICP tag');
  const page = pick(pageId, PAGE_SLUGS, 'page');
  const seg = pick(segment, SEGMENTS, 'segment');
  const abt = pick(about, ABOUT_VALUES, 'about value');

  // Layer 1, what happened. Layer 2, who they are. Layer 3, what they want.
  // Same three layers the forms write, in the same order.
  const tags = [
    'source-website',
    'form-blue',
    page ? 'page-' + page : 'page-unknown',
    abt ? 'about-' + abt : null,
    seg ? 'segment-' + seg : null,
    icp
  ].filter(Boolean);

  // The tags, not the address: logs are not where personal data belongs.
  console.log('Blue capture:', tags.join(' '));

  if (GHL_WEBHOOK_URL) {
    // The envelope the website's forms send (public/js/forms.js there), so one
    // workflow can route both. Mariette receives every one of these and answers
    // personally (her answer of 23 December 2026).
    return postJson(GHL_WEBHOOK_URL, {
      form_id: 'blue',
      topic: ABOUT_TOPIC[abt] || ICP_TOPIC[icp] || 'store',
      email,
      message: String(request || '').slice(0, 1000),
      about: abt || '',
      audience_segment: seg || '',
      icp: icp || '',
      tags,
      page_path: page ? '/' + (page === 'home' ? '' : page + '/') : '',
      submitted_at: new Date().toISOString()
    });
  }

  if (!GHL_API_KEY) return Promise.resolve(false);

  const data = JSON.stringify({
    email: email,
    tags: tags,
    source: 'Blue Concierge',
    locationId: GHL_LOCATION_ID,
    customField: {
      source_page_path: page ? '/' + (page === 'home' ? '' : page + '/') : '',
      source_form_id: 'blue',
      enquiry_about: abt || '',
      audience_segment: seg || '',
      // TODO: this pipeline name should become a real opportunity on a real
      // board. A name in a custom field is not a card anybody can work.
      // Needs the v2 opportunities endpoint; see the note on the request below.
      pipeline: pipeline || ''
    }
  });

  // NOT MIGRATED. This is the legacy v1 API. The current public API is v2 on
  // services.leadconnectorhq.com with a Version: 2021-07-28 header, and both
  // routes into this account have to move together, because two API versions
  // writing one location is a debugging problem nobody needs. Left on v1 here
  // on purpose: the payload shape and auth header for v2 have not been checked
  // against the current documentation, and guessing them would look like a
  // migration while producing silent failures. Verify, then change this block
  // and the website's route in the same sitting.
  return postJson('https://rest.gohighlevel.com/v1/contacts/', JSON.parse(data), {
    Authorization: 'Bearer ' + GHL_API_KEY
  });
}

// Resolves to true only when the other side accepted it.
function postJson(url, payload, headers) {
  return fetch(url, {
    method: 'POST',
    headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000)
  }).then((res) => {
    if (!res.ok) console.error('Lead not accepted:', res.status);
    return res.ok;
  }).catch((err) => {
    console.error('Lead not sent:', err.message);
    return false;
  });
}

// ── Parse Claude response for email capture JSON ──

function parseBlueResponse(text) {
  const trimmed = text.trim();
  // The JSON may come in a code fence or with a sentence around it. A visitor
  // must never see it, so anything that looks like it is handled here.
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end > start && /"(email|text|icp_tag)"\s*:/.test(trimmed)) {
    try {
      const parsed = JSON.parse(trimmed.slice(start, end + 1));
      if (typeof parsed.text === 'string' && parsed.text) {
        const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(parsed.email || ''));
        return ok ? { type: 'email_capture', data: parsed } : { type: 'text', data: { text: parsed.text } };
      }
    } catch (e) {}
    return { type: 'text', data: { text: 'That one got tangled up on my side. Could you say it once more?' } };
  }
  return { type: 'text', data: { text: trimmed } };
}

const LEAD_FAILED = "Passing that on didn't work just now, sorry. Mail hello@denimcity.org or call the store on 020 820 8614, then you're sure it arrives.";

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function chat(pageId, messages) {
  const apiRes = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01'
    },
    // Haiku 5.5 thinks before it answers, and that counts toward max_tokens.
    // The 4.5 models reject the effort setting.
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4096,
      ...(/-4-5/.test(MODEL) ? {} : { output_config: { effort: 'low' } }),
      system: buildSystem(pageId),
      messages
    }),
    signal: AbortSignal.timeout(25000)
  });
  if (!apiRes.ok) {
    // The reason stays in the log; the visitor gets a plain error.
    console.error('Claude API', apiRes.status, (await apiRes.text()).slice(0, 300));
    throw new Error('upstream');
  }
  const reply = await apiRes.json();
  // By type, not by position: newer models can start with a thinking block.
  const text = (reply.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  if (!text.trim()) throw new Error('empty reply, stop_reason ' + reply.stop_reason);
  return parseBlueResponse(text);
}

// ── HTTP Server ──

const server = http.createServer((req, res) => {
  // CORS: the website, plus this server's own test page.
  const origin = req.headers.origin;
  const own = origin && origin.replace(/^https?:\/\//, '') === req.headers.host;
  const allowed = own || ALLOWED_ORIGINS.includes(origin);
  if (allowed) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // ── POST /api/chat: the conversation ──
  // /api/capture is gone: the widget never called it, and it let anyone write
  // contacts into the CRM.
  if (req.method === 'POST' && req.url === '/api/chat') {
    if (!allowed) return sendJson(res, 403, { error: 'Not allowed from here' });
    let body = '';
    let tooBig = false;
    req.on('data', (chunk) => {
      if (tooBig) return;
      body += chunk;
      if (body.length > MAX_BODY) {
        tooBig = true;
        sendJson(res, 413, { error: 'Too long' });
      }
    });
    req.on('end', async () => {
      if (tooBig) return;
      let parsed;
      try { parsed = JSON.parse(body); } catch (e) { parsed = null; }
      const messages = parsed && cleanMessages(parsed.messages);
      if (!messages) return sendJson(res, 400, { error: 'Invalid request' });
      if (overLimit(clientIp(req))) return sendJson(res, 429, { error: 'Too many messages' });

      const pageId = PAGE_SLUGS.includes(parsed.page_id) ? parsed.page_id : PAGE_ALIASES[parsed.page_id] || 'home';
      try {
        const result = await chat(pageId, messages);
        if (result.type !== 'email_capture') {
          return sendJson(res, 200, { text: result.data.text, email_captured: false });
        }
        const d = result.data;
        const sent = await createGhlContact({
          email: d.email,
          icpTag: d.icp_tag,
          pipeline: d.pipeline,
          pageId,
          segment: d.segment,
          about: d.about,
          request: d.request
        });
        sendJson(res, 200, { text: sent ? d.text : LEAD_FAILED, email_captured: sent });
      } catch (e) {
        console.error('Chat failed:', e.message);
        sendJson(res, 502, { error: 'No answer' });
      }
    });
    return;
  }

  // ── GET /api/config: widget config ──
  if (req.method === 'GET' && req.url.startsWith('/api/config')) {
    const url = new URL(req.url, 'http://localhost');
    const asked = url.searchParams.get('page_id') || 'home';
    const page = PAGE_CONTEXTS[asked] || PAGE_CONTEXTS[PAGE_ALIASES[asked]] || PAGE_CONTEXTS.home;

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      name: 'Blue, the Jean Concierge',
      opening_line: page.opening,
      privacy_policy_url: 'https://denimcity.org/privacy',
      consent_text: 'Blue is an AI and can be wrong. We don\'t store your chat' + (CAPTURE_ON ? ', only your email address if you share it.' : '.')
    }));
    return;
  }

  // ── GET /widget/blue.js: the widget ──
  if (req.method === 'GET' && req.url.startsWith('/widget/blue.js')) {
    const filePath = path.join(__dirname, 'widget', 'blue.js');
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      res.end(data);
    });
    return;
  }

  // ── GET /health: health check ──
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'Blue, Denim City concierge' }));
    return;
  }

  // ── GET / or /test: test page ──
  if (req.method === 'GET' && (req.url === '/' || req.url === '/test')) {
    const testPath = path.join(__dirname, 'test.html');
    if (fs.existsSync(testPath)) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(fs.readFileSync(testPath));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'Blue, Denim City concierge' }));
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`Blue is running on port ${PORT}`);
  console.log(`Widget: http://localhost:${PORT}/widget/blue.js`);
  console.log(`Leads: ${CAPTURE_ON ? 'on' : 'off, Blue refers to hello@denimcity.org'}. Model: ${MODEL}`);
});
