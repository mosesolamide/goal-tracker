import type { Metadata } from "next";
import { CheckIcon } from "@/components/icons";
import { StepIndicator } from "@/components/step-indicator";
import { UploadDropzone } from "@/components/upload-dropzone";
import { MAX_UPLOAD_MB } from "@/lib/config";

export const metadata: Metadata = { title: "Upload your goals" };

const TIPS = [
  "Write each goal on its own line or as a heading",
  'Add a deadline if you have one ("by March" is fine)',
  "Say why it matters. Reminders use it to motivate you",
];

export default function UploadPage() {
  return (
    <div>
      <StepIndicator current={2} />
      <h1 className="mt-8 text-2xl font-semibold tracking-tight sm:text-3xl">Upload your goals</h1>
      <p className="mt-2 text-ink-muted">
        Add the PDF with your goals. We&apos;ll pull out each goal, its deadline and the steps to get
        there. You can edit everything on the next screen.
      </p>

      <div className="mt-8">
        <UploadDropzone />
      </div>

      <div className="mt-8 rounded-card bg-subtle p-5">
        <h2 className="font-semibold">Tips for the best results</h2>
        <ul className="mt-3 space-y-2 text-sm text-ink-muted">
          {TIPS.map((t) => (
            <li key={t} className="flex items-start gap-2">
              <CheckIcon size={18} className="mt-0.5 shrink-0 text-success" />
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-muted">
          PDF only, up to {MAX_UPLOAD_MB} MB. We read your goals from it and don&apos;t keep the
          file. You can delete all your data any time in Settings.
        </p>
      </div>
    </div>
  );
}
