import json
import os
import time
from pathlib import Path
import psycopg2
from dotenv import load_dotenv
from google import genai
from google.genai import errors as genai_errors
from google.genai import types


CHUNKS_PATH = Path("/Users/mac/DailyFitness/backend/data/knowledge/chunks.jsonl")

  

  

def embed_batch(client: genai.Client, texts: list[str]) -> list[list[float]]:
    while True:
        try:
            res = client.models.embed_content(
                model="gemini-embedding-001",
                contents=texts,
                config=types.EmbedContentConfig(
                    task_type="RETRIEVAL_DOCUMENT",
                    output_dimensionality=768,
                ),
            )
            return [e.values for e in res.embeddings]
        except genai_errors.ClientError as exc:
            if exc.code == 429:
                print("Cham gioi han Free Tier (30k tokens/phut), doi 40 giay...")
                time.sleep(40)
            else:
                raise


def main():
    load_dotenv("/Users/mac/DailyFitness/backend/app/.env", override=True)
    
    api_key = os.getenv("GEMINI_API_KEY")
    database_url = os.getenv("DATABASE_URL")

    client = genai.Client(api_key=api_key)
    rows = [json.loads(line) for line in CHUNKS_PATH.open(encoding="utf-8")]
    print(f"Doc duoc {len(rows)} chunks tu {CHUNKS_PATH.name}")

    conn = psycopg2.connect(database_url)
    cur = conn.cursor()

    # Bo qua nhung chunk da nap de chay tiep tu cho do (khong mat du lieu cu)
    cur.execute("SELECT source, chunk_index FROM knowledge_chunks;")
    existing = set(cur.fetchall())
    pending = [r for r in rows if (r["source"], r["chunk_index"]) not in existing]
    print(f"Da co {len(existing)} chunks tren DB, can nap them {len(pending)} chunks")

    batch_size = 10
    for i in range(0, len(pending), batch_size):
        batch = pending[i : i + batch_size]
        vectors = embed_batch(client, [r["content"] for r in batch])
        for r, vec in zip(batch, vectors):
            cur.execute(
                """
                INSERT INTO knowledge_chunks (source, category, chunk_index, content, embedding)
                VALUES (%s, %s, %s, %s, %s::vector)
                """,
                (r["source"], r["category"], r["chunk_index"], r["content"], str(vec)),
            )
        conn.commit()
        print(f"Da embed & nap {len(existing) + min(i + batch_size, len(pending))}/{len(rows)} chunks")
        time.sleep(10)

    cur.close()
    conn.close()
    print("Hoan tat nap du lieu RAG len Supabase!")


if __name__ == "__main__":
    main()
