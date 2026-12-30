# AI Fitness Companion – Tài liệu mô tả sản phẩm và chức năng

> **Phiên bản:** 1.0  
> **Loại tài liệu:** Product Overview / Functional Scope  
> **Định hướng:** Ứng dụng AI Fitness & Nutrition đa nền tảng (Mobile + Web)  
> **Tên sản phẩm tạm thời:** AI Fitness Companion

---

## 1. Tổng quan sản phẩm

AI Fitness Companion là nền tảng đồng hành tập luyện và dinh dưỡng cá nhân, kết hợp:

- **Computer Vision:** quan sát tư thế tập qua camera, đếm rep/set và phát hiện một số lỗi kỹ thuật.
- **AI Workout Coach:** hướng dẫn người dùng thực hiện bài tập và hỗ trợ xây dựng buổi tập.
- **AI Nutrition:** ước lượng nhu cầu năng lượng, gợi ý bữa ăn và thực đơn.
- **Budget Meal Planner:** đề xuất bữa ăn phù hợp ngân sách, bao gồm món chính, món phụ/rau và nước uống.
- **Weight & Body Tracking:** ghi nhận cân nặng, đọc số cân từ ảnh bằng OCR và theo dõi tiến độ.
- **RAG và AI Agent:** truy xuất kiến thức tập luyện/dinh dưỡng và hỗ trợ lập kế hoạch cá nhân.
- **Analytics:** trực quan hóa tiến độ tập luyện, dinh dưỡng, cân nặng và chi phí ăn uống.

Mục tiêu là giúp người dùng trả lời được các câu hỏi hằng ngày:

1. Hôm nay tôi nên tập bài gì?
2. Tôi đang thực hiện động tác đúng hay sai?
3. Tôi nên ăn gì để phù hợp mục tiêu vóc dáng?
4. Với ngân sách hiện có, tôi có thể ăn bữa nào nhanh, đủ chất và có nước uống?
5. Cân nặng và thành tích tập luyện của tôi đang thay đổi như thế nào?

Đây là ứng dụng hỗ trợ sức khỏe và lối sống, không thay thế bác sĩ, chuyên gia dinh dưỡng hoặc huấn luyện viên trực tiếp.

---

## 2. Định hướng sản phẩm đã thống nhất

| Hạng mục | Định hướng |
|---|---|
| Đối tượng | Cả người mới bắt đầu và người đã tập gym |
| Nền tảng | Mobile App và Web App |
| Camera Coach | Hỗ trợ camera điện thoại và webcam máy tính |
| Mô hình sản phẩm | Sản phẩm thương mại, có gói đăng ký Premium |
| Tính năng mở rộng được ưu tiên | Theo dõi dinh dưỡng, calo và gợi ý bữa ăn |
| Thị trường/đặc thù sử dụng | Ưu tiên món ăn, nguyên liệu, khẩu phần và chi phí phù hợp thực tế Việt Nam |
| Định hướng dài hạn | Có thể mở rộng cho phòng gym và huấn luyện viên, nhưng không phải phạm vi bắt buộc của MVP |

### 2.1. Nhóm người dùng

- **Người mới tập:** cần hướng dẫn dễ hiểu, video mẫu, nhắc lỗi cơ bản, kế hoạch đơn giản và an toàn.
- **Người tập lâu năm:** cần tùy chỉnh bài tập, sets/reps/weight, theo dõi volume, lịch sử và tiến bộ.
- **Người quan tâm vóc dáng/dinh dưỡng:** cần theo dõi cân nặng, calo, macro, thực đơn và ngân sách.

---

## 3. Các nhóm chức năng chính

Hệ thống được chia thành 6 nhóm chức năng:

1. Account & Profile Management.
2. Exercise Library & AI Workout.
3. Weight & Body Tracking.
4. AI Nutrition & Budget Meal Planner.
5. AI Personal Coach.
6. Premium & Administration.

---

# 4. Account & Profile Management – Tài khoản và hồ sơ

## 4.1. Quản lý tài khoản

- Đăng ký tài khoản.
- Đăng nhập/đăng xuất.
- Quên và đặt lại mật khẩu.
- Quản lý phiên đăng nhập.
- Quản lý thông tin cá nhân.

## 4.2. Hồ sơ thể chất

Người dùng có thể khai báo và cập nhật:

- Họ tên, tuổi, giới tính (nếu cần cho công thức ước lượng).
- Chiều cao.
- Cân nặng hiện tại.
- Mức độ vận động.
- Kinh nghiệm tập luyện.
- Thiết bị có thể sử dụng.
- Thời gian có thể dành cho mỗi buổi tập.

## 4.3. Mục tiêu cá nhân

Các mục tiêu có thể chọn:

- Giữ vóc dáng/cân nặng.
- Giảm cân hoặc giảm mỡ.
- Tăng cân/tăng cơ.
- Cải thiện sức mạnh.
- Duy trì thói quen vận động.

Người dùng có thể thay đổi mục tiêu theo thời gian. Hệ thống cần lưu lịch sử thay đổi để giải thích các đề xuất ở từng giai đoạn.

## 4.4. Ngân sách và sở thích ăn uống

- Ngân sách ăn uống theo ngày hoặc theo bữa.
- Thời gian chuẩn bị món ăn.
- Ăn tại nhà, mua bên ngoài hoặc kết hợp.
- Món ăn yêu thích/không thích.
- Nguyên liệu cần tránh hoặc dị ứng do người dùng tự khai báo.
- Thiết bị nấu ăn sẵn có.

---

# 5. Exercise Library – Thư viện bài tập

Exercise Library là kho dữ liệu bài tập để người dùng khám phá, tìm kiếm và chọn bài. Đây là nguồn đầu vào cho Workout Builder và Camera Coach.

## 5.1. Khám phá và tìm kiếm bài tập

- Browse Exercises: xem danh sách bài tập.
- Search Exercises: tìm kiếm theo tên hoặc từ khóa.
- Filter by Muscle Group: lọc theo nhóm cơ.
- Filter by Equipment: lọc theo thiết bị.
- Filter by Difficulty: lọc theo độ khó.
- Filter by Exercise Type: lọc theo loại bài tập.
- Favorite Exercises: lưu bài tập yêu thích.

## 5.2. Phân loại bài tập

Ví dụ nhóm cơ:

- Chest – ngực.
- Back – lưng.
- Shoulders – vai.
- Arms – tay.
- Legs – chân.
- Glutes – mông.
- Core/Abs – cơ bụng và vùng thân giữa.

Ví dụ thiết bị:

- Bodyweight – trọng lượng cơ thể.
- Dumbbell – tạ đơn.
- Barbell – tạ đòn.
- Machine – máy tập.
- Resistance Band – dây kháng lực.
- Cable – máy cáp.

## 5.3. Chi tiết mỗi bài tập

Một bản ghi bài tập nên có:

- Tên bài tập và mô tả.
- Nhóm cơ chính/phụ.
- Thiết bị cần dùng.
- Độ khó.
- Hướng dẫn từng bước.
- Video hoặc hình ảnh minh họa.
- Tư thế/biên độ chuyển động tham chiếu.
- Lỗi thường gặp.
- Lưu ý an toàn và biến thể dễ/khó hơn.
- Dữ liệu khớp/landmark cần theo dõi nếu bài tập được hỗ trợ Camera Coach.

## 5.4. Phân biệt Exercise Library và Workout Builder

- **Exercise Library:** tìm, xem và chọn từng bài tập.
- **Workout Builder:** kết hợp nhiều bài tập thành một buổi tập hoặc kế hoạch theo tuần; thiết lập thứ tự, sets, reps, mức tạ và thời gian nghỉ.

---

# 6. AI Workout – Xây dựng và thực hiện buổi tập

## 6.1. Workout Builder

Người dùng có thể:

- Tạo buổi tập mới.
- Chọn nhiều bài từ Exercise Library.
- Sắp xếp thứ tự bài tập.
- Chọn nhóm cơ hoặc mục tiêu buổi tập.
- Thiết lập số set.
- Thiết lập số rep mục tiêu.
- Nhập mức tạ.
- Thiết lập thời gian nghỉ.
- Lưu buổi tập thành mẫu để sử dụng lại.
- Điều chỉnh hoặc thay thế bài tập.

Ví dụ một buổi tập:

| Bài tập | Sets | Reps | Nghỉ |
|---|---:|---:|---:|
| Bench Press | 3 | 10 | 90 giây |
| Incline Dumbbell Press | 3 | 12 | 60 giây |
| Cable Fly | 3 | 12 | 60 giây |

## 6.2. Hướng dẫn bài tập

- Hiển thị video/hình ảnh mẫu.
- Hiển thị hướng dẫn từng bước.
- Giải thích tư thế bắt đầu và kết thúc.
- Hiển thị các lỗi thường gặp.
- Hướng dẫn bằng văn bản hoặc giọng nói.
- Cho phép tạm dừng, tiếp tục hoặc kết thúc buổi tập.

## 6.3. Camera Coach – Computer Vision

Camera Coach hỗ trợ:

- Camera điện thoại đặt cố định trước hoặc bên cạnh người tập tùy bài.
- Webcam máy tính.
- Kiểm tra điều kiện camera và vị trí người tập.
- Nhận diện người và các điểm khớp cơ thể (pose/landmark).
- Theo dõi chuyển động theo thời gian thực.
- Đếm rep.
- Theo dõi set.
- Nhận diện một số lỗi tư thế đã được định nghĩa cho từng bài.
- Đưa ra phản hồi ngắn trên màn hình.
- Phát phản hồi bằng giọng nói.
- Hiển thị trạng thái: đang chuẩn bị, đang thực hiện, hoàn thành rep, nghỉ giữa set.

Ví dụ với Squat:

- Theo dõi các điểm khớp liên quan như hông, gối, cổ chân và thân người.
- Xác định pha đi xuống/đi lên.
- Đếm rep dựa trên chu kỳ chuyển động.
- Kiểm tra một số tiêu chí kỹ thuật phù hợp với góc camera.
- Nhắc người tập điều chỉnh khi phát hiện dấu hiệu sai đã được hỗ trợ.

**Giới hạn:** Không nên tuyên bố hệ thống phát hiện được mọi lỗi hoặc đánh giá kỹ thuật chính xác trong mọi góc quay. Mỗi bài tập cần được kiểm thử riêng; phản hồi phải thể hiện mức độ tin cậy và khuyến nghị quay lại đúng góc khi cần.

## 6.4. Workout Summary – Báo cáo sau buổi tập

- Danh sách bài đã hoàn thành.
- Tổng số set và rep.
- Mức tạ đã ghi nhận.
- Thời lượng buổi tập.
- Tổng volume tập luyện nếu có đủ dữ liệu.
- Số rep được hệ thống ghi nhận đạt/không đạt tiêu chí.
- Các lỗi kỹ thuật đã được đánh dấu.
- Gợi ý xem lại video hoặc điều chỉnh cho buổi sau.
- Lưu lịch sử tập luyện.

## 6.5. Workout Analytics

- Lịch sử tập theo ngày/tuần/tháng.
- Số buổi hoàn thành.
- Tổng set, rep và volume.
- Tiến bộ mức tạ theo bài tập.
- Tần suất tập từng nhóm cơ.
- Mức độ hoàn thành mục tiêu tuần.
- So sánh các buổi tập.

---

# 7. Weight & Body Tracking – Theo dõi cân nặng và vóc dáng

## 7.1. Ghi nhận cân nặng

Người dùng có thể:

- Nhập cân nặng thủ công.
- Chụp ảnh màn hình cân điện tử.
- Chọn ngày/giờ đo.
- Ghi chú nếu cần.
- Xem và chỉnh sửa bản ghi.
- Xác nhận kết quả trước khi lưu.

## 7.2. OCR – Nhận diện số cân từ ảnh

Luồng dự kiến:

1. Người dùng chụp ảnh cân.
2. Hệ thống kiểm tra ảnh có đủ rõ hay không.
3. OCR đọc số hiển thị.
4. Hiển thị kết quả nhận diện.
5. Người dùng xác nhận hoặc sửa số.
6. Lưu vào lịch sử cân nặng.

OCR có thể nhận sai do lóa, góc chụp, màn hình mờ hoặc định dạng hiển thị. Vì vậy không tự động lưu kết quả chưa được xác nhận.

## 7.3. Weight Analytics

- Cân nặng ban đầu.
- Cân nặng hiện tại.
- Mục tiêu cân nặng do người dùng đặt.
- Chênh lệch so với mốc ban đầu.
- Biểu đồ theo ngày/tuần/tháng.
- Đường xu hướng trung bình để hạn chế hiểu nhầm do dao động cân nặng hằng ngày.
- Cảnh báo khi dữ liệu bất thường cần người dùng kiểm tra, không tự đưa ra chẩn đoán.

## 7.4. Body Progress

- Chụp ảnh cơ thể theo mốc thời gian.
- Lưu ảnh trước/sau.
- Hướng dẫn người dùng chụp cùng góc, ánh sáng và tư thế.
- So sánh ảnh theo thời gian.
- Ghi số đo vòng eo, ngực, bắp tay, đùi.
- Biểu đồ thay đổi số đo.
- Dòng thời gian hành trình tập luyện.

Không suy luận chính xác tỷ lệ mỡ hoặc tình trạng sức khỏe chỉ từ ảnh cơ thể. Ảnh riêng tư cần được bảo vệ và chỉ sử dụng theo sự đồng ý của người dùng.

---

# 8. AI Nutrition – Dinh dưỡng cá nhân

## 8.1. Nutrition Profile

Thu thập các thông tin cần thiết:

- Tuổi.
- Giới tính dùng cho công thức ước lượng (nếu người dùng cung cấp).
- Chiều cao.
- Cân nặng.
- Mức độ hoạt động.
- Lịch tập.
- Mục tiêu: giảm mỡ, giữ vóc dáng hoặc tăng cơ.
- Sở thích ăn uống.
- Dị ứng/thực phẩm cần tránh do người dùng khai báo.

## 8.2. Nutrition Calculator

Hệ thống ước lượng:

- BMI.
- BMR – năng lượng tiêu hao cơ bản.
- TDEE – tổng năng lượng tiêu hao ước tính mỗi ngày.
- Mức năng lượng mục tiêu.
- Nhu cầu protein.
- Nhu cầu carbohydrate.
- Nhu cầu chất béo.

Các chỉ số chỉ mang tính ước lượng và cần giải thích giả định. BMI không phản ánh trực tiếp tỷ lệ cơ/mỡ. Với người có bệnh lý, mang thai, rối loạn ăn uống hoặc nhu cầu đặc biệt, cần khuyến nghị tham khảo chuyên gia phù hợp.

## 8.3. Meal Suggestions – Gợi ý món ăn

Đề xuất món ăn dựa trên:

- Mục tiêu vóc dáng.
- Nhu cầu năng lượng và macro ước tính.
- Ngân sách.
- Thời gian chuẩn bị.
- Nguyên liệu có sẵn.
- Sở thích và thực phẩm cần tránh.

Có thể phân loại đề xuất:

- Rẻ nhất.
- Cân bằng dinh dưỡng nhất.
- Nhanh gọn nhất.
- Phù hợp nhất với lượng dinh dưỡng còn lại trong ngày.

## 8.4. Budget Meal Planner – Lập bữa ăn theo ngân sách

Người dùng chọn ngân sách cho một bữa hoặc cả ngày, ví dụ 30.000đ, 40.000đ, 50.000đ hoặc 100.000đ/ngày.

Hệ thống đề xuất một bữa hoàn chỉnh, có thể bao gồm:

- Món chính.
- Cơm/bún/khoai hoặc nguồn tinh bột phù hợp.
- Rau hoặc món phụ.
- Nguồn protein.
- Nước uống.
- Khẩu phần dự kiến.
- Calo và macro ước tính.
- Chi phí từng thành phần và tổng chi phí.

Ví dụ minh họa:

| Thành phần | Chi phí giả định |
|---|---:|
| Cơm | 5.000đ |
| Ức gà | 20.000đ |
| Rau củ | 8.000đ |
| Nước lọc | 2.000đ |
| Tổng | 35.000đ |

Giá phải được xem là ước tính, không phải giá thị trường cố định. Cần xây dựng dữ liệu giá nguyên liệu/món ăn có nguồn và thời điểm cập nhật.

## 8.5. Daily / Weekly Meal Plan

- Tạo thực đơn một ngày.
- Tạo thực đơn 7 ngày.
- Có thể mở rộng 30 ngày.
- Chia sáng, trưa, tối và bữa phụ.
- Hiển thị tổng calo, protein, carb, fat và chi phí.
- Thay thế một món mà không phải tạo lại toàn bộ thực đơn.
- Tạo danh sách nguyên liệu cần mua.
- Tái sử dụng nguyên liệu để hạn chế lãng phí.

## 8.6. Smart Food Substitution

Cho phép thay thế món hoặc nguyên liệu theo:

- Nguồn protein tương đương phù hợp.
- Giá thấp hơn.
- Thời gian chuẩn bị ngắn hơn.
- Thiết bị nấu ăn có sẵn.
- Sở thích và thực phẩm cần tránh.

Sau khi thay thế, hệ thống tính lại dinh dưỡng và chi phí.

## 8.7. Food Diary – Nhật ký ăn uống

- Tìm kiếm món ăn trong cơ sở dữ liệu.
- Nhập món và khẩu phần thủ công.
- Chụp ảnh món ăn để AI hỗ trợ nhận diện.
- Ước lượng khẩu phần và dinh dưỡng.
- Người dùng xác nhận trước khi lưu.
- Xem tổng calo và macro đã tiêu thụ trong ngày.
- Xem lượng dinh dưỡng còn lại so với mục tiêu ước tính.

Ảnh món ăn không đủ để xác định chính xác trọng lượng, công thức chế biến, dầu, đường hoặc nguyên liệu ẩn. Cần cho phép người dùng chỉnh sửa khẩu phần và thành phần.

## 8.8. Food Budget Analytics

- Chi phí theo từng bữa.
- Tổng chi phí theo ngày/tuần/tháng.
- So sánh ngân sách dự kiến và thực tế.
- Món ăn thường dùng.
- Phát hiện bữa ăn vượt ngân sách.
- Gợi ý thay thế để giảm chi phí nhưng vẫn cân đối dinh dưỡng.

---

# 9. AI Personal Coach – Trợ lý AI cá nhân

AI Coach là giao diện hội thoại và điều phối các chức năng, không chỉ là chatbot hỏi đáp.

## 9.1. Chat với AI Coach

Người dùng có thể hỏi:

- Hôm nay tôi nên tập nhóm cơ nào?
- Tôi chỉ có 30 phút, hãy rút gọn buổi tập.
- Tôi có 40.000đ, gợi ý một bữa ăn nhanh có nước uống.
- Tôi muốn giữ vóc dáng, hãy đề xuất thực đơn phù hợp.
- Tôi đã giảm cân nhưng thành tích tập giảm, tôi nên kiểm tra điều gì?
- Hãy thay bài tập dùng máy bằng bài tập với dumbbell.

## 9.2. Các khả năng của AI Agent

- Đọc hồ sơ và mục tiêu người dùng.
- Đọc lịch sử tập luyện.
- Đọc lịch sử cân nặng.
- Đọc nhật ký ăn uống.
- Kiểm tra ngân sách và sở thích ăn uống.
- Truy xuất kiến thức từ Exercise Library và Nutrition Knowledge Base.
- Đề xuất lịch tập.
- Đề xuất bữa ăn/thực đơn.
- Đề xuất thay thế bài tập hoặc món ăn.
- Tổng hợp báo cáo tiến độ.
- Đề xuất cập nhật kế hoạch.

Các thay đổi quan trọng như sửa lịch tập hoặc lưu thực đơn cần có xác nhận của người dùng trước khi thực hiện.

## 9.3. Kiến trúc AI đề xuất

Có thể tổ chức một Agent điều phối cùng các workflow chuyên biệt:

| Thành phần | Nhiệm vụ |
|---|---|
| Workout Workflow | Lập và điều chỉnh lịch tập |
| Nutrition Workflow | Tính nhu cầu và tạo gợi ý món ăn |
| Budget Workflow | Tối ưu chi phí bữa ăn |
| Progress Workflow | Phân tích dữ liệu cân nặng và tập luyện |
| Coordinator Agent | Hiểu yêu cầu, gọi workflow phù hợp và tổng hợp kết quả |

## 9.4. RAG Knowledge Base

Nguồn kiến thức có thể bao gồm:

- Hướng dẫn thực hiện bài tập.
- Cơ chế và nhóm cơ tham gia.
- Lỗi thường gặp và lưu ý an toàn.
- Kiến thức dinh dưỡng cơ bản.
- Dữ liệu thực phẩm có nguồn.
- Hướng dẫn xây dựng thói quen tập luyện.

RAG dùng để truy xuất kiến thức có nguồn. Các phép tính calo, macro, volume và chi phí phải dùng công thức/dữ liệu có cấu trúc thay vì để LLM tự suy đoán.

---

# 10. Dashboard & Visualization – Trực quan hóa

## 10.1. Home Dashboard

Hiển thị tổng quan:

- Cân nặng hiện tại và xu hướng.
- Mục tiêu tập luyện.
- Lịch tập hôm nay.
- Tiến độ hoàn thành mục tiêu tuần.
- Lượng calo đã nạp so với mục tiêu ước tính.
- Protein/carb/fat đã tiêu thụ.
- Ngân sách ăn uống đã sử dụng.
- Gợi ý hành động tiếp theo.

## 10.2. Workout Dashboard

- Số buổi tập.
- Tổng thời gian tập.
- Sets/reps/volume.
- Tiến bộ mức tạ.
- Nhóm cơ được tập.
- Lịch sử buổi tập.
- Thành tích cá nhân.

## 10.3. Nutrition Dashboard

- Calo đã nạp.
- Protein, carbohydrate, fat.
- Phân bổ macro.
- Tiến độ từng bữa.
- Thực đơn trong ngày/tuần.
- Chi phí ăn uống.

## 10.4. Weight & Body Dashboard

- Biểu đồ cân nặng.
- Xu hướng cân nặng.
- Mốc ban đầu và hiện tại.
- Mục tiêu cân nặng.
- Số đo cơ thể.
- Ảnh tiến trình theo thời gian.

## 10.5. My Transformation

Trang tổng hợp hành trình:

- Số tuần duy trì.
- Số buổi tập.
- Các cột mốc thành tích.
- Thay đổi cân nặng và số đo.
- Ảnh tiến trình.
- Thẻ chia sẻ thành tích.

Gamification như streak, badge và thử thách có thể bổ sung để tạo động lực, nhưng không nên tạo áp lực hoặc khuyến khích giảm cân cực đoan.

---

# 11. Các tính năng nâng cao

Các tính năng sau nên triển khai sau MVP:

| Tính năng | Mô tả |
|---|---|
| Form Replay | Xem lại đoạn video có lỗi kỹ thuật được đánh dấu |
| Voice-only Coach | Điều khiển buổi tập bằng giọng nói |
| Smart Rest Timer | Hỗ trợ thời gian nghỉ giữa các set |
| Exercise Alternatives | Đổi bài theo thiết bị và nhóm cơ |
| Recovery & Habit Tracking | Theo dõi ngủ, nước uống, mức mệt do người dùng tự khai báo |
| Smart Notifications | Nhắc lịch tập, ghi cân và nhật ký ăn |
| Challenges & Streaks | Thử thách và duy trì thói quen |
| Coach Integration | Mở rộng kết nối huấn luyện viên thật |
| Gym / Trainer Dashboard | Mở rộng mô hình B2B cho phòng gym |

---

# 12. Phân chia Mobile App và Web App

Hai nền tảng sử dụng chung Backend và Database, nhưng tối ưu trải nghiệm theo ngữ cảnh.

## 12.1. Mobile App

Ưu tiên sử dụng khi người dùng đang tập hoặc cần ghi nhận dữ liệu nhanh:

- Đăng nhập và quản lý hồ sơ.
- Home Dashboard.
- Exercise Library.
- Workout Builder.
- Camera Coach bằng camera điện thoại.
- Hướng dẫn và phản hồi bằng giọng nói.
- Ghi cân nặng và chụp ảnh cân.
- Chụp ảnh bữa ăn và Food Diary.
- AI Coach.
- Thông báo và nhắc lịch.
- Xem tiến trình.

## 12.2. Web App

Ưu tiên quản lý, lập kế hoạch và phân tích:

- Dashboard tổng quan.
- Exercise Library.
- Workout Builder.
- Quản lý lịch tập.
- Camera Coach bằng webcam.
- Weight Analytics.
- Body Progress.
- Nutrition Profile.
- Meal Planner.
- Food Budget Analytics.
- Workout Analytics.
- AI Coach.
- Quản lý hồ sơ và Premium.

---

# 13. Kiến trúc công nghệ đề xuất

| Lớp | Công nghệ gợi ý | Vai trò |
|---|---|---|
| Mobile | React Native + Expo | Ứng dụng điện thoại cho ios và android |
| Web | Next.js / React | Ứng dụng web cho desktop và browser |
| Backend | Python + FastAPI | API và nghiệp vụ vì có AI Agent |
| Database | PostgreSQL | Hồ sơ, lịch tập, cân nặng, thực đơn |
| Vector DB | pg-vector | Lưu và truy xuất embedding cho RAG vì chi phí lưu trữ vector database|
| Cache / Queue | Redis | Cache, tác vụ nền |
| Computer Vision | MediaPipe Pose Landmarker | Pose estimation |
| OCR | ML Kit hoặc OCR phù hợp | Đọc số cân |
| Food Recognition | Vision model phù hợp | Hỗ trợ nhận diện món ăn |
| LLM | Model/API phù hợp (Geimini api key) | Hội thoại và lập kế hoạch |
| Agent | LangGraph | Điều phối workflow |
| RAG | LangChain hoặc LlamaIndex | Retrieval pipeline |
| Object Storage | S3-compatible storage (Supabase Storage) | Lưu ảnh/video có kiểm soát |
| Deployment | Docker | Đóng gói dịch vụ |
| CI/CD | GitHub Actions | Kiểm thử và triển khai |

### 13.1. Nguyên tắc kiến trúc quan trọng

- Dùng một Backend chung cho Mobile và Web.
- Ưu tiên chạy pose estimation trên thiết bị khi khả thi để giảm độ trễ và hạn chế gửi video lên server.
- Chỉ tải video/ảnh lên khi cần và có sự đồng ý của người dùng.
- Tách logic tính toán dinh dưỡng khỏi LLM.
- Lưu dữ liệu món ăn, thành phần, khẩu phần và giá dưới dạng có cấu trúc.
- RAG chỉ lưu kiến thức cần truy xuất; không đưa toàn bộ dữ liệu cá nhân vào Vector DB.
- Có phân quyền, mã hóa, chính sách lưu trữ và xóa dữ liệu.
- Có cơ chế người dùng xác nhận OCR và kết quả nhận diện món ăn.

---

# 14. Actors và Use Case tổng quan

## 14.1. Actors

| Actor | Vai trò |
|---|---|
| User | Người sử dụng Mobile/Web |
| Admin | Quản trị tài khoản, thư viện bài tập, dữ liệu thực phẩm và nội dung |
| AI Service | Dịch vụ nhận diện pose, OCR và ảnh món ăn |
| AI Agent | Trợ lý điều phối hội thoại, phân tích và đề xuất |
| Payment Gateway | Dịch vụ thanh toán Premium |

Mobile App và Web App là giao diện truy cập, không phải Actor nghiệp vụ độc lập.

## 14.2. Nhóm Use Case

### Account & Profile
- Register / Login.
- Manage Profile.
- Set Fitness Goals.
- Manage Nutrition Profile.
- Set Food Budget.

### Exercise Library & AI Workout
- Browse Exercises.
- Search Exercises.
- Filter Exercises.
- View Exercise Details.
- View Tutorial Video.
- Favorite Exercises.
- Add to Workout.
- Build Workout Plan.
- Configure Sets/Reps/Weight.
- Start Camera Coach.
- Track Reps & Sets.
- Detect Exercise Errors.
- Receive Voice Feedback.
- View Workout History.
- View Workout Analytics.

### Weight & Body Tracking
- Record Weight.
- Capture Scale Photo.
- Recognize Weight (OCR).
- Confirm OCR Result.
- View Weight History.
- View Weight Analytics.
- Track Body Measurements.
- Upload Progress Photo.
- Compare Body Progress.

### AI Nutrition & Budget
- Calculate Nutrition Needs.
- Get Meal Suggestions.
- Plan Meals by Budget.
- Suggest Quick Meals.
- Suggest Drinks.
- Create Daily/Weekly Meal Plan.
- Substitute Food/Ingredients.
- Track Food Diary.
- Analyze Food Photo.
- View Nutrition Analytics.
- View Food Budget Analytics.

### AI Personal Coach
- Chat with AI Coach.
- Ask Workout Questions.
- Ask Nutrition Questions.
- Analyze Fitness Progress.
- Get Personalized Recommendations.
- Adjust Workout Plan.
- Adjust Meal Plan.

### Premium & Admin
- Subscribe Premium.
- Manage Exercise Database.
- Manage Food Database.
- Manage Users.
- Manage System Content.

---

# 15. Phạm vi MVP – Phiên bản đầu tiên

Không nên triển khai toàn bộ tính năng cùng lúc. Phạm vi MVP đề xuất:

| Ưu tiên | Chức năng | Phạm vi |
|---|---|---|
| P0 | Account & Profile | Đăng ký, đăng nhập, hồ sơ và mục tiêu |
| P0 | Exercise Library | Tìm kiếm, lọc và xem chi tiết bài |
| P0 | Workout Builder | Ghép bài, set, rep, mức tạ và nghỉ |
| P0 | Camera Coach | Thử nghiệm một số bài tập phổ biến, đếm rep và lỗi cơ bản |
| P0 | Weight Tracking | Nhập cân, chụp ảnh, OCR có xác nhận |
| P0 | Weight Dashboard | Biểu đồ và xu hướng cân nặng |
| P0 | Nutrition Calculator | Ước lượng calo và macro |
| P0 | Budget Meal Planner | Gợi ý bữa ăn theo ngân sách, có món chính và nước uống |
| P1 | Food Diary | Ghi món và khẩu phần |
| P1 | Workout Analytics | Báo cáo lịch sử tập |
| P1 | RAG + AI Coach | Hỏi đáp kiến thức và đề xuất có căn cứ |
| P2 | Food Image Recognition | Nhận diện món ăn từ ảnh |
| P2 | Advanced Agent | Điều phối kế hoạch tập và ăn |
| P2 | Premium | Thanh toán và giới hạn quyền lợi |
| P3 | Community / B2B | Cộng đồng, phòng gym, huấn luyện viên |

**Khuyến nghị:** Chỉ hỗ trợ Camera Coach cho một số bài tập có dữ liệu và quy tắc nhận diện được kiểm thử tốt trong MVP; mở rộng dần thay vì tuyên bố hỗ trợ mọi bài tập ngay từ đầu.

---

# 16. Lộ trình phát triển tham khảo

| Giai đoạn | Công việc |
|---|---|
| 1. Phân tích & thiết kế | SRS, Use Case, UI/UX, Database Schema |
| 2. Core Backend | Auth, Profile, Exercise, Workout, Weight |
| 3. Mobile & Web | Các màn hình chính và đồng bộ API |
| 4. Computer Vision | Pose estimation, rep counting, form feedback |
| 5. Nutrition | Calculator, food database, meal suggestions, budget planner |
| 6. AI | RAG, AI Coach, Agent workflows |
| 7. Analytics | Dashboard, biểu đồ và báo cáo |
| 8. Hoàn thiện | Kiểm thử, bảo mật, Docker, CI/CD và triển khai |

Thời gian tham khảo cho một người phát triển MVP có thể khoảng 3–4 tháng hoặc lâu hơn tùy chất lượng Camera Coach, dữ liệu dinh dưỡng và mức độ hoàn thiện Mobile/Web.

---

# 17. Các nguyên tắc sản phẩm và giới hạn cần lưu ý

1. **Không chẩn đoán y tế:** ứng dụng hỗ trợ tập luyện và lối sống, không chẩn đoán bệnh hoặc chấn thương.
2. **Không khẳng định AI luôn đúng:** OCR, nhận diện món ăn và đánh giá tư thế đều có thể sai.
3. **Có bước xác nhận:** người dùng xác nhận cân nặng OCR, khẩu phần món ăn và các thay đổi kế hoạch.
4. **Giải thích ước lượng:** calo, macro, giá và chỉ số thể chất cần ghi rõ nguồn/giả định.
5. **Bảo vệ dữ liệu:** ảnh cơ thể, cân nặng và nhật ký ăn uống là dữ liệu riêng tư; cần kiểm soát truy cập, đồng ý sử dụng và xóa dữ liệu.
6. **Tối ưu cho Việt Nam:** ưu tiên món ăn phổ biến, nguyên liệu dễ mua, ngân sách thực tế và đơn vị tiền VND.
7. **Ưu tiên trải nghiệm:** người dùng phải dễ chọn bài, bắt đầu tập, ghi cân và tìm bữa ăn mà không cần thao tác phức tạp.

---

# 18. Định vị sản phẩm

**AI Fitness Companion – Your Personal Fitness & Nutrition Coach**

Một nền tảng giúp người dùng:

- Biết hôm nay nên tập gì.
- Được hướng dẫn và hỗ trợ kiểm tra động tác qua camera.
- Biết nên ăn gì theo mục tiêu thể chất.
- Tìm bữa ăn nhanh gọn, có nước uống và phù hợp ngân sách.
- Theo dõi cân nặng và tiến độ thay đổi vóc dáng.
- Hiểu quá trình tiến bộ qua dashboard trực quan.
- Có một AI Coach kết nối thông tin tập luyện, dinh dưỡng và ngân sách.

**Ba trụ cột cốt lõi của sản phẩm:**

1. **AI Workout Coach** – Hướng dẫn và theo dõi tập luyện.
2. **AI Nutrition & Budget Planner** – Gợi ý dinh dưỡng và bữa ăn phù hợp chi phí.
3. **Weight & Progress Tracking** – Theo dõi cân nặng và hành trình vóc dáng.

RAG và AI Agent là lớp trí tuệ kết nối ba trụ cột này thành trải nghiệm cá nhân hóa thống nhất.
