import React, { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, BookOpen, Search } from "lucide-react";
import {
  JEE_PYQ_CHAPTERS,
  JEE_PYQ_COUNTS_BY_SUBJECT,
  JEE_PYQ_TOTAL,
  PyqSubject,
} from "../data/jeePyqPdfIndex";

type SubjectFilter = "All" | PyqSubject;
const SUBJECTS: SubjectFilter[] = ["All", "Physics", "Chemistry", "Mathematics"];

const PYQPractice: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedSubject = searchParams.get("subject") as PyqSubject | null;
  const [subject, setSubject] = useState<SubjectFilter>(
    requestedSubject && SUBJECTS.includes(requestedSubject) ? requestedSubject : "All",
  );
  const [search, setSearch] = useState("");

  const chapters = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase();
    return JEE_PYQ_CHAPTERS.filter(chapter => {
      const matchesSubject = subject === "All" || chapter.subject === subject;
      const matchesSearch = !normalized ||
        chapter.title.toLocaleLowerCase().includes(normalized) ||
        chapter.subject.toLocaleLowerCase().includes(normalized);
      return matchesSubject && matchesSearch;
    });
  }, [subject, search]);

  const questionCount = subject === "All" ? JEE_PYQ_TOTAL : JEE_PYQ_COUNTS_BY_SUBJECT[subject];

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
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-secondary-fg">
          Revision Master · Question Bank
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight">JEE Main PYQs</h1>
        <p className="mt-1 text-sm leading-relaxed text-secondary-fg">
          Browse every chapter set from the supplied subject-wise PYQ PDFs. Open a chapter to see its questions.
        </p>
      </header>

      <section className="mb-5 grid grid-cols-3 gap-2 rounded-2xl border border-subtle bg-elevated p-4 text-center shadow-sm">
        <div>
          <p className="text-2xl font-black tabular-nums">{JEE_PYQ_TOTAL.toLocaleString("en-IN")}</p>
          <p className="text-[10px] font-bold uppercase tracking-wide text-secondary-fg">Questions</p>
        </div>
        <div>
          <p className="text-2xl font-black tabular-nums">{JEE_PYQ_CHAPTERS.length}</p>
          <p className="text-[10px] font-bold uppercase tracking-wide text-secondary-fg">Chapters</p>
        </div>
        <div>
          <p className="text-2xl font-black tabular-nums">{questionCount.toLocaleString("en-IN")}</p>
          <p className="text-[10px] font-bold uppercase tracking-wide text-secondary-fg">Selected</p>
        </div>
      </section>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {SUBJECTS.map(item => (
          <button
            key={item}
            type="button"
            onClick={() => setSubject(item)}
            aria-pressed={subject === item}
            className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-extrabold transition-colors ${
              subject === item
                ? "bg-primary text-white shadow-sm"
                : "border border-subtle bg-elevated text-secondary-fg"
            }`}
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
          placeholder="Search chapter..."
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
          {(["Physics", "Chemistry", "Mathematics"] as PyqSubject[]).map(item => (
            <button
              type="button"
              key={item}
              onClick={() => setSubject(item)}
              className="rounded-xl border border-subtle bg-elevated p-3 text-left active:scale-[0.98]"
            >
              <span className="block text-[10px] font-bold text-secondary-fg">{item}</span>
              <span className="mt-1 block text-lg font-black tabular-nums">
                {JEE_PYQ_COUNTS_BY_SUBJECT[item].toLocaleString("en-IN")}
              </span>
              <span className="text-[10px] text-secondary-fg">questions</span>
            </button>
          ))}
        </div>
      )}

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-extrabold">
          {subject === "All" ? "All chapters" : `${subject} chapters`}
        </h2>
        <span className="text-[11px] font-semibold text-secondary-fg">
          {chapters.length} chapter sets
        </span>
      </div>

      <section className="space-y-3">
        {chapters.map((chapter, index) => (
          <article
            key={chapter.questionBankUrl}
            className="rounded-2xl border border-subtle bg-elevated p-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-black text-primary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[10px] font-bold text-secondary-fg">
                    {chapter.subject}
                  </span>
                  <span className="text-[10px] font-bold text-secondary-fg">
                    {chapter.questionCount} questions
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-extrabold leading-snug">{chapter.title}</h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-secondary-fg">
                  Years in PDF: {chapter.years.join(" · ")}
                </p>
              </div>
            </div>

            <a
              href={chapter.questionBankUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-extrabold text-white active:scale-[0.99]"
            >
              <BookOpen size={16} />
              Open questions & solutions
              <ArrowUpRight size={16} />
            </a>
          </article>
        ))}
      </section>

      {chapters.length === 0 && (
        <div className="rounded-2xl border border-subtle bg-elevated p-6 text-center">
          <Search size={26} className="mx-auto mb-3 text-secondary-fg" />
          <p className="font-bold">No matching chapter</p>
          <p className="mt-1 text-sm text-secondary-fg">Try another chapter name or subject.</p>
        </div>
      )}

      <aside className="mt-5 rounded-xl border border-subtle bg-surface-2 p-4">
        <p className="text-xs font-extrabold">Question year and solutions</p>
        <p className="mt-1 text-xs leading-relaxed text-secondary-fg">
          Each linked question page shows its JEE Main year, exam date and shift, answer, and a step-by-step solution where provided. PrepWiser states that most questions have step-by-step solutions, so a written solution is not guaranteed for every question. The question pages are hosted by PrepWiser and need an internet connection.
        </p>
      </aside>

      <p className="mt-4 text-[10px] leading-relaxed text-secondary-fg">
        Index prepared from the 104 PDFs supplied for Revision Master. Question and solution content remains on the source pages; Revision Master links to those pages instead of rehosting their text.
      </p>
    </div>
  );
};

export default PYQPractice;
