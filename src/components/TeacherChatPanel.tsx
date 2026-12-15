"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/Providers";
import { Send, Users } from "lucide-react";

interface TeacherChatPanelProps {
  onRead?: () => void;
}

export function TeacherChatPanel({ onRead }: TeacherChatPanelProps) {
  const { t } = useLanguage();
  const [parents, setParents] = useState<any[]>([]);
  const [selectedParentId, setSelectedParentId] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadParents = async () => {
    const res = await fetch("/api/chat?listParents=true", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setParents(data.parents || []);
      if (!selectedParentId && data.parents?.[0]) {
        setSelectedParentId(data.parents[0].id);
      }
    }
  };

  const loadMessages = async (pId: string) => {
    if (!pId) return;
    const res = await fetch(`/api/chat?parentId=${pId}&markRead=true`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
      onRead?.();
    }
  };

  useEffect(() => {
    loadParents();
  }, []);

  useEffect(() => {
    if (!selectedParentId) return;
    const sync = async () => {
      await loadMessages(selectedParentId);
      await loadParents();
    };
    sync();
    const timer = setInterval(sync, 4000);
    return () => clearInterval(timer);
  }, [selectedParentId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !selectedParentId || sending) return;

    setSending(true);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        parentId: selectedParentId,
        senderRole: "TEACHER",
        content: text.trim(),
      }),
    });

    if (res.ok) {
      setText("");
      await loadMessages(selectedParentId);
      await loadParents();
    }
    setSending(false);
  };

  const activeParent = parents.find((p) => p.id === selectedParentId);

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="space-y-2 rounded-2xl border border-card-border bg-card p-3 shadow-sm">
        <div className="flex items-center gap-2 border-b border-card-border pb-2 text-xs font-bold">
          <Users className="h-4 w-4 text-juzour-green dark:text-juzour-gold" />
          <span>{t("أولياء الأمور", "Parents")}</span>
        </div>

        {parents.length === 0 ? (
          <p className="py-6 text-center text-xs text-text-muted">
            {t("لا يوجد أولياء أمور", "No parents found")}
          </p>
        ) : (
          parents.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedParentId(p.id)}
              className={`w-full rounded-xl border p-3 text-start transition ${
                selectedParentId === p.id
                  ? "border-juzour-green bg-juzour-sage/20 dark:border-juzour-gold"
                  : "border-card-border bg-surface hover:border-juzour-green/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold">{t(p.nameAr, p.nameEn)}</span>
                {p.unreadCount > 0 && (
                  <span className="rounded-full bg-juzour-brick px-1.5 py-0.5 text-[10px] font-black text-white">
                    {p.unreadCount > 9 ? "9+" : p.unreadCount}
                  </span>
                )}
              </div>
              {p.childrenNames && (
                <div className="mt-0.5 text-[10px] text-text-muted">
                  {t("ولي أمر:", "Parent of:")} {p.childrenNames}
                </div>
              )}
              {p.lastMessage && (
                <div className="mt-1 truncate text-[11px] text-text-muted">{p.lastMessage}</div>
              )}
            </button>
          ))
        )}
      </div>

      <div className="flex h-[65vh] flex-col rounded-2xl border border-card-border bg-card shadow-sm md:col-span-2">
        <div className="border-b border-card-border p-3.5">
          <div className="text-sm font-bold">
            {activeParent ? t(activeParent.nameAr, activeParent.nameEn) : t("اختر محادثة", "Select a chat")}
          </div>
          {activeParent?.childrenNames && (
            <div className="text-[11px] text-text-muted">
              {t("الأبناء:", "Students:")} {activeParent.childrenNames}
            </div>
          )}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <div className="py-12 text-center text-xs text-text-muted">
              {t("لا توجد رسائل بعد في هذه المحادثة.", "No messages yet.")}
            </div>
          ) : (
            messages.map((msg) => {
              const isTeacher = msg.senderRole === "TEACHER";
              const time = new Date(msg.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isTeacher ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isTeacher
                        ? "bg-juzour-green text-white dark:bg-juzour-gold dark:text-juzour-ink"
                        : "border border-card-border bg-surface text-text-main"
                    }`}
                  >
                    <div className="mb-1 text-[10px] font-bold opacity-75">{msg.senderName}</div>
                    <div>{msg.content}</div>
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-text-muted" dir="ltr">
                    {time}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="flex gap-2 border-t border-card-border p-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("اكتب ردك لولي الأمر...", "Write a reply...")}
            className="flex-1 rounded-xl border border-card-border bg-surface px-3.5 py-2 text-xs focus:border-juzour-green focus:outline-none dark:focus:border-juzour-gold"
          />
          <button
            type="submit"
            disabled={sending || !text.trim() || !selectedParentId}
            className="inline-flex items-center gap-1.5 rounded-xl bg-juzour-green px-4 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-40 dark:bg-juzour-gold dark:text-juzour-ink"
          >
            <Send className="h-3.5 w-3.5" />
            {t("إرسال", "Send")}
          </button>
        </form>
      </div>
    </div>
  );
}