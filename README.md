# AI Fitness Companion (DailyFitness)

Nền tảng đồng hành tập luyện và dinh dưỡng cá nhân hóa tích hợp **AI Pose Coach (MediaPipe)**, **ước tính Kcal bữa ăn qua ảnh (Gemini Vision)** và **Trợ lý AI Cá nhân hóa (RAG)** dựa trên tài liệu khoa học thể hình – dinh dưỡng.

- **Live Demo (Vercel):** https://daily-fitness-p5wr9xdam-sjsjsmsmsjs-projects.vercel.app/
- **Backend API (Render):** `https://dailyfitness.onrender.com/api/v1`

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

## 4. Chạy dự án ở Local

```bash
# Backend
cd backend && pip install -r requirements.txt
uvicorn app.main:app --reload

# Frontend
cd frontend && npm install
npm run dev
```
