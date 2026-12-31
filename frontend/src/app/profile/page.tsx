"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Check, Crown, LogOut, Save, ShieldCheck, Trash2, UserCircle2 } from "lucide-react";
import { mutate } from "swr";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { apiFetch, clearToken } from "@/lib/api";
import type { Equipment, FitnessGoal, Profile } from "@/lib/types";

async function compressAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Không thể đọc file ảnh"));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("File ảnh không hợp lệ"));
    el.src = dataUrl;
  });
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Trình duyệt không hỗ trợ xử lý ảnh");
  const minSide = Math.min(img.width, img.height);
  const sx = (img.width - minSide) / 2;
  const sy = (img.height - minSide) / 2;
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
  return canvas.toDataURL("image/jpeg", 0.8);
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [allEquipment, setAllEquipment] = useState<Equipment[]>([]);
  const [selectedEqIds, setSelectedEqIds] = useState<string[]>([]);
  const [fullName, setFullName] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [savingGoal, setSavingGoal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, g, eqAll, eqMine] = await Promise.all([
        apiFetch<Profile>("/me"),
        apiFetch<FitnessGoal[]>("/fitness-goals"),
        apiFetch<Equipment[]>("/equipment"),
        apiFetch<Equipment[]>("/me/equipment"),
      ]);
      setProfile(p);
      setFullName(p.full_name || "");
      setHeightCm(p.height_cm ? String(p.height_cm) : "");
      setGoals(g);
      setAllEquipment(eqAll);
      setSelectedEqIds(eqMine.map((e) => e.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải hồ sơ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await Promise.all([
        apiFetch("/me", {
          method: "PATCH",
          body: JSON.stringify({
            full_name: fullName || undefined,
            height_cm: heightCm ? Number(heightCm) : undefined,
          }),
        }),
        apiFetch("/me/equipment", {
          method: "PUT",
          body: JSON.stringify({ equipment_ids: selectedEqIds }),
        }),
      ]);
      await loadProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật hồ sơ");
    } finally {
      setSaving(false);
    }
  }

  function toggleEq(id: string) {
    setSelectedEqIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleLogout() {
    clearToken();
    router.push("/auth");
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSavingAvatar(true);
    setError(null);
    try {
      const compressed = await compressAvatarFile(file);
      const updated = await apiFetch<Profile>("/me", {
        method: "PATCH",
        body: JSON.stringify({ avatar_url: compressed }),
      });
      setProfile(updated);
      void mutate("/me", updated, false);
      void mutate("/home/summary");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật ảnh đại diện");
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setSavingAvatar(true);
    setError(null);
    try {
      const updated = await apiFetch<Profile>("/me", {
        method: "PATCH",
        body: JSON.stringify({ avatar_url: null }),
      });
      setProfile(updated);
      void mutate("/me", updated, false);
      void mutate("/home/summary");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa ảnh đại diện");
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleChangeGoal(goalType: "LOSE_FAT" | "MAINTAIN" | "GAIN_MUSCLE") {
    setSavingGoal(true);
    setError(null);
    try {
      await apiFetch("/fitness-goals", {
        method: "POST",
        body: JSON.stringify({
          goal_type: goalType,
          start_date: new Date().toISOString().slice(0, 10),
        }),
      });
      void mutate("/home/summary");
      await loadProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể đổi mục tiêu thể chất");
    } finally {
      setSavingGoal(false);
    }
  }

  return (
    <AppShell title="Hồ sơ & Cài đặt" backHref="/">
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={loadProfile} />}

      {!loading && profile && (
        <div className="space-y-4">
          <form
            onSubmit={handleSave}
            className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3"
          >
            <div className="flex items-center gap-4 pb-2 border-b border-[var(--outline-variant)]/60">
              <div className="relative shrink-0">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name || "Avatar"}
                    className="w-16 h-16 rounded-full object-cover border-2 border-[var(--primary)]/30"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-[var(--surface-low)] border border-[var(--outline-variant)] flex items-center justify-center text-[var(--outline)]">
                    <UserCircle2 className="w-9 h-9" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <h2 className="font-bold text-sm">Thông tin cá nhân &amp; Thiết bị</h2>
                <p className="text-[11px] font-mono-num text-[var(--outline)] truncate">ID: {profile.id}</p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={savingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--primary)]/12 text-[var(--primary)] hover:bg-[var(--primary)]/20 text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {savingAvatar ? "Đang tải..." : "Đổi ảnh đại diện"}
                  </button>
                  {profile.avatar_url && (
                    <button
                      type="button"
                      disabled={savingAvatar}
                      onClick={handleRemoveAvatar}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface-low)] text-[var(--outline)] hover:text-[var(--error)] text-xs font-medium transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa ảnh
                    </button>
                  )}
                </div>
              </div>
            </div>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Họ và tên"
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface-low)] text-sm"
            />
            <input
              type="number"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              placeholder="Chiều cao (cm)"
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface-low)] text-sm font-mono-num"
            />

            {allEquipment.length > 0 && (
              <div className="pt-1">
                <p className="text-xs font-semibold text-[var(--on-surface-variant)] mb-2">Thiết bị tập sẵn có</p>
                <div className="flex flex-wrap gap-1.5">
                  {allEquipment.map((eq) => {
                    const active = selectedEqIds.includes(eq.id);
                    return (
                      <button
                        key={eq.id}
                        type="button"
                        onClick={() => toggleEq(eq.id)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 border ${
                          active
                            ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                            : "bg-[var(--surface-low)] border-transparent"
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {eq.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-full bg-[var(--primary)] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Save className="w-4 h-4" /> {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </form>

          <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3">
            <h2 className="font-bold text-sm">Mục tiêu thể chất</h2>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: "LOSE_FAT", label: "Giảm mỡ" },
                  { key: "MAINTAIN", label: "Giữ dáng" },
                  { key: "GAIN_MUSCLE", label: "Tăng cơ" },
                ] as const
              ).map((item) => {
                const activeGoal = goals.find((g) => g.is_active);
                const isSelected = activeGoal?.goal_type === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={savingGoal}
                    onClick={() => handleChangeGoal(item.key)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-semibold transition-colors ${
                      isSelected
                        ? "bg-[var(--primary)] text-white"
                        : "bg-[var(--surface-low)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            {goals.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {goals.slice(0, 3).map((g) => (
                  <div
                    key={g.id}
                    className="text-xs flex justify-between bg-[var(--surface-low)] px-3 py-2 rounded-xl"
                  >
                    <span className="font-semibold">{g.goal_type}</span>
                    <span className={g.is_active ? "text-[var(--forest-green)] font-semibold" : "text-[var(--on-surface-variant)]"}>
                      {g.is_active ? "Đang áp dụng" : "Đã kết thúc"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {profile.role === "ADMIN" && (
            <Link
              href="/admin"
              className="rounded-2xl bg-[var(--primary)] text-white p-4 flex items-center justify-between font-bold text-sm"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" /> Cổng Quản trị Admin
              </span>
              <span>→</span>
            </Link>
          )}

          <Link
            href="/premium"
            className="rounded-2xl bg-[var(--fresh-lime)] text-[var(--on-lime-container)] p-4 flex items-center justify-between font-bold text-sm"
          >
            <span className="inline-flex items-center gap-2">
              <Crown className="w-4 h-4" /> Nâng cấp gói Premium
            </span>
            <span>→</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-3 rounded-full bg-[var(--error-container)]/60 text-[var(--error)] font-semibold text-sm inline-flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-4 h-4" /> Đăng xuất
          </button>
        </div>
      )}
    </AppShell>
  );
}
