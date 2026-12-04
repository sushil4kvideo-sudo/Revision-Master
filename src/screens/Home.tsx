import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Atom, BookOpen, Calculator, FlaskConical, ChevronRight } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { JEE_SUBJECTS } from "../data/jeeChapters";
import { getJEEPracticeCounts } from "../lib/jeePyqProgress";
import type { PyqSubject } from "../lib/jeePyqOffline";
import { formatPyqDuration, readPendingPyqSession, type PendingPyqSession } from "../lib/jeePyqSession";

const EMPTY_COUNTS: Record<PyqSubject, number> = {
  Physics: 0,
  Chemistry: 0,
  Mathematics: 0,
};

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { state, updateStreak } = useAppContext();
  const [pendingSession, setPendingSession] = useState<PendingPyqSession | null>(() => readPendingPyqSession());
  const [practiceCounts, setPracticeCounts] = useState({
    totalSolved: 0,
    bySubject: EMPTY_COUNTS,
    byChapter: {} as Record<string, number>,
  });

  useEffect(() => {
    updateStreak();
  }, [updateStreak]);

  useEffect(() => {
    let active = true;
    getJEEPracticeCounts()
      .then(counts => {
        if (active) {
          setPracticeCounts({
            totalSolved: counts.totalSolved,
            bySubject: counts.bySubject,
            byChapter: counts.byChapter,
          });
        }
      })
      .catch(error => console.error("Could not load offline PYQ practice totals:", error));
    return () => {
      active = false;
    };
  }, []);

  const pyqProgress = state.pyqProgress || {};

  const getIcon = (icon: string) => {
    if (icon === "physics") return Atom;
    if (icon === "maths") return Calculator;
    if (icon === "chemistry") return FlaskConical;
    return BookOpen;
  };

  return (
    <div className="min-h-screen px-4 pt-5 pb-28 text-primary-fg">
      <header className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-secondary-fg">JEE Main 2027</p>
        <h1 className="text-2xl font-black tracking-tight mt-1">PYQ Tracker</h1>
      </header>

      {pendingSession && (
        <button
          type="button"
          onClick={() => navigate("/pyqs?resume=1")}
          className="mb-4 flex w-full items-center justify-between rounded-2xl border border-primary/30 bg-primary/10 p-4 text-left"
        >
          <span className="min-w-0">
            <span className="block text-[10px] font-black uppercase tracking-wider text-primary">Pending {pendingSession.mode}</span>
            <span className="mt-1 block truncate text-sm font-extrabold">{pendingSession.chapter.title}</span>
            <span className="mt-1 block text-[11px] font-semibold text-secondary-fg">
              Q{pendingSession.questionIndex + 1}/{pendingSession.questionIds.length} · {formatPyqDuration(pendingSession.totalElapsedMs)}
            </span>
          </span>
          <span className="ml-3 shrink-0 rounded-xl bg-primary px-3 py-2 text-xs font-extrabold text-white">Resume</span>
        </button>
      )}

      <section className="rounded-2xl border border-[color-mix(in_srgb,var(--color-primary)_28%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--color-primary)_10%,var(--bg-elevated))] p-5 mb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-secondary-fg">Total solved PYQs</p>
        <div className="flex items-end gap-2 mt-1">
          <span className="text-4xl font-black leading-none">{practiceCounts.totalSolved.toLocaleString("en-IN")}</span>
          <span className="text-sm font-semibold text-secondary-fg pb-0.5">questions</span>
        </div>
        <p className="mt-2 text-[10px] text-secondary-fg">Automatically counted from checked answers in offline practice</p>
      </section>

      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-extrabold">Subjects</h2>
        <span className="text-[11px] text-secondary-fg">5 sections</span>
      </div>

      <main className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {JEE_SUBJECTS.map((subject) => {
          const Icon = getIcon(subject.icon);
          const completedCount = subject.chapters.filter(
            chapter => pyqProgress[chapter.id]?.done,
          ).length;
          const subjectSolved = subject.chapters.reduce(
            (sum, chapter) => sum + Math.max(0, Number(practiceCounts.byChapter[chapter.id]) || 0),
            0,
          );
          return (
            <button
              key={subject.id}
              type="button"
              onClick={() => navigate(`/subject/${subject.id}`)}
              className="group w-full min-h-[112px] rounded-2xl border border-subtle bg-elevated p-4 text-left shadow-sm transition-all active:scale-[0.98] hover:border-[color-mix(in_srgb,var(--color-primary)_45%,var(--border-subtle))]"
            >
              <div className="flex items-start gap-3">
                <div className="size-11 rounded-xl flex items-center justify-center shrink-0 bg-[color-mix(in_srgb,var(--color-primary)_14%,var(--bg-surface-2))] text-primary">
                  <Icon size={21} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-extrabold text-[15px] leading-snug">{subject.title}</h3>
                  <p className="text-[11px] text-secondary-fg mt-1">
                    {subject.chapters.length} chapters
                  </p>
                </div>
                <ChevronRight size={18} className="shrink-0 mt-1 text-tertiary-fg group-hover:text-primary transition-colors" />
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-secondary-fg">
                  {completedCount}/{subject.chapters.length} done
                </span>
                <span className="font-bold text-primary">
                  {subjectSolved.toLocaleString("en-IN")} PYQs
                </span>
              </div>
            </button>
          );
        })}
      </main>
    </div>
  );
};

export default Home;
