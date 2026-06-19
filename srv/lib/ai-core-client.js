const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const { embedLocal } = require('./local-embedding');

function vectorToSql(vector) {
  return `[${vector.map(n => Number(n).toFixed(8)).join(',')}]`;
}

async function getDestinationRequest(path, payload, deploymentProperty) {
  const destinationName = process.env.AICORE_DESTINATION || 'AICORE_GENAI';
  const headers = {
    'Content-Type': 'application/json',
    'AI-Resource-Group': process.env.AICORE_RESOURCE_GROUP || 'default'
  };
  return executeHttpRequest({ destinationName }, {
    method: 'POST',
    url: path,
    headers,
    data: payload
  });
}

async function createEmbedding(text) {
  if (process.env.USE_LOCAL_AI_FALLBACK === 'true') return embedLocal(text);

  const deploymentId = process.env.AICORE_EMBEDDING_DEPLOYMENT_ID || process.env.embeddingDeploymentId || '';
  const apiVersion = process.env.AICORE_API_VERSION || '2024-02-01';
  if (!deploymentId) throw new Error('Missing AICORE_EMBEDDING_DEPLOYMENT_ID.');

  const path = `/v2/inference/deployments/${deploymentId}/chat/completions?api-version=${apiVersion}`;
  // Some GenAI Hub landscapes expose OpenAI-compatible embeddings endpoint instead.
  // If your endpoint path differs, adjust only this path/payload section.
  const response = await getDestinationRequest(path.replace('/chat/completions','/embeddings'), {
    input: text,
    model: process.env.AICORE_EMBEDDING_MODEL || 'text-embedding-3-small'
  });
  const embedding = response?.data?.data?.[0]?.embedding;
  if (!embedding) throw new Error('AI Core embedding response did not contain data[0].embedding.');
  return embedding;
}

async function synthesizeAnswer(query, results) {
  if (process.env.USE_LOCAL_AI_FALLBACK === 'true') {
    return localAnswer(results);
  }
  const deploymentId = process.env.AICORE_CHAT_DEPLOYMENT_ID || process.env.chatDeploymentId || '';
  const apiVersion = process.env.AICORE_API_VERSION || '2024-02-01';
  if (!deploymentId) return localAnswer(results) + '\n\n(LLM deployment not configured.)';

  const context = results.map((r, i) => `[${i+1}] Employee: ${r.employeeName}; Department: ${r.department}; Category: ${r.category}; Title: ${r.title}; Excerpt: ${r.text}`).join('\n');
  const path = `/v2/inference/deployments/${deploymentId}/chat/completions?api-version=${apiVersion}`;
  const response = await getDestinationRequest(path, {
    model: process.env.AICORE_CHAT_MODEL || 'gpt-4o',
    messages: [
      { role: 'system', content: 'You are an enterprise achievement search assistant. Use only the provided excerpts. Be concise and cite employee names and titles. Avoid making performance ratings.' },
      { role: 'user', content: `Question: ${query}\n\nAchievement excerpts:\n${context}` }
    ],
    temperature: 0.2
  });
  return response?.data?.choices?.[0]?.message?.content || localAnswer(results);
}

function localAnswer(results) {
  const employees = new Set(results.map(r=>r.employeeName));
  const lines = [`Found ${results.length} relevant achievement excerpt(s) across ${employees.size} employee(s):`];
  for (const r of results) lines.push(`• ${r.employeeName} — [${r.category}] ${r.title}: ${String(r.text).slice(0,240)}${String(r.text).length>240?'...':''}`);
  lines.push('(Generated locally without an LLM — connect SAP AI Core for a natural-language summary.)');
  return lines.join('\n');
}
module.exports = { createEmbedding, synthesizeAnswer, vectorToSql };
