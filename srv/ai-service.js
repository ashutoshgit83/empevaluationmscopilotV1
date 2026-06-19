const cds = require('@sap/cds');
const { createEmbedding, synthesizeAnswer } = require('./lib/ai-core-client');
const vectorSearch = require('./lib/vector-search');
const { emailOf } = require('./lib/security');

module.exports = cds.service.impl(async function () {
  const { SearchAuditLogs } = cds.entities('achievementassistant');

  this.on('search', async req => {
    const query = String(req.data.query || '').trim();
    if (!query) req.reject(400, 'Search query is required.');
    const limit = Math.min(Number(req.data.limit || 5), 20);
    const employeeId = req.data.employeeId || null;
    const department = req.data.department || null;
    const queryVector = await createEmbedding(query);
    const results = await vectorSearch.search(cds, queryVector, { employeeId, department, limit });
    const answer = await synthesizeAnswer(query, results);
    const employeeCount = new Set(results.map(r => r.employeeName)).size;
    const localOnly = process.env.USE_LOCAL_AI_FALLBACK === 'true';

    await cds.tx(req).run(INSERT.into(SearchAuditLogs).entries({
      QueryText: query,
      RequestedBy: emailOf(req),
      EmployeeFilter: employeeId || department || 'ALL',
      ResultCount: results.length,
      EmployeeCount: employeeCount,
      LocalFallback: localOnly
    }));

    return { answer, localOnly, totalMatches: results.length, employeeCount, results };
  });
});
