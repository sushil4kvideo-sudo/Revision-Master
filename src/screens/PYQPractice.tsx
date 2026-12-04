import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  Clock,
  ChevronRight,
  CircleHelp,
  Flag,
  LoaderCircle,
  Search,
  Trophy,
  X,
} from "lucide-react";
import {
  checkPyqAnswer,
  getAllPyqProgress,
  getAllPyqQuestions,
  getPyqImportSummary,
  renderPyqSegment,
  savePyqProgress,
  type PyqChapterSummary,
  type PyqImportSummary,
  type PyqQuestion,
  type PyqQuestionProgress,
  type PyqSubject,
  type PyqImageSegment,
} from "../lib/jeePyqOffline";
import {
  clearPendingPyqSession,
  formatPyqDuration,
  readPendingPyqSession,
  savePendingPyqSession,
  type PendingPyqSession,
  type PyqSessionLanguage,
  type PyqSessionMode,
} from "../lib/jeePyqSession";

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
  const subjectLocked = Boolean(requestedSubject && SUBJECTS.includes(requestedSubject as SubjectFilter) && requestedSubject !== "All");
  const [summary, setSummary] = useState<PyqImportSummary | null>(null);
  const [loadingBank, setLoadingBank] = useState(true);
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
  const [sessionSetup, setSessionSetup] = useState<{ chapter: PyqChapterSummary; questions: PyqQuestion[] } | null>(null);
  const [sessionMode, setSessionMode] = useState<PyqSessionMode>("practice");
  const [sessionLanguage, setSessionLanguage] = useState<PyqSessionLanguage>("english");
  const [sessionAnswers, setSessionAnswers] = useState<Record<string, string>>({});
  const [sessionCheckedIds, setSessionCheckedIds] = useState<string[]>([]);
  const [sessionCheckedResults, setSessionCheckedResults] = useState<Record<string, boolean | null>>({});
  const [sessionTotalElapsedMs, setSessionTotalElapsedMs] = useState(0);
  const [currentQuestionElapsedMs, setCurrentQuestionElapsedMs] = useState(0);
  const [questionElapsedById, setQuestionElapsedById] = useState<Record<string, number>>({});
  const [pendingSession, setPendingSession] = useState<PendingPyqSession | null>(() => readPendingPyqSession());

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
  const attemptedCount = sessionQuestions.filter(question => Boolean(sessionAnswers[question.id]?.trim())).length;
  const correctCount = sessionQuestions.filter(question => sessionCheckedIds.includes(question.id) && sessionCheckedResults[question.id] === true).length;
  const bookmarkedCount = sessionQuestions.filter(question => sessionProgress[question.id]?.bookmarked).length;

  useEffect(() => {
    setSelectedAnswer(currentQuestion ? (sessionAnswers[currentQuestion.id] || "") : "");
    setShowOriginal(false);
  }, [currentQuestion?.id]);

  useEffect(() => {
    if (!selectedChapter || !currentQuestion || sessionFinished) return;
    const interval = window.setInterval(() => {
      setSessionTotalElapsedMs(value => value + 1000);
      setCurrentQuestionElapsedMs(value => {
        const next = value + 1000;
        setQuestionElapsedById(times => ({ ...times, [currentQuestion.id]: next }));
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [selectedChapter?.key, currentQuestion?.id, sessionFinished]);

  useEffect(() => {
    if (!selectedChapter || !sessionQuestions.length || sessionFinished) return;
    const activeQuestion = sessionQuestions[questionIndex];
    const times = { ...questionElapsedById };
    if (activeQuestion) times[activeQuestion.id] = currentQuestionElapsedMs;
    const pending: PendingPyqSession = {
      version: 1,
      chapter: selectedChapter,
      questionIds: sessionQuestions.map(question => question.id),
      questionIndex,
      mode: sessionMode,
      language: sessionLanguage,
      totalElapsedMs: sessionTotalElapsedMs,
      currentQuestionElapsedMs,
      questionElapsedMs: times,
      answers: sessionAnswers,
      checkedIds: sessionCheckedIds,
      checkedResults: sessionCheckedResults,
      savedAt: Date.now(),
    };
    savePendingPyqSession(pending);
    setPendingSession(pending);
  }, [
    selectedChapter,
    sessionQuestions,
    questionIndex,
    sessionMode,
    sessionLanguage,
    sessionTotalElapsedMs,
    currentQuestionElapsedMs,
    questionElapsedById,
    sessionAnswers,
    sessionCheckedIds,
    sessionCheckedResults,
    sessionFinished,
  ]);

  const startChapter = async (chapter: PyqChapterSummary) => {
    const all = await getAllPyqQuestions();
    const questions = all
      .filter(question => question.chapterKey === chapter.key)
      .sort((a, b) => {
        const yearA = a.year || 0;
        const yearB = b.year || 0;
        return yearB - yearA || a.questionNumber - b.questionNumber;
      });
    setSessionSetup({ chapter, questions });
  };

  const startMixedPractice = async () => {
    const all = await getAllPyqQuestions();
    const filtered = all.filter(question => subject === "All" || question.subject === subject);
    const mixed = [...filtered].sort((a, b) => {
      const yearA = a.year || 0;
      const yearB = b.year || 0;
      return yearB - yearA || a.subject.localeCompare(b.subject) || a.chapter.localeCompare(b.chapter);
    });
    const chapter: PyqChapterSummary = {
      key: "ALL::MIXED::" + subject,
      subject: (subject === "All" ? "Physics" : subject) as PyqSubject,
      title: subject === "All" ? "Mixed practice · All subjects" : "Mixed practice · " + subject,
      questionCount: mixed.length,
      answerKeyCount: mixed.filter(question => question.correctAnswer).length,
      years: [],
    };
    setSessionSetup({ chapter, questions: mixed });
  };

  const beginSession = () => {
    if (!sessionSetup || !sessionSetup.questions.length) return;
    clearPendingPyqSession();
    setPendingSession(null);
    setSelectedChapter(sessionSetup.chapter);
    setSessionQuestions(sessionSetup.questions);
    setQuestionIndex(0);
    setSessionFinished(false);
    setSessionAnswers({});
    setSessionCheckedIds([]);
    setSessionCheckedResults({});
    setSessionTotalElapsedMs(0);
    setCurrentQuestionElapsedMs(0);
    setQuestionElapsedById({});
    setSelectedAnswer("");
    setShowOriginal(false);
    setSessionSetup(null);
  };

  const resumePendingSession = async () => {
    const pending = readPendingPyqSession() || pendingSession;
    if (!pending) return;
    const all = await getAllPyqQuestions();
    const byId = new Map(all.map(question => [question.id, question]));
    const questions = pending.questionIds.map(id => byId.get(id)).filter((question): question is PyqQuestion => Boolean(question));
    if (!questions.length) {
      clearPendingPyqSession();
      setPendingSession(null);
      return;
    }
    const index = Math.max(0, Math.min(pending.questionIndex, questions.length - 1));
    const currentId = questions[index].id;
    setSelectedChapter(pending.chapter);
    setSessionQuestions(questions);
    setQuestionIndex(index);
    setSessionMode(pending.mode);
    setSessionLanguage(pending.language);
    setSessionAnswers(pending.answers || {});
    setSessionCheckedIds(pending.checkedIds || []);
    setSessionCheckedResults(pending.checkedResults || {});
    setSessionTotalElapsedMs(pending.totalElapsedMs || 0);
    setQuestionElapsedById(pending.questionElapsedMs || {});
    setCurrentQuestionElapsedMs(pending.questionElapsedMs?.[currentId] ?? pending.currentQuestionElapsedMs ?? 0);
    setSelectedAnswer(pending.answers?.[currentId] || "");
    setSessionFinished(false);
    setShowOriginal(false);
  };

  const quitSession = () => {
    if (!selectedChapter || !sessionQuestions.length) return;
    const confirmed = window.confirm(
      sessionMode === "test"
        ? "Quit this test? Your answers and timer will be saved. You can resume later."
        : "Quit this practice? Your answers and timer will be saved. You can resume later.",
    );
    if (!confirmed) return;
    const times = { ...questionElapsedById };
    if (currentQuestion) times[currentQuestion.id] = currentQuestionElapsedMs;
    const pending: PendingPyqSession = {
      version: 1,
      chapter: selectedChapter,
      questionIds: sessionQuestions.map(question => question.id),
      questionIndex,
      mode: sessionMode,
      language: sessionLanguage,
      totalElapsedMs: sessionTotalElapsedMs,
      currentQuestionElapsedMs,
      questionElapsedMs: times,
      answers: sessionAnswers,
      checkedIds: sessionCheckedIds,
      checkedResults: sessionCheckedResults,
      savedAt: Date.now(),
    };
    savePendingPyqSession(pending);
    setPendingSession(pending);
    setSelectedChapter(null);
    setSessionQuestions([]);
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
    await saveCurrentProgress({ selectedAnswer, checked: true, isCorrect: result });
    setSessionCheckedIds(previous => previous.includes(currentQuestion.id) ? previous : [...previous, currentQuestion.id]);
    setSessionCheckedResults(previous => ({ ...previous, [currentQuestion.id]: result }));
  };

  const toggleBookmark = async () => {
    if (!currentQuestion) return;
    await saveCurrentProgress({ bookmarked: !currentProgress?.bookmarked });
  };

  const toggleReview = async () => {
    if (!currentQuestion) return;
    await saveCurrentProgress({ markedForReview: !currentProgress?.markedForReview });
  };

  const persistSelectedAnswer = async (answer: string) => {
    if (!currentQuestion) return;
    const existing = sessionProgress[currentQuestion.id];
    const next: PyqQuestionProgress = {
      id: currentQuestion.id,
      selectedAnswer: answer,
      checked: false,
      isCorrect: null,
      bookmarked: existing?.bookmarked ?? false,
      markedForReview: existing?.markedForReview ?? false,
      updatedAt: new Date().toISOString(),
    };
    await savePyqProgress(next);
    setSessionProgress(previous => ({ ...previous, [currentQuestion.id]: next }));
  };

  const selectOption = (option: string) => {
    if (!currentQuestion) return;
    let nextAnswer = option;
    if (currentQuestion.answerKind === "multiple") {
      const selected = selectedAnswer ? selectedAnswer.split(",").filter(Boolean) : [];
      const next = selected.includes(option) ? selected.filter(item => item !== option) : [...selected, option];
      nextAnswer = next.sort().join(",");
    }
    setSelectedAnswer(nextAnswer);
    setSessionAnswers(previous => ({ ...previous, [currentQuestion.id]: nextAnswer }));
    void persistSelectedAnswer(nextAnswer);
  };

  const changeQuestion = (nextIndex: number) => {
    const nextQuestion = sessionQuestions[nextIndex];
    if (!nextQuestion) return;
    const times = { ...questionElapsedById };
    if (currentQuestion) times[currentQuestion.id] = currentQuestionElapsedMs;
    setQuestionElapsedById(times);
    setCurrentQuestionElapsedMs(times[nextQuestion.id] || 0);
    setQuestionIndex(nextIndex);
  };

  const finishSession = async () => {
    if (!selectedChapter) return;
    const times = { ...questionElapsedById };
    if (currentQuestion) times[currentQuestion.id] = currentQuestionElapsedMs;
    setQuestionElapsedById(times);
    if (sessionMode === "test") {
      const nextProgress: PyqQuestionProgress[] = sessionQuestions.map(question => {
        const answer = sessionAnswers[question.id] || "";
        const result = answer.trim() ? checkPyqAnswer(question, answer) : null;
        const existing = sessionProgress[question.id];
        return {
          id: question.id,
          selectedAnswer: answer,
          checked: Boolean(answer.trim()),
          isCorrect: result,
          bookmarked: existing?.bookmarked ?? false,
          markedForReview: existing?.markedForReview ?? false,
          updatedAt: new Date().toISOString(),
        };
      });
      await Promise.all(nextProgress.map(progress => savePyqProgress(progress)));
      setSessionProgress(previous => ({ ...previous, ...Object.fromEntries(nextProgress.map(progress => [progress.id, progress])) }));
      setSessionCheckedIds(nextProgress.filter(progress => progress.checked).map(progress => progress.id));
      setSessionCheckedResults(Object.fromEntries(nextProgress.map(progress => [progress.id, progress.isCorrect])));
    }
    clearPendingPyqSession();
    setPendingSession(null);
    setSessionFinished(true);
  };

  const nextQuestion = () => {
    if (questionIndex < sessionQuestions.length - 1) changeQuestion(questionIndex + 1);
    else void finishSession();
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
    const checked = sessionMode === "practice" && sessionCheckedIds.includes(currentQuestion.id);
    const answerResult = sessionCheckedResults[currentQuestion.id] ?? null;
    const labels = sessionLanguage === "hindi" ? {
      chapters: "अध्याय", question: "प्रश्न", yourAnswer: "आपका उत्तर",
      selectOne: "एक विकल्प चुनें।", selectMany: "सभी सही विकल्प चुनें।",
      numeric: "संख्यात्मक उत्तर दर्ज करें।", check: "उत्तर जाँचें",
      correct: "सही", incorrect: "गलत", correctOption: "सही विकल्प",
      previous: "पिछला", next: "अगला", finish: "समाप्त",
      total: "कुल समय", questionTime: "प्रश्न समय", saved: "उत्तर सेव हो गया",
      answerUnavailable: "उत्तर उपलब्ध नहीं",
    } : {
      chapters: "Chapters", question: "Question", yourAnswer: "Your answer",
      selectOne: "Choose one option.", selectMany: "Select all correct options.",
      numeric: "Enter the numerical answer.", check: "Check answer",
      correct: "Correct", incorrect: "Incorrect", correctOption: "Correct option",
      previous: "Previous", next: "Next", finish: "Finish",
      total: "Total time", questionTime: "Question time", saved: "Answer saved",
      answerUnavailable: "Answer unavailable",
    };

    return (
      <div className="min-h-screen px-4 pb-28 pt-4 text-primary-fg">
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={quitSession}
            className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold text-secondary-fg"
          >
            <ArrowLeft size={18} /> {sessionLanguage === "hindi" ? "सेव करके बाहर जाएँ" : "Save & quit"}
          </button>
          <span className="rounded-full bg-surface-2 px-3 py-1.5 text-[11px] font-extrabold tabular-nums">
            {questionIndex + 1} / {sessionQuestions.length}
          </span>
        </div>

        <div className="mb-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-subtle bg-elevated px-3 py-2.5">
            <p className="text-[10px] font-bold text-secondary-fg">{labels.total}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-base font-black tabular-nums"><Clock size={14} /> {formatPyqDuration(sessionTotalElapsedMs)}</p>
          </div>
          <div className="rounded-xl border border-subtle bg-elevated px-3 py-2.5">
            <p className="text-[10px] font-bold text-secondary-fg">{labels.questionTime}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-base font-black tabular-nums"><Clock size={14} /> {formatPyqDuration(currentQuestionElapsedMs)}</p>
          </div>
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
                {labels.question} {currentQuestion.questionNumber}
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
            <h2 className="text-sm font-extrabold">{labels.yourAnswer}</h2>
            <p className="mt-1 text-[11px] text-secondary-fg">
              {isMultiple ? labels.selectMany : isNumeric ? labels.numeric : labels.selectOne}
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
              onChange={event => {
                const value = event.target.value;
                setSelectedAnswer(value);
                setSessionAnswers(previous => ({ ...previous, [currentQuestion.id]: value }));
                void persistSelectedAnswer(value);
              }}
              placeholder="Enter your answer"
              className="w-full rounded-xl border border-subtle bg-surface-2 px-4 py-3 text-base font-bold outline-none focus:border-primary"
            />
          )}

          {sessionMode === "test" ? (
            <p className="mt-4 rounded-xl bg-surface-2 px-3 py-3 text-center text-xs font-bold text-secondary-fg">
              {selectedAnswer ? labels.saved : (sessionLanguage === "hindi" ? "विकल्प चुनें" : "Select an option")}
            </p>
          ) : !checked ? (
            <button
              type="button"
              disabled={!selectedAnswer.trim()}
              onClick={checkAnswer}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 text-sm font-extrabold text-white disabled:opacity-40 active:scale-[0.99]"
            >
              <Check size={17} /> {labels.check}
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
                {answerResult === true ? labels.correct : answerResult === false ? labels.incorrect : labels.answerUnavailable}
              </div>
              {currentQuestion.correctAnswer && (
                <p className="mt-1 text-xs font-semibold">
                  {labels.correctOption}: <span className="font-black">{currentQuestion.correctAnswer}</span>
                </p>
              )}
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
            <ChevronLeft size={17} /> {labels.previous}
          </button>
          <button
            type="button"
            onClick={nextQuestion}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-3 text-sm font-extrabold text-white"
          >
            {questionIndex === sessionQuestions.length - 1 ? labels.finish : labels.next} <ChevronRight size={17} />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-surface-2 px-3 py-3 text-[11px] font-bold text-secondary-fg">
          <span>{sessionLanguage === "hindi" ? "हल किए" : "Attempted"} {attemptedCount} / {sessionQuestions.length}</span>
          <span>Correct {correctCount}</span>
          <span>Bookmarked {bookmarkedCount}</span>
        </div>
      </div>
    );
  }

  if (selectedChapter && sessionFinished) {
    const scored = sessionQuestions.filter(question => sessionCheckedIds.includes(question.id) && sessionCheckedResults[question.id] !== null);
    const right = scored.filter(question => sessionCheckedResults[question.id] === true).length;
    const wrong = scored.filter(question => sessionCheckedResults[question.id] === false).length;
    const accuracy = scored.length ? Math.round((right / scored.length) * 100) : 0;
    const examScore = right * 4 - wrong;
    const testAttempted = sessionQuestions.filter(question => Boolean(sessionAnswers[question.id]?.trim())).length;
    return (
      <div className="min-h-screen px-4 pb-28 pt-4 text-primary-fg">
        <button type="button" onClick={goBackToChapters} className="mb-5 inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold text-secondary-fg">
          <ArrowLeft size={18} /> Chapters
        </button>
        <section className="rounded-3xl border border-subtle bg-elevated p-6 text-center shadow-sm">
          <Trophy size={34} className="mx-auto mb-3 text-primary" />
          <p className="text-xs font-bold uppercase tracking-widest text-secondary-fg">{sessionMode === "test" ? "Test submitted" : "Practice complete"}</p>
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
              <p className="text-2xl font-black">{sessionMode === "test" ? examScore : accuracy + "%"}</p>
              <p className="text-[10px] font-bold text-secondary-fg">{sessionMode === "test" ? "Score (+4 / −1)" : "Accuracy"}</p>
            </div>
          </div>
          <p className="mt-4 text-xs text-secondary-fg">
            {sessionMode === "test"
              ? `${testAttempted} attempted · ${sessionQuestions.length - testAttempted} unattempted · Total time ${formatPyqDuration(sessionTotalElapsedMs)}`
              : `${attemptedCount} of ${sessionQuestions.length} questions attempted · Total time ${formatPyqDuration(sessionTotalElapsedMs)}`}
          </p>
          {sessionMode === "test" && (
            <div className="mt-5 max-h-[42vh] space-y-2 overflow-y-auto text-left">
              {sessionQuestions.map((question, index) => {
                const answer = sessionAnswers[question.id] || "—";
                const correct = question.correctAnswer || "—";
                const result = sessionCheckedResults[question.id];
                return (
                  <div key={question.id} className="rounded-xl bg-surface-2 px-3 py-2.5 text-xs">
                    <p className="font-extrabold">Q{index + 1} · {result === true ? "Correct" : result === false ? "Incorrect" : "Not scored"}</p>
                    <p className="mt-1 text-secondary-fg">Your answer: {answer} · Correct: {correct}</p>
                    <p className="mt-1 text-[10px] text-secondary-fg">Time: {formatPyqDuration(questionElapsedById[question.id] || 0)}</p>
                  </div>
                );
              })}
            </div>
          )}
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

      {pendingSession && !selectedChapter && (
        <button type="button" onClick={resumePendingSession} className="mb-4 flex w-full items-center justify-between rounded-2xl border border-primary/30 bg-primary/10 p-4 text-left">
          <span className="min-w-0">
            <span className="block text-[10px] font-black uppercase tracking-wider text-primary">Pending {pendingSession.mode}</span>
            <span className="mt-1 block truncate text-sm font-extrabold">{pendingSession.chapter.title}</span>
            <span className="mt-1 block text-[11px] font-semibold text-secondary-fg">Q{pendingSession.questionIndex + 1}/{pendingSession.questionIds.length} · {formatPyqDuration(pendingSession.totalElapsedMs)}</span>
          </span>
          <span className="ml-3 shrink-0 rounded-xl bg-primary px-3 py-2 text-xs font-extrabold text-white">Resume</span>
        </button>
      )}

      {sessionSetup && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 p-3 sm:items-center">
          <section className="w-full max-w-md rounded-3xl border border-subtle bg-elevated p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-secondary-fg">Session setup</p>
                <h2 className="mt-1 text-lg font-black">{sessionSetup.chapter.title}</h2>
                <p className="mt-1 text-xs text-secondary-fg">{sessionSetup.questions.length} questions</p>
              </div>
              <button type="button" onClick={() => setSessionSetup(null)} className="rounded-xl bg-surface-2 p-2 text-secondary-fg" aria-label="Close setup"><X size={18} /></button>
            </div>
            <p className="mb-2 text-xs font-extrabold">Choose mode</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setSessionMode("practice")} className={"rounded-xl border p-3 text-left " + (sessionMode === "practice" ? "border-primary bg-primary/10" : "border-subtle bg-surface-2")}>
                <span className="block text-sm font-black">Practice</span>
                <span className="mt-1 block text-[10px] text-secondary-fg">Check after each answer</span>
              </button>
              <button type="button" onClick={() => setSessionMode("test")} className={"rounded-xl border p-3 text-left " + (sessionMode === "test" ? "border-primary bg-primary/10" : "border-subtle bg-surface-2")}>
                <span className="block text-sm font-black">Test</span>
                <span className="mt-1 block text-[10px] text-secondary-fg">Show answers after submit</span>
              </button>
            </div>
            <p className="mb-2 mt-4 text-xs font-extrabold">Choose language</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setSessionLanguage("english")} className={"rounded-xl border p-3 text-sm font-extrabold " + (sessionLanguage === "english" ? "border-primary bg-primary/10" : "border-subtle bg-surface-2")}>English</button>
              <button type="button" onClick={() => setSessionLanguage("hindi")} className={"rounded-xl border p-3 text-sm font-extrabold " + (sessionLanguage === "hindi" ? "border-primary bg-primary/10" : "border-subtle bg-surface-2")}>हिन्दी</button>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-secondary-fg">The selected language changes the practice controls. Questions remain in the language of the bundled source paper.</p>
            <button type="button" onClick={beginSession} className="mt-5 w-full rounded-xl bg-primary px-4 py-3.5 text-sm font-extrabold text-white">Start {sessionMode === "test" ? "Test" : "Practice"}</button>
          </section>
        </div>
      )}

      {!summary ? (
        <section className="rounded-2xl border border-subtle bg-elevated p-5 shadow-sm">
          <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-red-500/10 text-red-600">
            <CircleHelp size={23} />
          </div>
          <h2 className="text-base font-black">Question bank could not load</h2>
          <p className="mt-2 text-xs leading-relaxed text-secondary-fg">
            The app loads its built-in JEE Main 2022–2026 bank automatically. The bundled assets are missing or could not be read.
          </p>
          {importError && <p className="mt-3 rounded-xl bg-red-500/10 p-3 text-xs leading-relaxed text-red-600">{importError}</p>}
          <button type="button" onClick={() => navigate(0)} className="mt-4 w-full rounded-xl bg-primary px-4 py-3 text-sm font-extrabold text-white">
            Retry loading question bank
          </button>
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
              <span className="block text-sm font-black">{subject === "All" ? "Start mixed practice" : "Practice " + subject}</span>
              <span className="mt-1 block text-[11px] font-semibold text-white/80">{subject === "All" ? "Questions from all three subjects" : "Questions from " + subject + " only"}</span>
            </span>
            <ChevronRight size={20} />
          </button>

          {!subjectLocked && <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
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
          </div>}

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
            <p className="text-xs font-extrabold">Built-in offline question bank</p>
            <p className="mt-1 text-xs leading-relaxed text-secondary-fg">
              Includes JEE Main questions from 2022–2026 and original question pages for diagrams and equations.
            </p>
            <p className="mt-2 text-[10px] text-secondary-fg">
              {summary.pdfCount} bundled PDFs · {summary.pageCount.toLocaleString("en-IN")} original pages · {summary.gradedQuestions.toLocaleString("en-IN")} answer keys
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default PYQPractice;
