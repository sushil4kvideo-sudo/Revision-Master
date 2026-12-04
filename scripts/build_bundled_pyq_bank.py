#!/usr/bin/env python3
"""Build the in-app JEE Main 2022–2026 question/PDF bundle from PrepWiser's public chapter PDFs."""
from __future__ import annotations
import collections
import concurrent.futures
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import time
import urllib.request
import zipfile
import fitz

SOURCE_PAGE = "https://prepwiser.in/pyq-pdfs/"
EXPECTED_PDFS = 104
EXPECTED_QUESTIONS = 8349
EXPECTED_SUBJECTS = {"Physics": 2850, "Chemistry": 2649, "Mathematics": 2850}
ROOT = Path.cwd()
WORK = ROOT / ".pyq-bank-work"
DOWNLOADS = WORK / "pdfs"
OUT_ARCHIVE = ROOT / "public" / "pyq-assets.zip"

class PdfLinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = set()
    def handle_starttag(self, tag, attrs):
        if tag.lower() != "a":
            return
        href = dict(attrs).get("href")
        if not href:
            return
        href = html.unescape(href).strip()
        if re.search(r"/pyq-pdfs/(?:physics|chemistry|mathematics)/[^?#\" ]+\.pdf(?:$|\?)", href, re.I):
            if href.startswith("/"):
                href = "https://prepwiser.in" + href
            self.links.add(href)

def fetch(url, retries=3):
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": "Mozilla/5.0 (compatible; RevisionMasterPYQBuilder/1.0)",
                "Accept": "application/pdf,text/html;q=0.9,*/*;q=0.8",
            })
            with urllib.request.urlopen(req, timeout=90) as response:
                data = response.read()
                if response.status != 200:
                    raise RuntimeError(f"HTTP {response.status} for {url}")
                return data
        except Exception as exc:
            last = exc
            if attempt + 1 < retries:
                time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"Failed to download {url}: {last}")

def download_pdfs():
    page = fetch(SOURCE_PAGE).decode("utf-8", errors="replace")
    parser = PdfLinkParser()
    parser.feed(page)
    urls = sorted(parser.links)
    if len(urls) != EXPECTED_PDFS:
        # Static markup can use data attributes or embed the download URL in a script string.
        broad_candidates = re.findall(
            r"""(?i)["']([^"']*pyq-pdfs/[^"']+?\.pdf(?:\?[^"']*)?)["']""",
            page,
        )
        for candidate in broad_candidates:
            candidate = html.unescape(candidate)
            if candidate.startswith("//"):
                candidate = "https:" + candidate
            elif candidate.startswith("/"):
                candidate = "https://prepwiser.in" + candidate
            if candidate.startswith("http"):
                parser.links.add(candidate)
        urls = sorted(parser.links)
    if len(urls) != EXPECTED_PDFS:
        broad_candidates = re.findall(
            r"""(?i)["']([^"']*pyq-pdfs/[^"']+?\.pdf(?:\?[^"']*)?)["']""",
            page,
        )
        print("PrepWiser response length:", len(page), "title:", re.findall(r"<title[^>]*>(.*?)</title>", page, re.I | re.S)[:1])
        print("Link candidates:", broad_candidates[:12])
        print("Response preview:", page[:1200])
        raise RuntimeError(f"Expected {EXPECTED_PDFS} chapter PDFs on {SOURCE_PAGE}, found {len(urls)}")
    DOWNLOADS.mkdir(parents=True, exist_ok=True)
    def one(url):
        rel = url.split("/pyq-pdfs/", 1)[1].split("?", 1)[0]
        target = DOWNLOADS / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists() or target.stat().st_size < 1024:
            data = fetch(url)
            if not data.startswith(b"%PDF-"):
                raise RuntimeError(f"Downloaded file is not a PDF: {url}")
            target.write_bytes(data)
        return target
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        paths = list(pool.map(one, urls))
    print(f"Downloaded/verified {len(paths)} public chapter PDFs", flush=True)
    return sorted(paths)

def chapter_from_path(path):
    stem = re.sub(r"^PrepWiser_", "", path.stem, flags=re.I)
    stem = re.sub(r"_JEE-Main-PYQs$", "", stem, flags=re.I)
    return stem.replace("-", " ").replace("_", " ").strip()

def extract_question_data(pdf_paths):
    qre = re.compile(r"(?m)^\s*Q\s*(\d+)\b")
    metare = re.compile(r"JEE\s+Main\s+(20\d{2})\s*[·•]\s*(\d{1,2}\s+[A-Za-z]+)\s*[·•]\s*Shift\s*(\d+)", re.I)
    linkre = re.compile(r"prepwiser\.in/questions/([A-Za-z0-9_-]+)")
    ansre = re.compile(r"(?<!\d)(\d+)\s*\.\s+(A|B|C|D|[+-]?\d+(?:\.\d+)?)(?![A-Za-z])")
    segment_pat = re.compile(r"Q\s*(\d+)\s*\nJEE\s+Main\s+(20\d{2}).*?prepwiser\.in/questions/([A-Za-z0-9_-]+)", re.I | re.S)
    records_by_subject = {s: [] for s in EXPECTED_SUBJECTS}
    segments = collections.defaultdict(list)
    pdf_page_counts = {}
    seen_ids = set()

    for file_i, pdf_path in enumerate(pdf_paths, 1):
        parts = pdf_path.relative_to(DOWNLOADS).parts
        subject = parts[0].title()
        if subject not in records_by_subject or len(parts) < 2:
            raise RuntimeError(f"Unexpected source PDF path: {pdf_path}")
        chapter = chapter_from_path(pdf_path)
        doc = fitz.open(pdf_path)
        pdf_page_counts[pdf_path] = doc.page_count
        extracted = subprocess.run(
            ["pdftotext", "-layout", str(pdf_path), "-"],
            check=True, capture_output=True, text=True,
        ).stdout
        pages = extracted.split("\f")
        answer_page_idx = next((i for i, text in enumerate(pages) if re.search(r"Answer\s*key\s*:", text, re.I)), None)
        question_pages = pages[:answer_page_idx] if answer_page_idx is not None else pages
        topic = chapter
        chapter_records = []
        for page_text in question_pages:
            topic_matches = list(re.finditer(r"(?m)^\s*(.+?)\s*·\s*\d+\s+PYQs\s*$", page_text))
            if topic_matches:
                topic = topic_matches[-1].group(1).strip()
            qmatches = list(qre.finditer(page_text))
            for qi, match in enumerate(qmatches):
                seg = page_text[match.start():qmatches[qi + 1].start() if qi + 1 < len(qmatches) else len(page_text)]
                link_match = linkre.search(seg)
                if not link_match:
                    continue
                meta = metare.search(seg)
                if not meta:
                    continue
                body = seg[link_match.end():]
                body = re.split(r"(?i)\bSolve these online with step-by-step solutions\b|\bPrepWiser\s*·\s*prepwiser\.in\b", body)[0]
                body = "\n".join(line.rstrip() for line in body.strip().splitlines()).strip()
                chapter_records.append({
                    "id": link_match.group(1), "subject": subject, "chapter": chapter,
                    "topic": topic, "questionNumber": int(match.group(1)),
                    "year": int(meta.group(1)), "examDate": meta.group(2),
                    "shift": int(meta.group(3)),
                    "questionType": "Numerical" if re.search(r"NUMERICAL", seg[:link_match.start()], re.I) else "MCQ",
                    "questionText": body, "answer": None,
                })
        answer_map = {}
        if answer_page_idx is not None:
            tail = "\n".join(pages[answer_page_idx:])
            for match in ansre.finditer(tail):
                answer_map.setdefault(int(match.group(1)), match.group(2))
        for record in chapter_records:
            record["answer"] = answer_map.get(record["questionNumber"])
            if record["id"] in seen_ids:
                raise RuntimeError(f"Duplicate question ID: {record['id']}")
            seen_ids.add(record["id"])
        records_by_subject[subject].extend(chapter_records)

        # Retain precise page crops from the original PDF for diagrams/equations.
        active_id = None
        for page_idx, page in enumerate(doc):
            blocks = sorted(page.get_text("blocks"), key=lambda block: (block[1], block[0]))
            starts = []
            for block in blocks:
                hit = segment_pat.search(block[4])
                if hit:
                    starts.append((block, hit))
            if starts:
                if active_id and starts[0][0][1] > 150:
                    segments[active_id].append({
                        "pdfPath": "/".join(parts), "pageNumber": page_idx + 1,
                        "x0": 30, "y0": 42, "x1": round(page.rect.width - 30, 1),
                        "y1": round(starts[0][0][1] - 5, 1),
                    })
                for si, (block, hit) in enumerate(starts):
                    qid = hit.group(3)
                    y0 = max(24, block[1] - 5)
                    y1 = max(y0 + 36, (starts[si + 1][0][1] - 5) if si + 1 < len(starts) else page.rect.height - 42)
                    segments[qid].append({
                        "pdfPath": "/".join(parts), "pageNumber": page_idx + 1,
                        "x0": 30, "y0": round(y0, 1), "x1": round(page.rect.width - 30, 1),
                        "y1": round(y1, 1),
                    })
                    active_id = qid
            elif active_id and page_idx > 0:
                text = page.get_text()
                promotional = re.search(r"Practise this chapter online|Done with the paper version|Scan the code|Also free on PrepWiser|Daily Arena|Spotted a mistake|formula sheet|revision notes", text, re.I)
                if text.strip() and not promotional:
                    segments[active_id].append({
                        "pdfPath": "/".join(parts), "pageNumber": page_idx + 1,
                        "x0": 30, "y0": 42, "x1": round(page.rect.width - 30, 1),
                        "y1": round(page.rect.height - 42, 1),
                    })
        doc.close()
        if file_i % 10 == 0 or file_i == len(pdf_paths):
            print(f"Parsed PDF {file_i}/{len(pdf_paths)}: {pdf_path.name}", flush=True)

    chapters = []
    subject_counts = {}
    total_pages = sum(pdf_page_counts.values())
    output_subjects = {}
    for subject, records in records_by_subject.items():
        output = []
        chapter_groups = collections.defaultdict(list)
        for record in records:
            if not (2022 <= record["year"] <= 2026):
                continue
            segs = segments.get(record["id"], [])
            if not segs:
                raise RuntimeError(f"Original PDF page segment missing for {record['id']} ({subject})")
            answer = record["answer"]
            if answer is None:
                answer_kind = "unknown"
            elif re.fullmatch(r"[A-D]", str(answer).strip(), re.I):
                answer_kind = "choice"
            elif re.fullmatch(r"[A-D](?:[,/][A-D])+", str(answer).replace(" ", ""), re.I):
                answer_kind = "multiple"
            else:
                answer_kind = "numeric"
            item = {
                "id": record["id"], "subject": subject,
                "chapter": record["chapter"],
                "chapterKey": subject + "::" + record["chapter"],
                "questionNumber": record["questionNumber"],
                "year": record["year"], "examDate": record["examDate"],
                "shift": record["shift"], "answerKind": answer_kind,
                "correctAnswer": answer, "questionText": record["questionText"],
                "segments": segs,
            }
            if not item["questionText"]:
                raise RuntimeError(f"Question has no extractable text: {record['id']}")
            output.append(item)
            chapter_groups[item["chapter"]].append(item)
        output.sort(key=lambda item: (item["chapter"], -item["year"], item["questionNumber"]))
        output_subjects[subject.lower()] = output
        subject_counts[subject] = len(output)
        for chapter, items in sorted(chapter_groups.items()):
            chapters.append({
                "key": subject + "::" + chapter, "subject": subject,
                "title": chapter, "questionCount": len(items),
                "answerKeyCount": sum(item["correctAnswer"] is not None for item in items),
                "years": sorted({item["year"] for item in items}),
            })

    if subject_counts != EXPECTED_SUBJECTS:
        raise RuntimeError(f"Subject question counts changed: {subject_counts}; expected {EXPECTED_SUBJECTS}")
    total = sum(subject_counts.values())
    if total != EXPECTED_QUESTIONS:
        raise RuntimeError(f"Expected {EXPECTED_QUESTIONS} questions, generated {total}")
    return output_subjects, chapters, subject_counts, total_pages

def build_archive(pdf_paths, output_subjects, chapters, subject_counts, total_pages):
    OUT_ARCHIVE.parent.mkdir(parents=True, exist_ok=True)
    manifest = {
        "importedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "pdfCount": len(pdf_paths), "pageCount": total_pages,
        "totalQuestions": EXPECTED_QUESTIONS,
        "gradedQuestions": sum(ch["answerKeyCount"] for ch in chapters),
        "chapters": chapters, "subjectCounts": subject_counts,
        "years": [2022, 2023, 2024, 2025, 2026],
    }
    temporary = OUT_ARCHIVE.with_suffix(".zip.tmp")
    with zipfile.ZipFile(temporary, "w", compression=zipfile.ZIP_STORED) as archive:
        archive.writestr("pyq-bank/manifest.json", json.dumps(manifest, ensure_ascii=False, separators=(",", ":")))
        for subject, filename in [("Physics", "physics.json"), ("Chemistry", "chemistry.json"), ("Mathematics", "mathematics.json")]:
            archive.writestr("pyq-bank/" + filename, json.dumps(output_subjects[subject.lower()], ensure_ascii=False, separators=(",", ":")))
        for pdf_path in pdf_paths:
            rel = pdf_path.relative_to(DOWNLOADS).as_posix()
            archive.write(pdf_path, "pyq-pdfs/" + rel)
    temporary.replace(OUT_ARCHIVE)
    print(json.dumps({
        "archive": str(OUT_ARCHIVE), "sizeMB": round(OUT_ARCHIVE.stat().st_size / 1_000_000, 2),
        "questions": EXPECTED_QUESTIONS, "subjects": subject_counts,
        "pdfs": len(pdf_paths), "pages": total_pages,
        "gradedQuestions": manifest["gradedQuestions"],
    }, indent=2), flush=True)

def main():
    paths = download_pdfs()
    output_subjects, chapters, counts, page_count = extract_question_data(paths)
    build_archive(paths, output_subjects, chapters, counts, page_count)

if __name__ == "__main__":
    main()
