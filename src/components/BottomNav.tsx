"use client";

import { useLanguage } from "@/components/Providers";
import { Home, Calendar, FileText, MessageSquare, MoreHorizontal } from "lucide-react";

export type TabKey = "home" | "schedule" | "homework" | "chat" | "more";

interface BottomNavProps {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
  unreadChatCount?: number;
}

export function BottomNav({ activeTab, onChange, unreadChatCount = 0 }: BottomNavProps) {
  const { t } = useLanguage();

  const tabs: { key: TabKey; ar: string; en: string; icon: React.ReactNode }[] = [
    { key: "home", ar: "الرئيسية", en: "Home", icon: <Home className="h-5 w-5" /> },
    { key: "schedule", ar: "الجدول", en: "Schedule", icon: <Calendar className="h-5 w-5" /> },
    { key: "homework", ar: "الواجبات", en: "Homework", icon: <FileText className="h-5 w-5" /> },
    { key: "chat", ar: "المحادثة", en: "Chat", icon: <MessageSquare className="h-5 w-5" /> },
    { key: "more", ar: "المزيد", en: "More", icon: <MoreHorizontal className="h-5 w-5" /> },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-card-border bg-card/95 backdrop-blur-md">
      <div className="mx-auto grid max-w-2xl grid-cols-5 px-2 py-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onChange(tab.key)}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] font-bold transition ${
                isActive
                  ? "text-juzour-green dark:text-juzour-gold"
                  : "text-text-muted hover:text-text-main"
              }`}
            >
              <span className="relative">
                {tab.icon}
                {tab.key === "chat" && unreadChatCount > 0 && (
                  <span className="absolute -end-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-juzour-brick px-1 text-[9px] font-black text-white">
                    {unreadChatCount > 9 ? "9+" : unreadChatCount}
                  </span>
                )}
              </span>
              <span>{t(tab.ar, tab.en)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}