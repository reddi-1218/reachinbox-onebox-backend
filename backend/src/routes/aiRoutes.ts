import { Router, Request, Response } from 'express';
import { getSuggestedReply, ensureQdrant, upsertKb } from '../ai/rag';

const router = Router();

/**
 * POST /ai/suggest
 * Generate AI-powered reply suggestions for emails
 */
router.post('/suggest', async (req: Request, res: Response) => {
  try {
    const { emailText } = req.body;
    if (!emailText) {
      return res.status(400).json({ error: 'emailText is required' });
    }

    const reply = await getSuggestedReply(emailText);
    res.json({ success: true, reply });
  } catch (err: any) {
    console.error('AI suggest error:', err);
    res.status(500).json({ error: 'Failed to generate AI suggestion' });
  }
});

/**
 * POST /ai/kb
 * Insert or update context in Qdrant vector database
 */
router.post('/kb', async (req: Request, res: Response) => {
  try {
    const { id, text } = req.body;
    if (!id || !text) {
      return res.status(400).json({ error: 'id and text required' });
    }

    await ensureQdrant();
    await upsertKb(id, text);
    res.json({ success: true });
  } catch (err: any) {
    console.error('AI KB error:', err);
    res.status(500).json({ error: 'Failed to update knowledge base' });
  }
});

export default router;
