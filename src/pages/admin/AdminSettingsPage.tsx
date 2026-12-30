import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, Settings, ShieldAlert, Sliders, CreditCard, ArrowRight } from 'lucide-react';
import { adminService, AdminSystemSetting } from '../../services/admin.service';
import { TEMPLATE_QUERY_KEYS } from '../../hooks/useTemplates';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { presentError } from '../../utils/errorMessages';

const CATEGORIES = [
  { id: 'general', label: 'General & Maintenance', icon: Settings },
  { id: 'limits', label: 'Usage Limits', icon: Sliders },
  { id: 'features', label: 'Feature Flags', icon: ShieldAlert },
  { id: 'billing', label: 'Billing & Payment Gateways', icon: CreditCard },
] as const;

export const AdminSettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeCategory, setActiveCategory] = useState<string>('general');
  const [draftValues, setDraftValues] = useState<Record<string, any>>({});
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const settingsQuery = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => adminService.listSettings(),
  });

  useEffect(() => {
    if (settingsQuery.data) {
      const map: Record<string, any> = {};
      for (const s of settingsQuery.data) {
        map[s.key] = s.value;
      }
      setDraftValues(map);
      setDirtyKeys(new Set());
    }
  }, [settingsQuery.data]);

  const setField = (key: string, value: any) => {
    setDraftValues((prev) => ({ ...prev, [key]: value }));
    setDirtyKeys((prev) => new Set(prev).add(key));
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const updates = Array.from(dirtyKeys).map((key) => ({
        key,
        value: draftValues[key],
      }));
      return adminService.bulkUpdateSettings(updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
      queryClient.invalidateQueries({ queryKey: TEMPLATE_QUERY_KEYS.publicConfig });
      setDirtyKeys(new Set());
      setFeedback({ type: 'success', message: 'System settings saved successfully.' });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message || 'Failed to save settings.' });
    },
  });

  const visibleSettings = useMemo(
    () => (settingsQuery.data || []).filter((s) => s.category === activeCategory),
    [settingsQuery.data, activeCategory]
  );

  const renderControl = (setting: AdminSystemSetting) => {
    const val = draftValues[setting.key];

    // Special structured control for announcement_banner
    if (setting.key === 'announcement_banner') {
      const banner =
        val && typeof val === 'object'
          ? val
          : { enabled: false, text: '', type: 'info' };

      return (
        <div className="space-y-3 mt-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(banner.enabled)}
              onChange={(e) =>
                setField(setting.key, { ...banner, enabled: e.target.checked })
              }
            />
            Display announcement banner
          </label>
          <input
            type="text"
            value={banner.text || ''}
            onChange={(e) => setField(setting.key, { ...banner, text: e.target.value })}
            placeholder="Announcement message shown across the app..."
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
          />
          <select
            value={banner.type || 'info'}
            onChange={(e) => setField(setting.key, { ...banner, type: e.target.value })}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
          >
            <option value="info">Info (Blue)</option>
            <option value="warning">Warning (Amber)</option>
            <option value="success">Success (Green)</option>
          </select>
        </div>
      );
    }

    if (setting.key === 'active_payment_provider') {
      return (
        <select
          value={String(val ?? 'none')}
          onChange={(e) => setField(setting.key, e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
        >
          <option value="none">None (Disabled)</option>
          <option value="stripe">Stripe (Global)</option>
          <option value="razorpay">Razorpay (India / INR)</option>
          <option value="both">Both (Stripe + Razorpay)</option>
        </select>
      );
    }

    if (setting.key === 'payment_mode') {
      return (
        <select
          value={String(val ?? 'test')}
          onChange={(e) => setField(setting.key, e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
        >
          <option value="test">Test / Sandbox</option>
          <option value="live">Live Production</option>
        </select>
      );
    }

    if (setting.key === 'default_payment_provider') {
      return (
        <select
          value={String(val ?? 'stripe')}
          onChange={(e) => setField(setting.key, e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
        >
          <option value="stripe">Stripe (USD)</option>
          <option value="razorpay">Razorpay (INR)</option>
        </select>
      );
    }

    if (setting.key === 'default_currency') {
      return (
        <select
          value={String(val ?? 'USD')}
          onChange={(e) => setField(setting.key, e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
        >
          <option value="USD">USD ($)</option>
          <option value="INR">INR (₹)</option>
          <option value="EUR">EUR (€)</option>
          <option value="GBP">GBP (£)</option>
        </select>
      );
    }

    if (typeof val === 'boolean') {
      return (
        <button
          type="button"
          onClick={() => setField(setting.key, !val)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            val ? 'bg-blue-600' : 'bg-slate-300'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              val ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      );
    }

    if (typeof val === 'number') {
      return (
        <input
          type="number"
          value={val}
          onChange={(e) => setField(setting.key, Number(e.target.value))}
          className="w-32 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
        />
      );
    }

    return (
      <input
        type="text"
        value={typeof val === 'string' ? val : JSON.stringify(val ?? '')}
        onChange={(e) => setField(setting.key, e.target.value)}
        className="w-full max-w-sm px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
      />
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Settings & Configuration</h1>
          <p className="text-sm text-slate-500 mt-1">
            Control maintenance mode, announcements, free-tier limits, feature flags, and future
            payment gateway routing.
          </p>
        </div>

        <button
          onClick={() => saveMutation.mutate()}
          disabled={dirtyKeys.size === 0 || saveMutation.isPending}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-medium rounded-lg shadow-sm"
        >
          <Save className="w-4 h-4" />
          {saveMutation.isPending
            ? 'Saving...'
            : dirtyKeys.size > 0
            ? `Save ${dirtyKeys.size} Change(s)`
            : 'Saved'}
        </button>
      </div>

      {feedback && (
        <InlineAlert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {settingsQuery.isError && (
        <InlineAlert
          variant="error"
          title="Could not load system settings"
          message={presentError(settingsQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void settingsQuery.refetch(),
          }}
        />
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeCategory === cat.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Settings List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {visibleSettings.map((setting) => (
          <div
            key={setting.key}
            className="p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-900 text-sm">{setting.label}</h3>
                {setting.isPublic && (
                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-sky-50 text-sky-700">
                    Public
                  </span>
                )}
              </div>
              {setting.description && (
                <p className="text-xs text-slate-500 mt-1">{setting.description}</p>
              )}
              <p className="text-[11px] font-mono text-slate-400 mt-1">{setting.key}</p>
            </div>
            <div className="sm:min-w-[220px] flex sm:justify-end">
              <div className="w-full sm:w-auto">{renderControl(setting)}</div>
            </div>
          </div>
        ))}
        {!settingsQuery.isLoading && !settingsQuery.isError && visibleSettings.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-400">
            No settings found in this category. Run <code>npm run prisma:seed</code> on the backend
            to populate default settings.
          </div>
        )}
      </div>

      {activeCategory === 'billing' && (
        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <strong>Gateways &amp; Billing Control Center:</strong> Test live Stripe &amp;
              Razorpay connections, inspect webhook logs, manage subscriptions, and issue refunds.
            </div>
            <Link
              to="/admin/billing"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 flex-shrink-0"
            >
              Open Billing Console
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            <strong>Security Note:</strong> Only non-secret gateway preferences (active provider,
            currency, and plan price IDs) are stored in the database. Keep Stripe/Razorpay API
            secret keys and webhook signing secrets strictly in AWS Lambda environment variables or
            AWS Secrets Manager.
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSettingsPage;
