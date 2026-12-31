"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Dumbbell,
  Edit3,
  Eye,
  LayoutDashboard,
  MoreVertical,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  Utensils,
  X,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";

type AdminTab = "overview" | "users" | "exercises" | "foods" | "rag";

interface AdminOverview {
  total_users: number;
  premium_users: number;
  today_workouts: number;
  estimated_revenue_vnd: number;
  total_exercises: number;
  total_foods: number;
  total_rag_chunks: number;
}

interface AdminUser {
  id: string;
  full_name: string | null;
  gender: string | null;
  height_cm: number | null;
  activity_level: string | null;
  role: string;
  plan_tier: "FREE" | "PREMIUM";
  is_locked: boolean;
  created_at: string;
}

interface AdminExercise {
  id: string;
  name: string;
  description: string | null;
  difficulty: string;
  exercise_type: string;
  instructions_vi: string | null;
  is_active: boolean;
}

interface AdminFood {
  id: string;
  name: string;
  food_type: string;
  serving_grams: number;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  estimated_price_vnd_per_serving: number;
  price_source: string | null;
  image_url: string | null;
}

interface AdminRagSource {
  source: string;
  category: string;
  chunk_count: number;
}

const NAV_ITEMS: { key: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "overview", label: "Tổng quan", icon: LayoutDashboard },
  { key: "users", label: "Người dùng", icon: Users },
  { key: "exercises", label: "Kho bài tập", icon: Dumbbell },
  { key: "foods", label: "Kho thực phẩm", icon: Utensils },
  { key: "rag", label: "Nội dung & RAG", icon: BookOpen },
];

export default function AdminPortalPage() {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [exercises, setExercises] = useState<AdminExercise[]>([]);
  const [foods, setFoods] = useState<AdminFood[]>([]);
  const [ragSources, setRagSources] = useState<AdminRagSource[]>([]);

  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState<"ALL" | "PREMIUM" | "FREE" | "LOCKED">("ALL");
  const [exSearch, setExSearch] = useState("");
  const [foodSearch, setFoodSearch] = useState("");
  const [foodTypeFilter, setFoodTypeFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openMenuUserId, setOpenMenuUserId] = useState<string | null>(null);
  const [viewingUser, setViewingUser] = useState<AdminUser | null>(null);

  // Exercise modal state
  const [exModal, setExModal] = useState<{ open: boolean; editing: AdminExercise | null }>({
    open: false,
    editing: null,
  });
  const [exName, setExName] = useState("");
  const [exType, setExType] = useState("STRENGTH");
  const [exDiff, setExDiff] = useState("BEGINNER");
  const [exDesc, setExDesc] = useState("");

  // Food modal state
  const [foodModal, setFoodModal] = useState<{ open: boolean; editing: AdminFood | null }>({
    open: false,
    editing: null,
  });
  const [foodName, setFoodName] = useState("");
  const [foodType, setFoodType] = useState("LUNCH");
  const [foodGrams, setFoodGrams] = useState("300");
  const [foodCal, setFoodCal] = useState("150");
  const [foodPro, setFoodPro] = useState("15");
  const [foodCarbs, setFoodCarbs] = useState("20");
  const [foodFat, setFoodFat] = useState("5");
  const [foodPrice, setFoodPrice] = useState("35000");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, us, ex, fd, rg] = await Promise.all([
        apiFetch<AdminOverview>("/admin/overview"),
        apiFetch<AdminUser[]>("/admin/users"),
        apiFetch<AdminExercise[]>("/admin/exercises"),
        apiFetch<AdminFood[]>("/admin/foods"),
        apiFetch<AdminRagSource[]>("/admin/rag-sources"),
      ]);
      setOverview(ov);
      setUsers(us);
      setExercises(ex);
      setFoods(fd);
      setRagSources(rg);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không thể tải dữ liệu Quản trị viên."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleUpdateUser(
    userId: string,
    patch: { plan_tier?: "FREE" | "PREMIUM"; is_locked?: boolean }
  ) {
    if (patch.is_locked === true && !window.confirm("Bạn có chắc muốn khóa tài khoản này?")) {
      return;
    }
    try {
      const updated = await apiFetch<AdminUser>(`/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      setOpenMenuUserId(null);
      apiFetch<AdminOverview>("/admin/overview").then(setOverview).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật người dùng");
    }
  }

  function openExerciseModal(ex: AdminExercise | null) {
    setExModal({ open: true, editing: ex });
    setExName(ex?.name || "");
    setExType(ex?.exercise_type || "STRENGTH");
    setExDiff(ex?.difficulty || "BEGINNER");
    setExDesc(ex?.description || "");
  }

  async function handleSaveExercise(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (exModal.editing) {
        const updated = await apiFetch<AdminExercise>(`/admin/exercises/${exModal.editing.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: exName,
            exercise_type: exType,
            difficulty: exDiff,
            description: exDesc || null,
          }),
        });
        setExercises((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      } else {
        const created = await apiFetch<AdminExercise>("/admin/exercises", {
          method: "POST",
          body: JSON.stringify({
            name: exName,
            exercise_type: exType,
            difficulty: exDiff,
            description: exDesc || null,
          }),
        });
        setExercises((prev) => [created, ...prev]);
      }
      setExModal({ open: false, editing: null });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu bài tập");
    }
  }

  async function handleDeleteExercise(ex: AdminExercise) {
    if (!window.confirm(`Bạn có chắc muốn xóa bài tập "${ex.name}"?`)) return;
    try {
      await apiFetch(`/admin/exercises/${ex.id}`, { method: "DELETE" });
      setExercises((prev) => prev.filter((x) => x.id !== ex.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa bài tập");
    }
  }

  function openFoodModal(f: AdminFood | null) {
    setFoodModal({ open: true, editing: f });
    setFoodName(f?.name || "");
    setFoodType(f?.food_type || "LUNCH");
    setFoodGrams(String(f?.serving_grams ?? 300));
    setFoodCal(String(f?.calories_per_100g ?? 150));
    setFoodPro(String(f?.protein_per_100g ?? 15));
    setFoodCarbs(String(f?.carbs_per_100g ?? 20));
    setFoodFat(String(f?.fat_per_100g ?? 5));
    setFoodPrice(String(f?.estimated_price_vnd_per_serving ?? 35000));
  }

  async function handleSaveFood(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name: foodName,
      food_type: foodType,
      serving_grams: Number(foodGrams) || 300,
      calories_per_100g: Number(foodCal) || 0,
      protein_per_100g: Number(foodPro) || 0,
      carbs_per_100g: Number(foodCarbs) || 0,
      fat_per_100g: Number(foodFat) || 0,
      estimated_price_vnd_per_serving: Number(foodPrice) || 0,
    };
    try {
      if (foodModal.editing) {
        const updated = await apiFetch<AdminFood>(`/admin/foods/${foodModal.editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setFoods((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      } else {
        const created = await apiFetch<AdminFood>("/admin/foods", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFoods((prev) => [created, ...prev]);
      }
      setFoodModal({ open: false, editing: null });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu món ăn");
    }
  }

  async function handleDeleteFood(f: AdminFood) {
    if (!window.confirm(`Bạn có chắc muốn xóa món "${f.name}"?`)) return;
    try {
      await apiFetch(`/admin/foods/${f.id}`, { method: "DELETE" });
      setFoods((prev) => prev.filter((x) => x.id !== f.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa món ăn");
    }
  }

  async function handleDeleteRagSource(source: string) {
    if (!window.confirm(`Xóa toàn bộ vector chunks của "${source}"?`)) return;
    try {
      await apiFetch(`/admin/rag-sources?source=${encodeURIComponent(source)}`, {
        method: "DELETE",
      });
      setRagSources((prev) => prev.filter((r) => r.source !== source));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa tài liệu RAG");
    }
  }

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      !userSearch.trim() ||
      (u.full_name || "").toLowerCase().includes(userSearch.trim().toLowerCase()) ||
      u.id.toLowerCase().includes(userSearch.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (userFilter === "PREMIUM") return u.plan_tier === "PREMIUM" && !u.is_locked;
    if (userFilter === "FREE") return u.plan_tier === "FREE" && !u.is_locked;
    if (userFilter === "LOCKED") return u.is_locked;
    return true;
  });

  const filteredExercises = exercises.filter(
    (ex) => !exSearch.trim() || ex.name.toLowerCase().includes(exSearch.trim().toLowerCase())
  );

  const filteredFoods = foods.filter((f) => {
    const matchesQ = !foodSearch.trim() || f.name.toLowerCase().includes(foodSearch.trim().toLowerCase());
    const matchesType = foodTypeFilter === "ALL" || f.food_type === foodTypeFilter;
    return matchesQ && matchesType;
  });

  function renderUserTable(rows: AdminUser[]) {
    return (
      <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--outline-variant)] text-xs text-[var(--on-surface-variant)]">
              <th className="py-3 px-4 font-semibold">Người dùng</th>
              <th className="py-3 px-4 font-semibold">Gói</th>
              <th className="py-3 px-4 font-semibold">Trạng thái</th>
              <th className="py-3 px-4 font-semibold text-right">Thao tác nhanh</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--outline-variant)] text-sm">
            {rows.map((u) => (
              <tr key={u.id} className="hover:bg-[var(--surface-low)]/60">
                <td className="py-3.5 px-4">
                  <p className="font-semibold">{u.full_name || "Người dùng"}</p>
                  <p className="text-xs text-[var(--on-surface-variant)] font-mono-num">
                    {u.id.slice(0, 8)}...
                  </p>
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                      u.plan_tier === "PREMIUM"
                        ? "bg-[var(--fresh-lime)] text-[var(--on-lime-container)]"
                        : "bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
                    }`}
                  >
                    {u.plan_tier}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                      u.is_locked
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {u.is_locked ? "Đã khóa" : "Hoạt động"}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  {/* Desktop: 3 aligned buttons with standardized 36px height, 12px padding, 8px gap */}
                  <div className="hidden sm:flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingUser(u)}
                      className="h-9 px-3 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium inline-flex items-center justify-center gap-1 hover:bg-slate-200"
                    >
                      <Eye className="w-3.5 h-3.5" /> Xem
                    </button>
                    {u.plan_tier === "PREMIUM" ? (
                      <button
                        type="button"
                        onClick={() => handleUpdateUser(u.id, { plan_tier: "FREE" })}
                        className="h-9 min-w-[92px] px-3 rounded-xl bg-sky-100 text-sky-700 text-sm font-medium hover:bg-sky-200"
                      >
                        Hạ gói
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUpdateUser(u.id, { plan_tier: "PREMIUM" })}
                        className="h-9 min-w-[92px] px-3 rounded-xl bg-green-100 text-green-700 text-sm font-medium hover:bg-green-200"
                      >
                        Nâng cấp
                      </button>
                    )}
                    {u.is_locked ? (
                      <button
                        type="button"
                        onClick={() => handleUpdateUser(u.id, { is_locked: false })}
                        className="h-9 min-w-[88px] px-3 rounded-xl bg-emerald-100 text-emerald-700 text-sm font-medium hover:bg-emerald-200"
                      >
                        Mở khóa
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUpdateUser(u.id, { is_locked: true })}
                        className="h-9 min-w-[88px] px-3 rounded-xl bg-red-100 text-red-700 text-sm font-medium hover:bg-red-200"
                      >
                        Khóa
                      </button>
                    )}
                  </div>

                  {/* Mobile: Xem + ⋮ menu */}
                  <div className="flex sm:hidden items-center justify-end gap-2 relative">
                    <button
                      type="button"
                      onClick={() => setViewingUser(u)}
                      className="h-9 px-3 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium"
                    >
                      Xem
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuUserId(openMenuUserId === u.id ? null : u.id)
                      }
                      aria-label="Menu thao tác"
                      className="h-9 w-9 rounded-xl bg-[var(--surface-low)] flex items-center justify-center"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {openMenuUserId === u.id && (
                      <div className="absolute right-0 top-10 z-20 w-40 rounded-xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] shadow-lg p-1.5 space-y-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateUser(u.id, {
                              plan_tier: u.plan_tier === "PREMIUM" ? "FREE" : "PREMIUM",
                            })
                          }
                          className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium hover:bg-[var(--surface-low)]"
                        >
                          {u.plan_tier === "PREMIUM" ? "Hạ gói Free" : "Nâng cấp Premium"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateUser(u.id, { is_locked: !u.is_locked })
                          }
                          className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          {u.is_locked ? "Mở khóa tài khoản" : "Khóa tài khoản"}
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[var(--surface)]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 md:sticky md:top-0 md:h-screen bg-[var(--surface-lowest)] border-r border-[var(--outline-variant)] p-4 justify-between">
        <div className="space-y-4">
          <div className="px-3 py-2">
            <div className="flex items-center gap-2 font-bold text-base text-[var(--primary)]">
              <ShieldCheck className="w-5 h-5" /> AI Fitness
            </div>
            <p className="text-xs text-[var(--forest-green)] font-semibold mt-0.5">
              Cổng Quản trị
            </p>
          </div>
          <nav className="space-y-1.5">
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  tab === key
                    ? "bg-[var(--primary)] text-white"
                    : "text-[var(--on-surface-variant)] hover:bg-[var(--surface-low)]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[var(--on-surface-variant)] hover:bg-[var(--surface-low)]"
        >
          <ArrowLeft className="w-4 h-4" /> Về ứng dụng chính
        </Link>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-10 bg-[var(--surface)]/95 backdrop-blur border-b border-[var(--outline-variant)] px-4 md:px-8 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="md:hidden p-1.5 rounded-full hover:bg-[var(--surface-low)]"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-lg font-bold">
              {NAV_ITEMS.find((i) => i.key === tab)?.label}
            </h1>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="px-3 py-1.5 rounded-xl bg-[var(--surface-low)] text-xs font-semibold hover:bg-[var(--surface-high)]"
          >
            Làm mới
          </button>
        </header>

        {/* Mobile Tab Strip */}
        <div className="md:hidden flex gap-1.5 overflow-x-auto px-4 py-2.5 border-b border-[var(--outline-variant)] bg-[var(--surface-lowest)]">
          {NAV_ITEMS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 ${
                tab === key
                  ? "bg-[var(--primary)] text-white"
                  : "bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <main className="flex-1 w-full max-w-6xl mx-auto p-4 md:p-8 space-y-6">
          {error && (
            <div className="rounded-xl p-4 bg-red-500/10 border border-red-500/30 text-sm text-red-500">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-24 rounded-2xl bg-[var(--surface-low)] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {(tab === "overview" || tab === "users") && overview && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4">
                    <p className="text-xs text-[var(--on-surface-variant)]">Tổng người dùng</p>
                    <p className="text-2xl font-bold font-mono-num mt-1">{overview.total_users}</p>
                  </div>
                  <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4">
                    <p className="text-xs text-[var(--on-surface-variant)]">Thành viên Premium</p>
                    <p className="text-2xl font-bold font-mono-num text-[var(--forest-green)] mt-1">
                      {overview.premium_users}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4">
                    <p className="text-xs text-[var(--on-surface-variant)]">Buổi tập hôm nay</p>
                    <p className="text-2xl font-bold font-mono-num mt-1">{overview.today_workouts}</p>
                  </div>
                  <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4">
                    <p className="text-xs text-[var(--on-surface-variant)]">Doanh thu ước tính</p>
                    <p className="text-2xl font-bold font-mono-num text-[var(--primary)] mt-1">
                      {overview.estimated_revenue_vnd.toLocaleString("vi-VN")}đ
                    </p>
                  </div>
                </div>
              )}

              {(tab === "overview" || tab === "users") && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2 justify-between">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--on-surface-variant)]" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Tìm theo tên hoặc ID..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { k: "ALL", label: "Tất cả" },
                          { k: "PREMIUM", label: "Premium" },
                          { k: "FREE", label: "Free" },
                          { k: "LOCKED", label: "Bị khóa" },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.k}
                          type="button"
                          onClick={() => setUserFilter(f.k)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                            userFilter === f.k
                              ? "bg-[var(--primary)] text-white"
                              : "bg-[var(--surface-lowest)] border border-[var(--outline-variant)]"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {renderUserTable(filteredUsers)}
                </div>
              )}

              {tab === "exercises" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 justify-between items-center">
                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--on-surface-variant)]" />
                      <input
                        type="text"
                        value={exSearch}
                        onChange={(e) => setExSearch(e.target.value)}
                        placeholder="Tìm bài tập..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => openExerciseModal(null)}
                      className="h-9 px-3.5 rounded-xl bg-[var(--primary)] text-white text-sm font-medium inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" /> Thêm bài tập
                    </button>
                  </div>
                  <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--outline-variant)] text-xs text-[var(--on-surface-variant)]">
                          <th className="py-3 px-4 font-semibold">Tên bài tập</th>
                          <th className="py-3 px-4 font-semibold">Loại</th>
                          <th className="py-3 px-4 font-semibold">Độ khó</th>
                          <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--outline-variant)] text-sm">
                        {filteredExercises.map((ex) => (
                          <tr key={ex.id}>
                            <td className="py-3 px-4 font-semibold">{ex.name}</td>
                            <td className="py-3 px-4 text-xs">{ex.exercise_type}</td>
                            <td className="py-3 px-4 text-xs">{ex.difficulty}</td>
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => openExerciseModal(ex)}
                                  className="h-9 px-3 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5" /> Sửa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExercise(ex)}
                                  className="h-9 px-3 rounded-xl bg-red-100 text-red-700 text-sm font-medium inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Xóa
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === "foods" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 justify-between items-center">
                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--on-surface-variant)]" />
                      <input
                        type="text"
                        value={foodSearch}
                        onChange={(e) => setFoodSearch(e.target.value)}
                        placeholder="Tìm món ăn..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {["ALL", "BREAKFAST", "LUNCH", "DINNER", "DRINK"].map((ft) => (
                        <button
                          key={ft}
                          type="button"
                          onClick={() => setFoodTypeFilter(ft)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                            foodTypeFilter === ft
                              ? "bg-[var(--primary)] text-white"
                              : "bg-[var(--surface-lowest)] border border-[var(--outline-variant)]"
                          }`}
                        >
                          {ft === "ALL" ? "Tất cả" : ft}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => openFoodModal(null)}
                        className="h-9 px-3.5 rounded-xl bg-[var(--primary)] text-white text-sm font-medium inline-flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" /> Thêm món ăn
                      </button>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--outline-variant)] text-xs text-[var(--on-surface-variant)]">
                          <th className="py-3 px-4 font-semibold">Món ăn</th>
                          <th className="py-3 px-4 font-semibold">Kcal / 100g</th>
                          <th className="py-3 px-4 font-semibold">Giá ước tính</th>
                          <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--outline-variant)] text-sm">
                        {filteredFoods.map((f) => (
                          <tr key={f.id}>
                            <td className="py-3 px-4">
                              <p className="font-semibold">{f.name}</p>
                              <p className="text-xs text-[var(--on-surface-variant)]">
                                {f.food_type} • {f.serving_grams}g
                              </p>
                            </td>
                            <td className="py-3 px-4 font-mono-num text-xs">
                              {Math.round(f.calories_per_100g)} kcal
                            </td>
                            <td className="py-3 px-4 font-mono-num text-xs">
                              {f.estimated_price_vnd_per_serving.toLocaleString("vi-VN")}đ
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => openFoodModal(f)}
                                  className="h-9 px-3 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5" /> Sửa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFood(f)}
                                  className="h-9 px-3 rounded-xl bg-red-100 text-red-700 text-sm font-medium inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Xóa
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === "rag" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4">
                      <p className="text-xs text-[var(--on-surface-variant)]">Tài liệu khoa học</p>
                      <p className="text-2xl font-bold font-mono-num mt-1">
                        {ragSources.length} nguồn
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4">
                      <p className="text-xs text-[var(--on-surface-variant)]">Tổng số Chunks</p>
                      <p className="text-2xl font-bold font-mono-num text-[var(--forest-green)] mt-1">
                        {overview?.total_rag_chunks ?? 0} chunks
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4">
                      <p className="text-xs text-[var(--on-surface-variant)]">Embedding &amp; Index</p>
                      <p className="text-sm font-bold font-mono-num mt-2">
                        gemini-embedding-001 (768d) • HNSW
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--outline-variant)] text-xs text-[var(--on-surface-variant)]">
                          <th className="py-3 px-4 font-semibold">Nguồn tài liệu</th>
                          <th className="py-3 px-4 font-semibold">Danh mục</th>
                          <th className="py-3 px-4 font-semibold">Số Chunks</th>
                          <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--outline-variant)] text-sm">
                        {ragSources.map((r) => (
                          <tr key={r.source}>
                            <td className="py-3 px-4 font-semibold">{r.source}</td>
                            <td className="py-3 px-4 text-xs">{r.category}</td>
                            <td className="py-3 px-4 font-mono-num text-xs">{r.chunk_count}</td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteRagSource(r.source)}
                                className="h-9 px-3 rounded-xl bg-red-100 text-red-700 text-sm font-medium inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* User Detail Modal */}
      {viewingUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Chi tiết người dùng</h3>
              <button
                type="button"
                onClick={() => setViewingUser(null)}
                className="p-1 rounded-lg hover:bg-[var(--surface-low)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 text-sm">
              <p><strong>Tên:</strong> {viewingUser.full_name || "Chưa cập nhật"}</p>
              <p className="font-mono-num text-xs"><strong>ID:</strong> {viewingUser.id}</p>
              <p><strong>Gói:</strong> {viewingUser.plan_tier}</p>
              <p><strong>Vai trò:</strong> {viewingUser.role}</p>
              <p><strong>Chiều cao:</strong> {viewingUser.height_cm ? `${viewingUser.height_cm} cm` : "—"}</p>
              <p><strong>Trạng thái:</strong> {viewingUser.is_locked ? "Đã khóa" : "Hoạt động"}</p>
            </div>
          </div>
        </div>
      )}

      {/* Exercise Modal */}
      {exModal.open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveExercise}
            className="w-full max-w-md rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">
                {exModal.editing ? "Sửa bài tập" : "Thêm bài tập mới"}
              </h3>
              <button
                type="button"
                onClick={() => setExModal({ open: false, editing: null })}
                className="p-1 rounded-lg hover:bg-[var(--surface-low)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={exName}
              onChange={(e) => setExName(e.target.value)}
              placeholder="Tên bài tập"
              className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={exType}
                onChange={(e) => setExType(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm"
              >
                <option value="STRENGTH">STRENGTH</option>
                <option value="CARDIO">CARDIO</option>
                <option value="PLYOMETRICS">PLYOMETRICS</option>
                <option value="STRETCHING">STRETCHING</option>
              </select>
              <select
                value={exDiff}
                onChange={(e) => setExDiff(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm"
              >
                <option value="BEGINNER">BEGINNER</option>
                <option value="INTERMEDIATE">INTERMEDIATE</option>
                <option value="ADVANCED">ADVANCED</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={exDesc}
              onChange={(e) => setExDesc(e.target.value)}
              placeholder="Mô tả bài tập..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold"
            >
              Lưu bài tập
            </button>
          </form>
        </div>
      )}

      {/* Food Modal */}
      {foodModal.open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveFood}
            className="w-full max-w-md rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">
                {foodModal.editing ? "Sửa món ăn" : "Thêm món ăn mới"}
              </h3>
              <button
                type="button"
                onClick={() => setFoodModal({ open: false, editing: null })}
                className="p-1 rounded-lg hover:bg-[var(--surface-low)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="Tên món ăn"
              className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm"
            />
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span>Loại bữa</span>
                <select
                  value={foodType}
                  onChange={(e) => setFoodType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm"
                >
                  <option value="BREAKFAST">BREAKFAST</option>
                  <option value="LUNCH">LUNCH</option>
                  <option value="DINNER">DINNER</option>
                  <option value="SNACK">SNACK</option>
                  <option value="DRINK">DRINK</option>
                </select>
              </label>
              <label className="space-y-1">
                <span>Khẩu phần (g)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={foodGrams}
                  onChange={(e) => setFoodGrams(e.target.value.replace(/[^\d]/g, ""))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span>Kcal / 100g</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={foodCal}
                  onChange={(e) => setFoodCal(e.target.value.replace(/[^\d]/g, ""))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span>Giá (VNĐ)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={foodPrice}
                  onChange={(e) => setFoodPrice(e.target.value.replace(/[^\d]/g, ""))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm font-mono-num"
                />
              </label>
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold"
            >
              Lưu món ăn
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
