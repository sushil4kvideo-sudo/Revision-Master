import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, CircleHelp, RotateCcw, XCircle } from "lucide-react";
import { JEE_PYQ_QUESTIONS, JEE_PYQ_SOURCE_URL, JEEPyqSubject } from "../data/jeePyqs";

type SubjectFilter = "All" | JEEPyqSubject;
type AttemptMap = Record<string, number>;

const STORAGE_KEY = "revisionMasterJeePyqAttempts";
const SUBJECTS: SubjectFilter[] = ["All", "Physics", "Chemistry", "Mathematics", "Other"];

const readAttempts = (): AttemptMap => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

const PYQPractice: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get("subject") as SubjectFilter | null;
  const [subject, setSubject] = useState<SubjectFilter>(
    initialSubject && SUBJECTS.includes(initialSubject) ? initialSubject : "All",
  );
  const [year, setYear] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState<AttemptMap>(readAttempts);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(attempts)); } catch { /* Storage may be unavailable. */ }
  }, [attempts]);

  const years = useMemo(
    () => [...new Set(JEE_PYQ_QUESTIONS.map(q => q.year))].sort((a, b) => b - a),
    [],
  );
  const difficulties = useMemo(
    () => [...new Set(JEE_PYQ_QUESTIONS.map(q => q.difficulty))].sort(),
    [],
  );
  const questions = useMemo(
    () => JEE_PYQ_QUESTIONS.filter(q =>
      (subject === "All" || q.subject === subject) &&
      (year === "All" || q.year === Number(year)) &&
      (difficulty === "All" || q.difficulty === difficulty)
    ),
    [subject, year, difficulty],
  );

  useEffect(() => { setIndex(0); }, [subject, year, difficulty]);

  const question = questions[index];
  const selectedAnswer = question ? attempts[question.id] : undefined;
  const hasAnswered = selectedAnswer !== undefined;
  const answeredCount = questions.filter(q => attempts[q.id] !== undefined).length;
  const correctCount = questions.filter(q => attempts[q.id] === q.correctAnswerIndex).length;
  const progress = questions.length ? (answeredCount / questions.length) * 100 : 0;

  const chooseAnswer = (optionIndex: number) => {
    if (!question || hasAnswered) return;
    setAttempts(current => ({ ...current, [question.id]: optionIndex }));
  };

  const resetCurrentFilterProgress = () => {
    if (!window.confirm("Reset saved answers for the currently filtered questions?")) return;
    setAttempts(current => {
      const next = { ...current };
      questions.forEach(q => { delete next[q.id]; });
      return next;
    });
  };

  return (
    <div className="min-h-screen px-4 pt-4 pb-28 text-primary-fg">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 rounded-xl px-3 py-2 -ml-2 text-sm font-bold text-secondary-fg hover:bg-surface-2 active:scale-95"
      >
        <ArrowLeft size={18} /> Back
      </button>

      <header className="mt-3 mb-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-secondary-fg">Revision Master · Question Bank</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight">JEE Main PYQs</h1>
        <p className="mt-1 text-sm text-secondary-fg">Practice questions, check answers and read explanations.</p>
      </header>

      <section className="mb-5 grid grid-cols-3 gap-2 rounded-2xl border border-subtle bg-elevated p-4 text-center shadow-sm">
        <div><p className="text-2xl font-black">{JEE_PYQ_QUESTIONS.length}</p><p className="text-[10px] font-bold uppercase tracking-wide text-secondary-fg">Available</p></div>
        <div><p className="text-2xl font-black">{answeredCount}</p><p className="text-[10px] font-bold uppercase tracking-wide text-secondary-fg">Attempted</p></div>
        <div><p className="text-2xl font-black">{correctCount}</p><p className="text-[10px] font-bold uppercase tracking-wide text-secondary-fg">Correct</p></div>
      </section>

      <section className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-subtle bg-elevated p-4 shadow-sm sm:grid-cols-3">
        <label className="block text-xs font-bold text-secondary-fg">
          Subject
          <select value={subject} onChange={e => setSubject(e.target.value as SubjectFilter)} className="mt-1.5 w-full rounded-xl border border-subtle bg-surface-2 px-3 py-3 text-sm font-semibold text-primary-fg outline-none focus:ring-2 focus:ring-primary/30">
            {SUBJECTS.map(item => <option key={item} value={item}>{item === "Other" ? "Other / unclassified" : item}</option>)}
          </select>
        </label>
        <label className="block text-xs font-bold text-secondary-fg">
          Exam year
          <select value={year} onChange={e => setYear(e.target.value)} className="mt-1.5 w-full rounded-xl border border-subtle bg-surface-2 px-3 py-3 text-sm font-semibold text-primary-fg outline-none focus:ring-2 focus:ring-primary/30">
            <option value="All">All available years</option>
            {years.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="block text-xs font-bold text-secondary-fg">
          Difficulty
          <select value={difficulty} onChange={e => setDifficulty(e.target.value)} className="mt-1.5 w-full rounded-xl border border-subtle bg-surface-2 px-3 py-3 text-sm font-semibold text-primary-fg outline-none focus:ring-2 focus:ring-primary/30">
            <option value="All">All levels</option>
            {difficulties.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </section>

      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-secondary-fg">{questions.length ? `Question ${index + 1} of ${questions.length}` : "No questions found"}</p>
        <button type="button" onClick={resetCurrentFilterProgress} disabled={!answeredCount} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-secondary-fg disabled:opacity-40">
          <RotateCcw size={13} /> Reset answers
        </button>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
      </div>

      {question ? (
        <article className="rounded-2xl border border-subtle bg-elevated p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-extrabold text-primary">{question.subject}</span>
            <span className="rounded-full bg-surface-2 px-3 py-1 text-[10px] font-bold text-secondary-fg">{question.year} · {question.month}</span>
            <span className="rounded-full bg-surface-2 px-3 py-1 text-[10px] font-bold text-secondary-fg">{question.difficulty}</span>
          </div>
          <h2 className="text-base font-extrabold leading-relaxed">{question.question}</h2>
          <div className="mt-5 space-y-2.5">
            {question.options.map((option, optionIndex) => {
              const isCorrect = optionIndex === question.correctAnswerIndex;
              const isSelected = optionIndex === selectedAnswer;
              const style = !hasAnswered
                ? "border-subtle bg-surface-1 hover:border-primary/50"
                : isCorrect
                  ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : isSelected
                    ? "border-red-500/60 bg-red-500/10 text-red-700 dark:text-red-300"
                    : "border-subtle bg-surface-1 opacity-70";
              return (
                <button
                  key={question.optionLabels[optionIndex] ?? optionIndex}
                  type="button"
                  disabled={hasAnswered}
                  onClick={() => chooseAnswer(optionIndex)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm font-semibold transition-colors disabled:cursor-default ${style}`}
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-xs font-black">
                    {question.optionLabels[optionIndex] ?? String.fromCharCode(65 + optionIndex)}
                  </span>
                  <span className="flex-1">{option}</span>
                  {hasAnswered && isCorrect && <CheckCircle2 size={18} className="shrink-0 text-emerald-500" />}
                  {hasAnswered && isSelected && !isCorrect && <XCircle size={18} className="shrink-0 text-red-500" />}
                </button>
              );
            })}
          </div>

          {hasAnswered && (
            <div className={`mt-4 rounded-xl border p-4 ${selectedAnswer === question.correctAnswerIndex ? "border-emerald-500/30 bg-emerald-500/10" : "border-red-500/30 bg-red-500/10"}`}>
              <p className="flex items-center gap-2 text-sm font-extrabold">
                {selectedAnswer === question.correctAnswerIndex ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                {selectedAnswer === question.correctAnswerIndex ? "Correct answer" : `Correct option: ${question.optionLabels[question.correctAnswerIndex] ?? String.fromCharCode(65 + question.correctAnswerIndex)}`}
              </p>
              {question.explanation && <p className="mt-2 text-sm leading-relaxed text-secondary-fg">{question.explanation}</p>}
              <p className="mt-2 text-[10px] font-bold uppercase tracking-wide text-secondary-fg">Answer is locked after selection and saved on this device.</p>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between gap-3">
            <button type="button" onClick={() => setIndex(i => Math.max(0, i - 1))} disabled={index === 0} className="inline-flex items-center gap-2 rounded-xl border border-subtle bg-surface-2 px-4 py-3 text-sm font-bold disabled:opacity-40">
              <ArrowLeft size={16} /> Previous
            </button>
            <button type="button" onClick={() => setIndex(i => Math.min(questions.length - 1, i + 1))} disabled={index >= questions.length - 1} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-extrabold text-white disabled:opacity-40">
              Next <ArrowRight size={16} />
            </button>
          </div>
        </article>
      ) : (
        <div className="rounded-2xl border border-subtle bg-elevated p-6 text-center">
          <CircleHelp className="mx-auto mb-3 text-secondary-fg" size={28} />
          <p className="font-bold">No questions for these filters</p>
          <p className="mt-1 text-sm text-secondary-fg">Choose another subject, year or difficulty.</p>
        </div>
      )}

      <aside className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
        <p className="text-xs font-extrabold">Dataset limitation</p>
        <p className="mt-1 text-xs leading-relaxed text-secondary-fg">
          The linked community repository currently exposes only 16 questions across three JSON files (2016 April, 2017 January and 2018 April). Some metadata is missing, and this collection has not been verified against official NTA papers. It is not a complete 2016–2026 PYQ archive.
        </p>
        <a href={JEE_PYQ_SOURCE_URL} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-bold text-primary underline underline-offset-2">View original source repository</a>
      </aside>
    </div>
  );
};

export default PYQPractice;
