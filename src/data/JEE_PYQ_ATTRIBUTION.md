# JEE Main PYQ data attribution

Imported data source: [raydas970-hub/jee-main-pyq](https://github.com/raydas970-hub/jee-main-pyq).

Imported source files:
- `2016/april.json` — 5 questions
- `2017/january.json` — 5 questions
- `2018/april.json` — 6 questions

The original repository README claims coverage from 2016 to 2026, but its visible root currently contains only the 2016, 2017 and 2018 directories, and the three JSON files above are the question files located during this integration. The imported collection therefore contains 16 questions, not a complete 2016–2026 archive.

The 2018 source file omits year/month/session/subject/difficulty metadata; year and month were inferred from its repository path and subjects were classified from question content. The data is community-sourced and has not been independently checked against official NTA question-paper PDFs. It must not be presented as an authenticated official NTA archive.

The source repository is marked GPL-3.0. The question data and this imported dataset are retained under the source repository's GPL-3.0 licensing notice. See `JEE_PYQ_LICENSE.txt` for the license text. The surrounding Revision Master application code retains its existing license.


## Subject-wise PDF PYQ index

A second question-bank index was prepared from 104 subject-wise chapter PDFs supplied by the repository owner in this project conversation. It records chapter titles, per-chapter question totals, year coverage, and links to the corresponding PrepWiser chapter question lists. Totals from the PDFs: Physics 3,980 (37 chapter PDFs), Chemistry 3,659 (36 chapter PDFs), Mathematics 3,954 (31 chapter PDFs), 11,593 overall.

The PDFs contain question-specific PrepWiser solution URLs, but not the complete step-by-step solution text embedded in the PDF. Revision Master therefore links to the corresponding PrepWiser chapter question pages. Each question page displays its exam year, date, shift, answer, and a step-by-step solution where provided. PrepWiser describes solutions as available for most questions, so the app does not claim that every question has a written solution. Question and solution content remains hosted by PrepWiser and requires an internet connection.

The source chapter pages also note that the collections may contain some practice questions alongside previous-year questions. The app presents the PDF index as supplied and does not independently certify every entry as an official NTA PYQ.
