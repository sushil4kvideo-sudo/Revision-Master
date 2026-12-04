import React, { useEffect, useState } from "react";
import { useNavigate, useParams, Navigate } from "react-router-dom";
import { ArrowLeft, Atom, BookOpen, Calculator, Check, FlaskConical } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { JEE_SUBJECTS } from "../data/jeeChapters";
import { JEE_PYQ_COUNTS_BY_SUBJECT } from "../data/jeePyqPdfIndex";
import { getJEEPracticeCounts } from "../lib/jeePyqProgress";

const SubjectPage: React.FC = () => {
  const navigate = useNavigate();
  const { subjectId } = useParams<{ subjectId: string }>();
  const { state, updateChapterProgress } = useAppContext();
  const subject = JEE_SUBJECTS.find(item => item.id === subjectId);
  const [practiceCounts, setPracticeCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    getJEEPracticeCounts()
      .then(counts => {
        if (active) setPracticeCounts(counts.byChapter);
      })
      .catch(error => console.error("Could not load solved PYQ practice counts:", error));
    return () => {
      active = false;
    };
  }, [subjectId]);

  if (!subject) return <Navigate to="/" replace />;

  const progress = state.pyqProgress || {};
  const completedCount = subject.chapters.filter(chapter => progress[chapter.id]?.done).length;
  const subjectSolved = subject.chapters.reduce(
    (total, chapter) => total + Math.max(0, Number(practiceCounts[chapter.id]) || 0),
    0,
  );
  const availablePyqCount = JEE_PYQ_COUNTS_BY_SUBJECT[subject.subjectGroup] ?? 0;

  const toggleChapterDone = (chapterId: string) => {
    const current = progress[chapterId];
    updateChapterProgress(chapterId, {
      // This legacy field is retained for saved-state compatibility.
      // Solved counts shown in the UI are read only from real practice attempts.
      solved: Math.max(0, Number(current?.solved) || 0),
      done: !current?.done,
    });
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
            <p className="text-[10px] font-bold text-secondary-fg uppercase tracking-wide">PYQs solved</p>
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={() => navigate(\`/pyqs?subject=\${encodeURIComponent(subject.subjectGroup)}\`)}
        className="mb-5 flex w-full items-center justify-between gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--color-primary)_35%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--color-primary)_9%,var(--bg-elevated))] p-4 text-left shadow-sm active:scale-[0.99]"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white"><BookOpen size={19} /></span>
          <span className="min-w-0">
            <span className="block text-sm font-extrabold">Practice available PYQs</span>
            <span className="mt-0.5 block text-xs text-secondary-fg">{availablePyqCount.toLocaleString("en-IN")} questions in this subject</span>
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
          const solved = Math.max(0, Number(practiceCounts[chapter.id]) || 0);
          return (
            <div key={chapter.id} className="flex items-center gap-3 p-4">
              <span className="w-6 shrink-0 text-[11px] font-bold text-tertiary-fg tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold leading-snug">{chapter.title}</p>
                <p className="text-[11px] text-secondary-fg mt-1">
                  {solved.toLocaleString("en-IN")} PYQs solved in practice
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleChapterDone(chapter.id)}
                aria-pressed={done}
                className={\`shrink-0 min-w-[88px] rounded-xl px-3 py-2 text-[11px] font-extrabold transition-colors \${
                  done
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-primary text-white"
                }\`}
              >
                {done ? <span className="inline-flex items-center gap-1"><Check size={13} /> Done</span> : "Mark done"}
              </button>
            </div>
          );
        })}
      </section>

      <p className="mt-4 rounded-xl border border-subtle bg-surface-2 p-3 text-[11px] leading-relaxed text-secondary-fg">
        PYQ counts update automatically when you check answers in Practice. Use “Mark done” only for chapter completion; there is no manual PYQ-solved counter.
      </p>
    </div>
  );
};

export default SubjectPage;
