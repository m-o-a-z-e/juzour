"use client";

import { useEffect, useState } from "react";

interface SecureVideoPlayerProps {
  url: string;
  studentName: string;
  studentEmail: string;
}

// دالة لاستخراج ID فيديو يوتيوب من أي شكل للينك
function getYouTubeId(url: string): string | null {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
}

export function SecureVideoPlayer({ url, studentName, studentEmail }: SecureVideoPlayerProps) {
  const videoId = getYouTubeId(url);
  const [pos, setPos] = useState({ top: 15, left: 15 });

  // تحريك العلامة المائية كل 6 ثواني في مكان عشوائي فوق الفيديو
  useEffect(() => {
    const interval = setInterval(() => {
      setPos({
        top: Math.floor(Math.random() * 70) + 10,
        left: Math.floor(Math.random() * 60) + 10,
      });
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  if (!videoId) {
    return (
      <div className="rounded-xl bg-surface p-4 text-center text-xs text-juzour-brick">
        رابط الفيديو غير مدعوم للتشغيل المباشر
      </div>
    );
  }

  return (
    <div
      className="relative aspect-video w-full overflow-hidden rounded-xl bg-black select-none"
      onContextMenu={(e) => e.preventDefault()} // منع الكليك يمين
    >
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&iv_load_policy=3`}
        title="JUZOUR Video Player"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="h-full w-full border-0"
      />

      {/* العلامة المائية المتحركة (Dynamic Watermark) */}
      <div
        className="pointer-events-none absolute z-10 rounded bg-black/40 px-2.5 py-1 text-[11px] font-bold text-white/70 transition-all duration-1000"
        style={{ top: `${pos.top}%`, left: `${pos.left}%` }}
      >
        <div>{studentName}</div>
        <div className="text-[9px] opacity-80">{studentEmail}</div>
      </div>
    </div>
  );
}