import { useEffect, useState } from 'react';
import {
  Box,
  Check,
  Code2,
  FolderOpen,
  Layers,
  ShoppingBag,
  SplitSquareVertical,
} from 'lucide-react';
import { getSizeSpec } from '@configurator/shared';
import {
  ConfiguratorStep,
  PreviewViewMode,
  useConfiguratorStore,
} from '../../store/useConfiguratorStore';
import { usePricingSync } from '../../hooks/usePricingSync';
import { useEmbedMessaging } from '../../hooks/useEmbedMessaging';
import { shopifyApi } from '../../services/shopify/shopifyApi';
import { ThreePreviewCanvas } from '../preview/ThreePreviewCanvas';
import { KonvaSurfaceEditor } from '../editor/KonvaSurfaceEditor';
import { LivePriceSummary } from '../pricing/LivePriceSummary';
import { StepSetup } from '../../features/setup/StepSetup';
import { StepBranding } from '../../features/branding/StepBranding';
import { StepQuote } from '../../features/quote/StepQuote';
import { CartDrawerModal } from '../../features/cart/CartDrawerModal';
import { SavedConfigsModal } from './SavedConfigsModal';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { ToastContainer } from '../common/ToastContainer';
import { formatCurrency } from '../../utils/colorUtils';
import { cn } from '../../utils/cn';
import { Link } from 'react-router-dom';

interface ConfiguratorShellProps {
  embedMode?: boolean;
  embedParentOrigin?: string | null;
}

const STEPS: Array<{ id: ConfiguratorStep; label: string }> = [
  { id: 1, label: 'Setup' },
  { id: 2, label: 'Branding' },
  { id: 3, label: 'Quote & Cart' },
];

export function ConfiguratorShell({
  embedMode = false,
  embedParentOrigin = null,
}: ConfiguratorShellProps) {
  usePricingSync();
  const { emitEvent } = useEmbedMessaging(embedMode, embedParentOrigin);

  const config = useConfiguratorStore((s) => s.config);
  const activeStep = useConfiguratorStore((s) => s.activeStep);
  const previewMode = useConfiguratorStore((s) => s.previewMode);
  const cart = useConfiguratorStore((s) => s.cart);

  const setStep = useConfiguratorStore((s) => s.setStep);
  const setPreviewMode = useConfiguratorStore((s) => s.setPreviewMode);
  const setCart = useConfiguratorStore((s) => s.setCart);
  const setCartOpen = useConfiguratorStore((s) => s.setCartOpen);

  const [savedModalOpen, setSavedModalOpen] = useState(false);

  useEffect(() => {
    shopifyApi
      .getCart()
      .then(setCart)
      .catch(() => {
        // Ignore cart prefetch if backend is offline
      });
  }, [setCart]);

  const sizeSpec = getSizeSpec(config.size);

  const viewTabs: Array<{ id: PreviewViewMode; label: string; icon: typeof Box }> = [
    { id: '3d', label: '3D Preview', icon: Box },
    { id: 'split', label: '2D + 3D Sync', icon: SplitSquareVertical },
    { id: '2d', label: '2D Editor', icon: Layers },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-black text-amber-400">
              E3D
            </div>
            <div>
              <h1 className="font-display text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
                ELAMPARITHI · 3D Canopy Configurator
              </h1>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Design Your Custom Canopy Tent in 3D · Real-time 2D & GLB Sync
              </p>
            </div>
          </div>

          {/* Progress Stepper (Desktop Header) */}
          <nav aria-label="Configurator steps" className="hidden items-center gap-1.5 md:flex">
            {STEPS.map((st, idx) => {
              const active = activeStep === st.id;
              const completed = activeStep > st.id;
              return (
                <div key={st.id} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStep(st.id)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition',
                      active
                        ? 'bg-slate-900 text-white shadow-sm'
                        : completed
                          ? 'bg-amber-100 text-amber-950 hover:bg-amber-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded-full text-[10px]',
                        active
                          ? 'bg-amber-400 text-slate-950'
                          : completed
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-300 text-slate-700',
                      )}
                    >
                      {completed ? <Check className="h-3 w-3" /> : st.id}
                    </span>
                    {st.label}
                  </button>
                  {idx < STEPS.length - 1 && <span className="h-px w-4 bg-slate-300" />}
                </div>
              );
            })}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-2">
            {!embedMode && (
              <Link
                to="/embed-demo"
                className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 lg:inline-flex"
              >
                <Code2 className="h-3.5 w-3.5" />
                Embed Demo
              </Link>
            )}

            <button
              type="button"
              onClick={() => setSavedModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save / Load</span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Cart</span>
              {cart && cart.itemCount > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-extrabold text-slate-950">
                  {cart.itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12">
        {/* LEFT / MAIN AREA: 3D Preview + 2D Surface Editor */}
        <section className="flex flex-col gap-4 lg:col-span-7 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              {viewTabs.map((tab) => {
                const Icon = tab.icon;
                const active = previewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewMode(tab.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition',
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="text-xs font-medium text-slate-500">
              Active Surface:{' '}
              <span className="font-bold uppercase text-slate-800">{config.branding.style}</span> ·{' '}
              {sizeSpec.label}
            </div>
          </div>

          <ErrorBoundary fallbackTitle="3D Preview Error">
            {(previewMode === '3d' || previewMode === 'split') && (
              <ThreePreviewCanvas compact={previewMode === 'split'} />
            )}
          </ErrorBoundary>

          <ErrorBoundary fallbackTitle="2D Editor Error">
            {(previewMode === '2d' || previewMode === 'split') && <KonvaSurfaceEditor />}
          </ErrorBoundary>
        </section>

        {/* RIGHT PANEL: Stepper + Live Price + Step Controls */}
        <aside className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-[4.6rem] flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-panel sm:p-5">
            {/* Mobile / Panel Stepper */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
              {STEPS.map((st) => {
                const active = activeStep === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStep(st.id)}
                    className={cn(
                      'rounded-lg py-2 text-xs font-bold transition',
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900',
                    )}
                  >
                    {st.id}. {st.label}
                  </button>
                );
              })}
            </div>

            <LivePriceSummary />

            <div className="lg:max-h-[calc(100vh-19rem)] lg:overflow-y-auto lg:pr-1">
              {activeStep === 1 && <StepSetup />}
              {activeStep === 2 && <StepBranding />}
              {activeStep === 3 && (
                <StepQuote
                  onAddToCartSuccess={(total) =>
                    emitEvent('ADD_TO_CART', {
                      configurationId: config.id,
                      size: config.size,
                      quantity: config.quantity,
                      total,
                    })
                  }
                  onQuoteSubmitted={(quoteId) =>
                    emitEvent('QUOTE_SUBMITTED', {
                      quoteId,
                      configurationId: config.id,
                    })
                  }
                />
              )}
            </div>
          </div>
        </aside>
      </main>

      {/* Bottom Configuration Summary Bar */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600">
            <span className="font-bold text-slate-900">{sizeSpec.label} Canopy</span>
            <span>
              {config.setupType === 'canopy-frame' ? 'Canopy + Frame' : 'Canopy Only'}
            </span>
            <span>Qty: {config.quantity}</span>
            <span>Style: {config.branding.style}</span>
            <span className="font-mono text-[11px] text-slate-400">ID: {config.id}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-extrabold text-slate-900">
              {formatCurrency(config.pricing.total, config.pricing.currency)}
            </span>
            {activeStep > 1 && (
              <button
                type="button"
                onClick={() => setStep((activeStep - 1) as ConfiguratorStep)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
              >
                Back
              </button>
            )}
            {activeStep < 3 && (
              <button
                type="button"
                onClick={() => setStep((activeStep + 1) as ConfiguratorStep)}
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 font-bold text-white hover:bg-slate-800"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </footer>

      <CartDrawerModal />
      <SavedConfigsModal open={savedModalOpen} onClose={() => setSavedModalOpen(false)} />
      <ToastContainer />
    </div>
  );
}
