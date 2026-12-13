/**
 * Hooks Export Index
 *
 * Centralized exports for all custom hooks
 */

export { useAutoSave } from './useAutoSave';
export { usePDFExport } from './usePDFExport';
export type { PDFExportOptions, UsePDFExportReturn } from './usePDFExport';

// Resume management hooks
export {
  useResume,
  usePublicResume,
  useCreateResume,
  useUpdateResume,
  useDeleteResume,
  useDuplicateResume,
  useShareResume,
  useExportResume,
  useImportResume,
  RESUME_KEYS,
} from './useResume';

// Version management hooks
export {
  useVersions,
  useVersion,
  useCreateVersion,
  useRestoreVersion,
  useCompareVersions,
  useDeleteVersion,
} from './useVersions';

// Sharing and analytics hooks
export {
  usePublicResume as usePublicResumeSharing,
  useResumeAnalytics,
  useShareResume as useShareResumeSharing,
  useUnshareResume,
  useUpdateShareSettings,
} from './useSharing';

// Auth hook (single source of truth via AuthContext)
export { useAuth } from '../contexts/AuthContext';

// Import/Export hooks
export { useImportExport } from './useImportExport';
