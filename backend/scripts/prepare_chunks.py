import fitz
import re
from pathlib import Path
import json

SOURCE_META = {
    "9789240015128-eng.pdf": {
        "source": "WHO Guidelines on Physical Activity and Sedentary Behaviour (2020)",
        "category": "general_fitness",
    },
    "ACSM-Progression-models-in-resistance-training-for-healthy-adults-2009.pdf": {
        "source": "ACSM Position Stand: Progression Models in Resistance Training (2009)",
        "category": "workout",
    },
    "12970_2017_Article_174.pdf": {
        "source": "ISSN Position Stand: Diets and Body Composition (2017)",
        "category": "nutrition",
    },
    "12970_2017_Article_189.pdf": {
        "source": "ISSN Position Stand: Nutrient Timing (2017)",
        "category": "nutrition",
    },
    "1550-2783-11-20.pdf": {
        "source": "Helms et al.: Natural Bodybuilding Contest Prep Nutrition (2014)",
        "category": "nutrition",
    },
    "mss-51-094.pdf": {
        "source": "Schoenfeld et al.: Resistance Training Volume & Hypertrophy (2019)",
        "category": "workout",
    },
    "nihms-1569369.pdf": {
        "source": "Charest & Grandner: Sleep and Athletic Performance (2020)",
        "category": "recovery",
    },
    "1550-2783-4-8.pdf": {
        "source": "ISSN Position Stand: Protein and Exercise (2007)",
        "category": "nutrition",
    },
}

NOISE_PATTERNS = (
    "© the author",
    "open access this article",
    "creative commons",
    "correspondence:",
    "full list of author information",
    "all rights reserved",
    "http://creativecommons.org",
    "https://creativecommons.org",
    "doi:",
)

def is_noise_block(text: str) -> bool:
    lower = text.lower()
    if len(text) <= 30:
        return True
    if "@" in text and ("email" in lower or "correspondence" in lower or "dept." in lower):
        return True
    return any(p in lower for p in NOISE_PATTERNS)

def extract_pdf_text(pdf_path: str) -> str:
    doc = fitz.open(pdf_path)
    pages_text = []
    for page in doc:
        blocks = page.get_text("blocks")
        clean_blocks = [b[4].strip() for b in blocks if not is_noise_block(b[4].strip())]
        pages_text.append("\n\n".join(clean_blocks))
    return "\n\n".join(pages_text)

def clean_text(text: str) -> str:
    text = re.split(
        r"\n\s*(References|Acknowledgements|Competing interests|Author details)\b",
        text,
        maxsplit=1,
        flags=re.IGNORECASE,
    )[0]
    text = re.sub(r"-\n(\w+)", r"\1", text)
    text = re.sub(r"(?<!\n)\n(?!\n)", " ", text)
    text = re.sub("\s+", " ", text).strip()
    return text

def chunk_words(text: str, chunk_size: int = 350, overlap: int = 50) -> list[str]:
    words = text.split()
    chunks = []
    start = 0
    while start < len(words):
        end = start + chunk_size
        chunk = " ".join(words[start:end])
        if len(words[start:end]) >= 40:
            chunks.append(chunk)
        start += chunk_size - overlap
    return chunks

def build_chunks(knowledge_dir: Path, out_path: Path):
    records = []
    for pdf_file in sorted(knowledge_dir.glob("*.pdf")):
        meta = SOURCE_META.get(pdf_file.name)
        if not meta:
            print(f"Skipping {pdf_file.name} - No metadata found")
            continue

        text = extract_pdf_text(str(pdf_file))
        clean = clean_text(text)
        chunks = chunk_words(clean)

        for idx, chunk in enumerate(chunks):
            contextual_content = (
                f"[Source: {meta['source']} | Category: {meta['category']}]\n{chunk}"
            )
            records.append({
                "source": meta["source"],
                "category": meta["category"],
                "chunk_index": idx,
                "content": contextual_content,
            })
        with out_path.open("w", encoding="utf-8") as f:
            for r in records:
                f.write(json.dumps(r, ensure_ascii=False))
                f.write("\n")
                print(f"Generated {len(records)} chunks from {pdf_file.name}")

if __name__ == "__main__":
    build_chunks(
        Path("/Users/mac/DailyFitness/backend/data/knowledge"),
        Path("/Users/mac/DailyFitness/backend/data/knowledge/chunks.jsonl")
    )