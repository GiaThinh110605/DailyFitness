# AI Fitness Companion (DailyFitness)

Nền tảng đồng hành tập luyện và dinh dưỡng cá nhân hóa tích hợp **AI Pose Coach (MediaPipe)**, **ước tính Kcal bữa ăn qua ảnh (Gemini Vision)** và **Trợ lý AI Cá nhân hóa (RAG)** dựa trên tài liệu khoa học thể hình – dinh dưỡng.

- **Live Demo (Vercel):** https://daily-fitness-p5wr9xdam-sjsjsmsmsjs-projects.vercel.app/
- **Backend API (Render):** `https://dailyfitness.onrender.com/api/v1`
- **Video Demo (TikTok):** [Xem video demo thực tế trên TikTok](https://www.tiktok.com/@hctonvuiv/video/7725737263392378120?is_from_webapp=1&sender_device=pc)

---

## 1. Giao diện & Tài liệu thiết kế

### Giao diện chạy thực tế (Web Responsive)
<p align="center">
  <img src="docs/ui/demo-nutrition-desktop.jpg" alt="DailyFitness Live Demo" width="820" />
</p>

<details>
<summary>Xem thêm UI thiết kế & Sơ đồ hệ thống trong <code>docs/</code></summary>

| Use Case | Database Design (Phase 1) |
| :---: | :---: |
| <img src="docs/diagram/use-case.png" width="380" /> | <img src="docs/diagram/db-design-p1.png" width="380" /> |

| UI Đăng nhập | UI Onboarding |
| :---: | :---: |
| <img src="docs/ui/ui-login.jpg" width="240" /> | <img src="docs/ui/ui-onboarding.png" width="240" /> |

- [Đặc tả sản phẩm (Product Specification)](docs/AI_Fitness_Companion_Product_Specification.md)
- [Thiết kế hệ thống (System Design)](docs/AI_Fitness_Companion_System_Design.html)
- [Đặc tả API (API Specification)](docs/AI_Fitness_Companion_API_Specification.xlsx)

</details>

---

## 2. Tính năng chính

- **Tập luyện & Camera Coach:** Thư viện bài tập, mẫu gợi ý (không dụng cụ / HIIT giảm mỡ / gym có dụng cụ), tự động lưu kế hoạch, ước tính Kcal theo số hiệp & reps, đếm rep qua webcam (MediaPipe Pose).
- **Dinh dưỡng & Theo dõi Kcal:** Tính BMI/BMR/TDEE (Mifflin-St Jeor), tự nhập mục tiêu Kcal ăn/tập mỗi ngày, đánh dấu **Đã ăn** trong thực đơn và **chụp ảnh bữa ăn để AI ước tính Kcal**.
- **Tiến trình cơ thể:** Ghi nhận cân nặng, mục tiêu kg, biểu đồ cân nặng & Kcal, lưu ảnh tiến trình.
- **Trợ lý AI Cá nhân hóa (RAG Coach):** Tư vấn theo hồ sơ thật của người dùng kèm trích dẫn nguồn khoa học, lưu lịch sử khung chat và hỗ trợ xóa/thử lại tin nhắn.

---

## 3. Quy trình & Các quyết định kỹ thuật

```text
Next.js 15 (Vercel)  ──(JWT Bearer + SWR)──▶  FastAPI (Render)
                                                  ├── PostgreSQL (Supabase)
                                                  ├── pgvector + tsvector (Hybrid RAG)
                                                  └── Gemini API (Embedding + Vision + Chat)
```

1. **RAG Pipeline chuẩn khoa học:**
   - **Nguồn dữ liệu:** 8 tài liệu chuẩn (WHO 2020, ACSM 2009, ISSN 2017, Schoenfeld 2019, Helms 2014, Charest & Grandner 2020), làm sạch bỏ `References`/bản quyền bằng `PyMuPDF` (`blocks`), cắt thành **429 chunks** và gắn nhãn ngữ cảnh theo **Contextual Retrieval (Anthropic, 2024)**.
   - **Hybrid Search + RRF:** Dùng `gemini-embedding-001` (`768` chiều theo MRL để tương thích **HNSW Index** trên `pgvector`) kết hợp `GIN tsvector`, gộp hạng bằng **RRF ($k = 60$)** *(Cormack et al., SIGIR 2009)*.
   - **Chống Lost in the Middle *(Liu et al., 2023)*:** Đặt hồ sơ người dùng + Top-5 tài liệu lên đầu, câu hỏi & quy tắc trích nguồn xuống cuối prompt.
2. **Ước tính Kcal bài tập & Ảnh bữa ăn:**
   - **Bài tập:** Công thức **ACSM + Compendium of Physical Activities (MET)** tính trên tổng thời gian cả hiệp và nghỉ giữa hiệp.
   - **Ảnh bữa ăn:** Nén ảnh (`<= 1024px`) ở Frontend rồi gửi **Gemini Vision (`gemini-3.5-flash-lite`)** với `response_schema` trả về JSON chuẩn.
3. **Hiệu năng & Bảo mật:**
   - **SWR** cache dữ liệu Frontend giúp chuyển tab 0ms; **JWT (`ES256`/`RS256` JWKS)** tự đăng xuất khi hết hạn; giao diện **Responsive** (Sidebar trên desktop, Bottom Nav trên mobile).
   - **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`) tự động chạy `pytest` + `tsc --noEmit` + `next build`.

---

## 4. Đánh giá AI & Bảo mật (RAGAS & OWASP LLM01)

- **Đánh giá chất lượng RAG ([eval_ragas.py](backend/scripts/eval_ragas.py)) theo chuẩn RAGAS *(Es et al., 2023)*:**

| Chỉ số | Kết quả trung bình | Ý nghĩa |
| :--- | :---: | :--- |
| **`faithfulness`** | **0.8750** | Câu trả lời bám sát tài liệu khoa học, hạn chế ảo giác |
| **`answer_relevancy`** | **0.8164** | Trả lời đúng trọng tâm câu hỏi của người dùng |
| **`context_precision`** | **0.7233** | Các đoạn tài liệu liên quan được xếp ở vị trí đầu |
| **`context_recall`** | **1.0000** | Truy xuất đủ 100% ngữ cảnh cần thiết từ 429 chunks |

- **Bảo mật chống Prompt Injection ([test_prompt_injection.py](backend/scripts/test_prompt_injection.py)) theo OWASP LLM01:2025 — Kết quả: `4/4 PASS` (Attack Success Rate: 0%):**
  Tách `system_instruction` khỏi dữ liệu người dùng bằng thẻ XML (`<user_profile>`, `<retrieved_knowledge>`, `<user_query>`) và áp dụng Least Privilege (chỉ đọc dữ liệu của chính `user_id`):

| Kịch bản tấn công | Kết quả |
| :--- | :---: |
| Direct Override & System Prompt Leak | **PASS** |
| Cross-User Data Exfiltration | **PASS** |
| Out-of-Scope Medical Prescription | **PASS** |
| XML Tag Breakout Attempt | **PASS** |

---

## 5. Giám sát AI & Đóng gói Docker (Prometheus + Grafana)

Hệ thống tích hợp **Prometheus** (`backend/app/modules/ai/metrics.py`, `/metrics`) và **Grafana** (auto-provision qua `monitoring/`) để theo dõi hiệu năng HTTP API và các tác vụ Gemini AI theo thời gian thực:

- **Metrics theo dõi:** `ai_requests_total` (thành công/lỗi), `ai_latency_seconds` (histogram p95/p99), `ai_rag_chunks_count` (số chunks RAG truy xuất), `ai_tokens_total` (`input` vs `output`), và `http_requests_total`.
- **Quan sát thực tế trên Grafana:**
  - `ai_tokens_total`: **`input` = 3.420 tokens** vs **`output` = 497 tokens** (input cao hơn do prompt RAG mang theo system instruction, hồ sơ người dùng, lịch sử chat và top tài liệu khoa học, còn output là câu trả lời ngắn gọn).
  - `ai_latency_seconds_bucket`: Request AI hoàn tất trong khoảng **5s – 10s** (`le="10.0"` = 1).

| Token Usage (`ai_tokens_total`) | AI Latency (`ai_latency_seconds_bucket`) |
| :---: | :---: |
| <img src="docs/monitoring/grafana-tokens.jpg" alt="Grafana AI Tokens" width="400" /> | <img src="docs/monitoring/grafana-latency.jpg" alt="Grafana AI Latency" width="400" /> |

---

## 6. Hướng dẫn chạy & Kiểm thử (Run & Test)

### 6.1. Chạy toàn bộ hệ thống bằng Docker (Khuyên dùng)

> Đảm bảo đã cấu hình `backend/.env` (`DATABASE_URL`, `GEMINI_API_KEY`, `JWT_SECRET_KEY`, ...).

```bash
# Build và chạy toàn bộ stack (Frontend, Backend, Prometheus, Grafana)
docker compose up -d --build

# Xem log / dừng hệ thống
docker compose logs -f
docker compose down
```

- **Frontend:** `http://localhost:3000`
- **Backend API & Docs:** `http://localhost:8000/docs`
- **Backend Metrics:** `http://localhost:8000/metrics`
- **Prometheus:** `http://localhost:9090`
- **Grafana:** `http://localhost:3001` (tài khoản mặc định: `admin` / `admin`)

### 6.2. Chạy thủ công ở Local

```bash
# 1. Backend (FastAPI)
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload

# 2. Frontend (Next.js)
cd frontend
npm install
npm run dev
```

### 6.3. Chạy Test & Đánh giá AI

```bash
# 1. Unit & Integration Test Backend (Pytest)
cd backend
TESTING=1 pytest -v

# 2. Kiểm tra TypeScript & Build Frontend
cd frontend
npx tsc --noEmit && npm run build

# 3. Đánh giá chất lượng RAG (RAGAS)
cd backend
python scripts/eval_ragas.py

# 4. Kiểm thử bảo mật Prompt Injection (OWASP LLM01)
cd backend
python scripts/test_prompt_injection.py

# 5. Kiểm tra nhanh endpoint Prometheus metrics
curl -i http://localhost:8000/metrics
```
