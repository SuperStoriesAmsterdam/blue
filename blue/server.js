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

const PAGE_CONTEXTS = {
  home: {
    context: 'Visitor is on the homepage. They are orienting — could be anyone. Be welcoming and open.',
    opening: 'Hey! I\'m Blue — still pretty new here at Denim City, so bear with me. If I\'m off, tell me. If I\'m spot on, tell me too. What can I help you with?'
  },
  workshops: {
    context: 'Visitor is on the workshops page. They are interested in learning, making, or doing something hands-on with denim.',
    opening: 'Hey! Checking out the workshops? Good stuff happening here. What are you curious about?'
  },
  brands: {
    context: 'Visitor is on the brands page. They want to know what brands Denim City carries and what makes them special.',
    opening: 'Looking for something specific, or just browsing? I know the lineup pretty well — ask away.'
  },
  repair: {
    context: 'Visitor is on the repair page. Their jeans need fixing. Two types: paid repairs, and free repair-for-life from Nudie and KOI.',
    opening: 'Favourite pair giving up on you? Don\'t worry, that\'s literally what we do here. What\'s going on with them?'
  },
  incubator: {
    context: 'Visitor is on the incubator page. They are interested in learning to work with denim professionally.',
    opening: 'Thinking about the incubator? Cool. It\'s a pretty unique programme. What do you want to know?'
  },
  about: {
    context: 'Visitor is on the about page. They want to know the Denim City story — history, mission, team.',
    opening: 'Curious about the story? Ask me anything — I love talking about this place.'
  },
  contact: {
    context: 'Visitor is on the contact page. They want to reach someone specific or need help finding the right person.',
    opening: 'Want to reach someone specific, or can I help you out?'
  },
  shop: {
    context: 'Visitor is on the shop page. They are browsing products and may need help choosing.',
    opening: 'Looking for something? I know the assortment. Try me.'
  },
  sustainability: {
    context: 'Visitor is on the sustainability page. They care about circular fashion, impact, and responsible denim.',
    opening: 'Into the sustainable side of denim? You\'re in the right place. What\'s on your mind?'
  },
  events: {
    context: 'Visitor is on the events/venue page. They may want to host something at Denim City or learn about upcoming events.',
    opening: 'Thinking about hosting something here? The space is pretty special. What do you have in mind?'
  },
  tours: {
    context: 'Visitor is on the tours page. They want to visit Denim City — could be a tourist, a group, or a corporate team.',
    opening: 'Thinking about a tour? I can tell you what to expect and help you pick the right one.'
  },
  education: {
    context: 'Visitor is on the education page. They want to learn — courses, workshops, or the incubator programme.',
    opening: 'Want to learn something new with denim? I can help you find the right course for your level.'
  },
  lab: {
    context: 'Visitor is on the lab & atelier page. They may be a brand, designer, or partner looking at production or R&D capabilities.',
    opening: 'Working on a project? Tell me about it — I can tell you if the Lab is the right fit.'
  },
  collaborate: {
    context: 'Visitor is on the collaborate page. They are interested in partnerships, co-branding, or working with Denim City.',
    opening: 'Interested in working together? Tell me what you have in mind.'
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

// ── GHL: create contact with tags ──

function createGhlContact(email, icpTag, pipeline, pageId) {
  if (!GHL_API_KEY) {
    console.log('GHL_API_KEY not set — skipping contact creation for:', email);
    return;
  }

  const data = JSON.stringify({
    email: email,
    tags: ['blue-lead', icpTag, 'entry-' + (pageId || 'unknown')],
    source: 'Blue Concierge',
    locationId: GHL_LOCATION_ID,
    customField: {
      page: pageId || 'unknown',
      icp_type: icpTag,
      pipeline: pipeline
    }
  });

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
        console.log('GHL contact created:', email, icpTag);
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
              const { email, icp_tag, pipeline, page, text } = result.data;
              createGhlContact(email, icp_tag, pipeline, page || page_id);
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
        const { email, icp_tag, pipeline, page_id } = JSON.parse(body);
        if (!email) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Email is required' }));
          return;
        }
        createGhlContact(email, icp_tag || 'unknown', pipeline || 'general', page_id);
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
      privacy_policy_url: 'https://denimcity.com/privacy',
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
