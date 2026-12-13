import React, { useState } from 'react';
import { AlertTriangle, Info, CheckCircle2, Wrench, X } from 'lucide-react';
import { usePublicConfig } from '../../hooks/useTemplates';
import { useAuth } from '../../contexts/AuthContext';

interface AnnouncementBannerConfig {
  enabled?: boolean;
  text?: string;
  type?: 'info' | 'warning' | 'success';
}

/**
 * Displays CMS-controlled Maintenance Mode notice and Announcement Banner
 * loaded from GET /config/public. Admins remain unblocked during maintenance.
 */
export const SystemBanner: React.FC = () => {
  const { data } = usePublicConfig();
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  const settings = data?.settings;
  if (!settings) return null;

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const maintenanceMode = settings.maintenance_mode === true;
  const banner = settings.announcement_banner as AnnouncementBannerConfig | undefined;

  if (maintenanceMode && !isAdmin && !window.location.pathname.startsWith('/login')) {
    return (
      <div className="fixed inset-0 z-[9999] bg-slate-900/95 text-white flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
            <Wrench className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold">Scheduled Maintenance</h1>
          <p className="text-sm text-slate-300">
            ResumeBuildr is currently undergoing scheduled maintenance. Please check back shortly —
            all your resumes are safe.
          </p>
        </div>
      </div>
    );
  }

  if (maintenanceMode && isAdmin) {
    return (
      <div className="bg-amber-600 text-white text-xs font-medium px-4 py-1.5 text-center flex items-center justify-center gap-2">
        <Wrench className="w-3.5 h-3.5" />
        <span>Maintenance Mode is currently ACTIVE (bypassed because you are an admin).</span>
      </div>
    );
  }

  if (!banner?.enabled || !banner.text?.trim() || dismissed) {
    return null;
  }

  const palette =
    banner.type === 'warning'
      ? 'bg-amber-50 text-amber-900 border-amber-200'
      : banner.type === 'success'
      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
      : 'bg-blue-50 text-blue-900 border-blue-200';

  const Icon =
    banner.type === 'warning'
      ? AlertTriangle
      : banner.type === 'success'
      ? CheckCircle2
      : Info;

  return (
    <div className={`border-b px-4 py-2 text-xs sm:text-sm ${palette}`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 mx-auto">
          <Icon className="w-4 h-4 flex-shrink-0" />
          <span className="font-medium">{banner.text}</span>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="p-1 rounded hover:bg-black/5 flex-shrink-0"
          aria-label="Dismiss announcement"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default SystemBanner;
