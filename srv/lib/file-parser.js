const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

function bufferFromContent(content) {
  if (!content) return Buffer.alloc(0);
  if (Buffer.isBuffer(content)) return content;
  if (typeof content === 'string') return Buffer.from(content, 'base64');
  return Buffer.from(content);
}

async function extractText({ fileName, mediaType, content }) {
  const name = (fileName || '').toLowerCase();
  const type = (mediaType || '').toLowerCase();
  const buffer = bufferFromContent(content);
  if (!buffer.length) return '';

  if (name.endsWith('.txt') || type.includes('text/plain')) {
    return buffer.toString('utf8');
  }
  if (name.endsWith('.pdf') || type.includes('pdf')) {
    const parsed = await pdfParse(buffer);
    return parsed.text || '';
  }
  if (name.endsWith('.docx') || type.includes('wordprocessingml')) {
    const parsed = await mammoth.extractRawText({ buffer });
    return parsed.value || '';
  }
  throw new Error('Unsupported file type. Allowed formats: PDF, DOCX, TXT.');
}

function validateUpload({ fileName, mediaType, size }) {
  const maxMb = Number(process.env.MAX_UPLOAD_SIZE_MB || 15);
  const maxBytes = maxMb * 1024 * 1024;
  const name = (fileName || '').toLowerCase();
  const type = (mediaType || '').toLowerCase();
  const allowed = name.endsWith('.pdf') || name.endsWith('.docx') || name.endsWith('.txt') || type.includes('pdf') || type.includes('wordprocessingml') || type.includes('text/plain');
  if (!allowed) throw new Error('Only PDF, DOCX, and TXT attachments are supported.');
  if (size && size > maxBytes) throw new Error(`File exceeds max upload size of ${maxMb} MB.`);
}
module.exports = { extractText, validateUpload };
