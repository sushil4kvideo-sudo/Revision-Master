import React, { useState } from "react";
import { useNavigate, useParams, Navigate } from "react-router-dom";
import { ArrowLeft, Atom, BookOpen, Calculator, Check, FlaskConical } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { JEE_SUBJECTS, SubjectId } from "../data/jeeChapters";
import { JEE_PYQ_QUESTIONS } from "../data/jeePyqs";

const SubjectPage: React.FC = () => {
  const navigate = useNavigate();
  const { subjectId } = useParams<{ subjectId: string }>();
  const { state, updateChapterProgress } = useAppContext();
  const subject = JEE_SUBJECTS.find(item => item.id === subjectId);

  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [draftSolved, setDraftSolved] = useState(0);

  if (!subject) return <Navigate to="/" replace />;

  const progress = state.pyqProgress || {};
  const completedCount = subject.chapters.filter(chapter => progress[chapter.id]?.done).length;
  const subjectSolved = subject.chapters.reduce(
    (total, chapter) => total + Math.max(0, Number(progress[chapter.id]?.solved) || 0),
    0,
  );
  const selectedChapter = subject.chapters.find(chapter => chapter.id === selectedChapterId);
  const availablePyqCount = JEE_PYQ_QUESTIONS.filter(question => question.subject === subject.subjectGroup).length;

  const openChapter = (chapterId: string) => {
    setSelectedChapterId(chapterId);
    setDraftSolved(Math.max(0, Number(progress[chapterId]?.solved) || 0));
  };

  const saveProgress = () => {
    if (!selectedChapter) return;
    updateChapterProgress(selectedChapter.id, { solved: draftSolved, done: true });
    setSelectedChapterId(null);
  };

  const SubjectIcon =
    subject.icon === "physics" ? Atom :
    subject.icon === "maths" ? Calculator : FlaskConical;

  return (
    <div className="min-h-screen px-4 pt-4 pb-28 text-primary-fg">
      <button
        type="button"
        onClick={() => navigate("/")}
        className="inline-flex items-center gap-2 rounded-xl px-3 py-2 -ml-2 text-sm font-bold text-secondary-fg hover:bg-surface-2 active:scale-95"
      >
        <ArrowLeft size={18} /> Home
      </button>

      <header className="mt-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="size-12 rounded-2xl flex items-center justify-center bg-[color-mix(in_srgb,var(--color-primary)_14%,var(--bg-elevated))] text-primary">
            <SubjectIcon size={24} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-secondary-fg">
              JEE Main 2027 · {subject.subjectGroup}
            </p>
            <h1 className="text-2xl font-black tracking-tight">{subject.title}</h1>
          </div>
        </div>
      </header>

      <section className="rounded-2xl border border-[color-mix(in_srgb,var(--color-primary)_26%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--color-primary)_9%,var(--bg-elevated))] p-4 mb-5">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-2xl font-black">{subject.chapters.length}</p>
            <p className="text-[10px] font-bold text-secondary-fg uppercase tracking-wide">Chapters</p>
          </div>
          <div>
            <p className="text-2xl font-black">{completedCount}</p>
            <p className="text-[10px] font-bold text-secondary-fg uppercase tracking-wide">Done</p>
          </div>
          <div>
            <p className="text-2xl font-black">{subjectSolved.toLocaleString("en-IN")}</p>
            <p className="text-[10px] font-bold text-secondary-fg uppercase tracking-wide">PYQs</p>
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={() => navigate(`/pyqs?subject=${encodeURIComponent(subject.subjectGroup)}`)}
        className="mb-5 flex w-full items-center justify-between gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--color-primary)_35%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--color-primary)_9%,var(--bg-elevated))] p-4 text-left shadow-sm active:scale-[0.99]"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white"><BookOpen size={19} /></span>
          <span className="min-w-0">
            <span className="block text-sm font-extrabold">Practice available PYQs</span>
            <span className="mt-0.5 block text-xs text-secondary-fg">{availablePyqCount} questions in this subject</span>
          </span>
        </span>
        <ArrowLeft className="rotate-180 shrink-0 text-primary" size={18} />
      </button>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-extrabold">Chapter list</h2>
        <span className="text-[11px] text-secondary-fg">{completedCount}/{subject.chapters.length} completed</span>
      </div>

      <section className="rounded-2xl border border-subtle bg-elevated shadow-sm divide-y divide-[var(--border-subtle)] overflow-hidden">
        {subject.chapters.map((chapter, index) => {
          const chapterProgress = progress[chapter.id];
          const done = Boolean(chapterProgress?.done);
          const solved = Math.max(0, Number(chapterProgress?.solved) || 0);
          return (
            <div key={chapter.id} className="flex items-center gap-3 p-4">
              <span className="w-6 shrink-0 text-[11px] font-bold text-tertiary-fg tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold leading-snug">{chapter.title}</p>
                <p className="text-[11px] text-secondary-fg mt-1">
                  {solved.toLocaleString("en-IN")} PYQs solved
                </p>
              </div>
              <button
                type="button"
                onClick={() => openChapter(chapter.id)}
                className={`shrink-0 min-w-[88px] rounded-xl px-3 py-2 text-[11px] font-extrabold transition-colors ${
                  done
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-primary text-white"
                }`}
              >
                {done ? <span className="inline-flex items-center gap-1"><Check size={13} /> Done</span> : "Mark done"}
              </button>
            </div>
          );
        })}
      </section>

      {selectedChapter && (
        <div
          className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-3"
          onClick={() => setSelectedChapterId(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="pyq-progress-title"
            className="w-full max-w-md rounded-3xl border border-subtle bg-elevated p-5 shadow-2xl"
            onClick={event => event.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-secondary-fg">{subject.title}</p>
                <h2 id="pyq-progress-title" className="text-lg font-extrabold leading-snug mt-1">{selectedChapter.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedChapterId(null)}
                className="size-9 shrink-0 rounded-full bg-surface-2 flex items-center justify-center text-secondary-fg"
                aria-label="Close"
              >
                <span aria-hidden>×</span>
              </button>
            </div>

            <div className="mt-6">
              <div className="flex items-end justify-between gap-3 mb-3">
                <label htmlFor="pyq-count" className="text-sm font-bold">PYQ questions solved</label>
                <span className="text-2xl font-black text-primary tabular-nums">{draftSolved.toLocaleString("en-IN")}</span>
              </div>
              <input
                id="pyq-count"
                type="range"
                min="0"
                max="1000"
                step="1"
                value={Math.min(1000, draftSolved)}
                onChange={event => setDraftSolved(Number(event.target.value))}
                className="w-full accent-[var(--color-primary)]"
              />
              <input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={draftSolved}
                onChange={event => setDraftSolved(Math.max(0, Math.floor(Number(event.target.value) || 0)))}
                className="mt-3 w-full rounded-xl border border-subtle bg-surface-2 px-4 py-3 text-base font-bold outline-none focus:ring-2 focus:ring-primary/30"
                aria-label="Exact number of PYQ questions solved"
              />
            </div>

            <button
              type="button"
              onClick={saveProgress}
              className="mt-5 w-full rounded-xl bg-primary py-3.5 text-sm font-extrabold text-white shadow-lg shadow-primary/20"
            >
              Save progress
            </button>
          </section>
        </div>
      )}
    </div>
  );
};

export default SubjectPage;
