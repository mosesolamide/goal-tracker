"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { AlertIcon, FileIcon, SparklesIcon, UploadIcon } from "@/components/icons";
import { Button, Spinner } from "@/components/ui/button";
import { uploadGoalsPdf, type ActionResult } from "@/lib/actions";
import { MAX_UPLOAD_MB } from "@/lib/config";

type State =
  | { kind: "idle" }
  | { kind: "error"; message: string }
  | { kind: "uploading"; file: File; pct: number }
  | { kind: "reading"; file: File };

function formatSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

export function UploadDropzone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [state, setState] = useState<State>({ kind: "idle" });
  const uploadRef = useRef<Promise<ActionResult> | null>(null);

  // Server actions don't report upload progress, so the bar is only an indication.
  useEffect(() => {
    if (state.kind !== "uploading") return;
    if (state.pct >= 100) {
      const t = setTimeout(() => setState({ kind: "reading", file: state.file }), 200);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setState({ ...state, pct: Math.min(100, state.pct + 20) }), 150);
    return () => clearTimeout(t);
  }, [state]);

  // When the bar finishes, wait for the upload started in accept() to come back.
  useEffect(() => {
    if (state.kind !== "reading" || !uploadRef.current) return;
    let cancelled = false;
    uploadRef.current.then((result) => {
      if (cancelled) return;
      if (result.ok) {
        router.push("/review");
        // Reset so coming back to this page shows the dropzone again.
        setState({ kind: "idle" });
      } else {
        setState({ kind: "error", message: result.error });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [state, router]);

  function accept(file: File | undefined) {
    if (!file) return;
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setState({ kind: "error", message: "That file isn't a PDF. Export your goals as a PDF and try again." });
      return;
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setState({
        kind: "error",
        message: `That PDF is ${formatSize(file.size)}. The limit is ${MAX_UPLOAD_MB} MB — try removing images or splitting it.`,
      });
      return;
    }
    // Start the upload once, here — not in an effect, so it never runs twice.
    const form = new FormData();
    form.set("file", file);
    uploadRef.current = uploadGoalsPdf(form).catch(() => ({
      ok: false,
      error: "The upload didn't go through. Check your connection and try again.",
    }));
    setState({ kind: "uploading", file, pct: 0 });
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    accept(e.dataTransfer.files[0]);
  }

  if (state.kind === "uploading" || state.kind === "reading") {
    const reading = state.kind === "reading";
    return (
      <div className="rounded-card border border-line bg-surface p-8 text-center shadow-card sm:py-10" role="status" aria-live="polite">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
          {reading ? <SparklesIcon size={26} /> : <FileIcon size={26} />}
        </div>
        <p className="mt-4 font-semibold">{reading ? "Reading your goals…" : "Uploading your PDF…"}</p>
        <p className="mt-1 text-sm text-ink-muted">
          {state.file.name} · {formatSize(state.file.size)}
        </p>
        {reading ? (
          <p className="mt-6 inline-flex items-center gap-2 text-sm text-ink-muted">
            <Spinner /> Finding goals, deadlines and milestones. This can take up to a minute.
          </p>
        ) : (
          <div className="mx-auto mt-6 max-w-xs">
            <div
              className="h-2 overflow-hidden rounded-full bg-subtle"
              role="progressbar"
              aria-label="Upload progress"
              aria-valuenow={state.pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${state.pct}%` }} />
            </div>
            <p className="mt-2 text-sm text-ink-muted">{state.pct}%</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center rounded-card border-2 border-dashed px-6 py-12 text-center transition-colors sm:py-14 ${
          dragging ? "border-brand bg-brand-soft" : "border-line bg-surface"
        }`}
      >
        <div className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
          <UploadIcon size={26} />
        </div>
        <p className="mt-4 text-lg font-semibold">
          <span className="hidden sm:inline">Drag your PDF here</span>
          <span className="sm:hidden">Choose your goals PDF</span>
        </p>
        <p className="mt-1 text-sm text-ink-muted">PDF only · up to {MAX_UPLOAD_MB} MB</p>
        <Button className="mt-6" onClick={() => inputRef.current?.click()} icon={<FileIcon size={18} />}>
          Choose a file
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            accept(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {state.kind === "error" && (
        <div role="alert" className="mt-4 flex items-start gap-3 rounded-card bg-danger-soft p-4 text-danger">
          <AlertIcon className="mt-0.5 shrink-0" />
          <p className="text-sm font-medium">{state.message}</p>
        </div>
      )}

      <p className="mt-4 text-center text-sm text-ink-muted">
        No PDF?{" "}
        <Link href="/review" className="font-medium text-brand-ink hover:underline">
          Type your goals in yourself
        </Link>
      </p>
    </div>
  );
}
