/**
 * Document Parser Utility
 * Extracts readable text and metadata from user-uploaded PDF, TXT, MD, and study files directly in the browser.
 */

// Helper to dynamically load PDF.js from trusted CDN when needed
async function loadPdfJs() {
  if (typeof window === 'undefined') return null;
  if (window.pdfjsLib) return window.pdfjsLib;

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.async = true;
    script.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      } else {
        reject(new Error('PDF.js failed to initialize'));
      }
    };
    script.onerror = () => reject(new Error('Failed to load PDF processing library'));
    document.head.appendChild(script);
  });
}

/**
 * Extract text from PDF ArrayBuffer using PDF.js
 */
async function parsePdf(file) {
  const pdfjs = await loadPdfJs();
  if (!pdfjs) throw new Error('PDF reader is only available in browser');

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  let fullText = '';
  const numPages = pdf.numPages;

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map(item => item.str)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (pageText) {
      fullText += `\n[--- Page ${pageNum} ---]\n${pageText}\n`;
    }
  }

  return {
    text: fullText.trim(),
    pageCount: numPages,
  };
}

/**
 * Extract text from plain text formats (.txt, .md, .csv, .json)
 */
function parsePlainText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = (e.target?.result || '').trim();
      const lines = text.split('\n').length;
      const estimatedPages = Math.max(1, Math.ceil(lines / 45));
      resolve({
        text,
        pageCount: estimatedPages,
      });
    };
    reader.onerror = () => reject(new Error('Failed to read text file'));
    reader.readAsText(file);
  });
}

/**
 * Main parser entry point
 * Accepts a File object and returns structured content & statistics
 */
export async function extractTextFromDocument(file) {
  if (!file) throw new Error('No file provided');

  const fileName = file.name || 'document';
  const extension = fileName.split('.').pop()?.toLowerCase() || '';
  const fileSizeKb = Math.round(file.size / 1024);
  const formattedSize = fileSizeKb > 1024 ? `${(fileSizeKb / 1024).toFixed(1)} MB` : `${fileSizeKb} KB`;

  let extracted = { text: '', pageCount: 1 };

  if (extension === 'pdf') {
    extracted = await parsePdf(file);
  } else if (['txt', 'md', 'json', 'csv', 'markdown', 'rtf'].includes(extension)) {
    extracted = await parsePlainText(file);
  } else {
    // Fallback attempt with plain text reader
    try {
      extracted = await parsePlainText(file);
    } catch {
      throw new Error(`Unsupported file type: .${extension}. Please upload a PDF or text file.`);
    }
  }

  const cleanText = extracted.text.replace(/\r\n/g, '\n').trim();
  if (!cleanText || cleanText.length < 30) {
    throw new Error('Could not extract sufficient text from this document. Please ensure the file contains readable text or copy-paste the notes directly.');
  }

  const words = cleanText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const characterCount = cleanText.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  // Infer title from file name without extension
  const detectedTitle = fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase());

  return {
    text: cleanText,
    fileName,
    formattedSize,
    pageCount: extracted.pageCount,
    wordCount,
    characterCount,
    readingTimeMinutes,
    detectedTitle,
  };
}
