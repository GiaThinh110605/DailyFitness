"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch, ApiError } from "@/lib/api";

interface CitationItem {
  source: string;
  category: string;
}

interface ConversationSummary {
  id: string;
  title: string;
  updated_at: string;
  message_count: number;
}

interface ApiMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: CitationItem[] | null;
  created_at: string;
}

interface ConversationDetail {
  id: string;
  title: string;
  messages: ApiMessageItem[];
}

interface ChatResponse {
  conversation_id: string;
  user_message_id: string;
  assistant_message_id: string;
  reply: string;
  citations: CitationItem[];
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: CitationItem[];
  status?: "sent" | "sending" | "failed";
  errorMessage?: string;
}

const ACTIVE_CONV_KEY = "df_ai_active_conversation";

const SUGGESTED_QUESTIONS = [
  "Tôi cần ăn bao nhiêu đạm mỗi ngày để tăng cơ?",
  "Người mới tập tạ nên tập mấy buổi/tuần và bao nhiêu rep?",
  "Làm sao giảm mỡ an toàn mà không bị mất cơ?",
  "Thiếu ngủ ảnh hưởng gì đến tập luyện và phục hồi?",
];

function renderFormattedText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    const trimmed = line.trim();
    const isHeading = trimmed.startsWith("### ") || trimmed.startsWith("## ");
    const cleanLine = isHeading ? trimmed.replace(/^#{2,3}\s+/, "") : line;
    const parts = cleanLine.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);

    const renderedParts = parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={idx}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code key={idx} className="px-1 py-0.5 rounded bg-[var(--surface-low)] text-xs">
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={idx}>{part}</span>;
    });

    if (isHeading) {
      return (
        <div key={i} className="font-bold text-sm mt-2 first:mt-0">
          {renderedParts}
        </div>
      );
    }
    return (
      <div key={i} className={trimmed === "" ? "h-2" : ""}>
        {renderedParts}
      </div>
    );
  });
}

export default function AiCoachPage() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loadingList, setLoadingList] = useState(false);
  const [sending, setSending] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const loadConversationDetail = useCallback(async (convId: string) => {
    setLoadingList(true);
    setPageError(null);
    try {
      const detail = await apiFetch<ConversationDetail>(`/ai/conversations/${convId}`);
      setActiveConvId(detail.id);
      if (typeof window !== "undefined") {
        localStorage.setItem(ACTIVE_CONV_KEY, detail.id);
      }
      setMessages(
        detail.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          citations: m.citations ?? undefined,
          status: "sent",
        }))
      );
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Không thể tải nội dung cuộc trò chuyện.";
      setPageError(msg);
    } finally {
      setLoadingList(false);
    }
  }, []);

  const refreshHistory = useCallback(
    async (preferredConvId?: string | null) => {
      setLoadingList(true);
      setPageError(null);
      try {
        const list = await apiFetch<ConversationSummary[]>("/ai/conversations");
        setConversations(list);

        const savedId =
          preferredConvId !== undefined
            ? preferredConvId
            : typeof window !== "undefined"
              ? localStorage.getItem(ACTIVE_CONV_KEY)
              : null;

        const targetId =
          savedId && list.some((c) => c.id === savedId)
            ? savedId
            : list.length > 0
              ? list[0].id
              : null;

        if (targetId) {
          const detail = await apiFetch<ConversationDetail>(`/ai/conversations/${targetId}`);
          setActiveConvId(detail.id);
          if (typeof window !== "undefined") {
            localStorage.setItem(ACTIVE_CONV_KEY, detail.id);
          }
          setMessages(
            detail.messages.map((m) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              citations: m.citations ?? undefined,
              status: "sent",
            }))
          );
        } else {
          setActiveConvId(null);
          setMessages([]);
        }
      } catch (err) {
        const msg =
          err instanceof ApiError ? err.message : "Không thể tải lịch sử trò chuyện.";
        setPageError(msg);
      } finally {
        setLoadingList(false);
      }
    },
    []
  );

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  function startNewChat() {
    setActiveConvId(null);
    setMessages([]);
    setPageError(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem(ACTIVE_CONV_KEY);
    }
  }

  async function submitMessage(text: string, retryTempId?: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setPageError(null);
    const tempId = retryTempId ?? `temp-${Date.now()}`;

    if (retryTempId) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === retryTempId ? { ...m, status: "sending", errorMessage: undefined } : m
        )
      );
    } else {
      setInput("");
      setMessages((prev) => [
        ...prev,
        { id: tempId, role: "user", content: trimmed, status: "sending" },
      ]);
    }

    setSending(true);
    try {
      const data = await apiFetch<ChatResponse>("/ai/conversations", {
        method: "POST",
        body: JSON.stringify({
          message: trimmed,
          conversation_id: activeConvId,
        }),
      });

      setActiveConvId(data.conversation_id);
      if (typeof window !== "undefined") {
        localStorage.setItem(ACTIVE_CONV_KEY, data.conversation_id);
      }

      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === tempId
            ? { ...m, id: data.user_message_id, status: "sent" as const, errorMessage: undefined }
            : m
        ),
        {
          id: data.assistant_message_id,
          role: "assistant",
          content: data.reply,
          citations: data.citations,
          status: "sent",
        },
      ]);

      // Refresh conversation list in background so title & message count stay up to date
      apiFetch<ConversationSummary[]>("/ai/conversations")
        .then(setConversations)
        .catch(() => {});
    } catch (err) {
      const errMsg =
        err instanceof ApiError
          ? err.message
          : "Không thể kết nối tới Trợ lý AI. Bấm Thử lại để gửi lại.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId ? { ...m, status: "failed", errorMessage: errMsg } : m
        )
      );
    } finally {
      setSending(false);
    }
  }

  async function handleDeleteMessage(msg: ChatMessage) {
    if (msg.status === "sending") return;
    if (msg.id.startsWith("temp-")) {
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      return;
    }
    if (!window.confirm("Bạn có chắc muốn xóa tin nhắn này?")) return;

    try {
      await apiFetch(`/ai/messages/${msg.id}`, { method: "DELETE" });
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    } catch (err) {
      setPageError(err instanceof ApiError ? err.message : "Không thể xóa tin nhắn.");
    }
  }

  async function handleDeleteConversation() {
    if (!activeConvId) return;
    if (!window.confirm("Bạn có chắc muốn xóa toàn bộ khung chat này?")) return;

    try {
      await apiFetch(`/ai/conversations/${activeConvId}`, { method: "DELETE" });
      if (typeof window !== "undefined") {
        localStorage.removeItem(ACTIVE_CONV_KEY);
      }
      await refreshHistory(null);
    } catch (err) {
      setPageError(err instanceof ApiError ? err.message : "Không thể xóa cuộc trò chuyện.");
    }
  }

  return (
    <AppShell title="HLV AI">
      <div className="flex flex-col gap-3 pb-6">
        {/* Header card */}
        <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3">
          <div className="space-y-1">
            <h2 className="text-lg font-bold">Trợ lý AI Cá nhân hóa</h2>
            <p className="text-sm text-[var(--on-surface-variant)]">
              Trả lời dựa trên hồ sơ cân nặng, mục tiêu của bạn và 8 tài liệu khoa học thể hình – dinh dưỡng.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => refreshHistory(activeConvId)}
              disabled={loadingList}
              title="Làm mới lịch sử"
              aria-label="Làm mới lịch sử"
              className="p-2.5 rounded-xl bg-[var(--surface-low)] border border-[var(--outline-variant)] hover:border-[var(--primary)] transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingList ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                startNewChat();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold hover:opacity-95 transition-opacity"
            >
              <MessageSquarePlus className="w-4 h-4" /> Mới
            </button>
          </div>

          {/* Custom Conversation Selector */}
          {conversations.length > 0 && (
            <div className="pt-1 flex items-center gap-2" ref={menuRef}>
              <div className="relative flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--surface-low)] border border-[var(--outline-variant)] hover:border-[var(--primary)] focus:outline-none focus:border-[var(--primary)] transition-colors text-left"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <MessageSquare className="w-4 h-4 shrink-0 text-[var(--primary)]" />
                    <span className="text-sm font-medium truncate">
                      {activeConvId
                        ? conversations.find((c) => c.id === activeConvId)?.title ||
                          "Cuộc trò chuyện"
                        : "Cuộc trò chuyện mới"}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[var(--on-surface-variant)] transition-transform ${
                      menuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {menuOpen && (
                  <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] shadow-xl overflow-hidden max-h-64 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        startNewChat();
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm text-left hover:bg-[var(--surface-low)] transition-colors ${
                        !activeConvId ? "font-semibold text-[var(--primary)]" : ""
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <MessageSquarePlus className="w-4 h-4" />
                        Cuộc trò chuyện mới
                      </span>
                      {!activeConvId && <Check className="w-4 h-4 shrink-0" />}
                    </button>

                    <div className="border-t border-[var(--outline-variant)]" />

                    {conversations.map((c) => {
                      const isActive = c.id === activeConvId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            loadConversationDetail(c.id);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm text-left hover:bg-[var(--surface-low)] transition-colors ${
                            isActive ? "bg-[var(--surface-low)] font-semibold" : ""
                          }`}
                        >
                          <span className="truncate">{c.title}</span>
                          <span className="inline-flex items-center gap-1.5 shrink-0 text-xs text-[var(--on-surface-variant)]">
                            <span className="px-2 py-0.5 rounded-full bg-[var(--surface-low)] border border-[var(--outline-variant)]">
                              {c.message_count} tin
                            </span>
                            {isActive && <Check className="w-4 h-4 text-[var(--primary)]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {activeConvId && (
                <button
                  type="button"
                  onClick={handleDeleteConversation}
                  title="Xóa khung chat này"
                  aria-label="Xóa khung chat này"
                  className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {pageError && (
          <div className="rounded-xl p-3 bg-red-500/10 border border-red-500/30 text-sm text-red-500">
            {pageError}
          </div>
        )}

        {/* Suggested prompts when empty */}
        {messages.length === 0 && !loadingList && (
          <div className="grid gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => submitMessage(q)}
                className="text-left text-sm px-4 py-3 rounded-xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] hover:border-[var(--primary)] transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Message list */}
        <div className="space-y-3">
          {messages.map((m) => (
            <div key={m.id} className="space-y-1.5">
              <div
                className={`group relative rounded-2xl p-3.5 text-sm ${
                  m.role === "user"
                    ? "ml-8 bg-[var(--primary)] text-white"
                    : "mr-4 bg-[var(--surface-lowest)] border border-[var(--outline-variant)]"
                } ${m.status === "failed" ? "opacity-85 ring-1 ring-red-400" : ""}`}
              >
                <div className="pr-6 leading-relaxed">
                  {m.role === "assistant" ? renderFormattedText(m.content) : m.content}
                </div>

                {m.status !== "sending" && (
                  <button
                    type="button"
                    onClick={() => handleDeleteMessage(m)}
                    title="Xóa tin nhắn"
                    aria-label="Xóa tin nhắn"
                    className={`absolute top-2.5 right-2.5 p-1 rounded-lg transition-opacity opacity-70 hover:opacity-100 ${
                      m.role === "user"
                        ? "hover:bg-white/20 text-white"
                        : "hover:bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                {m.citations && m.citations.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-[var(--outline-variant)] flex flex-wrap gap-1.5">
                    {m.citations.map((c, idx) => (
                      <span
                        key={`${c.source}-${idx}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--surface-low)] text-[11px] text-[var(--on-surface-variant)]"
                      >
                        <BookOpen className="w-3 h-3" />
                        {c.source}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {m.status === "failed" && (
                <div className="ml-8 flex items-center justify-between gap-2 rounded-xl px-3 py-2 bg-red-500/10 border border-red-500/30 text-xs text-red-500">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{m.errorMessage || "Gửi thất bại"}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => submitMessage(m.content, m.id)}
                    disabled={sending}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500 text-white font-semibold shrink-0 hover:opacity-90 disabled:opacity-50"
                  >
                    <RotateCcw className="w-3 h-3" /> Thử lại
                  </button>
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="mr-4 rounded-2xl p-3.5 bg-[var(--surface-lowest)] border border-[var(--outline-variant)] flex items-center gap-2 text-xs text-[var(--on-surface-variant)]">
              <Loader2 className="w-4 h-4 animate-spin" />
              Đang tìm kiếm tài liệu &amp; phân tích hồ sơ của bạn...
            </div>
          )}
        </div>

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMessage(input);
          }}
          className="flex gap-2 pt-1"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Hỏi HLV AI về lịch tập, dinh dưỡng, macro..."
            disabled={sending}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] text-sm focus:outline-none focus:border-[var(--primary)]"
          />
          <button
            type="submit"
            disabled={sending || input.trim().length < 2}
            aria-label="Gửi tin nhắn"
            className="px-4 rounded-xl bg-[var(--primary)] text-white disabled:opacity-50 flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </AppShell>
  );
}
