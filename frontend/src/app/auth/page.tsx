"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, Zap } from "lucide-react";
import { setToken } from "@/lib/api";
import { supabase } from "@/lib/supabase";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

export default function AuthPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const client = supabase;

    const handleSession = (accessToken: string | undefined) => {
      if (!active || !accessToken) return;
      setToken(accessToken);
      router.replace("/");
    };

    void client.auth.getSession().then(({ data }) => {
      handleSession(data.session?.access_token);
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      handleSession(session?.access_token);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (tab === "forgot") {
        if (!supabase) {
          setInfo("Chưa cấu hình NEXT_PUBLIC_SUPABASE_ANON_KEY để gửi email khôi phục trực tiếp.");
        } else {
          const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email);
          if (resetErr) throw resetErr;
          setInfo("Đã gửi liên kết khôi phục mật khẩu tới email của bạn.");
        }
        return;
      }

      const endpoint = tab === "login" ? "/auth/login" : "/auth/register";
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Xác thực thất bại");
      }
      setToken(data.access_token);
      router.push(tab === "register" ? "/onboarding" : "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể kết nối máy chủ");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleAuth() {
    setError(null);
    if (!supabase) {
      setError("Google OAuth cần cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_ANON_KEY trong .env.local.");
      return;
    }
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth`,
      },
    });
    if (oauthErr) setError(oauthErr.message);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface)]">
      <div className="bg-gradient-to-br from-[#0d3b29] via-[#115239] to-[var(--forest-green)] text-white px-5 pt-10 pb-10 rounded-b-3xl">
        <div className="flex items-center justify-between mb-6">
          <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold">
            <Zap className="w-3.5 h-3.5" /> AI Fitness Companion
          </span>
          <span className="bg-[var(--fresh-lime)] text-[var(--on-lime-container)] px-2.5 py-0.5 rounded-full text-xs font-bold">
            AI Coach
          </span>
        </div>
        <h1 className="text-[26px] font-bold leading-tight">
          {tab === "forgot" ? "Khôi phục mật khẩu" : "Tập luyện thông minh hơn mỗi ngày"}
        </h1>
        <p className="text-sm text-white/90 mt-1.5">
          {tab === "forgot"
            ? "Nhập email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu."
            : "Lịch tập & dinh dưỡng AI cá nhân hóa cho bạn."}
        </p>
      </div>

      <div className="px-4 -mt-5 flex-1 pb-8">
        <div className="bg-[var(--surface-lowest)] rounded-2xl border border-[var(--outline-variant)] p-5 shadow-sm">
          {tab !== "forgot" && (
            <div className="grid grid-cols-2 bg-[var(--surface-low)] p-1 rounded-full mb-5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setTab("login");
                  setError(null);
                  setInfo(null);
                }}
                className={`py-2.5 rounded-full transition ${
                  tab === "login"
                    ? "bg-[var(--surface-lowest)] text-[var(--on-surface)] shadow-xs"
                    : "text-[var(--on-surface-variant)]"
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("register");
                  setError(null);
                  setInfo(null);
                }}
                className={`py-2.5 rounded-full transition ${
                  tab === "register"
                    ? "bg-[var(--surface-lowest)] text-[var(--on-surface)] shadow-xs"
                    : "text-[var(--on-surface-variant)]"
                }`}
              >
                Đăng ký
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--on-surface-variant)] mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--outline)] absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[var(--surface-low)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--forest-green)]"
                />
              </div>
            </div>

            {tab !== "forgot" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[var(--on-surface-variant)]">Mật khẩu</label>
                  {tab === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setTab("forgot");
                        setError(null);
                        setInfo(null);
                      }}
                      className="text-xs font-semibold text-[var(--primary)] hover:underline"
                    >
                      Quên mật khẩu?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--outline)] absolute left-3 top-3" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-[var(--surface-low)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--forest-green)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Hiện/ẩn mật khẩu"
                    className="absolute right-3 top-2.5 text-[var(--outline)]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs text-[var(--error)] bg-[var(--error-container)]/50 p-2.5 rounded-lg">{error}</p>
            )}
            {info && (
              <p className="text-xs text-[var(--primary)] bg-[var(--primary-container)]/50 p-2.5 rounded-lg">{info}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-[var(--primary)] text-white font-semibold text-sm hover:opacity-95 disabled:opacity-60"
            >
              {loading
                ? "Đang xử lý..."
                : tab === "forgot"
                  ? "Gửi liên kết khôi phục"
                  : tab === "register"
                    ? "Đăng ký"
                    : "Đăng nhập"}
            </button>

            {tab === "forgot" && (
              <button
                type="button"
                onClick={() => setTab("login")}
                className="w-full py-2 text-xs font-semibold text-[var(--on-surface-variant)]"
              >
                ← Quay lại đăng nhập
              </button>
            )}
          </form>

          {tab !== "forgot" && (
            <>
              <div className="flex items-center gap-3 my-4 text-xs text-[var(--outline)]">
                <div className="flex-1 h-px bg-[var(--outline-variant)]" />
                <span>hoặc</span>
                <div className="flex-1 h-px bg-[var(--outline-variant)]" />
              </div>
              <button
                type="button"
                onClick={handleGoogleAuth}
                className="w-full py-2.5 rounded-full border border-[var(--outline-variant)] bg-[var(--surface-lowest)] text-sm font-semibold hover:bg-[var(--surface-low)]"
              >
                Tiếp tục với Google
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
