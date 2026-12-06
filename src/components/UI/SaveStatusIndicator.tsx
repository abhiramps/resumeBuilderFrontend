import React from "react";
import { AlertCircle, Check, Loader2 } from "lucide-react";

export type SaveStatus = "saved" | "saving" | "unsaved" | "error";

/**
 * Unified save status indicator for the editor header
 */
export const SaveStatusIndicator: React.FC<{
  isSaving?: boolean;
  hasError?: boolean;
  status?: SaveStatus;
}> = ({ isSaving = false, hasError = false, status }) => {
  const resolvedStatus: SaveStatus =
    status ?? (isSaving ? "saving" : hasError ? "error" : "saved");

  if (resolvedStatus === "saving") {
    return (
      <div className="flex items-center gap-1.5 text-blue-600" role="status" aria-live="polite">
        <Loader2 className="w-3 h-3 animate-spin" />
        <span className="text-[11px] font-medium">Saving...</span>
      </div>
    );
  }

  if (resolvedStatus === "error") {
    return (
      <div className="flex items-center gap-1.5 text-red-600" role="alert">
        <AlertCircle className="w-3 h-3" />
        <span className="text-[11px] font-medium">Save failed</span>
      </div>
    );
  }

  if (resolvedStatus === "unsaved") {
    return (
      <div className="flex items-center gap-1.5 text-amber-600" role="status">
        <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
        <span className="text-[11px] font-medium">Unsaved changes</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 text-emerald-600" role="status">
      <Check className="w-3 h-3" />
      <span className="text-[11px] font-medium">Saved</span>
    </div>
  );
};
