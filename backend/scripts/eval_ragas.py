import os
import sys
import time
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from ragas import EvaluationDataset, RunConfig, evaluate
from ragas.dataset_schema import SingleTurnSample
from ragas.embeddings import GoogleEmbeddings
from ragas.llms import llm_factory


class _CompatGoogleEmbeddings(GoogleEmbeddings):
    def embed_query(self, text: str) -> list[float]:
        return self.embed_text(text)

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return self.embed_texts(texts)

    async def aembed_query(self, text: str) -> list[float]:
        return await self.aembed_text(text)

    async def aembed_documents(self, texts: list[str]) -> list[list[float]]:
        return await self.aembed_texts(texts)
from ragas.metrics import (
    answer_relevancy,
    context_precision,
    context_recall,
    faithfulness,
)

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
load_dotenv(BACKEND_DIR / "app" / ".env", override=True)

from app.core.database import SessionLocal  # noqa: E402
from app.modules.ai.models import AiConversation  # noqa: E402
from app.modules.ai.service import (  # noqa: E402
    _embed_query,
    _retrieve_knowledge,
    _rewrite_query_english,
    generate_coach_reply,
)
from app.modules.users.models import Profile  # noqa: E402

TEST_CASES = [
    {
        "question": "Người mới tập tạ nên tập bao nhiêu rep mỗi hiệp?",
        "reference": "Theo ACSM Position Stand (2009), người mới nên tập với mức tải khoảng 8–12 RM, tần suất 2–3 buổi/tuần.",
    },
    {
        "question": "Khi giảm mỡ muốn giữ cơ tối đa thì cần ăn bao nhiêu gam đạm mỗi kg?",
        "reference": "Theo ISSN (2017) và Helms et al. (2014), khi giảm mỡ cần khoảng 2.3–3.1 g protein/kg khối lượng cơ nạc (FFM).",
    },
    {
        "question": "Tốc độ giảm cân an toàn mỗi tuần để không mất cơ là bao nhiêu?",
        "reference": "Theo Helms et al. (2014), tốc độ giảm cân hợp lý là 0.5% đến 1.0% trọng lượng cơ thể mỗi tuần.",
    },
    {
        "question": "Thiếu ngủ ảnh hưởng như thế nào đến tập luyện?",
        "reference": "Theo Charest & Grandner (2020), thiếu ngủ làm giảm sức mạnh, chậm phản xạ, giảm phục hồi và tăng nguy cơ chấn thương.",
    },
]


def main():
    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("API_KEY")
    if not api_key:
        raise RuntimeError("Thieu GEMINI_API_KEY trong backend/app/.env")

    client = genai.Client(api_key=api_key)
    evaluator_llm = llm_factory("gemini-3.5-flash-lite", provider="google", client=client)
    evaluator_embeddings = _CompatGoogleEmbeddings(client=client, model="gemini-embedding-001")

    db = SessionLocal()
    created_conv_ids = []
    samples = []
    try:
        user = db.query(Profile).first()
        if not user:
            raise RuntimeError("Chua co user nao trong bang profiles")

        for idx, tc in enumerate(TEST_CASES, 1):
            q = tc["question"]
            print(f"[{idx}/{len(TEST_CASES)}] Dang test: {q}")
            q_en = _rewrite_query_english(client, q)
            q_vec = _embed_query(client, q_en)
            chunks = _retrieve_knowledge(db, q_en, q_vec, match_count=5)
            reply = generate_coach_reply(db=db, user_id=user.id, message=q)
            created_conv_ids.append(reply.conversation_id)

            samples.append(
                SingleTurnSample(
                    user_input=q,
                    response=reply.reply,
                    retrieved_contexts=[c["content"] for c in chunks],
                    reference=tc["reference"],
                )
            )
            time.sleep(15)
    finally:
        if created_conv_ids:
            db.query(AiConversation).filter(AiConversation.id.in_(created_conv_ids)).delete(
                synchronize_session=False
            )
            db.commit()
        db.close()

    time.sleep(45)

    import pandas as pd

    rows = []
    metric_cols = ["faithfulness", "answer_relevancy", "context_precision", "context_recall"]
    for idx, sample in enumerate(samples, 1):
        print(f"Cham diem RAGAS mau {idx}/{len(samples)}...")
        df_row = None
        for attempt in range(3):
            res = evaluate(
                dataset=EvaluationDataset(samples=[sample]),
                metrics=[faithfulness, answer_relevancy, context_precision, context_recall],
                llm=evaluator_llm,
                embeddings=evaluator_embeddings,
                run_config=RunConfig(max_workers=1, max_retries=5, timeout=120),
            )
            df_row = res.to_pandas()
            if not df_row[metric_cols].isna().any().any():
                break
            if attempt < 2:
                time.sleep(15)
        rows.append(df_row)
        if idx < len(samples):
            time.sleep(35)

    df = pd.concat(rows, ignore_index=True)
    print("\nKET QUA RAGAS TRUNG BINH")
    for col in ["faithfulness", "answer_relevancy", "context_precision", "context_recall"]:
        if col in df.columns:
            print(f"  {col}: {df[col].mean():.4f}")

    out_csv = BACKEND_DIR / "data" / "ragas_report.csv"
    df.to_csv(out_csv, index=False)
    print(f"Da luu bao cao chi tiet tai: {out_csv}")


if __name__ == "__main__":
    main()
