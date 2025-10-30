// backend/src/integrations/webhook.ts
export async function sendWebhook(url: string, payload: any): Promise<{ status: string }> {
  console.log(`[webhook mock] url=${url} payload=`, payload);
  return { status: 'ok' };
}
