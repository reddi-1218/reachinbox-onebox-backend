import { Router } from 'express';
import { esClient } from '../elastic/elasticClient';

const router = Router();

/**
 * GET /emails
 * Search and filter emails from Elasticsearch
 */
router.get('/', async (req, res) => {
  try {
    const { q, account, folder } = req.query as any;
    const must: any[] = [];

    if (account) must.push({ term: { account_id: account } });
    if (folder) must.push({ term: { folder } });
    if (q) must.push({ multi_match: { query: q, fields: ['subject', 'body_text'] } });

    const body: any = {
      query: must.length ? { bool: { must } } : { match_all: {} },
      size: 50,
      sort: [{ date: { order: 'desc' } }]
    };

    const result = await esClient.search({ index: 'emails', body });
    const hits = (result.hits.hits || []).map((h: any) => ({ id: h._id, ...h._source }));

    res.json({ hits });
  } catch (err: any) {
    console.error('Error fetching emails:', err);
    res.status(500).json({ error: 'Failed to fetch emails' });
  }
});

/**
 * GET /emails/:id
 * Get single email by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const result = await esClient.get({ index: 'emails', id });
    res.json(result._source);
  } catch (err: any) {
    console.error('Error fetching email:', err);
    res.status(404).json({ error: 'Email not found' });
  }
});

export default router;
