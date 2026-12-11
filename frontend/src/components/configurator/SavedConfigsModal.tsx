import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { Download, FolderOpen, Save, Upload, X } from 'lucide-react';
import { ConfigurationData } from '@configurator/shared';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { configuratorApi } from '../../services/api/configuratorApi';
import { formatCurrency } from '../../utils/colorUtils';

interface SavedConfigsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SavedConfigsModal({ open, onClose }: SavedConfigsModalProps) {
  const config = useConfiguratorStore((s) => s.config);
  const loadConfiguration = useConfiguratorStore((s) => s.loadConfiguration);
  const exportConfigurationJson = useConfiguratorStore((s) => s.exportConfigurationJson);
  const importConfigurationJson = useConfiguratorStore((s) => s.importConfigurationJson);
  const pushToast = useConfiguratorStore((s) => s.pushToast);

  const [savedList, setSavedList] = useState<ConfigurationData[]>([]);
  const [loading, setLoading] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    configuratorApi
      .listConfigurations()
      .then((res) => setSavedList(res.configurations))
      .catch(() => setSavedList([]))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  const handleSaveCurrent = async () => {
    try {
      const res = await configuratorApi.saveConfiguration(config);
      setSavedList((prev) => [
        res.configuration,
        ...prev.filter((item) => item.id !== res.configuration.id),
      ]);
      pushToast('success', `Saved configuration ${res.configuration.id}.`);
    } catch {
      pushToast('error', 'Unable to save configuration to server.');
    }
  };

  const handleExportJson = () => {
    const json = exportConfigurationJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `canopy-config-${config.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', 'Exported configuration JSON.');
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importConfigurationJson(text);
    if (res.ok) {
      pushToast('success', 'Imported and restored configuration.');
      onClose();
    } else {
      pushToast('error', res.error || 'Invalid JSON configuration.');
    }
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-5 w-5 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Save, Restore & JSON Export/Import
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleSaveCurrent()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 font-bold text-white hover:bg-slate-800"
            >
              <Save className="h-3.5 w-3.5" />
              Save Current ({config.id})
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportJson(e)}
              className="hidden"
            />
          </div>

          <div className="border-t border-slate-200 pt-3">
            <h3 className="mb-2 font-bold uppercase tracking-wider text-slate-500">
              Saved Backend Configurations
            </h3>
            {loading ? (
              <p className="py-4 text-center text-slate-500">Loading saved designs...</p>
            ) : savedList.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-slate-400">
                No configurations saved on server yet. Click &ldquo;Save Current&rdquo; above.
              </p>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto">
                {savedList.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {item.id} · {item.size} ({item.branding.style})
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.branding.text || 'No text'} · Total:{' '}
                        {formatCurrency(item.pricing.total, item.pricing.currency)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        loadConfiguration(item);
                        pushToast('success', `Restored ${item.id}.`);
                        onClose();
                      }}
                      className="rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-amber-400"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
