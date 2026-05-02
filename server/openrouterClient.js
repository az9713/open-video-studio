const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

function buildHeaders(apiKey, extra = {}) {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': 'http://localhost:5173',
    'X-OpenRouter-Title': 'OpenRouter Video Studio',
    ...extra
  };
}

async function parseJsonResponse(response) {
  const text = await response.text();
  const body = text ? JSON.parse(text) : {};

  if (!response.ok) {
    const message = body?.error?.message || body?.message || `OpenRouter request failed with ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.body = body;
    throw error;
  }

  return body;
}

async function listVideoModels(apiKey) {
  const response = await fetch(`${OPENROUTER_BASE_URL}/videos/models`, {
    headers: buildHeaders(apiKey)
  });
  return parseJsonResponse(response);
}

async function createVideoJob(apiKey, payload) {
  const response = await fetch(`${OPENROUTER_BASE_URL}/videos`, {
    method: 'POST',
    headers: buildHeaders(apiKey),
    body: JSON.stringify(payload)
  });
  return parseJsonResponse(response);
}

async function pollVideoJob(apiKey, jobIdOrUrl) {
  const url = jobIdOrUrl.startsWith('http')
    ? jobIdOrUrl
    : `${OPENROUTER_BASE_URL}/videos/${jobIdOrUrl}`;

  const response = await fetch(url, {
    headers: buildHeaders(apiKey)
  });
  return parseJsonResponse(response);
}

async function downloadVideo(apiKey, jobId, index = 0) {
  const response = await fetch(`${OPENROUTER_BASE_URL}/videos/${jobId}/content?index=${index}`, {
    headers: buildHeaders(apiKey, { Accept: 'video/*' })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Download failed with ${response.status}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

async function getAccountInfo(apiKey) {
  const response = await fetch(`${OPENROUTER_BASE_URL}/auth/key`, {
    headers: buildHeaders(apiKey)
  });
  return parseJsonResponse(response);
}

const ENHANCE_SYSTEM_PROMPT = `You are a professional cinematographer writing AI video generation prompts.
Transform the user's rough description into a vivid, cinematic prompt.
Add: specific shot type (close-up, wide, aerial), camera movement (dolly, pan, handheld), lighting quality, mood, and pacing.
Keep the result under 120 words. Return only the enhanced prompt — no explanation, no preamble, no quotes.`;

async function enhancePrompt(apiKey, text, model = 'anthropic/claude-haiku-4-5') {
  const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: buildHeaders(apiKey),
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: ENHANCE_SYSTEM_PROMPT },
        { role: 'user', content: text }
      ],
      max_tokens: 250,
      temperature: 0.7
    })
  });
  const result = await parseJsonResponse(response);
  return result.choices?.[0]?.message?.content?.trim() || text;
}

module.exports = {
  listVideoModels,
  createVideoJob,
  pollVideoJob,
  downloadVideo,
  getAccountInfo,
  enhancePrompt
};
