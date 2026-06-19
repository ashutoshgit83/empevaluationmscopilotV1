const DIM = 1536;
function hashToken(token) {
  let h = 2166136261;
  for (let i = 0; i < token.length; i++) {
    h ^= token.charCodeAt(i);
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }
  return Math.abs(h >>> 0);
}
function embedLocal(text) {
  const v = new Array(DIM).fill(0);
  const tokens = (text || '').toLowerCase().match(/[a-z0-9\-]+/g) || [];
  for (const t of tokens) v[hashToken(t) % DIM] += 1;
  const norm = Math.sqrt(v.reduce((s,x)=>s+x*x,0)) || 1;
  return v.map(x => Number((x / norm).toFixed(8)));
}
function cosine(a,b) {
  let dot=0, na=0, nb=0;
  const n=Math.min(a.length,b.length);
  for(let i=0;i<n;i++){ dot += a[i]*b[i]; na += a[i]*a[i]; nb += b[i]*b[i]; }
  return dot / ((Math.sqrt(na)||1)*(Math.sqrt(nb)||1));
}
module.exports = { DIM, embedLocal, cosine };
