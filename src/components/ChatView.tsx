"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/Providers";
import { Send, MessageSquare } from "lucide-react";

interface ChatViewProps {
  parentId?: string;
  onRead?: () => void;
}

export function ChatView({ parentId, onRead }: ChatViewProps) {
  const { t } = useLanguage();
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const fetchMessages = async () => {
    const url = parentId
      ? `/api/chat?parentId=${parentId}&markRead=true`
      : "/api/chat?markRead=true";
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
      onRead?.();
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMessages();
    const timer = setInterval(fetchMessages, 4000);
    return () => clearInterval(timer);
  }, [parentId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;

    setSending(true);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        parentId,
        senderRole: "PARENT",
        content: text.trim(),
      }),
    });

    if (res.ok) {
      setText("");
      await fetchMessages();
    }
    setSending(false);
  };

  return (
    <div className="flex h-[70vh] flex-col rounded-2xl border border-card-border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b border-card-border p-4">
        <div className="rounded-xl bg-juzour-sage/25 p-2 text-juzour-green dark:text-juzour-gold">
          <MessageSquare className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-bold">{t("التواصل المباشر مع المعلم", "Direct Teacher Chat")}</h2>
          <p className="text-[11px] text-text-muted">
            {t("الرسائل محفوظة وتصل للمعلم مباشرة", "Messages are synced live with your teacher")}
          </p>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {loading ? (
          <div className="py-10 text-center text-xs text-text-muted">
            {t("جاري تحميل المحادثة...", "Loading messages...")}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-12 text-center text-xs text-text-muted">
            {t("ابدأ المحادثة بإرسال أول رسالة للمعلم.", "Start the conversation with your teacher.")}
          </div>
        ) : (
          messages.map((msg) => {
            const isParent = msg.senderRole === "PARENT";
            const time = new Date(msg.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isParent ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    isParent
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
          placeholder={t("اكتب رسالتك للمعلم...", "Write a message...")}
          className="flex-1 rounded-xl border border-card-border bg-surface px-3.5 py-2 text-xs focus:border-juzour-green focus:outline-none dark:focus:border-juzour-gold"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-juzour-green px-4 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-40 dark:bg-juzour-gold dark:text-juzour-ink"
        >
          <Send className="h-3.5 w-3.5" />
          {t("إرسال", "Send")}
        </button>
      </form>
    </div>
  );
}