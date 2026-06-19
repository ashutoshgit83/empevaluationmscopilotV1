const { chunkText } = require('../srv/lib/chunker');
const { embedLocal } = require('../srv/lib/local-embedding');
const chunks = chunkText('This is a leadership achievement. '.repeat(60));
if (!chunks.length) throw new Error('Chunking failed');
const v = embedLocal(chunks[0]);
if (v.length !== 1536) throw new Error('Embedding dimension failed');
console.log('Smoke test passed');
