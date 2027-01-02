"use client";

import { useEffect, useRef, useState } from "react";
import { FlipHorizontal2, SwitchCamera, Upload, Video } from "lucide-react";
import { ExerciseAnimation } from "./ExerciseAnimation";

interface FeedbackEvent {
  message: string;
  confidence: number;
}

interface MediaItem {
  id: string;
  storage_path: string;
  view_angle: string | null;
}

interface CameraPoseCoachProps {
  exerciseName: string;
  exerciseMedia?: MediaItem[];
  isLive: boolean;
  restSecondsLeft?: number;
  nextLabel?: string;
  onSkipRest?: () => void;
  reps: number;
  targetReps?: number;
  currentSetLabel?: string;
  onRepIncrement: () => void;
  onFeedbackEvent: (ev: FeedbackEvent) => void;
}

function calcAngle(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number }
): number {
  const rad = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let deg = Math.abs((rad * 180) / Math.PI);
  if (deg > 180) deg = 360 - deg;
  return deg;
}

const POSE_CONNECTIONS: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
];

type PoseCategory = "circle" | "shoulder_raise" | "upper_arm" | "core" | "lower_body";

function detectPoseCategory(exerciseName: string): PoseCategory {
  const lower = exerciseName.toLowerCase();
  if (lower.includes("circle") || lower.includes("xoay tay")) {
    return "circle";
  }
  if (
    lower.includes("raise") ||
    lower.includes("fly") ||
    lower.includes("jumping jack") ||
    lower.includes("dang tay")
  ) {
    return "shoulder_raise";
  }
  if (
    lower.includes("push") ||
    lower.includes("curl") ||
    lower.includes("press") ||
    lower.includes("pull") ||
    lower.includes("chin") ||
    lower.includes("dip") ||
    lower.includes("row") ||
    lower.includes("tricep") ||
    lower.includes("bicep") ||
    lower.includes("extension") ||
    lower.includes("hít đất") ||
    lower.includes("kéo xà")
  ) {
    return "upper_arm";
  }
  if (
    lower.includes("sit-up") ||
    lower.includes("crunch") ||
    lower.includes("leg raise") ||
    lower.includes("v-up") ||
    lower.includes("gập bụng")
  ) {
    return "core";
  }
  return "lower_body";
}

function pickBestSide(
  lm: { x: number; y: number; visibility?: number }[],
  rightIdx: [number, number, number],
  leftIdx: [number, number, number]
) {
  const rVis = Math.min(
    lm[rightIdx[0]].visibility ?? 1,
    lm[rightIdx[1]].visibility ?? 1,
    lm[rightIdx[2]].visibility ?? 1
  );
  const lVis = Math.min(
    lm[leftIdx[0]].visibility ?? 1,
    lm[leftIdx[1]].visibility ?? 1,
    lm[leftIdx[2]].visibility ?? 1
  );
  const chosen = rVis >= lVis ? rightIdx : leftIdx;
  const vis = Math.max(rVis, lVis);
  return { a: lm[chosen[0]], b: lm[chosen[1]], d: lm[chosen[2]], vis };
}

export function CameraPoseCoach({
  exerciseName,
  exerciseMedia = [],
  isLive,
  restSecondsLeft = 0,
  nextLabel,
  onSkipRest,
  reps,
  targetReps,
  currentSetLabel,
  onRepIncrement,
  onFeedbackEvent,
}: CameraPoseCoachProps) {
  const paused = restSecondsLeft > 0;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sourceMode, setSourceMode] = useState<"webcam" | "video">("webcam");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [mirrored, setMirrored] = useState(true);
  const [statusMsg, setStatusMsg] = useState("Đang khởi tạo Camera...");
  const [angleText, setAngleText] = useState<string | null>(null);

  const phaseRef = useRef<"UP" | "DOWN">("UP");
  const lastFeedbackRef = useRef<number>(0);
  const pausedRef = useRef(paused);
  const onRepRef = useRef(onRepIncrement);
  const onFeedbackRef = useRef(onFeedbackEvent);
  pausedRef.current = paused;
  onRepRef.current = onRepIncrement;
  onFeedbackRef.current = onFeedbackEvent;

  function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setMirrored(false);
    setSourceMode("video");
  }

  useEffect(() => {
    if (sourceMode === "webcam" && (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia)) {
      setStatusMsg("Trình duyệt chặn Webcam trên HTTP IP. Hãy dùng http://localhost:3000 hoặc tải Video mẫu.");
      return;
    }
    if (sourceMode === "video" && !videoUrl) {
      setStatusMsg("Chọn file video bài tập (MP4/MOV/WebM) để AI đánh giá.");
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let animId = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let landmarker: any = null;
    let lastVideoTime = -1;
    let downFrames = 0;
    let upFrames = 0;
    let lastRepTime = 0;

    async function init() {
      try {
        const video = videoRef.current;
        if (!video) return;

        if (sourceMode === "webcam") {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode, width: { ideal: 640 }, height: { ideal: 480 } },
            audio: false,
          });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          video.srcObject = stream;
          video.removeAttribute("src");
          await video.play();
        } else if (videoUrl) {
          video.srcObject = null;
          video.src = videoUrl;
          video.loop = true;
          await video.play();
        }

        setStatusMsg(isLive ? "Đang tải mô hình MediaPipe Pose..." : "Căn chỉnh toàn thân vào khung hình");
        if (!isLive) return;

        // Filter harmless TensorFlow Lite INFO logs so Next.js Dev Overlay doesn't pop up
        const origConsoleError = console.error;
        console.error = (...args: unknown[]) => {
          if (typeof args[0] === "string" && args[0].startsWith("INFO:")) return;
          origConsoleError(...args);
        };

        try {
          const vision = await import("@mediapipe/tasks-vision");
          const fileset = await vision.FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm"
          );
          landmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
            },
            runningMode: "VIDEO",
            numPoses: 1,
          });
        } finally {
          console.error = origConsoleError;
        }

        if (cancelled) {
          landmarker?.close();
          return;
        }
        setStatusMsg("Sẵn sàng nhận diện động tác");

        const category = detectPoseCategory(exerciseName);

        const loop = () => {
          if (cancelled || !videoRef.current || !canvasRef.current || !landmarker) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v.readyState >= 2 && v.currentTime !== lastVideoTime) {
            lastVideoTime = v.currentTime;
            c.width = v.videoWidth || 640;
            c.height = v.videoHeight || 480;
            const ctx = c.getContext("2d");
            if (ctx) {
              ctx.clearRect(0, 0, c.width, c.height);

              // Suppress TFLite XNNPACK INFO log on first detectForVideo call
              const origErr = console.error;
              console.error = (...args: unknown[]) => {
                if (typeof args[0] === "string" && args[0].startsWith("INFO:")) return;
                origErr(...args);
              };
              const result = landmarker.detectForVideo(v, performance.now());
              console.error = origErr;

              const lm = result.landmarks?.[0];
              if (lm && lm.length >= 29) {
                ctx.strokeStyle = "#B7E36A";
                ctx.lineWidth = 3;
                for (const [i, j] of POSE_CONNECTIONS) {
                  const p1 = lm[i];
                  const p2 = lm[j];
                  if ((p1.visibility ?? 1) > 0.4 && (p2.visibility ?? 1) > 0.4) {
                    ctx.beginPath();
                    ctx.moveTo(p1.x * c.width, p1.y * c.height);
                    ctx.lineTo(p2.x * c.width, p2.y * c.height);
                    ctx.stroke();
                  }
                }
                ctx.fillStyle = "#168A5B";
                for (const pt of lm) {
                  if ((pt.visibility ?? 1) > 0.4) {
                    ctx.beginPath();
                    ctx.arc(pt.x * c.width, pt.y * c.height, 4, 0, Math.PI * 2);
                    ctx.fill();
                  }
                }

                const { a, b, d, vis } =
                  category === "circle" || category === "shoulder_raise"
                    ? pickBestSide(lm, [24, 12, 14], [23, 11, 13])
                    : category === "upper_arm"
                      ? pickBestSide(lm, [12, 14, 16], [11, 13, 15])
                      : category === "core"
                        ? pickBestSide(lm, [12, 24, 26], [11, 23, 25])
                        : pickBestSide(lm, [24, 26, 28], [23, 25, 27]);

                const visOk = vis > 0.45;

                if (visOk) {
                  const angle = Math.round(calcAngle(a, b, d));
                  setAngleText(`${angle}°`);

                  if (pausedRef.current) {
                    setStatusMsg("Đang nghỉ giữa hiệp...");
                  } else if (category === "circle") {
                    // Arm circles: track shoulder angle oscillating across horizontal (~80°-100°)
                    if (angle > 96 && phaseRef.current === "UP") {
                      phaseRef.current = "DOWN";
                      setStatusMsg("Đưa tay vòng xuống để hoàn thành 1 vòng");
                    } else if (angle < 82 && phaseRef.current === "DOWN") {
                      phaseRef.current = "UP";
                      onRepRef.current();
                      setStatusMsg("Hoàn thành 1 vòng chuẩn!");
                    }
                  } else if (category === "shoulder_raise") {
                    // Shoulder raises / flies / jumping jacks: low (< 40°) -> high (> 80°) -> low
                    if (angle > 80 && phaseRef.current === "UP") {
                      phaseRef.current = "DOWN";
                      setStatusMsg("Đạt độ cao tốt — Hạ tay từ từ!");
                    } else if (angle < 40 && phaseRef.current === "DOWN") {
                      phaseRef.current = "UP";
                      onRepRef.current();
                      setStatusMsg("Hoàn thành 1 rep chuẩn!");
                    }
                  } else if (category === "lower_body") {
                    // Squat/Lunge: support both side view (angle < 115°) and front view (hip drops near knee)
                    const shinLen = Math.max(0.05, d.y - b.y);
                    const hipDropRatio = (b.y - a.y) / shinLen;
                    const isDeep = angle < 115 || hipDropRatio < 0.58;
                    const isStanding = angle > 148 && hipDropRatio > 0.72;

                    if (isDeep && phaseRef.current === "UP") {
                      downFrames += 1;
                      upFrames = 0;
                      if (downFrames >= 2) {
                        phaseRef.current = "DOWN";
                        downFrames = 0;
                        setStatusMsg("Đạt độ sâu tốt — Đứng lên!");
                      }
                    } else if (isStanding && phaseRef.current === "DOWN") {
                      upFrames += 1;
                      downFrames = 0;
                      const now = Date.now();
                      if (upFrames >= 2 && now - lastRepTime > 600) {
                        phaseRef.current = "UP";
                        upFrames = 0;
                        lastRepTime = now;
                        onRepRef.current();
                        setStatusMsg("Hoàn thành 1 rep chuẩn!");
                      }
                    } else if (!isDeep && !isStanding && phaseRef.current === "UP" && hipDropRatio < 0.72) {
                      const now = Date.now();
                      if (now - lastFeedbackRef.current > 4000) {
                        lastFeedbackRef.current = now;
                        const msg = "Cần hạ hông sâu hơn một chút";
                        setStatusMsg(msg);
                        onFeedbackRef.current({ message: msg, confidence: 0.85 });
                      }
                    }
                  } else if (angle < 105 && phaseRef.current === "UP") {
                    phaseRef.current = "DOWN";
                    setStatusMsg("Đạt độ sâu tốt — Đẩy/Nâng lên!");
                  } else if (angle > 145 && phaseRef.current === "DOWN") {
                    const now = Date.now();
                    if (now - lastRepTime > 600) {
                      phaseRef.current = "UP";
                      lastRepTime = now;
                      onRepRef.current();
                      setStatusMsg("Hoàn thành 1 rep chuẩn!");
                    }
                  } else if (angle >= 105 && angle <= 130 && phaseRef.current === "UP") {
                    const now = Date.now();
                    if (now - lastFeedbackRef.current > 4000) {
                      lastFeedbackRef.current = now;
                      const msg = "Cần gập/hạ sâu hơn một chút";
                      setStatusMsg(msg);
                      onFeedbackRef.current({ message: msg, confidence: 0.85 });
                    }
                  }
                } else {
                  setAngleText(null);
                  setStatusMsg("Lùi ra xa hơn để thấy đủ khớp cơ thể");
                }
              } else {
                setAngleText(null);
                setStatusMsg("Chưa thấy người trong khung hình");
              }
            }
          }
          animId = requestAnimationFrame(loop);
        };

        animId = requestAnimationFrame(loop);
      } catch (err) {
        if (!cancelled) {
          setStatusMsg(
            `Không bật được Camera/AI: ${err instanceof Error ? err.message : "Kiểm tra quyền Camera"}`
          );
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      landmarker?.close();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [isLive, exerciseName, sourceMode, videoUrl, facingMode]);

  return (
    <div className="space-y-2.5">
      {/* Switch between Webcam & Sample Video */}
      <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
        <button
          type="button"
          onClick={() => {
            setMirrored(true);
            setSourceMode("webcam");
          }}
          className={`py-2 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 border ${
            sourceMode === "webcam"
              ? "bg-[var(--primary)] text-white border-[var(--primary)]"
              : "bg-[var(--surface-lowest)] border-[var(--outline-variant)]"
          }`}
        >
          <Video className="w-3.5 h-3.5" /> Webcam trực tiếp
        </button>
        <label
          className={`py-2 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 border cursor-pointer ${
            sourceMode === "video"
              ? "bg-[var(--primary)] text-white border-[var(--primary)]"
              : "bg-[var(--surface-lowest)] border-[var(--outline-variant)]"
          }`}
        >
          <Upload className="w-3.5 h-3.5" /> Tải video mẫu
          <input type="file" accept="video/*" onChange={handleVideoUpload} className="hidden" />
        </label>
      </div>

      <div className="rounded-2xl overflow-hidden bg-black aspect-[3/4] relative flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          controls={sourceMode === "video"}
          className={`w-full h-full object-cover ${mirrored ? "scale-x-[-1]" : ""}`}
        />
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
            mirrored ? "scale-x-[-1]" : ""
          }`}
        />

        <div className="absolute top-3 left-3 right-3 flex justify-between items-center gap-2 pointer-events-none">
          <span className="px-3 py-1 rounded-full bg-black/65 text-white text-xs font-bold truncate">
            {exerciseName}
          </span>
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {sourceMode === "webcam" && (
              <button
                type="button"
                onClick={() => {
                  const next = facingMode === "user" ? "environment" : "user";
                  setFacingMode(next);
                  setMirrored(next === "user");
                }}
                aria-label="Đổi camera trước/sau"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-black/65 text-white text-[11px] font-semibold"
                title="Đổi camera trước/sau"
              >
                <SwitchCamera className="w-3.5 h-3.5" />
                <span>{facingMode === "user" ? "Trước" : "Sau"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMirrored((m) => !m)}
              aria-label="Lật gương camera"
              className="p-1.5 rounded-full bg-black/65 text-white"
              title="Lật gương"
            >
              <FlipHorizontal2 className="w-4 h-4" />
            </button>
            {isLive && (
              <span className="px-3 py-1 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-sm font-bold font-mono-num">
                {currentSetLabel ? `${currentSetLabel} • ` : ""}
                {reps}
                {targetReps ? `/${targetReps}` : ""} reps
              </span>
            )}
          </div>
        </div>

        {/* Small PiP Exercise Animation Reference */}
        {exerciseMedia.length > 0 && (
          <div className="absolute top-14 right-3 w-24 rounded-xl overflow-hidden border-2 border-white/85 shadow-lg bg-[var(--surface-lowest)] pointer-events-none">
            <ExerciseAnimation media={exerciseMedia} alt={exerciseName} className="w-24 h-20" />
            <div className="bg-black/75 text-white text-[10px] font-semibold text-center py-0.5">
              Động tác mẫu
            </div>
          </div>
        )}

        {/* Rest countdown overlay directly on Camera */}
        {isLive && restSecondsLeft > 0 && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center text-white px-6 text-center z-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fresh-lime)]">
              Nghỉ giữa hiệp
            </p>
            <p className="text-5xl font-bold font-mono-num my-2">
              {String(Math.floor(restSecondsLeft / 60)).padStart(2, "0")}:
              {String(restSecondsLeft % 60).padStart(2, "0")}
            </p>
            {nextLabel && <p className="text-sm text-white/90 font-medium mb-4">{nextLabel}</p>}
            {onSkipRest && (
              <button
                type="button"
                onClick={onSkipRest}
                className="px-5 py-2 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-xs font-bold"
              >
                Bỏ qua nghỉ
              </button>
            )}
          </div>
        )}

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 bg-black/70 text-white px-3 py-2 rounded-xl text-xs pointer-events-none">
          <span className="font-medium truncate">{statusMsg}</span>
          {angleText && (
            <span className="px-2 py-0.5 rounded-md bg-[var(--forest-green)] font-mono-num font-bold shrink-0">
              {angleText}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
