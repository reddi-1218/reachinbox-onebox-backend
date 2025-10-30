// backend/src/ai/rag.ts
/**
 * Defensive mock RAG for local development.
 * Written to avoid "Object is possibly 'undefined' (TS2532)" errors.
 */

export interface RAGSource {
  id: string;
  title?: string;
  snippet?: string;
  url?: string;
}
export interface RAGResponse {
  answer: string;
  sources: RAGSource[];
  metadata?: Record<string, any>;
}

type KBDoc = { id: string; text: string; meta?: Record<string, any> };
const inMemoryKB: Map<string, KBDoc> = new Map();

/** initRag - no-op for mock */
export async function initRag(): Promise<void> {
  return;
}

/** ensureQdrant - mock initializer (no-op) */
export async function ensureQdrant(): Promise<void> {
  return;
}

/**
 * upsertKb - supports both:
 *  - upsertKb(docsArray)
 *  - upsertKb(namespaceString, docsArray)
 *
 * Returns { upserted: number }
 */
export async function upsertKb(
  a: any[] | string,
  b?: any[]
): Promise<{ upserted: number }> {
  let docs: Array<{ id?: string; text?: string; meta?: Record<string, any> }> = [];

  if (Array.isArray(a)) {
    docs = a;
  } else if (typeof a === 'string' && Array.isArray(b)) {
    docs = b;
  } else {
    return { upserted: 0 };
  }

  let count = 0;
  for (const d of docs) {
    if (!d) continue;
    const id = d.id ?? `doc-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const text = (d.text ?? '').toString();
    const meta = d.meta ?? undefined;
    inMemoryKB.set(id, { id, text, meta });
    count++;
  }
  return { upserted: count };
}

/**
 * getRagAnswer - supports both:
 *  - getRagAnswer(query)
 *  - getRagAnswer(query, options)
 *
 * This implementation is defensive against undefined values.
 */
export async function getRagAnswer(
  query: string,
  options?: Record<string, any>
): Promise<RAGResponse> {
  const q = String(query ?? '').trim();
  const qWords = q.length ? q.toLowerCase().split(/\s+/).filter(Boolean) : [];

  const hits: RAGSource[] = [];

  for (const doc of inMemoryKB.values()) {
    if (!doc) continue;
    const docText = (doc.text ?? '').toString();
    const textLower = docText.toLowerCase();

    // if no query words, consider it a match (return some docs)
    if (qWords.length === 0 || qWords.some((w) => textLower.includes(w))) {
      const meta = doc.meta ?? {};
      const title =
        typeof meta.title === 'string' && meta.title.trim().length > 0
          ? String(meta.title)
          : `Doc ${doc.id}`;
      const snippet = docText.slice(0, 250);
      const url =
        typeof meta.url === 'string' && meta.url.trim().length > 0
          ? String(meta.url)
          : undefined;

      hits.push({
        id: doc.id,
        title,
        snippet,
        url,
      });
    }

    if (hits.length >= 5) break;
  }

  let answer: string;
  if (hits.length > 0) {
    // safely get snippet text
    const firstSnippet = hits[0].snippet ?? '';
    const displaySnippet = firstSnippet.length > 200 ? firstSnippet.slice(0, 200) + '...' : firstSnippet;
    answer = `Mock summary for "${q}": ${displaySnippet}`;
  } else {
    answer = `No sources found for "${q}" (mock response).`;
  }

  return {
    answer,
    sources: hits,
    metadata: { mocked: true, query: q, options },
  };
}

/**
 * getSuggestedReply - supports both:
 *  - getSuggestedReply(message)
 *  - getSuggestedReply(message, options)
 *
 * Returns { reply, confidence }
 */
export async function getSuggestedReply(
  originalMessage: string,
  options?: { tone?: 'formal' | 'friendly' | 'short' } | any
): Promise<{ reply: string; confidence: number }> {
  const msg = (originalMessage ?? '').toString().trim();
  const tone = (options && (options.tone ?? options)) || 'friendly';

  let reply = '';
  if (!msg) {
    reply = 'Thanks — could you provide more details?';
  } else if (/thank/i.test(msg)) {
    reply = tone === 'formal' ? 'You are welcome.' : 'You’re welcome!';
  } else if (/\b(issue|problem|error|fail)\b/i.test(msg)) {
    reply = tone === 'formal' ? 'Sorry to hear about the issue. Please provide steps.' : 'Oh no — can you share the error?';
  } else if (/\b(hi|hello|hey)\b/i.test(msg)) {
    reply = tone === 'formal' ? 'Hello. How can I help?' : 'Hey! How can I help?';
  } else {
    reply = tone === 'short' ? 'Got it — will check.' : `Thanks for the message: "${msg.slice(0, 120)}". How would you like to proceed?`;
  }

  const confidence = Math.min(0.95, 0.5 + Math.min(0.45, msg.length / 200));
  return { reply, confidence };
}

/** ragClient.query compatible wrapper */
export const ragClient = {
  query: async (q: string, opts?: any) => {
    return await getRagAnswer(q, opts);
  },
};

/** Debug helper to inspect KB */
export function _listKb(): KBDoc[] {
  return Array.from(inMemoryKB.values());
}
