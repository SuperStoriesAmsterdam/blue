const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.ANTHROPIC_API_KEY;
const GHL_API_KEY = process.env.GHL_API_KEY;
const GHL_LOCATION_ID = process.env.GHL_LOCATION_ID;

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
    opening: 'Hey! I\'m Blue, still pretty new here at Denim City, so bear with me. If I\'m off, tell me. If I\'m spot on, tell me too. What can I help you with?'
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

function buildSystemPrompt(pageId) {
  const page = PAGE_CONTEXTS[pageId] || PAGE_CONTEXTS.home;
  let prompt = systemPromptTemplate;
  prompt = prompt.replace('{{DENIM_KNOWLEDGE}}', denimKnowledge || 'Knowledge base is being prepared by the Denim City team. Use your general denim knowledge for now, but be honest when you are not sure about Denim City-specific details.');
  prompt = prompt.replace('{{PAGE_CONTEXT}}', page.context);
  prompt = prompt.replace('{{PAGE_ID}}', pageId || 'home');
  return prompt;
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

// The fifteen pages that exist. PAGE_CONTEXTS above is keyed to this same list,
// so a pageId that resolves to a context also validates as a tag here. Keep the
// two in sync when a page is added or removed.
const PAGE_SLUGS = [
  'home', 'about', 'contact', 'store', 'learn', 'incubator', 'lab-atelier',
  'tours', 'collaborate', 'venue-rental', 'press', 'denim-dates', 'archive',
  'library', 'event-detail'
];

function pick(value, allowed, label) {
  if (!value) return null;
  const clean = String(value).trim().toLowerCase();
  if (allowed.includes(clean)) return clean;
  console.warn(`Blue produced an unknown ${label}: ${JSON.stringify(value)} — dropped`);
  return null;
}

// ── GHL: create contact with tags ──

function createGhlContact({ email, icpTag, pipeline, pageId, segment, about }) {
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

  // Log the tags before the key check, not after. Without a key this is the
  // only way to see what a conversation would have written, which is the whole
  // of local development and most of the testing.
  console.log('Blue capture:', email, '→', tags.join(' '));

  if (!GHL_API_KEY) {
    console.log('GHL_API_KEY not set — nothing sent');
    return;
  }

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
  const options = {
    hostname: 'rest.gohighlevel.com',
    path: '/v1/contacts/',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + GHL_API_KEY
    }
  };

  const req = https.request(options, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        console.log('GHL contact created:', email, tags.join(' '));
      } else {
        console.error('GHL error:', res.statusCode, body);
      }
    });
  });

  req.on('error', (err) => console.error('GHL request failed:', err.message));
  req.write(data);
  req.end();
}

// ── Parse Claude response for email capture JSON ──

function parseBlueResponse(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed.email && parsed.text && parsed.icp_tag) {
        return { type: 'email_capture', data: parsed };
      }
    } catch (e) {}
  }
  return { type: 'text', data: { text: trimmed } };
}

// ── HTTP Server ──

const server = http.createServer((req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // ── POST /api/chat — Claude proxy ──
  if (req.method === 'POST' && req.url === '/api/chat') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      let parsed;
      try {
        parsed = JSON.parse(body);
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
        return;
      }

      const { page_id, messages } = parsed;
      const systemPrompt = buildSystemPrompt(page_id);

      const claudeBody = JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        system: systemPrompt,
        messages: messages || []
      });

      const options = {
        hostname: 'api.anthropic.com',
        path: '/v1/messages',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': API_KEY,
          'anthropic-version': '2023-06-01'
        }
      };

      const proxyReq = https.request(options, (proxyRes) => {
        let responseBody = '';
        proxyRes.on('data', chunk => responseBody += chunk);
        proxyRes.on('end', () => {
          if (proxyRes.statusCode !== 200) {
            res.writeHead(proxyRes.statusCode, { 'Content-Type': 'application/json' });
            res.end(responseBody);
            return;
          }

          try {
            const claudeResponse = JSON.parse(responseBody);
            const assistantText = claudeResponse.content?.[0]?.text || '';
            const result = parseBlueResponse(assistantText);

            if (result.type === 'email_capture') {
              // Email was captured — send to GHL
              const { email, icp_tag, pipeline, page, segment, about, text } = result.data;
              createGhlContact({
                email,
                icpTag: icp_tag,
                pipeline,
                pageId: page || page_id,
                segment,
                about
              });
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                text: text,
                email_captured: true
              }));
            } else {
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                text: result.data.text,
                email_captured: false
              }));
            }
          } catch (e) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Failed to parse Claude response' }));
          }
        });
      });

      proxyReq.on('error', (err) => {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      });

      proxyReq.write(claudeBody);
      proxyReq.end();
    });
    return;
  }

  // ── POST /api/capture — Manual email capture (fallback) ──
  if (req.method === 'POST' && req.url === '/api/capture') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { email, icp_tag, pipeline, page_id, segment, about } = JSON.parse(body);
        if (!email) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Email is required' }));
          return;
        }
        createGhlContact({
          email,
          icpTag: icp_tag,
          pipeline: pipeline || '',
          pageId: page_id,
          segment,
          about
        });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  // ── GET /api/config — Widget config ──
  if (req.method === 'GET' && req.url.startsWith('/api/config')) {
    const url = new URL(req.url, 'http://localhost');
    const pageId = url.searchParams.get('page_id') || 'home';
    const page = PAGE_CONTEXTS[pageId] || PAGE_CONTEXTS.home;

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      name: 'Blue',
      opening_line: page.opening,
      privacy_policy_url: 'https://denimcity.org/privacy',
      consent_text: 'By chatting you agree to the privacy policy of Denim City. I don\'t store your conversation — only your email if you share it.'
    }));
    return;
  }

  // ── GET /widget/blue.js — Serve the widget ──
  if (req.method === 'GET' && req.url.startsWith('/widget/blue.js')) {
    const filePath = path.join(__dirname, 'widget', 'blue.js');
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(data);
    });
    return;
  }

  // ── GET /health — Health check ──
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'Blue — Denim City Concierge' }));
    return;
  }

  // ── GET / or /test — Test page ──
  if (req.method === 'GET' && (req.url === '/' || req.url === '/test')) {
    const testPath = path.join(__dirname, 'test.html');
    if (fs.existsSync(testPath)) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(fs.readFileSync(testPath));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'Blue — Denim City Concierge' }));
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`Blue is running on port ${PORT}`);
  console.log(`Widget: http://localhost:${PORT}/widget/blue.js`);
  console.log(`GHL integration: ${GHL_API_KEY ? 'enabled' : 'disabled (no API key)'}`);
});
