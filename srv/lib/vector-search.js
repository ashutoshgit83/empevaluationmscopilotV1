const { cosine } = require('./local-embedding');
const { vectorToSql } = require('./ai-core-client');

async function search(cds, queryVector, filters = {}) {
  if (process.env.USE_HANA_VECTOR_SQL === 'true') {
    try { return await hanaVectorSearch(cds, queryVector, filters); }
    catch (e) { console.warn('HANA vector SQL failed, falling back to JSON cosine:', e.message); }
  }
  return jsonFallbackSearch(cds, queryVector, filters);
}

async function hanaVectorSearch(cds, queryVector, { employeeId, department, limit = 5 }) {
  const db = await cds.connect.to('db');
  const where = [`A.STATUS = 'SUBMITTED'`];
  const params = [vectorToSql(queryVector)];
  if (employeeId) { where.push('A.EMPLOYEE_ID = ?'); params.push(employeeId); }
  if (department) { where.push('E.DEPARTMENT = ?'); params.push(department); }
  params.push(limit);
  const sql = `
    SELECT C.ID AS "chunkId",
           A.ID AS "achievementId",
           E.ID AS "employeeId",
           E.NAME AS "employeeName",
           E.DEPARTMENT AS "department",
           E.ROLE AS "role",
           A.CATEGORY AS "category",
           A.TITLE AS "title",
           C.TEXT AS "text",
           COSINE_SIMILARITY(C.EMBEDDING_VECTOR, TO_REAL_VECTOR(?)) AS "similarity"
      FROM ACHIEVEMENTASSISTANT_CHUNKS C
      JOIN ACHIEVEMENTASSISTANT_ACHIEVEMENTS A ON A.ID = C.ACHIEVEMENT_ID
      JOIN ACHIEVEMENTASSISTANT_EMPLOYEES E ON E.ID = A.EMPLOYEE_ID
     WHERE ${where.join(' AND ')}
     ORDER BY "similarity" DESC
     LIMIT ?`;
  return db.run(sql, params);
}

async function jsonFallbackSearch(cds, queryVector, { employeeId, department, limit = 5 }) {
  const db = await cds.connect.to('db');
  const { Chunks, Achievements, Employees } = cds.entities('achievementassistant');
  const chunks = await db.run(SELECT.from(Chunks));
  const achievements = await db.run(SELECT.from(Achievements));
  const employees = await db.run(SELECT.from(Employees));
  const achievementById = new Map(achievements.map(a => [a.ID, a]));
  const employeeById = new Map(employees.map(e => [e.ID, e]));
  return chunks.map(c => {
    const a = achievementById.get(c.Achievement_ID);
    if (!a || a.Status !== 'SUBMITTED') return null;
    if (employeeId && a.Employee_ID !== employeeId) return null;
    const e = employeeById.get(a.Employee_ID) || {};
    if (department && e.Department !== department) return null;
    let emb = [];
    try { emb = JSON.parse(c.EmbeddingJson || '[]'); } catch (_) { emb = []; }
    return { chunkId:c.ID, achievementId:a.ID, employeeId:e.ID, employeeName:e.Name, department:e.Department, role:e.Role, category:a.Category, title:a.Title, text:c.Text, similarity:cosine(queryVector, emb) };
  }).filter(Boolean).sort((a,b)=>b.similarity-a.similarity).slice(0, limit);
}
module.exports = { search };
