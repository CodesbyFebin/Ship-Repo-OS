"use client";

import { useEffect, useRef, useState } from "react";
import { createLocalBlobUrl, downloadRecording, startCanvasRecording } from "../../../lib/shipos/canvas-recording.mjs";
import { dimensions } from "../../../lib/shipos/production/plan.mjs";

const videoTypes = {
  mp4: "video/mp4",
  m4v: "video/x-m4v",
  webm: "video/webm",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  ogv: "video/ogg",
  avi: "video/x-msvideo",
} as const;

type Take = { recorder: MediaRecorder; stream: MediaStream; discard: boolean; limit?: ReturnType<typeof setTimeout> };
type CapturableVideo = HTMLVideoElement & { captureStream?: () => MediaStream };

export function MediaDesk({ accent, background, format, onMediaChange }: { accent: string; background: string; format: string; onMediaChange: () => void }) {
  const [media, setMedia] = useState<Blob | null>(null);
  const [extension, setExtension] = useState("webm");
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [contrast, setContrast] = useState(100);
  const [mode, setMode] = useState<"idle" | "selecting" | "recording" | "exporting">("idle");
  const [message, setMessage] = useState("");
  const video = useRef<CapturableVideo>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const activeTake = useRef<Take | null>(null);
  const activeExport = useRef<ReturnType<typeof startCanvasRecording> | null>(null);
  const alive = useRef(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      activeExport.current?.cancel();
      const take = activeTake.current;
      if (take) {
        take.discard = true;
        clearTimeout(take.limit);
        if (take.recorder.state !== "inactive") take.recorder.stop();
        take.stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    const player = video.current;
    if (!media || !player) return;
    const url = createLocalBlobUrl(media);
    player.src = url;
    return () => {
      player.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [media]);

  function setVideo(blob: Blob, suffix = blob.type.startsWith("video/mp4") ? "mp4" : "webm") {
    setMedia(blob);
    onMediaChange();
    setDuration(0);
    setStart(0);
    setEnd(0);
    setExtension(suffix);
  }

  async function capture() {
    if (!navigator.mediaDevices?.getDisplayMedia || !window.MediaRecorder) {
      setMessage("Screen capture is unavailable in this browser. Import a video file to edit it.");
      return;
    }
    let stream: MediaStream | undefined;
    setMessage("");
    setMode("selecting");
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      if (!alive.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      const selectedStream = stream;
      const recorder = new MediaRecorder(selectedStream);
      const take: Take = { recorder, stream: selectedStream, discard: false };
      const chunks: Blob[] = [];
      activeTake.current = take;
      recorder.addEventListener("dataavailable", ({ data }) => { if (data.size > 0) chunks.push(data); });
      recorder.addEventListener("error", () => {
        take.discard = true;
        if (alive.current) setMessage("The browser interrupted the recording.");
        selectedStream.getTracks().forEach(track => track.stop());
      });
      recorder.addEventListener("stop", () => {
        clearTimeout(take.limit);
        selectedStream.getTracks().forEach(track => track.stop());
        if (activeTake.current === take) activeTake.current = null;
        if (!alive.current) return;
        setMode("idle");
        if (!take.discard && chunks.length) {
          setVideo(new Blob(chunks, { type: recorder.mimeType || chunks[0].type }));
          setMessage("Recording ready for editing.");
        }
      }, { once: true });
      selectedStream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (recorder.state !== "inactive") recorder.stop();
      }, { once: true });
      recorder.start(1000);
      take.limit = setTimeout(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, 15 * 60 * 1000);
      setMode("recording");
    } catch (error) {
      stream?.getTracks().forEach(track => track.stop());
      if (!alive.current) return;
      setMode("idle");
      setMessage(error instanceof Error && error.name === "NotAllowedError" ? "Screen sharing was cancelled or declined." : "Could not start screen recording.");
    }
  }

  function drawFrame(player: HTMLVideoElement, frame: HTMLCanvasElement) {
    const ctx = frame.getContext("2d");
    if (!ctx || !player.videoWidth || !player.videoHeight || player.readyState < 2) return false;
    const { width, height } = frame;
    const scale = Math.min(width * .92 / player.videoWidth, height * .92 / player.videoHeight);
    const w = player.videoWidth * scale;
    const h = player.videoHeight * scale;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect((width - w) / 2 - 2, (height - h) / 2 - 2, w + 4, h + 4);
    ctx.filter = `contrast(${contrast}%)`;
    ctx.drawImage(player, (width - w) / 2, (height - h) / 2, w, h);
    ctx.filter = "none";
    return true;
  }

  function still() {
    if (!video.current || !canvas.current || !drawFrame(video.current, canvas.current)) {
      setMessage("Wait for the video preview to load.");
      return;
    }
    canvas.current.toBlob(blob => {
      if (blob && alive.current) downloadRecording(blob, "shipos-frame.png");
    });
  }

  async function exportCut() {
    const player = video.current;
    const frame = canvas.current;
    if (!player || !frame || !Number.isFinite(duration) || start < 0 || end <= start || end > duration || end - start > 120) {
      setMessage("Choose a cut inside the source video of up to 120 seconds.");
      return;
    }
    let animation = 0;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    let captured: MediaStream | undefined;
    setMode("exporting");
    setMessage("Rendering in real time. Keep this studio visible.");
    try {
      player.pause();
      if (Math.abs(player.currentTime - start) > .01) {
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            player.removeEventListener("seeked", complete);
            reject(new Error("The source could not seek to the selected start."));
          }, 4000);
          function complete() {
            clearTimeout(timeout);
            resolve();
          }
          player.addEventListener("seeked", complete, { once: true });
          player.currentTime = start;
        });
      }
      if (!alive.current || !drawFrame(player, frame)) throw new Error("The selected frame is unavailable.");
      await player.play();
      if (!alive.current) { player.pause(); return; }
      captured = player.captureStream?.();
      const audioTrack = captured?.getAudioTracks()[0];
      const job = startCanvasRecording(frame, { audioTrack, videoBitsPerSecond: 3_000_000 });
      activeExport.current = job;
      watchdog = setTimeout(() => job.cancel(), (end - start + 10) * 1000);
      const tick = () => {
        drawFrame(player, frame);
        if (player.ended || player.currentTime >= end) job.finish();
        else animation = requestAnimationFrame(tick);
      };
      tick();
      const output = await job.done;
      if (!alive.current) return;
      if (output.status === "ready") {
        downloadRecording(output.blob, `shipos-cut.${output.extension}`);
        setMessage(audioTrack ? "Cut exported." : "Cut exported without audio. Browser audio capture was unavailable or the video had no audio track.");
      } else {
        setMessage(output.status === "error" ? output.message : "Export cancelled.");
      }
    } catch (error) {
      if (alive.current) setMessage(error instanceof Error ? error.message : "Could not export this video.");
    } finally {
      cancelAnimationFrame(animation);
      clearTimeout(watchdog);
      captured?.getTracks().forEach(track => track.stop());
      activeExport.current = null;
      player.pause();
      if (alive.current) setMode("idle");
    }
  }

  const [width, height] = dimensions(format);
  const busy = mode !== "idle";
  return <div className="production-stack">
    <h3>Capture and edit</h3>
    <div className="production-actions">
      {mode === "recording" ? <button type="button" onClick={() => activeTake.current?.recorder.stop()}>Stop recording</button>
        : <button type="button" disabled={busy} onClick={capture}>Record screen</button>}
      <label>Import a video<input type="file" accept="video/*" disabled={busy} onChange={event => {
        const file = event.target.files?.[0];
        if (!file) return;
        const suffix = file.name.split(".").at(-1)?.toLowerCase() ?? "";
        if (!Object.hasOwn(videoTypes, suffix)) {
          setMessage("Choose an MP4, M4V, WebM, MOV, MKV, OGV, or AVI video.");
          return;
        }
        const type = videoTypes[suffix as keyof typeof videoTypes];
        if (file.type && file.type !== "application/octet-stream" && !file.type.startsWith("video/")) {
          setMessage("The selected file is not a recognized video.");
          return;
        }
        setMessage("");
        setVideo(file.slice(0, file.size, type), suffix);
      }} /></label>
    </div>
    {media && <>
      <video controls={mode !== "exporting"} playsInline ref={video} onDurationChange={event => {
        const seconds = event.currentTarget.duration;
        if (Number.isFinite(seconds)) {
          setDuration(seconds);
          setEnd(Math.min(120, seconds));
        }
      }} onError={() => setMessage("This browser could not decode the selected video.")} />
      {!duration && <p>The source has no readable duration yet. You can still download it or extract a loaded frame.</p>}
      <div className="production-fields">
        <label>Start (seconds)<input type="number" min={0} max={duration} step="any" value={start} disabled={busy} onChange={event => { setStart(Number(event.target.value)); onMediaChange(); }} /></label>
        <label>End (seconds)<input type="number" min={0} max={duration} step="any" value={end} disabled={busy} onChange={event => { setEnd(Number(event.target.value)); onMediaChange(); }} /></label>
        <label>Contrast ({contrast}%)<input type="range" min={50} max={150} value={contrast} disabled={busy} onChange={event => { setContrast(Number(event.target.value)); onMediaChange(); }} /></label>
      </div>
      <canvas aria-label="Framed video export preview" ref={canvas} width={width} height={height} hidden={mode !== "exporting"} />
      <div className="production-actions">
        <button type="button" disabled={busy} onClick={still}>Download current frame</button>
        <button type="button" disabled={busy || !duration} onClick={exportCut}>Export framed cut</button>
        <button type="button" disabled={busy} onClick={() => {
          downloadRecording(media, `shipos-source.${extension}`);
        }}>Download source video</button>
        {mode === "exporting" && <button type="button" onClick={() => activeExport.current?.cancel()}>Cancel export</button>}
      </div>
    </>}
    {message && <p role="status">{message}</p>}
  </div>;
}
