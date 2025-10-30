import { Client } from '@elastic/elasticsearch';


const ES_URL = process.env.ES_URL || 'http://localhost:9200';
export const esClient = new Client({ node: ES_URL });


export async function ensureIndex() {
const index = 'emails';
const exists = await esClient.indices.exists({ index });
if (!exists) {
await esClient.indices.create({ index, body: {
mappings: {
properties: {
account_id: { type: 'keyword' },
folder: { type: 'keyword' },
message_id: { type: 'keyword' },
from: { type: 'keyword' },
to: { type: 'keyword' },
subject: { type: 'text' },
body_text: { type: 'text' },
date: { type: 'date' },
ai_label: { type: 'keyword' }
}
}
}});
console.log('Created index', index);
}
}