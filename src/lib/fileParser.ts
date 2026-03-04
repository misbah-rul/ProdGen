import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';

// Initialize PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export async function extractTextFromFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  try {
    if (ext === 'txt' || ext === 'md' || ext === 'csv') {
      return await file.text();
    }

    if (ext === 'pdf') {
      return await extractTextFromPDF(file);
    }

    if (ext === 'docx') {
      return await extractTextFromDOCX(file);
    }

    if (ext === 'xlsx' || ext === 'xls') {
      return await extractTextFromXLSX(file);
    }
    
    // Fallback for unsupported types, or we can throw an error
    return `[Unsupported file type: ${file.name}]`;
  } catch (error) {
    console.error(`Error extracting text from ${file.name}:`, error);
    return `[Error extracting text from ${file.name}]`;
  }
}

async function extractTextFromPDF(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join(' ');
    fullText += pageText + '\n\n';
  }

  return fullText;
}

async function extractTextFromDOCX(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

async function extractTextFromXLSX(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: 'array' });
  let fullText = '';

  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const csv = XLSX.utils.sheet_to_csv(sheet);
    fullText += `--- Sheet: ${sheetName} ---\n${csv}\n\n`;
  });

  return fullText;
}
