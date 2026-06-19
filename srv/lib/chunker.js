function chunkText(input, size = 500, overlap = 100) {
  const text = (input || '').replace(/\s+/g, ' ').trim();
  if (!text) return [];
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + size, text.length);
    if (end < text.length) {
      const lastStop = Math.max(text.lastIndexOf('.', end), text.lastIndexOf(' ', end));
      if (lastStop > start + 250) end = lastStop + 1;
    }
    chunks.push(text.slice(start, end).trim());
    if (end >= text.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks.filter(Boolean);
}
module.exports = { chunkText };
