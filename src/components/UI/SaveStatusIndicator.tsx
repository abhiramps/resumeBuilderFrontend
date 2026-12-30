import React from "react";
import { AlertCircle, Check, Loader2, RefreshCw } from "lucide-react";
import type { AppApiError } from "../../utils/apiError";

export type SaveStatus = "saved" | "saving" | "unsaved" | "error";

export interface SaveStatusIndicatorProps {
  isSaving?: boolean;
  hasError?: boolean;
  status?: SaveStatus;
  errorMessage?: string | null;
  saveError?: AppApiError | null;
  onRetry?: () => void;
}

/**
 * Honest, unified save status indicator for the editor header.
 * Surfaces the real reason when a save fails (offline, timeout, validation, or Pro template).
 */
export const SaveStatusIndicator: React.FC<SaveStatusIndicatorProps> = ({
  isSaving = false,
  hasError = false,
  status,
  errorMessage,
  saveError,
  onRetry,
}) => {
  const resolvedStatus: SaveStatus =
    status ?? (isSaving ? "saving" : hasError ? "error" : "saved");

  if (resolvedStatus === "saving") {
    return (
      <div
        className="inline-flex items-center gap-1.5 text-accent"
        role="status"
        aria-live="polite"
      >
        <Loader2 className="w-3 h-3 animate-spin" />
        <span className="text-[12px] font-semibold">Saving…</span>
      </div>
    );
  }

  if (resolvedStatus === "error") {
    const shortReason = saveError?.isNetworkError
      ? "Offline — saved locally"
      : saveError?.isTimeout
      ? "Save timed out"
      : saveError?.code === "PREMIUM_TEMPLATE_REQUIRED"
      ? "Pro template required"
      : "Save failed";
    const fullDetail = saveError?.message || errorMessage || "Changes are backed up locally. Click Retry to save.";

    return (
      <div
        className="inline-flex items-center gap-2 text-danger"
        role="alert"
        title={fullDetail}
      >
        <span className="inline-flex items-center gap-1 text-[12px] font-semibold">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate max-w-[190px] sm:max-w-[260px]">{shortReason}</span>
        </span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1 flex-shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  }

  if (resolvedStatus === "unsaved") {
    return (
      <div className="inline-flex items-center gap-2 text-warning" role="status">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold">
          <span className="w-1.5 h-1.5 bg-warning rounded-full" />
          <span>Unsaved changes</span>
        </span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-[12px] font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1"
          >
            Save
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1 text-success" role="status">
      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
      <span className="text-[12px] font-semibold">Saved</span>
    </div>
  );
};
