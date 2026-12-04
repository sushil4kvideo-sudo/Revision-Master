import React, { useEffect, useMemo, useState } from "react";
import { Check, CheckCircle2, ChevronDown, ChevronUp, BookOpen, Atom, Calculator, X } from "lucide-react";
import { useAppContext } from "../context/AppContext";

type SubjectId = "physics" | "chemistry" | "mathematics";

interface Chapter {
  id: string;
  title: string;
}

interface Subject {
  id: SubjectId;
  title: string;
  chapters: Chapter[];
  icon: React.ElementType;
}

const SUBJECTS: Subject[] = [
  {
    id: "physics",
    title: "Physics",
    icon: Atom,
    chapters: [
      { id: "physics-units-measurements", title: "Units and Measurements" },
      { id: "physics-kinematics", title: "Kinematics" },
      { id: "physics-laws-of-motion", title: "Laws of Motion" },
      { id: "physics-work-energy-power", title: "Work, Energy and Power" },
      { id: "physics-rotational-motion", title: "Rotational Motion" },
      { id: "physics-gravitation", title: "Gravitation" },
      { id: "physics-properties-solids-liquids", title: "Properties of Solids and Liquids" },
      { id: "physics-thermodynamics", title: "Thermodynamics" },
      { id: "physics-kinetic-theory-gases", title: "Kinetic Theory of Gases" },
      { id: "physics-oscillations-waves", title: "Oscillations and Waves" },
      { id: "physics-electrostatics", title: "Electrostatics" },
      { id: "physics-current-electricity", title: "Current Electricity" },
      { id: "physics-magnetic-effects", title: "Magnetic Effects of Current and Magnetism" },
      { id: "physics-emi-ac", title: "Electromagnetic Induction and Alternating Currents" },
      { id: "physics-electromagnetic-waves", title: "Electromagnetic Waves" },
      { id: "physics-optics", title: "Optics" },
      { id: "physics-dual-nature", title: "Dual Nature of Matter and Radiation" },
      { id: "physics-atoms-nuclei", title: "Atoms and Nuclei" },
      { id: "physics-electronic-devices", title: "Electronic Devices" },
      { id: "physics-experimental-skills", title: "Experimental Skills" },
    ],
  },
  {
    id: "chemistry",
    title: "Chemistry",
    icon: BookOpen,
    chapters: [
      { id: "chemistry-basic-concepts", title: "Some Basic Concepts in Chemistry" },
      { id: "chemistry-atomic-structure", title: "Atomic Structure" },
      { id: "chemistry-chemical-bonding", title: "Chemical Bonding and Molecular Structure" },
      { id: "chemistry-thermodynamics", title: "Chemical Thermodynamics" },
      { id: "chemistry-solutions", title: "Solutions" },
      { id: "chemistry-equilibrium", title: "Equilibrium" },
      { id: "chemistry-redox-electrochemistry", title: "Redox Reactions and Electrochemistry" },
      { id: "chemistry-chemical-kinetics", title: "Chemical Kinetics" },
      { id: "chemistry-periodicity", title: "Classification of Elements and Periodicity in Properties" },
      { id: "chemistry-p-block", title: "p-Block Elements" },
      { id: "chemistry-d-f-block", title: "d- and f-Block Elements" },
      { id: "chemistry-coordination-compounds", title: "Coordination Compounds" },
      { id: "chemistry-purification-characterisation", title: "Purification and Characterisation of Organic Compounds" },
      { id: "chemistry-basic-organic", title: "Some Basic Principles of Organic Chemistry" },
      { id: "chemistry-hydrocarbons", title: "Hydrocarbons" },
      { id: "chemistry-halogen-compounds", title: "Organic Compounds Containing Halogens" },
      { id: "chemistry-oxygen-compounds", title: "Organic Compounds Containing Oxygen" },
      { id: "chemistry-nitrogen-compounds", title: "Organic Compounds Containing Nitrogen" },
      { id: "chemistry-biomolecules", title: "Biomolecules" },
      { id: "chemistry-practical-principles", title: "Principles Related to Practical Chemistry" },
    ],
  },
  {
    id: "mathematics",
    title: "Mathematics",
    icon: Calculator,
    chapters: [
      { id: "maths-sets-relations-functions", title: "Sets, Relations and Functions" },
      { id: "maths-complex-quadratic", title: "Complex Numbers and Quadratic Equations" },
      { id: "maths-matrices-determinants", title: "Matrices and Determinants" },
      { id: "maths-permutations-combinations", title: "Permutations and Combinations" },
      { id: "maths-binomial-theorem", title: "Binomial Theorem and its Simple Applications" },
      { id: "maths-sequence-series", title: "Sequence and Series" },
      { id: "maths-limits-continuity-differentiability", title: "Limit, Continuity and Differentiability" },
      { id: "maths-integral-calculus", title: "Integral Calculus" },
      { id: "maths-differential-equations", title: "Differential Equations" },
      { id: "maths-coordinate-geometry", title: "Co-ordinate Geometry" },
      { id: "maths-three-dimensional-geometry", title: "Three Dimensional Geometry" },
      { id: "maths-vector-algebra", title: "Vector Algebra" },
      { id: "maths-statistics-probability", title: "Statistics and Probability" },
      { id: "maths-trigonometry", title: "Trigonometry" },
    ],
  },
];

const Home: React.FC = () => {
  const { state, updateStreak, updateChapterProgress } = useAppContext();
  const [selectedChapter, setSelectedChapter] = useState<{
    id: string;
    title: string;
    subject: SubjectId;
  } | null>(null);
  const [draftSolved, setDraftSolved] = useState(0);
  const [expandedSubjects, setExpandedSubjects] = useState<Record<SubjectId, boolean>>({
    physics: true,
    chemistry: true,
    mathematics: true,
  });

  useEffect(() => {
    updateStreak();
  }, [updateStreak]);

  const pyqProgress = state.pyqProgress || {};
  const totalSolved = useMemo(
    () => Object.values(pyqProgress).reduce((sum, item) => sum + Math.max(0, Number(item?.solved) || 0), 0),
    [pyqProgress],
  );

  const openChapter = (chapter: Chapter, subject: SubjectId) => {
    setSelectedChapter({ ...chapter, subject });
    setDraftSolved(pyqProgress[chapter.id]?.solved || 0);
  };

  const saveChapterProgress = () => {
    if (!selectedChapter) return;
    updateChapterProgress(selectedChapter.id, { solved: draftSolved, done: true });
    setSelectedChapter(null);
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

      <main className="space-y-4">
        {SUBJECTS.map((subject) => {
          const Icon = subject.icon;
          const completedCount = subject.chapters.filter(chapter => pyqProgress[chapter.id]?.done).length;
          const subjectSolved = subject.chapters.reduce(
            (sum, chapter) => sum + Math.max(0, Number(pyqProgress[chapter.id]?.solved) || 0),
            0,
          );
          const expanded = expandedSubjects[subject.id];

          return (
            <section key={subject.id} className="overflow-hidden rounded-2xl border border-subtle bg-elevated shadow-sm">
              <button
                type="button"
                onClick={() => setExpandedSubjects(prev => ({ ...prev, [subject.id]: !prev[subject.id] }))}
                className="w-full flex items-center gap-3 p-4 text-left"
                aria-expanded={expanded}
              >
                <div className="size-11 rounded-xl flex items-center justify-center shrink-0 bg-[color-mix(in_srgb,var(--color-primary)_14%,var(--bg-surface-2))] text-primary">
                  <Icon size={21} />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-extrabold text-base">{subject.title}</h2>
                  <p className="text-xs text-secondary-fg mt-0.5">
                    {completedCount}/{subject.chapters.length} chapters done · {subjectSolved.toLocaleString("en-IN")} PYQs
                  </p>
                </div>
                {expanded ? <ChevronUp size={19} className="text-secondary-fg" /> : <ChevronDown size={19} className="text-secondary-fg" />}
              </button>

              {expanded && (
                <div className="border-t border-subtle divide-y divide-[var(--border-subtle)]">
                  {subject.chapters.map((chapter, index) => {
                    const progress = pyqProgress[chapter.id];
                    const done = Boolean(progress?.done);
                    const solved = Math.max(0, Number(progress?.solved) || 0);
                    return (
                      <div key={chapter.id} className="flex items-center gap-3 px-4 py-3">
                        <span className="w-6 shrink-0 text-[11px] font-bold text-tertiary-fg tabular-nums">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-semibold leading-snug">{chapter.title}</p>
                          {done && (
                            <p className="text-[11px] text-secondary-fg mt-1">
                              {solved.toLocaleString("en-IN")} PYQs solved
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openChapter(chapter, subject.id)}
                          className={`shrink-0 min-w-[88px] rounded-xl px-3 py-2 text-[11px] font-extrabold transition-colors ${
                            done
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : "bg-primary text-white"
                          }`}
                        >
                          {done ? (
                            <span className="inline-flex items-center gap-1"><Check size={13} /> Done</span>
                          ) : "Mark done"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </main>

      {selectedChapter && (
        <div
          className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-3"
          onClick={() => setSelectedChapter(null)}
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
                <p className="text-[10px] font-bold uppercase tracking-widest text-secondary-fg">
                  {selectedChapter.subject}
                </p>
                <h2 id="pyq-progress-title" className="text-lg font-extrabold leading-snug mt-1">
                  {selectedChapter.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedChapter(null)}
                className="size-9 shrink-0 rounded-full bg-surface-2 flex items-center justify-center text-secondary-fg"
                aria-label="Close"
              >
                <X size={18} />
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
              onClick={saveChapterProgress}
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

export default Home;
