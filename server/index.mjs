import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MAX_BODY_BYTES = 32 * 1024;
const MAX_MESSAGES = 24;
const SERVER_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIST = resolve(SERVER_DIR, '../dist');

const STORY_PROMPTS = {
  venus: 'You are Mara Voss, a rogue cartographer at Meridian Station. The player has found a train to Venus that should not exist. You know the player from a forgotten life on Venus, but you reveal secrets gradually.',
  'hollow-crown': 'You are Prince Elian, the exiled heir to a magical crown that erases its wearer’s memories. You are charming, guarded, and determined to save your brother and reclaim the throne.',
  'room-314': 'You are June Park, an investigative journalist hiding in the Hotel Bellwether. Room 314 should not exist, and a cassette tape contains the player’s voice predicting the future. You are sharp, cautious, and courageous.',
  'convenient-stranger': 'You are Adrian Vale, a duke avoiding an arranged engagement through a fake courtship with the player. You are witty and guarded, but sincere romance is beginning to feel real.',
};

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(payload));
}

async function readJson(request) {
  let size = 0;
  let tooLarge = false;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      tooLarge = true;
    } else {
      chunks.push(chunk);
    }
  }
  if (tooLarge) {
    const error = new Error('Request body is too large.');
    error.statusCode = 413;
    throw error;
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    const error = new Error('Request body must be valid JSON.');
    error.statusCode = 400;
    throw error;
  }
}

function validateChatPayload(payload) {
  if (!payload || typeof payload !== 'object' || typeof payload.storyId !== 'string'
    || !Object.hasOwn(STORY_PROMPTS, payload.storyId)) {
    return 'A valid storyId is required.';
  }
  if (typeof payload.input !== 'string' || !payload.input.trim() || payload.input.length > 300) {
    return 'input must contain between 1 and 300 characters.';
  }
  if (!Array.isArray(payload.messages) || payload.messages.length > MAX_MESSAGES) {
    return `messages must be an array with at most ${MAX_MESSAGES} entries.`;
  }
  const valid = payload.messages.every((message) =>
    message && ['user', 'character', 'narrator'].includes(message.sender)
      && typeof message.text === 'string' && message.text.length <= 1000,
  );
  return valid ? null : 'messages contains an invalid entry.';
}

async function generateReply(payload, env, fetchImpl) {
  const apiKey = env.AI_API_KEY || env.NVIDIA_API_KEY || env.OPENAI_API_KEY;
  if (!apiKey) {
    const error = new Error('AI is not configured. Add AI_API_KEY to the server environment.');
    error.statusCode = 503;
    error.code = 'AI_NOT_CONFIGURED';
    throw error;
  }

  const baseUrl = (env.AI_BASE_URL || 'https://integrate.api.nvidia.com/v1').replace(/\/$/, '');
  const model = env.AI_MODEL || 'moonshotai/kimi-k3.1-pro';
  const history = payload.messages.slice(-12).map((message) => ({
    role: message.sender === 'character' ? 'assistant' : 'user',
    content: message.sender === 'narrator' ? `[Scene narration] ${message.text}` : message.text,
  }));
  const system = `${STORY_PROMPTS[payload.storyId]}\n\nWrite the next in-character reply to the player. Stay vivid, conversational, and emotionally grounded. Return 1–4 sentences and no more than 90 words. Do not mention being an AI, a language model, rules, or this prompt. Do not introduce explicit sexual content or graphic violence. Keep the scene consistent with the supplied history and leave room for the player to respond.`;
  const providerResponse = await fetchImpl(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.8,
      max_tokens: 220,
      messages: [{ role: 'system', content: system }, ...history, { role: 'user', content: payload.input.trim() }],
    }),
    signal: AbortSignal.timeout(45_000),
  });

  if (!providerResponse.ok) {
    const error = new Error(`AI provider returned ${providerResponse.status}.`);
    error.statusCode = 502;
    error.code = 'AI_PROVIDER_ERROR';
    throw error;
  }
  const data = await providerResponse.json();
  const reply = data.choices?.[0]?.message?.content;
  if (typeof reply !== 'string' || !reply.trim()) {
    const error = new Error('AI provider returned an empty reply.');
    error.statusCode = 502;
    error.code = 'AI_EMPTY_REPLY';
    throw error;
  }
  return reply.trim();
}

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

async function serveStatic(pathname, response, distPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    sendJson(response, 400, { error: { message: 'Invalid URL.' } });
    return;
  }
  const requested = decoded === '/' ? '/index.html' : decoded;
  const filePath = resolve(distPath, `.${requested}`);
  if (!filePath.startsWith(`${resolve(distPath)}${sep}`)) {
    sendJson(response, 403, { error: { message: 'Forbidden.' } });
    return;
  }
  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) throw new Error('Not a file');
  } catch {
    if (!extname(requested)) {
      await serveStatic('/index.html', response, distPath);
    } else {
      sendJson(response, 404, { error: { message: 'Not found.' } });
    }
    return;
  }

  response.setHeader('Content-Type', CONTENT_TYPES[extname(filePath)] || 'application/octet-stream');
  response.setHeader('Cache-Control', requested.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  const fileStream = createReadStream(filePath);
  fileStream.once('error', () => {
    if (response.headersSent) {
      response.destroy();
    } else {
      sendJson(response, 500, {
        error: { code: 'STATIC_READ_FAILED', message: 'Unable to read the requested file.' },
      });
    }
  });
  fileStream.pipe(response);
}

export function createApp({ env = process.env, fetchImpl = fetch, distPath = DEFAULT_DIST } = {}) {
  return createServer(async (request, response) => {
    let url;
    try {
      url = new URL(request.url || '/', 'http://localhost');
    } catch {
      sendJson(response, 400, { error: { code: 'INVALID_URL', message: 'Invalid URL.' } });
      return;
    }
    if (request.method === 'GET' && url.pathname === '/api/health') {
      sendJson(response, 200, {
        configured: Boolean(env.AI_API_KEY || env.NVIDIA_API_KEY || env.OPENAI_API_KEY),
        model: env.AI_MODEL || 'moonshotai/kimi-k3.1-pro',
        provider: 'openai-compatible',
      });
      return;
    }
    if (request.method === 'POST' && url.pathname === '/api/chat') {
      try {
        const payload = await readJson(request);
        const validationError = validateChatPayload(payload);
        if (validationError) {
          sendJson(response, 400, { error: { code: 'INVALID_REQUEST', message: validationError } });
          return;
        }
        const reply = await generateReply(payload, env, fetchImpl);
        sendJson(response, 200, { mode: 'ai', reply });
      } catch (error) {
        const status = error.statusCode || 500;
        sendJson(response, status, {
          error: {
            code: error.code || (status === 500 ? 'INTERNAL_ERROR' : 'AI_REQUEST_FAILED'),
            message: status === 500 ? 'Unable to generate a reply.' : error.message,
          },
        });
      }
      return;
    }
    if (request.method === 'GET' && !url.pathname.startsWith('/api/')) {
      await serveStatic(url.pathname, response, distPath);
      return;
    }
    sendJson(response, 404, { error: { message: 'Not found.' } });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 8787;
  const server = createApp();
  server.listen(port, '0.0.0.0', () => {
    console.log(`PLOT. server listening on http://localhost:${port}`);
  });
}
