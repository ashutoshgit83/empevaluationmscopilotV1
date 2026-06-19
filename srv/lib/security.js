function emailOf(req) {
  return req.user?.attr?.email || req.user?.id || req.user?.attr?.mail || 'anonymous@example.com';
}
function hasRole(req, role) {
  return req.user?.is?.(role) || false;
}
async function getEmployeeByEmail(tx, Employees, email) {
  return tx.run(SELECT.one.from(Employees).where({ Email: email }));
}
module.exports = { emailOf, hasRole, getEmployeeByEmail };
