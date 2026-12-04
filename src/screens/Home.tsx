import React, { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Atom, BookOpen, Calculator, FlaskConical, ChevronRight } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { JEE_SUBJECTS } from "../data/jeeChapters";

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { state, updateStreak } = useAppContext();

  useEffect(() => {
    updateStreak();
  }, [updateStreak]);

  const pyqProgress = state.pyqProgress || {};
  const totalSolved = useMemo(
    () => Object.values(pyqProgress).reduce(
      (sum, item) => sum + Math.max(0, Number(item?.solved) || 0),
      0,
    ),
    [pyqProgress],
  );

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

      <section className="rounded-2xl border border-[color-mix(in_srgb,var(--color-primary)_28%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--color-primary)_10%,var(--bg-elevated))] p-5 mb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-secondary-fg">Total solved PYQs</p>
        <div className="flex items-end gap-2 mt-1">
          <span className="text-4xl font-black leading-none">{totalSolved.toLocaleString("en-IN")}</span>
          <span className="text-sm font-semibold text-secondary-fg pb-0.5">questions</span>
        </div>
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
            (sum, chapter) => sum + Math.max(0, Number(pyqProgress[chapter.id]?.solved) || 0),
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
