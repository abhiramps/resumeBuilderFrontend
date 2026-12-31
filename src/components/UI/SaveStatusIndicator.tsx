import React from "react";
import { AlertCircle, Check, Loader2, RefreshCw } from "lucide-react";
import type { AppApiError } from "../../utils/apiError";
import { humanizeValidationMessage } from "../../utils/errorMessages";

export type SaveStatus = "saved" | "saving" | "unsaved" | "error";

export interface SaveStatusIndicatorProps {
  isSaving?: boolean;
  hasError?: boolean;
  status?: SaveStatus;
  errorMessage?: string | null;
  saveError?: AppApiError | null;
  onRetry?: () => void;
  onShowDetails?: () => void;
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
  onShowDetails,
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
    const isValidationError = saveError?.code === "VALIDATION_ERROR";
    const shortReason = saveError?.isNetworkError
      ? "Offline — saved locally"
      : saveError?.isTimeout
      ? "Save timed out"
      : saveError?.code === "PREMIUM_TEMPLATE_REQUIRED"
      ? "Pro template required"
      : isValidationError
      ? "Not saved — invalid input"
      : "Save failed";
    const rawDetail = saveError?.message || errorMessage || "";
    const fullDetail =
      (rawDetail ? humanizeValidationMessage(rawDetail) : "") ||
      "Changes are backed up locally. Click Retry to save.";

    return (
      <div
        className="flex items-center gap-1.5 text-danger min-w-0 max-w-full overflow-hidden"
        role="alert"
        title={fullDetail}
      >
        {onShowDetails ? (
          <button
            type="button"
            onClick={onShowDetails}
            className="inline-flex items-center gap-1 text-[12px] font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger rounded text-left min-w-0 overflow-hidden"
          >
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">{shortReason}</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold min-w-0 overflow-hidden">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">{shortReason}</span>
          </span>
        )}
        {onRetry && !isValidationError && (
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
      <div className="flex items-center gap-1.5 text-warning min-w-0 max-w-full overflow-hidden" role="status">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold min-w-0 overflow-hidden">
          <span className="w-1.5 h-1.5 bg-warning rounded-full flex-shrink-0" />
          <span className="truncate">Unsaved changes</span>
        </span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-[12px] font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1 flex-shrink-0"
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
