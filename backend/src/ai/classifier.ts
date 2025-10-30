// backend/src/ai/classifier.ts
/**
 * Defensive, local mock classifier to avoid library-specific types.
 * Exports:
 *  - classifyText(text, options?)
 *  - classifyEmail(emailOrText, options?)  <- added for compatibility
 *  - getClassifierSummary(result)
 *
 * Keep this file as .ts (not .txt).
 */

export interface ClassificationResult {
  label: string;
  score: number; // 0..1
  details?: Record<string, any>;
}

/**
 * classifyText - very simple mock classifier
 */
export async function classifyText(
  input: string | { text?: string } | any,
  options?: { labels?: string[] }
): Promise<ClassificationResult> {
  let text: string;
  if (typeof input === 'string') text = input;
  else if (input && typeof input.text === 'string') text = input.text;
  else if (input && typeof input.content === 'string') text = input.content; // defensive
  else text = String(input ?? '');

  text = text.trim();
  const lower = text.toLowerCase();
  const labels = options?.labels ?? ['spam', 'important', 'promotion', 'general'];

  if (/\b(win|prize|free|claim|congratulations|lottery)\b/i.test(lower)) {
    return { label: labels.includes('spam') ? 'spam' : labels[0], score: 0.95, details: { reason: 'spam-keywords' } };
  }

  if (lower.length < 40 && /\b(hi|hello|hey|greetings)\b/i.test(lower)) {
    return { label: labels.includes('general') ? 'general' : labels[labels.length - 1], score: 0.9, details: { reason: 'short-greeting' } };
  }

  if (/\b(invoice|payment|receipt|due|paid)\b/i.test(lower)) {
    return { label: labels.includes('important') ? 'important' : labels[0], score: 0.92, details: { reason: 'finance-keyword' } };
  }

  return { label: labels.includes('general') ? 'general' : labels[0], score: 0.6, details: { reason: 'default' } };
}

/**
 * classifyEmail - compatibility wrapper expected by aiRoutes.ts
 * Accepts either:
 *  - a string (email body / subject)
 *  - an object like { subject?, body?, text?, content? }
 * It will prefer subject+body, then text/content, then stringified input.
 */
export async function classifyEmail(
  emailOrText: string | { subject?: string; body?: string; text?: string; content?: string; [k: string]: any },
  options?: { labels?: string[] }
): Promise<ClassificationResult> {
  if (typeof emailOrText === 'string') {
    return classifyText(emailOrText, options);
  }

  // Prefer body, then text/content, then subject
  const body = typeof emailOrText.body === 'string' ? emailOrText.body :
               typeof emailOrText.text === 'string' ? emailOrText.text :
               typeof emailOrText.content === 'string' ? emailOrText.content :
               undefined;

  const subject = typeof emailOrText.subject === 'string' ? emailOrText.subject : undefined;

  const combined = [subject, body].filter(Boolean).join('\n\n').trim();
  if (combined.length > 0) return classifyText(combined, options);

  // Fallback to stringified object
  return classifyText(JSON.stringify(emailOrText), options);
}

/**
 * getClassifierSummary - returns a short human-readable summary of the result
 */
export function getClassifierSummary(result: ClassificationResult) {
  const lbl = result?.label ?? 'unknown';
  const score = typeof result?.score === 'number' ? Math.round((result.score ?? 0) * 100) : 0;
  const reason = result?.details?.reason ?? '';
  return `Label: ${lbl} (confidence: ${score}%)${reason ? ' — ' + reason : ''}`;
}

/** Default export for convenience */
export default {
  classifyText,
  classifyEmail,
  getClassifierSummary,
};
