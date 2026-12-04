import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  FileArchive,
  Flag,
  LoaderCircle,
  RefreshCw,
  Search,
  Trophy,
  X,
} from "lucide-react";
import {
  checkPyqAnswer,
  getAllPyqProgress,
  getAllPyqQuestions,
  getPyqImportSummary,
  importPyqZip,
  renderPyqSegment,
  savePyqProgress,
  type PyqChapterSummary,
  type PyqImportSummary,
  type PyqQuestion,
  type PyqQuestionProgress,
  type PyqImageSegment,
} from "../lib/jeePyqOffline";

const SUBJECTS = ["All", "Physics", "Chemistry", "Mathematics"] as const;
type SubjectFilter = (typeof SUBJECTS)[number];

function OriginalQuestionSegment({ segment }: { segment: PyqImageSegment }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    setError("");
    renderPyqSegment(canvas, segment, 2)
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not render this question image.");
      });
    return () => {
      cancelled = true;
    };
  }, [segment.pdfPath, segment.pageNumber, segment.x0, segment.y0, segment.x1, segment.y1]);

  return (
    <div className="overflow-hidden rounded-xl border border-subtle bg-white">
      {error ? (
        <p className="p-3 text-xs text-red-600">{error}</p>
      ) : (
        <canvas ref={canvasRef} className="block h-auto w-full" />
      )}
    </div>
  );
}

function formatYearRange(years: number[]): string {
  if (!years.length) return "Year not detected";
  return years.length === 1 ? String(years[0]) : years[0] + "–" + years[years.length - 1];
}

function subjectColor(subject: string): string {
  if (subject === "Physics") return "bg-sky-500/10 text-sky-700";
  if (subject === "Chemistry") return "bg-emerald-500/10 text-emerald-700";
  return "bg-violet-500/10 text-violet-700";
}

const PYQPractice: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedSubject = searchParams.get("subject");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [summary, setSummary] = useState<PyqImportSummary | null>(null);
  const [loadingBank, setLoadingBank] = useState(true);
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const [importProgress, setImportProgress] = useState(0);
  const [importError, setImportError] = useState("");
  const [subject, setSubject] = useState<SubjectFilter>(() =>
    requestedSubject && SUBJECTS.includes(requestedSubject as SubjectFilter)
      ? (requestedSubject as SubjectFilter)
      : "All",
  );
  const [search, setSearch] = useState("");
  const [selectedChapter, setSelectedChapter] = useState<PyqChapterSummary | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<PyqQuestion[]>([]);
  const [sessionProgress, setSessionProgress] = useState<Record<string, PyqQuestionProgress>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [showOriginal, setShowOriginal] = useState(false);
  const [sessionFinished, setSessionFinished] = useState(false);

  useEffect(() => {
    const nextSubject = requestedSubject && SUBJECTS.includes(requestedSubject as SubjectFilter)
      ? (requestedSubject as SubjectFilter)
      : "All";
    setSubject(nextSubject);
  }, [requestedSubject]);

  useEffect(() => {
    let mounted = true;
    Promise.all([getPyqImportSummary(), getAllPyqProgress()])
      .then(([storedSummary, progress]) => {
        if (!mounted) return;
        setSummary(storedSummary);
        setSessionProgress(Object.fromEntries(progress.map(item => [item.id, item])));
      })
      .catch((error: unknown) => {
        if (mounted) setImportError(error instanceof Error ? error.message : "Could not read offline question bank.");
      })
      .finally(() => {
        if (mounted) setLoadingBank(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const chapters = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase();
    return (summary?.chapters || []).filter(chapter => {
      const subjectMatch = subject === "All" || chapter.subject === subject;
      const textMatch = !normalized ||
        chapter.title.toLocaleLowerCase().includes(normalized) ||
        chapter.subject.toLocaleLowerCase().includes(normalized);
      return subjectMatch && textMatch;
    });
  }, [summary, subject, search]);

  const currentQuestion = sessionQuestions[questionIndex] || null;
  const currentProgress = currentQuestion ? sessionProgress[currentQuestion.id] : undefined;
  const attemptedCount = sessionQuestions.filter(question => sessionProgress[question.id]?.checked).length;
  const correctCount = sessionQuestions.filter(question => sessionProgress[question.id]?.checked && sessionProgress[question.id]?.isCorrect === true).length;
  const bookmarkedCount = sessionQuestions.filter(question => sessionProgress[question.id]?.bookmarked).length;

  useEffect(() => {
    setSelectedAnswer(currentProgress?.selectedAnswer || "");
    setShowOriginal(false);
  }, [currentQuestion?.id]);

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportError("");
    setImportProgress(0);
    setImportStatus("Opening ZIP file…");
    setSummary(null);
    setSelectedChapter(null);
    setSessionQuestions([]);
    try {
      const imported = await importPyqZip(file, progress => {
        setImportStatus(progress.stage);
        const filePart = progress.totalFiles ? progress.completedFiles / progress.totalFiles : 0;
        const pagePart = progress.totalPages ? progress.completedPages / progress.totalPages : 0;
        setImportProgress(Math.min(99, Math.round((filePart * 0.45 + pagePart * 0.55) * 100)));
      });
      const savedProgress = await getAllPyqProgress();
      setSessionProgress(Object.fromEntries(savedProgress.map(item => [item.id, item])));
      setSummary(imported);
      setImportProgress(100);
      setImportStatus("Offline question bank ready");
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "The ZIP file could not be imported.");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const startChapter = async (chapter: PyqChapterSummary) => {
    const all = await getAllPyqQuestions();
    const questions = all
      .filter(question => question.chapterKey === chapter.key)
      .sort((a, b) => {
        const yearA = a.year || 0;
        const yearB = b.year || 0;
        return yearB - yearA || a.questionNumber - b.questionNumber;
      });
    setSelectedChapter(chapter);
    setSessionQuestions(questions);
    setQuestionIndex(0);
    setSessionFinished(false);
    setShowOriginal(false);
  };

  const startMixedPractice = async () => {
    const all = await getAllPyqQuestions();
    const mixed = [...all].sort((a, b) => {
      const yearA = a.year || 0;
      const yearB = b.year || 0;
      return yearB - yearA || a.subject.localeCompare(b.subject) || a.chapter.localeCompare(b.chapter);
    });
    setSelectedChapter({
      key: "ALL::MIXED",
      subject: "Physics",
      title: "Mixed practice · All subjects",
      questionCount: mixed.length,
      answerKeyCount: mixed.filter(question => question.correctAnswer).length,
      years: [],
    });
    setSessionQuestions(mixed);
    setQuestionIndex(0);
    setSessionFinished(false);
  };

  const goBackToChapters = () => {
    setSelectedChapter(null);
    setSessionQuestions([]);
    setSessionFinished(false);
  };

  const saveCurrentProgress = async (patch: Partial<PyqQuestionProgress>) => {
    if (!currentQuestion) return;
    const existing = sessionProgress[currentQuestion.id];
    const next: PyqQuestionProgress = {
      id: currentQuestion.id,
      selectedAnswer: selectedAnswer,
      checked: existing?.checked ?? false,
      isCorrect: existing?.isCorrect ?? null,
      bookmarked: existing?.bookmarked ?? false,
      markedForReview: existing?.markedForReview ?? false,
      updatedAt: new Date().toISOString(),
      ...patch,
    };
    await savePyqProgress(next);
    setSessionProgress(previous => ({ ...previous, [currentQuestion.id]: next }));
  };

  const checkAnswer = async () => {
    if (!currentQuestion || !selectedAnswer.trim()) return;
    const result = checkPyqAnswer(currentQuestion, selectedAnswer);
    await saveCurrentProgress({
      selectedAnswer,
      checked: true,
      isCorrect: result,
    });
  };

  const toggleBookmark = async () => {
    if (!currentQuestion) return;
    await saveCurrentProgress({ bookmarked: !currentProgress?.bookmarked });
  };

  const toggleReview = async () => {
    if (!currentQuestion) return;
    await saveCurrentProgress({ markedForReview: !currentProgress?.markedForReview });
  };

  const selectOption = (option: string) => {
    if (currentQuestion?.answerKind === "multiple") {
      const selected = selectedAnswer ? selectedAnswer.split(",").filter(Boolean) : [];
      const next = selected.includes(option)
        ? selected.filter(item => item !== option)
        : [...selected, option];
      setSelectedAnswer(next.sort().join(","));
    } else {
      setSelectedAnswer(option);
    }
  };

  const nextQuestion = () => {
    if (questionIndex < sessionQuestions.length - 1) setQuestionIndex(index => index + 1);
    else setSessionFinished(true);
  };

  if (loadingBank) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 px-6 text-center">
        <LoaderCircle className="animate-spin text-primary" size={28} />
        <p className="text-sm font-bold">Loading offline PYQ bank…</p>
      </div>
    );
  }

  if (selectedChapter && sessionQuestions.length > 0 && !sessionFinished && currentQuestion) {
    const isMultiple = currentQuestion.answerKind === "multiple";
    const isNumeric = currentQuestion.answerKind === "numeric";
    const hasChoices = !isNumeric && (
      currentQuestion.answerKind === "choice" ||
      isMultiple ||
      /\(\s*A\s*\)|\bA[.)]\s/.test(currentQuestion.questionText)
    );
    const checked = !!currentProgress?.checked;
    const answerResult = currentProgress?.isCorrect;

    return (
      <div className="min-h-screen px-4 pb-28 pt-4 text-primary-fg">
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goBackToChapters}
            className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold text-secondary-fg"
          >
            <ArrowLeft size={18} /> Chapters
          </button>
          <span className="rounded-full bg-surface-2 px-3 py-1.5 text-[11px] font-extrabold tabular-nums">
            {questionIndex + 1} / {sessionQuestions.length}
          </span>
        </div>

        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: (((questionIndex + 1) / sessionQuestions.length) * 100) + "%" }}
          />
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className={"rounded-full px-2.5 py-1 text-[10px] font-extrabold " + subjectColor(currentQuestion.subject)}>
            {currentQuestion.subject}
          </span>
          <span className="text-[11px] font-bold text-secondary-fg">{currentQuestion.chapter}</span>
        </div>

        <section className="rounded-2xl border border-subtle bg-elevated p-4 shadow-sm">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-secondary-fg">
                Question {currentQuestion.questionNumber}
              </p>
              <p className="mt-1 text-xs font-bold text-secondary-fg">
                {[currentQuestion.year, currentQuestion.examDate, currentQuestion.shift ? "Shift " + currentQuestion.shift : null]
                  .filter(Boolean)
                  .join(" · ") || "Exam details not detected"}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={toggleReview}
                title="Mark for review"
                aria-label="Mark for review"
                className={"rounded-lg p-2 " + (currentProgress?.markedForReview ? "bg-amber-500/15 text-amber-600" : "bg-surface-2 text-secondary-fg")}
              >
                <Flag size={16} />
              </button>
              <button
                type="button"
                onClick={toggleBookmark}
                title="Bookmark question"
                aria-label="Bookmark question"
                className={"rounded-lg p-2 " + (currentProgress?.bookmarked ? "bg-primary/10 text-primary" : "bg-surface-2 text-secondary-fg")}
              >
                <Bookmark size={16} fill={currentProgress?.bookmarked ? "currentColor" : "none"} />
              </button>
            </div>
          </div>

          {currentQuestion.questionText ? (
            <div className="whitespace-pre-wrap break-words text-[15px] leading-7 text-primary-fg">
              {currentQuestion.questionText}
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-secondary-fg">
              The PDF stores this question mainly as a visual layout. Open the exact question image below.
            </p>
          )}

          <button
            type="button"
            onClick={() => setShowOriginal(value => !value)}
            className="mt-4 flex w-full items-center justify-between rounded-xl border border-subtle bg-surface-2 px-3 py-3 text-left text-xs font-extrabold"
          >
            <span className="inline-flex items-center gap-2">
              <CircleHelp size={15} />
              {showOriginal ? "Hide exact PDF question image" : "View exact question image (equations / diagrams)"}
            </span>
            <span>{showOriginal ? "−" : "+"}</span>
          </button>
          {showOriginal && (
            <div className="mt-3 space-y-3">
              {currentQuestion.segments.map((segment, index) => (
                <OriginalQuestionSegment
                  key={currentQuestion.id + "-segment-" + index}
                  segment={segment}
                />
              ))}
              <p className="text-[10px] leading-relaxed text-secondary-fg">
                Original question artwork is rendered inside Revision Master. Source solution links in the page are not opened.
              </p>
            </div>
          )}
        </section>

        <section className="mt-4 rounded-2xl border border-subtle bg-elevated p-4">
          <div className="mb-3">
            <h2 className="text-sm font-extrabold">Your answer</h2>
            <p className="mt-1 text-[11px] text-secondary-fg">
              {isMultiple ? "Select all correct options." : isNumeric ? "Enter the numerical answer." : "Choose one option."}
            </p>
          </div>

          {hasChoices ? (
            <div className="grid grid-cols-4 gap-2">
              {["A", "B", "C", "D"].map(option => {
                const chosen = isMultiple
                  ? selectedAnswer.split(",").filter(Boolean).includes(option)
                  : selectedAnswer === option;
                return (
                  <button
                    type="button"
                    key={option}
                    disabled={checked}
                    onClick={() => selectOption(option)}
                    className={
                      "rounded-xl border px-3 py-3.5 text-sm font-black transition " +
                      (chosen
                        ? "border-primary bg-primary text-white shadow-sm"
                        : "border-subtle bg-surface-2 text-primary-fg") +
                      (checked ? " opacity-80" : " active:scale-95")
                    }
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          ) : (
            <input
              type="text"
              inputMode="decimal"
              value={selectedAnswer}
              disabled={checked}
              onChange={event => setSelectedAnswer(event.target.value)}
              placeholder="Enter your answer"
              className="w-full rounded-xl border border-subtle bg-surface-2 px-4 py-3 text-base font-bold outline-none focus:border-primary"
            />
          )}

          {!checked ? (
            <button
              type="button"
              disabled={!selectedAnswer.trim()}
              onClick={checkAnswer}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 text-sm font-extrabold text-white disabled:opacity-40 active:scale-[0.99]"
            >
              <Check size={17} /> Check answer
            </button>
          ) : (
            <div className={"mt-4 rounded-xl border p-3 " + (
              answerResult === true
                ? "border-emerald-500/30 bg-emerald-500/10"
                : answerResult === false
                  ? "border-red-500/30 bg-red-500/10"
                  : "border-amber-500/30 bg-amber-500/10"
            )}>
              <div className="flex items-center gap-2 text-sm font-extrabold">
                {answerResult === true ? <Check size={17} /> : answerResult === false ? <X size={17} /> : <CircleHelp size={17} />}
                {answerResult === true ? "Correct answer" : answerResult === false ? "Incorrect answer" : "Answer key unavailable"}
              </div>
              {currentQuestion.correctAnswer ? (
                <p className="mt-1 text-xs font-semibold">
                  Correct answer: <span className="font-black">{currentQuestion.correctAnswer}</span>
                </p>
              ) : (
                <p className="mt-1 text-xs leading-relaxed">
                  This question has no matching answer entry in the supplied PDF's answer key, so it is saved but not scored.
                </p>
              )}
              <p className="mt-2 text-[11px] leading-relaxed text-secondary-fg">
                Step-by-step working is not embedded in the supplied PDFs. This offline bank checks against the PDF answer key only.
              </p>
            </div>
          )}
        </section>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={questionIndex === 0}
            onClick={() => setQuestionIndex(index => Math.max(0, index - 1))}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-subtle bg-elevated px-3 py-3 text-sm font-extrabold disabled:opacity-35"
          >
            <ChevronLeft size={17} /> Previous
          </button>
          <button
            type="button"
            onClick={nextQuestion}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-3 text-sm font-extrabold text-white"
          >
            {questionIndex === sessionQuestions.length - 1 ? "Finish" : "Next"} <ChevronRight size={17} />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-surface-2 px-3 py-3 text-[11px] font-bold text-secondary-fg">
          <span>Attempted {attemptedCount} / {sessionQuestions.length}</span>
          <span>Correct {correctCount}</span>
          <span>Bookmarked {bookmarkedCount}</span>
        </div>
      </div>
    );
  }

  if (selectedChapter && sessionFinished) {
    const scored = sessionQuestions.filter(question => sessionProgress[question.id]?.checked && sessionProgress[question.id]?.isCorrect !== null);
    const right = scored.filter(question => sessionProgress[question.id]?.isCorrect === true).length;
    const wrong = scored.length - right;
    const accuracy = scored.length ? Math.round((right / scored.length) * 100) : 0;
    return (
      <div className="min-h-screen px-4 pb-28 pt-4 text-primary-fg">
        <button type="button" onClick={goBackToChapters} className="mb-5 inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold text-secondary-fg">
          <ArrowLeft size={18} /> Chapters
        </button>
        <section className="rounded-3xl border border-subtle bg-elevated p-6 text-center shadow-sm">
          <Trophy size={34} className="mx-auto mb-3 text-primary" />
          <p className="text-xs font-bold uppercase tracking-widest text-secondary-fg">Practice complete</p>
          <h1 className="mt-1 text-2xl font-black">{selectedChapter.title}</h1>
          <div className="mt-6 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="text-2xl font-black">{right}</p>
              <p className="text-[10px] font-bold text-secondary-fg">Correct</p>
            </div>
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="text-2xl font-black">{wrong}</p>
              <p className="text-[10px] font-bold text-secondary-fg">Incorrect</p>
            </div>
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="text-2xl font-black">{accuracy}%</p>
              <p className="text-[10px] font-bold text-secondary-fg">Accuracy</p>
            </div>
          </div>
          <p className="mt-4 text-xs text-secondary-fg">
            {attemptedCount} of {sessionQuestions.length} questions checked. Unattempted questions remain available for practice.
          </p>
          <button type="button" onClick={() => startChapter(selectedChapter)} className="mt-5 w-full rounded-xl bg-primary px-4 py-3 font-extrabold text-white">
            Practice this set again
          </button>
          <button type="button" onClick={goBackToChapters} className="mt-2 w-full rounded-xl border border-subtle bg-surface-2 px-4 py-3 font-extrabold">
            Back to chapters
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 pb-28 pt-4 text-primary-fg">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 rounded-xl px-3 py-2 -ml-2 text-sm font-bold text-secondary-fg hover:bg-surface-2 active:scale-95"
      >
        <ArrowLeft size={18} /> Back
      </button>

      <header className="mb-5 mt-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-secondary-fg">
          Revision Master · Offline question bank
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight">JEE Main PYQs</h1>
        <p className="mt-1 text-sm leading-relaxed text-secondary-fg">
          Practice inside the app, tap options, check answers and keep your progress saved offline.
        </p>
      </header>

      {!summary ? (
        <section className="rounded-2xl border border-subtle bg-elevated p-5 shadow-sm">
          <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FileArchive size={23} />
          </div>
          <h2 className="text-base font-black">Import your JEE PYQ ZIP</h2>
          <p className="mt-2 text-xs leading-relaxed text-secondary-fg">
            Select the supplied ZIP containing Physics, Chemistry and Mathematics PDFs. Revision Master will extract the questions and answer keys into offline app storage. You will not need to open the PDFs or visit PrepWiser while practising.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            onChange={handleImport}
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 text-sm font-extrabold text-white disabled:opacity-50"
          >
            {importing ? <LoaderCircle size={18} className="animate-spin" /> : <FileArchive size={18} />}
            {importing ? "Importing questions…" : "Choose PYQ ZIP"}
          </button>
          {importing && (
            <div className="mt-4">
              <div className="mb-2 flex justify-between text-[11px] font-bold text-secondary-fg">
                <span>{importStatus}</span>
                <span>{importProgress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: importProgress + "%" }} />
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-secondary-fg">
                Keep the app open during the first import. Questions and PDF source pages are stored locally for later offline use.
              </p>
            </div>
          )}
          {importError && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-xs leading-relaxed text-red-600">{importError}</p>}
        </section>
      ) : (
        <>
          <section className="mb-4 grid grid-cols-3 gap-2 rounded-2xl border border-subtle bg-elevated p-4 text-center shadow-sm">
            <div>
              <p className="text-xl font-black tabular-nums">{summary.totalQuestions.toLocaleString("en-IN")}</p>
              <p className="text-[10px] font-bold uppercase tracking-wide text-secondary-fg">Questions</p>
            </div>
            <div>
              <p className="text-xl font-black tabular-nums">{summary.chapters.length}</p>
              <p className="text-[10px] font-bold uppercase tracking-wide text-secondary-fg">Chapters</p>
            </div>
            <div>
              <p className="text-xl font-black tabular-nums">{summary.gradedQuestions.toLocaleString("en-IN")}</p>
              <p className="text-[10px] font-bold uppercase tracking-wide text-secondary-fg">Answer keys</p>
            </div>
          </section>

          <button
            type="button"
            onClick={startMixedPractice}
            className="mb-4 flex w-full items-center justify-between rounded-2xl bg-primary px-4 py-4 text-left text-white shadow-sm active:scale-[0.99]"
          >
            <span>
              <span className="block text-sm font-black">Start mixed practice</span>
              <span className="mt-1 block text-[11px] font-semibold text-white/80">Questions from all three subjects</span>
            </span>
            <ChevronRight size={20} />
          </button>

          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            {SUBJECTS.map(item => (
              <button
                key={item}
                type="button"
                onClick={() => setSubject(item)}
                aria-pressed={subject === item}
                className={
                  "shrink-0 rounded-full px-4 py-2.5 text-xs font-extrabold transition-colors " +
                  (subject === item ? "bg-primary text-white shadow-sm" : "border border-subtle bg-elevated text-secondary-fg")
                }
              >
                {item === "All" ? "All subjects" : item}
              </button>
            ))}
          </div>

          <label className="mb-4 flex items-center gap-3 rounded-2xl border border-subtle bg-elevated px-4 py-3">
            <Search size={18} className="shrink-0 text-secondary-fg" />
            <input
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search chapter…"
              className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-tertiary-fg"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} className="text-xs font-bold text-primary">
                Clear
              </button>
            )}
          </label>

          {subject === "All" && (
            <div className="mb-4 grid grid-cols-3 gap-2">
              {(["Physics", "Chemistry", "Mathematics"] as const).map(item => (
                <button
                  type="button"
                  key={item}
                  onClick={() => setSubject(item)}
                  className="rounded-xl border border-subtle bg-elevated p-3 text-left active:scale-[0.98]"
                >
                  <span className="block text-[10px] font-bold text-secondary-fg">{item}</span>
                  <span className="mt-1 block text-lg font-black tabular-nums">{summary.subjectCounts[item].toLocaleString("en-IN")}</span>
                  <span className="text-[10px] text-secondary-fg">questions</span>
                </button>
              ))}
            </div>
          )}

          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold">{subject === "All" ? "All chapters" : subject + " chapters"}</h2>
            <span className="text-[11px] font-semibold text-secondary-fg">{chapters.length} chapter sets</span>
          </div>

          <section className="space-y-3">
            {chapters.map((chapter, index) => (
              <article key={chapter.key} className="rounded-2xl border border-subtle bg-elevated p-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-black text-primary">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={"rounded-full px-2.5 py-1 text-[10px] font-bold " + subjectColor(chapter.subject)}>
                        {chapter.subject}
                      </span>
                      <span className="text-[10px] font-bold text-secondary-fg">{chapter.questionCount} questions</span>
                    </div>
                    <h3 className="mt-2 text-sm font-extrabold leading-snug">{chapter.title}</h3>
                    <p className="mt-1.5 text-[11px] text-secondary-fg">
                      {formatYearRange(chapter.years)} · {chapter.answerKeyCount} answer keys
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startChapter(chapter)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-extrabold text-white active:scale-[0.99]"
                >
                  Start chapter practice <ChevronRight size={17} />
                </button>
              </article>
            ))}
            {!chapters.length && (
              <div className="rounded-xl border border-subtle bg-elevated p-6 text-center">
                <Search size={25} className="mx-auto mb-3 text-secondary-fg" />
                <p className="font-bold">No matching chapter</p>
                <p className="mt-1 text-sm text-secondary-fg">Try another subject or chapter name.</p>
              </div>
            )}
          </section>

          <div className="mt-6 rounded-xl border border-subtle bg-surface-2 p-4">
            <p className="text-xs font-extrabold">Offline answer checking</p>
            <p className="mt-1 text-xs leading-relaxed text-secondary-fg">
              Correct answers are read from the answer keys at the end of the supplied PDFs. Step-by-step solutions are not included in those PDFs, so the app does not invent or fetch them. Original question diagrams and equations can be viewed inside the practice screen.
            </p>
            <p className="mt-2 text-[10px] text-secondary-fg">
              Imported {new Date(summary.importedAt).toLocaleString()} · {summary.pdfCount} PDFs · {summary.pageCount.toLocaleString("en-IN")} pages
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              onChange={handleImport}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="mt-3 inline-flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-bold text-primary"
            >
              <RefreshCw size={14} /> Re-import question bank
            </button>
            {importError && <p className="mt-2 text-xs text-red-600">{importError}</p>}
          </div>
        </>
      )}
    </div>
  );
};

export default PYQPractice;
