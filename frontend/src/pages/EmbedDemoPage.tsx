import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Code2, Radio } from 'lucide-react';

interface LoggedEvent {
  timestamp: string;
  type: string;
  payload: unknown;
}

export function EmbedDemoPage() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [events, setEvents] = useState<LoggedEvent[]>([]);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const iframeSrc = `/embed/canopy?origin=${encodeURIComponent(origin)}`;

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.origin !== origin) return;
      const data = event.data as { source?: string; type?: string; payload?: unknown };
      if (data?.source === 'canopy-3d-configurator' && data.type) {
        setEvents((prev) => [
          {
            timestamp: new Date().toLocaleTimeString(),
            type: data.type as string,
            payload: data.payload,
          },
          ...prev.slice(0, 14),
        ]);
      }
    };

    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [origin]);

  const sendCommand = (type: string, payload: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage(
      {
        target: 'canopy-3d-configurator',
        type,
        payload,
      },
      origin,
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-6">
      <div className="mx-auto max-w-[1500px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
          <div className="flex items-center gap-3">
            <Code2 className="h-5 w-5 text-amber-600" />
            <div>
              <h1 className="text-sm font-bold text-slate-900">
                Iframe Embedding & Secure postMessage Demo
              </h1>
              <p className="text-xs text-slate-500">
                Host page communicating with <code className="font-mono">/embed/canopy</code> via
                origin-validated postMessage
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => sendCommand('SET_VIEW', { view: 'front' })}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50"
            >
              Parent → Front View
            </button>
            <button
              type="button"
              onClick={() => sendCommand('SET_VIEW', { view: 'top' })}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50"
            >
              Parent → Top View
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Standalone
            </Link>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-panel lg:col-span-9">
            <iframe
              ref={iframeRef}
              title="Embedded Canopy Configurator"
              src={iframeSrc}
              width="100%"
              height="820"
              allow="fullscreen"
              className="block w-full border-0"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-3">
            <div className="mb-3 flex items-center gap-2">
              <Radio className="h-4 w-4 text-emerald-600" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                postMessage Event Log
              </h2>
            </div>
            <div className="max-h-[740px] space-y-2 overflow-y-auto text-[11px]">
              {events.length === 0 ? (
                <p className="text-slate-400">Waiting for configurator events...</p>
              ) : (
                events.map((ev, i) => (
                  <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>{ev.type}</span>
                      <span className="font-normal text-slate-400">{ev.timestamp}</span>
                    </div>
                    <pre className="mt-1 overflow-x-auto text-[10px] text-slate-600">
                      {JSON.stringify(ev.payload, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
