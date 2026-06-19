const cds = require('@sap/cds');
const { chunkText } = require('./lib/chunker');
const { createEmbedding, vectorToSql } = require('./lib/ai-core-client');
const { validateUpload, extractText } = require('./lib/file-parser');
const { emailOf, hasRole, getEmployeeByEmail } = require('./lib/security');

module.exports = cds.service.impl(async function () {
  const { MyAchievements, Employees, Attachments, Chunks } = this.entities;

  this.before('READ', MyAchievements, async req => {
    if (hasRole(req, 'Admin')) return;
    const tx = cds.tx(req);
    const emp = await getEmployeeByEmail(tx, Employees, emailOf(req));
    if (emp) req.query.where('Employee_ID =', emp.ID);
    else req.reject(403, 'No employee profile is mapped to this user email.');
  });

  this.before(['CREATE','UPDATE'], MyAchievements, async req => {
    const tx = cds.tx(req);
    const emp = await getEmployeeByEmail(tx, Employees, emailOf(req));
    if (!emp) req.reject(403, 'No employee profile is mapped to this user email.');
    if (req.event === 'CREATE') req.data.Employee_ID = emp.ID;
    if (req.data.Status === 'SUBMITTED') req.data.SubmittedBy = emailOf(req);
  });

  this.before(['CREATE','UPDATE'], Attachments, async req => {
    try { validateUpload(req.data); } catch (e) { req.reject(400, e.message); }
  });

  this.after(['CREATE','UPDATE'], Attachments, async (data, req) => {
    const tx = cds.tx(req);
    try {
      const parsed = await extractText(data);
      await tx.run(UPDATE(Attachments).set({ ParsedText: parsed, ParseStatus: 'PARSED', ParseError: null }).where({ ID: data.ID }));
    } catch (e) {
      await tx.run(UPDATE(Attachments).set({ ParseStatus: 'ERROR', ParseError: e.message }).where({ ID: data.ID }));
    }
  });

  this.on('getKpis', async req => {
    const tx = cds.tx(req);
    const emp = await getEmployeeByEmail(tx, Employees, emailOf(req));
    if (!emp) return { total:0, submitted:0, drafts:0 };
    const rows = await tx.run(SELECT.from(MyAchievements).where({ Employee_ID: emp.ID }));
    return { total: rows.length, submitted: rows.filter(r=>r.Status==='SUBMITTED').length, drafts: rows.filter(r=>r.Status==='DRAFT').length };
  });

  this.on('saveDraft', MyAchievements, async req => {
    const id = req.params[0].ID;
    await assertOwner(req, id);
    const tx = cds.tx(req);
    await tx.run(UPDATE(MyAchievements).set({ Status:'DRAFT' }).where({ ID:id }));
    return tx.run(SELECT.one.from(MyAchievements).where({ ID:id }));
  });

  this.on('submit', MyAchievements, async req => {
    const id = req.params[0].ID;
    await assertOwner(req, id);
    const tx = cds.tx(req);
    await tx.run(UPDATE(MyAchievements).set({ Status:'SUBMITTED', SubmittedAt:new Date().toISOString(), SubmittedBy:emailOf(req) }).where({ ID:id }));
    await materializeChunks(tx, id);
    return tx.run(SELECT.one.from(MyAchievements).where({ ID:id }));
  });

  async function assertOwner(req, achievementId) {
    if (hasRole(req, 'Admin')) return;
    const tx = cds.tx(req);
    const emp = await getEmployeeByEmail(tx, Employees, emailOf(req));
    const ach = await tx.run(SELECT.one.from(MyAchievements).where({ ID: achievementId }));
    if (!emp || !ach || ach.Employee_ID !== emp.ID) req.reject(403, 'You can only modify your own achievements.');
  }

  async function materializeChunks(tx, achievementId) {
    const achievement = await tx.run(SELECT.one.from(MyAchievements).where({ ID: achievementId }));
    const attachments = await tx.run(SELECT.from(Attachments).where({ Achievement_ID: achievementId }));
    const sourceText = [achievement.Text, ...attachments.map(a => a.ParsedText || '')].filter(Boolean).join('\n');
    const chunks = chunkText(sourceText, 500, 100);
    await tx.run(DELETE.from(Chunks).where({ Achievement_ID: achievementId }));
    for (let i=0; i<chunks.length; i++) {
      const vector = await createEmbedding(chunks[i]);
      await tx.run(INSERT.into(Chunks).entries({ Achievement_ID: achievementId, Text: chunks[i], ChunkIndex: i, EmbeddingJson: JSON.stringify(vector), EmbeddingVector: vectorToSql(vector) }));
    }
  }
});
