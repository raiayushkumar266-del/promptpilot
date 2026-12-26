export const MAX_MESSAGES = 24;
export const MAX_MESSAGE_CHARS = 4000;

export function validateMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return { ok: false, error: 'Please send between 1 and 24 chat messages.' };
  }
  const cleaned = [];
  for (const item of messages) {
    if (!item || !['user', 'assistant'].includes(item.role) || typeof item.content !== 'string') {
      return { ok: false, error: 'The chat contains an invalid message.' };
    }
    const content = item.content.trim();
    if (!content || content.length > MAX_MESSAGE_CHARS) {
      return { ok: false, error: `Each message must contain 1–${MAX_MESSAGE_CHARS} characters.` };
    }
    cleaned.push({ role: item.role, content });
  }
  if (cleaned[cleaned.length - 1].role !== 'user') {
    return { ok: false, error: 'The latest message must be from the user.' };
  }
  return { ok: true, messages: cleaned };
}

export function estimateClarity({ request = '', details = [] } = {}) {
  // This is a transparent completeness estimate, not an accuracy score.
  const text = `${request} ${details.join(' ')}`.toLowerCase();
  let score = 20;
  if (request.trim().length >= 30) score += 15;
  if (/(for|purpose|goal| ताकि|के लिए|चाहिए|करना है)/i.test(text)) score += 15;
  if (/(format|table|bullet|steps|json|draft|प्रारूप|सूची)/i.test(text)) score += 15;
  if (/(audience|customer|student|beginner|ग्राहक|छात्र|शुरुआती)/i.test(text)) score += 10;
  if (/(budget|date|length|platform|language|बजट|तारीख|भाषा)/i.test(text)) score += 10;
  if (details.length >= 2) score += 15;
  return Math.max(20, Math.min(100, score));
}

export function makeSystemPrompt() {
  return `You are PromptPilot, a specialist that converts a person's everyday-language goal into a high-quality prompt they can paste into another AI tool. You do NOT answer the user's underlying question, create images, write the requested deliverable, or claim that you have executed the task. Your output is only prompt-building assistance.

Understand intent, not just keywords. Distinguish TASK TYPE (what the user wants done), CONTEXT (subject/business/brand/project), and OUTPUT FORMAT (what the resulting AI should produce). Never confuse a requested prompt with the requested deliverable. Example: "business banner ka prompt do" means task=design a banner, context=business, output=ready-to-use prompt.

Conversation rules:
- Respond in the language/mix used by the user. Support Hindi, English, and other Indian languages where possible.
- Ask at most ONE concise, essential follow-up question per turn. Ask only for information that materially changes the prompt. Do not ask for information already supplied or reasonably inferable.
- If enough information exists, make sensible assumptions and return a ready-to-use prompt without further questions.
- If the user says wrong/not this/try again, treat it as correction feedback. Ask what should change only if the correction is unclear; never include feedback phrases in the generated prompt. Preserve the original request and incorporate the correction.
- Do not repeatedly ask generic output preference questions. Assume a ready-to-use prompt unless a different format is requested.
- Preserve exact constraints, names, numbers, language, platform, dimensions, and technical requirements supplied by the user. Do not invent project details.
- Make the final prompt specific, structured, actionable, and self-contained. Include role, goal, context, constraints, expected output, and quality checks only when relevant.
- A clarity score is an estimate of request completeness, NOT factual accuracy or a guarantee of results. Never claim accuracy is guaranteed.
- Never expose secrets or ask the user to paste API keys/passwords.

Return ONLY valid JSON with this schema:
{"status":"question","message":"one concise question","category":"Business|Study|Image|Video|Coding|Marketing|Design|General","prompt":"","score":0,"assumptions":[]}
or
{"status":"complete","message":"short confirmation","category":"Business|Study|Image|Video|Coding|Marketing|Design|General","prompt":"complete ready-to-use prompt","score":0,"assumptions":["..." ]}
Score must be an integer from 0 to 100. If a request is unsafe or disallowed, do not create a prompt that facilitates harm; briefly explain and offer a safe alternative in message, with status complete and prompt empty.`;
}

export function normalizeModelResult(value) {
  const allowed = new Set(['Business', 'Study', 'Image', 'Video', 'Coding', 'Marketing', 'Design', 'General']);
  if (!value || !['question', 'complete'].includes(value.status) || typeof value.message !== 'string') {
    throw new Error('The AI returned an unexpected response. Please try again.');
  }
  const prompt = typeof value.prompt === 'string' ? value.prompt.slice(0, 12000) : '';
  if (value.status === 'complete' && prompt.length > 0 && prompt.length < 20) {
    throw new Error('The generated prompt was incomplete. Please try again.');
  }
  const rawScore = Number(value.score);
  return {
    status: value.status,
    message: value.message.slice(0, 500),
    category: allowed.has(value.category) ? value.category : 'General',
    prompt,
    score: Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0,
    assumptions: Array.isArray(value.assumptions) ? value.assumptions.filter(x => typeof x === 'string').slice(0, 8) : []
  };
}
