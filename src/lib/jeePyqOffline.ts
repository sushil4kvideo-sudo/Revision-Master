import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type PyqSubject = "Physics" | "Chemistry" | "Mathematics";
export type PyqAnswerKind = "choice" | "multiple" | "numeric" | "unknown";

export interface PyqImageSegment {
  pdfPath: string;
  pageNumber: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface PyqQuestion {
  id: string;
  subject: PyqSubject;
  chapter: string;
  chapterKey: string;
  questionNumber: number;
  year: number | null;
  examDate: string | null;
  shift: number | null;
  answerKind: PyqAnswerKind;
  correctAnswer: string | null;
  questionText: string;
  segments: PyqImageSegment[];
}

export interface PyqChapterSummary {
  key: string;
  subject: PyqSubject;
  title: string;
  questionCount: number;
  answerKeyCount: number;
  years: number[];
}

export interface PyqImportSummary {
  importedAt: string;
  pdfCount: number;
  pageCount: number;
  totalQuestions: number;
  gradedQuestions: number;
  chapters: PyqChapterSummary[];
  subjectCounts: Record<PyqSubject, number>;
}

export interface PyqQuestionProgress {
  id: string;
  selectedAnswer: string;
  checked: boolean;
  isCorrect: boolean | null;
  bookmarked: boolean;
  markedForReview: boolean;
  updatedAt: string;
}

const DB_NAME = "revision-master-jee-pyq";
const DB_VERSION = 1;
let databasePromise: Promise<IDBDatabase> | null = null;
const pdfCache = new Map<string, Promise<any>>();

function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
      if (!db.objectStoreNames.contains("pdfs")) db.createObjectStore("pdfs", { keyPath: "path" });
      if (!db.objectStoreNames.contains("questions")) {
        const store = db.createObjectStore("questions", { keyPath: "id" });
        store.createIndex("chapterKey", "chapterKey", { unique: false });
      }
      if (!db.objectStoreNames.contains("progress")) db.createObjectStore("progress", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open offline PYQ storage."));
  });
  return databasePromise;
}

function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Offline database request failed."));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Offline database transaction failed."));
    transaction.onabort = () => reject(transaction.error || new Error("Offline database transaction was cancelled."));
  });
}

async function clearOfflineData(): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(["meta", "pdfs", "questions", "progress"], "readwrite");
  transaction.objectStore("meta").clear();
  transaction.objectStore("pdfs").clear();
  transaction.objectStore("questions").clear();
  transaction.objectStore("progress").clear();
  await transactionDone(transaction);
  pdfCache.clear();
}

async function savePdf(path: string, bytes: Uint8Array): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction("pdfs", "readwrite");
  transaction.objectStore("pdfs").put({ path, data: bytes });
  await transactionDone(transaction);
}

async function saveQuestions(questions: PyqQuestion[]): Promise<void> {
  if (!questions.length) return;
  const db = await openDatabase();
  const transaction = db.transaction("questions", "readwrite");
  const store = transaction.objectStore("questions");
  for (const question of questions) store.put(question);
  await transactionDone(transaction);
}

async function saveSummary(summary: PyqImportSummary): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction("meta", "readwrite");
  transaction.objectStore("meta").put({ key: "summary", value: summary });
  await transactionDone(transaction);
}

const BUNDLED_PYQ_VERSION = "jee-main-2022-2026-v2";
let bundledBankPromise: Promise<PyqImportSummary> | null = null;

export async function ensureBundledPyqBank(): Promise<PyqImportSummary> {
  if (bundledBankPromise) return bundledBankPromise;
  bundledBankPromise = (async () => {
    const db = await openDatabase();
    const metaStore = db.transaction("meta", "readonly").objectStore("meta");
    const [versionRecord, summaryRecord, questionCount, pdfCount] = await Promise.all([
      requestValue<any>(metaStore.get("bundledBankVersion")),
      requestValue<any>(metaStore.get("summary")),
      requestValue<number>(db.transaction("questions", "readonly").objectStore("questions").count()),
      requestValue<number>(db.transaction("pdfs", "readonly").objectStore("pdfs").count()),
    ]);
    if (
      versionRecord?.value === BUNDLED_PYQ_VERSION &&
      summaryRecord?.value?.totalQuestions === 8349 &&
      questionCount === 8349 &&
      pdfCount === 104
    ) {
      return summaryRecord.value as PyqImportSummary;
    }

    const assetBase = import.meta.env.BASE_URL || "/";
    const response = await fetch(assetBase + "pyq-assets.zip", { cache: "force-cache" });
    if (!response.ok) {
      throw new Error("The bundled PYQ asset archive is missing: public/pyq-assets.zip (" + response.status + ").");
    }
    const archive = await response.arrayBuffer();
    const entries = readZipDirectory(archive, true);
    const readJson = async (path: string) => {
      const entry = entries.find(item => item.path === path);
      if (!entry) throw new Error("The bundled PYQ archive is missing " + path + ".");
      const bytes = await extractZipEntry(archive, entry);
      return JSON.parse(new TextDecoder().decode(bytes));
    };
    const [manifest, physics, chemistry, mathematics] = await Promise.all([
      readJson("pyq-bank/manifest.json"),
      readJson("pyq-bank/physics.json"),
      readJson("pyq-bank/chemistry.json"),
      readJson("pyq-bank/mathematics.json"),
    ]);
    const questions = [
      ...(physics as PyqQuestion[]),
      ...(chemistry as PyqQuestion[]),
      ...(mathematics as PyqQuestion[]),
    ];
    const pdfEntries = entries.filter(entry =>
      entry.path.startsWith("pyq-pdfs/") && entry.path.toLowerCase().endsWith(".pdf")
    );
    if (
      questions.length !== 8349 ||
      pdfEntries.length !== 104 ||
      questions.some(question => !question.id || !question.chapterKey || !question.segments?.length || !question.questionText)
    ) {
      throw new Error("The bundled PYQ archive failed validation. Expected 8,349 questions and 104 original PDFs for 2022–2026.");
    }

    // Extract the source PDFs once so diagrams and equations are available offline after first launch.
    const pdfRows: Array<{ path: string; data: Uint8Array }> = [];
    for (const entry of pdfEntries) {
      const bytes = await extractZipEntry(archive, entry);
      pdfRows.push({
        path: entry.path.replace(/^pyq-pdfs\//i, ""),
        data: bytes,
      });
    }

    const summary: PyqImportSummary = {
      importedAt: String(manifest.importedAt || new Date().toISOString()),
      pdfCount: pdfRows.length,
      pageCount: Number(manifest.pageCount) || 2186,
      totalQuestions: questions.length,
      gradedQuestions: questions.filter(question => Boolean(question.correctAnswer)).length,
      chapters: manifest.chapters as PyqChapterSummary[],
      subjectCounts: {
        Physics: (physics as PyqQuestion[]).length,
        Chemistry: (chemistry as PyqQuestion[]).length,
        Mathematics: (mathematics as PyqQuestion[]).length,
      },
    };

    const transaction = db.transaction(["meta", "questions", "pdfs"], "readwrite");
    transaction.objectStore("questions").clear();
    transaction.objectStore("pdfs").clear();
    const questionStore = transaction.objectStore("questions");
    for (const question of questions) questionStore.put(question);
    const pdfStore = transaction.objectStore("pdfs");
    for (const pdf of pdfRows) pdfStore.put(pdf);
    const meta = transaction.objectStore("meta");
    meta.put({ key: "summary", value: summary });
    meta.put({ key: "bundledBankVersion", value: BUNDLED_PYQ_VERSION });
    await transactionDone(transaction);
    pdfCache.clear();
    return summary;
  })().catch(error => {
    bundledBankPromise = null;
    throw error;
  });
  return bundledBankPromise;
}

export async function getPyqImportSummary(): Promise<PyqImportSummary | null> {
  await ensureBundledPyqBank();
  const db = await openDatabase();
  const record = await requestValue<any>(db.transaction("meta", "readonly").objectStore("meta").get("summary"));
  return record?.value || null;
}

export async function getAllPyqQuestions(): Promise<PyqQuestion[]> {
  await ensureBundledPyqBank();
  const db = await openDatabase();
  const rows = await requestValue<PyqQuestion[]>(db.transaction("questions", "readonly").objectStore("questions").getAll());
  return rows.sort((a, b) =>
    a.subject.localeCompare(b.subject) ||
    a.chapter.localeCompare(b.chapter) ||
    a.questionNumber - b.questionNumber
  );
}

export async function getAllPyqProgress(): Promise<PyqQuestionProgress[]> {
  const db = await openDatabase();
  return requestValue<PyqQuestionProgress[]>(
    db.transaction("progress", "readonly").objectStore("progress").getAll(),
  );
}

export async function savePyqProgress(progress: PyqQuestionProgress): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction("progress", "readwrite");
  transaction.objectStore("progress").put(progress);
  await transactionDone(transaction);
}

function findEndOfCentralDirectory(view: DataView): number {
  const lowerBound = Math.max(0, view.byteLength - 65557);
  for (let offset = view.byteLength - 22; offset >= lowerBound; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) return offset;
  }
  throw new Error("This ZIP file does not have a valid central directory.");
}

interface ZipEntry {
  path: string;
  compression: number;
  compressedSize: number;
  localHeaderOffset: number;
}

function readZipDirectory(buffer: ArrayBuffer, includeJson = false): ZipEntry[] {
  const view = new DataView(buffer);
  const decoder = new TextDecoder();
  const endOffset = findEndOfCentralDirectory(view);
  const entryCount = view.getUint16(endOffset + 10, true);
  let cursor = view.getUint32(endOffset + 16, true);
  const entries: ZipEntry[] = [];

  for (let index = 0; index < entryCount; index += 1) {
    if (view.getUint32(cursor, true) !== 0x02014b50) {
      throw new Error("The ZIP directory is damaged or uses an unsupported ZIP layout.");
    }
    const compression = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);
    const path = decoder.decode(new Uint8Array(buffer, cursor + 46, nameLength));
    if (!path.endsWith("/") && (includeJson ? /\.(?:pdf|json)$/i.test(path) : /\.pdf$/i.test(path))) {
      entries.push({ path, compression, compressedSize, localHeaderOffset });
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function extractZipEntry(buffer: ArrayBuffer, entry: ZipEntry): Promise<Uint8Array> {
  const view = new DataView(buffer);
  const offset = entry.localHeaderOffset;
  if (view.getUint32(offset, true) !== 0x04034b50) {
    throw new Error("A PDF entry in the ZIP archive is damaged.");
  }
  const nameLength = view.getUint16(offset + 26, true);
  const extraLength = view.getUint16(offset + 28, true);
  const dataOffset = offset + 30 + nameLength + extraLength;
  const compressed = new Uint8Array(buffer, dataOffset, entry.compressedSize);

  if (entry.compression === 0) return new Uint8Array(compressed);
  if (entry.compression !== 8) {
    throw new Error("The ZIP archive uses a compression method that this app cannot import.");
  }
  if (typeof DecompressionStream === "undefined") {
    throw new Error("This Android WebView does not support ZIP decompression. Update Android System WebView and retry.");
  }
  try {
    const stream = new Blob([compressed]).stream().pipeThrough(
      new DecompressionStream("deflate-raw" as CompressionFormat),
    );
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    throw new Error("Could not decompress " + entry.path + " from the ZIP file.");
  }
}

interface TextLine {
  top: number;
  left: number;
  text: string;
}

function buildTextLines(items: any[], viewport: any): TextLine[] {
  const groups: Array<{ top: number; left: number; parts: Array<{ x: number; text: string }> }> = [];
  for (const item of items) {
    if (typeof item.str !== "string" || !item.str.trim() || !item.transform) continue;
    const point = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
    const height = Number(item.height) || 9;
    const top = Math.max(0, point[1] - height);
    let group = groups.find(candidate => Math.abs(candidate.top - top) < 3.2);
    if (!group) {
      group = { top, left: point[0], parts: [] };
      groups.push(group);
    }
    group.left = Math.min(group.left, point[0]);
    group.parts.push({ x: point[0], text: item.str });
  }
  return groups
    .map(group => ({
      top: group.top,
      left: group.left,
      text: group.parts.sort((a, b) => a.x - b.x).map(part => part.text).join(" ").replace(/\s+/g, " ").trim(),
    }))
    .filter(line => line.text)
    .sort((a, b) => a.top - b.top);
}

function getSubjectFromPath(path: string): PyqSubject {
  const folder = path.split("/")[0].toLowerCase();
  if (folder === "physics") return "Physics";
  if (folder === "chemistry") return "Chemistry";
  return "Mathematics";
}

function getChapterTitle(path: string): string {
  const file = path.split("/").pop() || path;
  return file
    .replace(/^PrepWiser_/i, "")
    .replace(/_JEE-Main-PYQs\.pdf$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function answerKindFor(answer: string | null, numericalHeader: boolean): PyqAnswerKind {
  if (!answer) return numericalHeader ? "numeric" : "unknown";
  const clean = answer.toUpperCase().replace(/\s+/g, "");
  if (/^[A-D]$/.test(clean)) return "choice";
  if (/^[A-D](?:[,/][A-D])+$/.test(clean)) return "multiple";
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(clean)) return "numeric";
  return numericalHeader ? "numeric" : "unknown";
}

function parseAnswerKey(lines: TextLine[]): Map<number, string> {
  const result = new Map<number, string>();
  const first = lines.findIndex(line => /Answer\s*key\s*:/i.test(line.text));
  if (first < 0) return result;

  const answerLines = lines.slice(first + 1);
  const inlinePattern = /(?:^|\s)(\d{1,3})\.\s*(A(?:\s*[,/]\s*[A-D])+|[B-D]|A|[+-]?(?:\d+(?:\.\d*)?|\.\d+))(?=\s|$)/g;
  let pendingNumber: number | null = null;

  for (const line of answerLines) {
    const text = line.text.trim().replace(/[−–—]/g, "-").replace(/\u00a0/g, " ");
    inlinePattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    let foundInline = false;
    while ((match = inlinePattern.exec(text)) !== null) {
      result.set(Number(match[1]), match[2].replace(/\s+/g, "").replace(/\//g, ","));
      foundInline = true;
    }
    if (foundInline) {
      pendingNumber = null;
      continue;
    }

    const numberOnly = text.match(/^(\d{1,3})\.$/);
    if (numberOnly) {
      pendingNumber = Number(numberOnly[1]);
      continue;
    }
    if (pendingNumber !== null && /^(?:[A-D](?:\s*[,/]\s*[A-D])*|[+-]?(?:\d+(?:\.\d*)?|\.\d+))$/i.test(text)) {
      result.set(pendingNumber, text.toUpperCase().replace(/\s+/g, "").replace(/\//g, ","));
      pendingNumber = null;
    }
  }
  return result;
}

function cleanQuestionLines(lines: TextLine[], start: number, end: number): string {
  return lines
    .filter(line => line.top >= start && line.top < end)
    .map(line => line.text.trim())
    .filter(text =>
      text &&
      !/^Q\s*\d+\b/i.test(text) &&
      !/^JEE Main\s+20\d{2}/i.test(text) &&
      !/Step-by-step solution/i.test(text) &&
      !/prepwiser\.in\/questions/i.test(text) &&
      !/^NUMERICAL$/i.test(text) &&
      !/^PrepWiser\b/i.test(text) &&
      !/^\d+\s*\/\s*\d+$/.test(text) &&
      !/^Solve these online/i.test(text)
    )
    .join("\n")
    .trim();
}

async function parsePdf(
  path: string,
  bytes: Uint8Array,
  onPage: (completed: number, total: number) => void,
): Promise<{ questions: PyqQuestion[]; pageCount: number; answerCount: number }> {
  const subject = getSubjectFromPath(path);
  const chapter = getChapterTitle(path);
  const chapterKey = subject + "::" + chapter;
  const loadingTask = pdfjsLib.getDocument({
    data: bytes,
    useSystemFonts: true,
    isEvalSupported: false,
  } as any);
  const pdf = await loadingTask.promise;
  const questions: PyqQuestion[] = [];
  const answerMap = new Map<number, string>();
  let activeQuestion: PyqQuestion | null = null;

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();
    const lines = buildTextLines(textContent.items as any[], viewport);
    const pageText = lines.map(line => line.text).join("\n");
    const isAnswerPage = /Answer\s*key\s*:/i.test(pageText);

    if (isAnswerPage) {
      for (const [number, answer] of parseAnswerKey(lines)) answerMap.set(number, answer);
      onPage(pageNumber, pdf.numPages);
      continue;
    }

    const starts = lines
      .map((line, index) => {
        const match = line.text.match(/^Q\s*(\d+)\b/i);
        const nearbyHeader = lines
          .filter(candidate => candidate.top >= line.top && candidate.top < line.top + 38)
          .map(candidate => candidate.text)
          .join(" ");
        // Formulae can contain symbols such as Q1, Q2 and Q24. A real
        // question label is left-aligned and is followed by its JEE paper metadata.
        if (!match || line.left > 85 || !/JEE Main\s+20\d{2}/i.test(nearbyHeader)) return null;
        return { index, number: Number(match[1]), top: line.top };
      })
      .filter((item): item is { index: number; number: number; top: number } => item !== null);

    if (!starts.length) {
      const promotionalPage = /Practise this chapter online|Done with the paper version|Scan the code|Also free on PrepWiser|Daily Arena|Spotted a mistake|formula sheet|revision notes/i.test(pageText);
      if (activeQuestion && pageNumber > 1 && pageText.trim() && !promotionalPage) {
        const usefulText = lines.some(line =>
          !/^PrepWiser\b/i.test(line.text) &&
          !/^\d+\s*\/\s*\d+$/.test(line.text) &&
          !/^(?:Physics|Chemistry|Mathematics)\s*·/i.test(line.text)
        );
        if (usefulText) {
          activeQuestion.segments.push({
            pdfPath: path,
            pageNumber,
            x0: 34,
            y0: 42,
            x1: viewport.width - 34,
            y1: Math.max(44, viewport.height - 42),
          });
          const continuation = cleanQuestionLines(lines, 42, viewport.height - 42);
          if (continuation) activeQuestion.questionText += "\n" + continuation;
        }
      }
      onPage(pageNumber, pdf.numPages);
      continue;
    }

    if (activeQuestion && starts[0].top > 150) {
      const preceding = cleanQuestionLines(lines, 42, starts[0].top - 5);
      if (preceding) {
        activeQuestion.segments.push({
          pdfPath: path,
          pageNumber,
          x0: 34,
          y0: 42,
          x1: viewport.width - 34,
          y1: Math.max(45, starts[0].top - 5),
        });
        activeQuestion.questionText += "\n" + preceding;
      }
    }

    for (let index = 0; index < starts.length; index += 1) {
      const current = starts[index];
      const next = starts[index + 1];
      const y0 = Math.max(24, current.top - 5);
      const y1 = next ? Math.max(y0 + 36, next.top - 7) : Math.max(y0 + 36, viewport.height - 42);
      const header = lines
        .filter(line => line.top >= current.top && line.top < current.top + 34)
        .map(line => line.text)
        .join(" ");
      const yearMatch = header.match(/\b(20\d{2})\b/);
      const shiftMatch = header.match(/Shift\s*(\d+)/i);
      const dateMatch = header.match(/JEE Main\s+20\d{2}\s*[·•]\s*(.*?)\s*[·•]\s*Shift/i);
      const numericalHeader = /NUMERICAL/i.test(header);
      const questionText = cleanQuestionLines(lines, current.top + 14, y1);
      const question: PyqQuestion = {
        id: path + "::" + current.number,
        subject,
        chapter,
        chapterKey,
        questionNumber: current.number,
        year: yearMatch ? Number(yearMatch[1]) : null,
        examDate: dateMatch ? dateMatch[1].trim() : null,
        shift: shiftMatch ? Number(shiftMatch[1]) : null,
        answerKind: numericalHeader ? "numeric" : "unknown",
        correctAnswer: null,
        questionText,
        segments: [{
          pdfPath: path,
          pageNumber,
          x0: 34,
          y0,
          x1: viewport.width - 34,
          y1,
        }],
      };
      questions.push(question);
      activeQuestion = question;
    }
    onPage(pageNumber, pdf.numPages);
  }

  for (const question of questions) {
    const answer = answerMap.get(question.questionNumber) ?? null;
    question.correctAnswer = answer;
    question.answerKind = answerKindFor(answer, question.answerKind === "numeric");
  }

  await pdf.destroy();
  return { questions, pageCount: pdf.numPages, answerCount: answerMap.size };
}

export async function importPyqZip(
  file: File,
  onProgress: (progress: { stage: string; completedFiles: number; totalFiles: number; completedPages: number; totalPages: number }) => void,
): Promise<PyqImportSummary> {
  if (!file.name.toLowerCase().endsWith(".zip")) throw new Error("Choose the supplied ZIP file, not an individual PDF.");
  const archive = await file.arrayBuffer();
  const entries = readZipDirectory(archive);
  if (!entries.length) throw new Error("No PDF files were found inside this ZIP.");
  if (entries.length < 90) {
    throw new Error("Only " + entries.length + " PDFs were found. The complete subject-wise ZIP should contain 104 PDFs.");
  }

  await clearOfflineData();
  const chapterMap = new Map<string, PyqChapterSummary>();
  const subjectCounts: Record<PyqSubject, number> = { Physics: 0, Chemistry: 0, Mathematics: 0 };
  let completedPages = 0;
  let totalPages = 0;
  let gradedQuestions = 0;

  onProgress({
    stage: "Reading ZIP archive",
    completedFiles: 0,
    totalFiles: entries.length,
    completedPages: 0,
    totalPages: 0,
  });

  for (let fileIndex = 0; fileIndex < entries.length; fileIndex += 1) {
    const entry = entries[fileIndex];
    onProgress({
      stage: "Importing " + getChapterTitle(entry.path),
      completedFiles: fileIndex,
      totalFiles: entries.length,
      completedPages,
      totalPages,
    });
    const bytes = await extractZipEntry(archive, entry);
    await savePdf(entry.path, bytes);
    const parsed = await parsePdf(entry.path, bytes, (page, filePages) => {
      onProgress({
        stage: "Scanning " + getChapterTitle(entry.path),
        completedFiles: fileIndex,
        totalFiles: entries.length,
        completedPages: completedPages + page,
        totalPages: totalPages + filePages,
      });
    });

    await saveQuestions(parsed.questions);
    totalPages += parsed.pageCount;
    completedPages += parsed.pageCount;
    const subject = getSubjectFromPath(entry.path);
    const title = getChapterTitle(entry.path);
    const key = subject + "::" + title;
    const answerKeyCount = parsed.questions.filter(question => question.correctAnswer !== null).length;
    chapterMap.set(key, {
      key,
      subject,
      title,
      questionCount: parsed.questions.length,
      answerKeyCount,
      years: Array.from(new Set(parsed.questions.map(question => question.year).filter((year): year is number => year !== null))).sort(),
    });
    subjectCounts[subject] += parsed.questions.length;
    gradedQuestions += answerKeyCount;
  }

  const chapters = Array.from(chapterMap.values()).sort((a, b) =>
    a.subject.localeCompare(b.subject) || a.title.localeCompare(b.title)
  );
  const summary: PyqImportSummary = {
    importedAt: new Date().toISOString(),
    pdfCount: entries.length,
    pageCount: totalPages,
    totalQuestions: chapters.reduce((total, chapter) => total + chapter.questionCount, 0),
    gradedQuestions,
    chapters,
    subjectCounts,
  };
  await saveSummary(summary);
  onProgress({
    stage: "Offline question bank ready",
    completedFiles: entries.length,
    totalFiles: entries.length,
    completedPages: totalPages,
    totalPages,
  });
  return summary;
}

export async function renderPyqSegment(
  canvas: HTMLCanvasElement,
  segment: PyqImageSegment,
  scale = 2,
): Promise<void> {
  const db = await openDatabase();
  let cached = pdfCache.get(segment.pdfPath);
  if (!cached) {
    cached = requestValue<any>(db.transaction("pdfs", "readonly").objectStore("pdfs").get(segment.pdfPath))
      .then(async record => {
        let bytes: Uint8Array;
        if (record?.data) {
          bytes = record.data instanceof Uint8Array ? record.data : new Uint8Array(record.data);
        } else {
          const assetBase = import.meta.env.BASE_URL || "/";
          const response = await fetch(assetBase + "pyq-pdfs/" + segment.pdfPath, { cache: "force-cache" });
          if (!response.ok) throw new Error("Original question PDF is missing from the bundled app assets: " + segment.pdfPath);
          bytes = new Uint8Array(await response.arrayBuffer());
          await savePdf(segment.pdfPath, bytes);
        }
        return pdfjsLib.getDocument({
          data: bytes,
          useSystemFonts: true,
          isEvalSupported: false,
        } as any).promise;
      })
      .catch(error => {
        pdfCache.delete(segment.pdfPath);
        throw error;
      });
    pdfCache.set(segment.pdfPath, cached);
  }
  const pdf = await cached;
  const page = await pdf.getPage(segment.pageNumber);
  const viewport = page.getViewport({ scale });
  const width = Math.max(1, Math.ceil((segment.x1 - segment.x0) * scale));
  const height = Math.max(1, Math.ceil((segment.y1 - segment.y0) * scale));
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the question image.");
  await page.render({
    canvasContext: context,
    viewport,
    transform: [1, 0, 0, 1, -segment.x0 * scale, -segment.y0 * scale],
  } as any).promise;
}

export function checkPyqAnswer(question: PyqQuestion, selectedAnswer: string): boolean | null {
  if (!question.correctAnswer) return null;
  const expected = question.correctAnswer.trim();
  if (question.answerKind === "choice" || question.answerKind === "multiple") {
    const normalizeSet = (value: string) => value.toUpperCase().split(/[,/+\s]+/).filter(Boolean).sort().join(",");
    return normalizeSet(selectedAnswer) === normalizeSet(expected);
  }
  const actualNumber = Number(selectedAnswer.trim());
  const expectedNumber = Number(expected);
  if (selectedAnswer.trim() && Number.isFinite(actualNumber) && Number.isFinite(expectedNumber)) {
    return Math.abs(actualNumber - expectedNumber) <= Math.max(0.001, Math.abs(expectedNumber) * 0.0001);
  }
  return selectedAnswer.trim().toLowerCase() === expected.toLowerCase();
}
