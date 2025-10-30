// backend/src/integrations/slack.ts
export async function postToSlack(channel: string, text: string): Promise<{ ok: boolean }> {
  console.log(`[slack mock] channel=${channel} text=${text}`);
  return { ok: true };
}
