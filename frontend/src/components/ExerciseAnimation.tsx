"use client";

import { useEffect, useState } from "react";
import { Dumbbell } from "lucide-react";

interface MediaItem {
  id: string;
  storage_path: string;
  view_angle: string | null;
}

export function ExerciseAnimation({
  media,
  alt,
  className = "h-32 w-full",
}: {
  media: MediaItem[];
  alt: string;
  className?: string;
}) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    setFrameIndex(0);
  }, [media]);

  useEffect(() => {
    if (media.length <= 1) return;
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % media.length);
    }, 900);
    return () => clearInterval(timer);
  }, [media.length]);

  if (!media || media.length === 0 || failed) {
    return (
      <div
        className={`${className} bg-[var(--surface-high)]/60 flex items-center justify-center text-[var(--forest-green)]`}
        title="Chưa có hình minh họa"
      >
        <Dumbbell className="w-5 h-5 opacity-75" />
      </div>
    );
  }

  return (
    <div className={`${className} relative overflow-hidden bg-[var(--surface-low)]`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={media[frameIndex]?.storage_path || media[0].storage_path}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-opacity duration-300"
      />
    </div>
  );
}
