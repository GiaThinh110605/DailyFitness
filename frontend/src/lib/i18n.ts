export type Lang = "vi" | "en";

const DICT = {
  vi: {
    nav_home: "Trang chủ",
    nav_workouts: "Tập luyện",
    nav_nutrition: "Dinh dưỡng",
    nav_progress: "Tiến trình",
    nav_ai: "HLV AI",
    ex_library: "Thư viện bài tập",
    ex_detail: "Chi tiết bài tập",
    ex_search: "Tìm kiếm bài tập...",
    ex_all: "Tất cả",
    ex_beginner: "Cơ bản",
    ex_intermediate: "Trung bình",
    ex_advanced: "Nâng cao",
    ex_empty_title: "Chưa có bài tập nào",
    ex_empty_desc: "Thư viện bài tập hiện đang trống hoặc không khớp bộ lọc.",
    ex_instructions: "Hướng dẫn thực hiện",
    ex_common_errors: "Lỗi thường gặp",
    ex_camera_coach: "Camera Coach",
    ex_supported: "Hỗ trợ",
    ex_unsupported: "Chưa hỗ trợ",
    ex_correction: "Cách sửa",
    ex_source_note: "Nội dung hướng dẫn gốc từ free-exercise-db (tiếng Anh).",
  },
  en: {
    nav_home: "Home",
    nav_workouts: "Workouts",
    nav_nutrition: "Nutrition",
    nav_progress: "Progress",
    nav_ai: "AI Coach",
    ex_library: "Exercise Library",
    ex_detail: "Exercise Detail",
    ex_search: "Search exercises...",
    ex_all: "All",
    ex_beginner: "Beginner",
    ex_intermediate: "Intermediate",
    ex_advanced: "Advanced",
    ex_empty_title: "No exercises found",
    ex_empty_desc: "The exercise library is empty or no items match your filter.",
    ex_instructions: "Instructions",
    ex_common_errors: "Common Errors",
    ex_camera_coach: "Camera Coach",
    ex_supported: "Supported",
    ex_unsupported: "Not supported",
    ex_correction: "Correction",
    ex_source_note: "Original instructions sourced from free-exercise-db.",
  },
} as const;

export type DictKey = keyof (typeof DICT)["vi"];

export function t(lang: Lang, key: DictKey): string {
  return DICT[lang][key];
}

const TERM_VI: Record<string, string> = {
  BEGINNER: "Cơ bản",
  INTERMEDIATE: "Trung bình",
  ADVANCED: "Nâng cao",
  STRENGTH: "Sức mạnh",
  STRETCHING: "Giãn cơ",
  CARDIO: "Tim mạch",
  PLYOMETRICS: "Bật nhảy",
  POWERLIFTING: "Cử tạ",
  "OLYMPIC WEIGHTLIFTING": "Cử tạ Olympic",
  STRONGMAN: "Thể lực nặng",
  COMPOUND: "Đa khớp",
  ISOLATION: "Cô lập",
  // Muscle groups
  ABDOMINALS: "Cơ bụng",
  ABDUCTORS: "Đùi ngoài",
  ADDUCTORS: "Đùi trong",
  BICEPS: "Tay trước",
  CALVES: "Bắp chân",
  CHEST: "Ngực",
  CORE: "Cơ lõi",
  FOREARMS: "Cẳng tay",
  GLUTES: "Cơ mông",
  HAMSTRINGS: "Gân kheo",
  LATS: "Lưng xô",
  "LOWER BACK": "Lưng dưới",
  "MIDDLE BACK": "Lưng giữa",
  NECK: "Cổ",
  QUADRICEPS: "Đùi trước",
  SHOULDERS: "Vai",
  TRAPS: "Cầu vai",
  TRICEPS: "Tay sau",
  BACK: "Lưng",
  // Equipment
  "BODY ONLY": "Không dụng cụ",
  "PULL-UP BAR": "Xà đơn",
  DUMBBELL: "Tạ đơn",
  BARBELL: "Tạ đòn",
  KETTLEBELLS: "Tạ ấm",
  BANDS: "Dây kháng lực",
  CABLE: "Máy cáp",
  BENCH: "Ghế tập",
  MACHINE: "Máy tập",
  "EXERCISE BALL": "Bóng tập",
  "FOAM ROLL": "Con lăn giãn cơ",
  "MEDICINE BALL": "Bóng tạ",
  OTHER: "Khác",
};

export function translateTerm(lang: Lang, term: string): string {
  if (lang === "en") return term;
  return TERM_VI[term.toUpperCase()] || term;
}
