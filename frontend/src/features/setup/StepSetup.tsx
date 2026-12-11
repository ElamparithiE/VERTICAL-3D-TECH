import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BasePricingCatalogResponse,
  CANOPY_PRODUCT_DEFINITION,
  WallOptionId,
} from '@configurator/shared';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { pricingApi } from '../../services/pricing/pricingApi';
import { formatCurrency } from '../../utils/colorUtils';
import { cn } from '../../utils/cn';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export function StepSetup() {
  const config = useConfiguratorStore((s) => s.config);
  const setSize = useConfiguratorStore((s) => s.setSize);
  const setSetupType = useConfiguratorStore((s) => s.setSetupType);
  const setBackWall = useConfiguratorStore((s) => s.setBackWall);
  const setFrontWall = useConfiguratorStore((s) => s.setFrontWall);
  const setSidesMode = useConfiguratorStore((s) => s.setSidesMode);
  const setUniformSideWalls = useConfiguratorStore((s) => s.setUniformSideWalls);
  const setLeftSideWall = useConfiguratorStore((s) => s.setLeftSideWall);
  const setRightSideWall = useConfiguratorStore((s) => s.setRightSideWall);
  const setWallPrintType = useConfiguratorStore((s) => s.setWallPrintType);
  const setQuantity = useConfiguratorStore((s) => s.setQuantity);
  const setStep = useConfiguratorStore((s) => s.setStep);
  const resetConfiguration = useConfiguratorStore((s) => s.resetConfiguration);

  const [catalog, setCatalog] = useState<BasePricingCatalogResponse | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    pricingApi
      .getBaseCatalog()
      .then(setCatalog)
      .catch(() => {
        // Live calculation endpoint still handles error banners
      });
  }, []);

  const sizePrice = catalog?.sizes[config.size];
  const anyWallsSelected =
    config.walls.back !== 'none' ||
    config.walls.leftSide !== 'none' ||
    config.walls.rightSide !== 'none' ||
    config.walls.front !== 'none';

  return (
    <div className="space-y-6">
      {/* A. Tent Size */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            1. Tent Size
          </h3>
          <span className="text-[11px] font-medium text-slate-500">
            3 exact GLBs + 5 adapted sizes
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {CANOPY_PRODUCT_DEFINITION.sizes.map((size) => {
            const active = config.size === size.sizeId;
            return (
              <button
                key={size.sizeId}
                type="button"
                onClick={() => setSize(size.sizeId)}
                className={cn(
                  'relative flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition',
                  active
                    ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50',
                )}
              >
                <span className="text-xs font-bold">{size.label}</span>
                <span
                  className={cn(
                    'mt-0.5 text-[10px]',
                    active ? 'text-amber-300' : 'text-slate-400',
                  )}
                >
                  {size.mappingMode === 'exact' ? 'Exact GLB' : 'Adapted'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* B. Setup Type */}
      <section>
        <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
          2. Choose Your Setup
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {CANOPY_PRODUCT_DEFINITION.setupTypes.map((opt) => {
            const active = config.setupType === opt.id;
            const modifierLabel =
              opt.id === 'canopy-frame'
                ? sizePrice
                  ? `${formatCurrency(sizePrice.canopyWithFrame)} base`
                  : 'Base price'
                : sizePrice
                  ? `-${formatCurrency(Math.abs(sizePrice.canopyOnlyDelta))}`
                  : 'Frame omitted';

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSetupType(opt.id)}
                className={cn(
                  'flex flex-col justify-between rounded-xl border p-3 text-left transition',
                  active
                    ? 'border-slate-900 bg-amber-50/70 ring-1 ring-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{opt.label}</span>
                  {active && (
                    <span className="rounded-full bg-slate-900 p-0.5 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">{opt.description}</p>
                <span className="mt-2 inline-block text-xs font-bold text-amber-700">
                  {modifierLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* C. Walls */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            3. Walls & Enclosures
          </h3>
          {config.setupType === 'canopy-only' && (
            <span className="text-[11px] font-medium text-amber-700">
              Requires frame to mount in 3D
            </span>
          )}
        </div>

        {/* Back Wall */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Back Wall</label>
          <div className="grid grid-cols-3 gap-2">
            {(['none', 'half', 'full'] as WallOptionId[]).map((opt) => {
              const active = config.walls.back === opt;
              const addPrice =
                opt === 'none'
                  ? '$0'
                  : sizePrice
                    ? `+${formatCurrency(opt === 'half' ? sizePrice.backWallHalf : sizePrice.backWallFull)}`
                    : '+Add';
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setBackWall(opt)}
                  className={cn(
                    'rounded-xl border px-2.5 py-2 text-left transition',
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                  )}
                >
                  <div className="text-xs font-bold capitalize">
                    {opt === 'none' ? 'No Back' : opt === 'half' ? 'Half Wall' : 'Full Wall'}
                  </div>
                  <div
                    className={cn('text-[10px]', active ? 'text-amber-300' : 'text-slate-400')}
                  >
                    {addPrice}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Side Walls */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">Side Walls</label>
            <button
              type="button"
              onClick={() =>
                setSidesMode(config.walls.sidesMode === 'uniform' ? 'independent' : 'uniform')
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800"
            >
              <SlidersHorizontal className="h-3 w-3" />
              {config.walls.sidesMode === 'uniform'
                ? 'Different walls on each side?'
                : 'Use same wall on both sides'}
            </button>
          </div>

          {config.walls.sidesMode === 'uniform' ? (
            <div className="grid grid-cols-3 gap-2">
              {(['none', 'half', 'full'] as WallOptionId[]).map((opt) => {
                const active = config.walls.leftSide === opt && config.walls.rightSide === opt;
                const addPrice =
                  opt === 'none'
                    ? '$0'
                    : sizePrice
                      ? `+${formatCurrency(opt === 'half' ? sizePrice.sideWallPairHalf : sizePrice.sideWallPairFull)}`
                      : '+Add';
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setUniformSideWalls(opt)}
                    className={cn(
                      'rounded-xl border px-2.5 py-2 text-left transition',
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                    )}
                  >
                    <div className="text-xs font-bold capitalize">
                      {opt === 'none' ? 'No Sides' : opt === 'half' ? 'Half Sides' : 'Full Sides'}
                    </div>
                    <div
                      className={cn('text-[10px]', active ? 'text-amber-300' : 'text-slate-400')}
                    >
                      {addPrice}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
              <p className="text-[11px] text-slate-500">
                Left and right as you face the front of the tent.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="mb-1 block text-[11px] font-bold text-slate-700">Left Side</span>
                  <div className="flex flex-col gap-1">
                    {(['none', 'half', 'full'] as WallOptionId[]).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setLeftSideWall(opt)}
                        className={cn(
                          'rounded-lg border px-2 py-1 text-left text-xs font-semibold capitalize',
                          config.walls.leftSide === opt
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700',
                        )}
                      >
                        {opt === 'none' ? 'None' : `${opt} wall`}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="mb-1 block text-[11px] font-bold text-slate-700">
                    Right Side
                  </span>
                  <div className="flex flex-col gap-1">
                    {(['none', 'half', 'full'] as WallOptionId[]).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setRightSideWall(opt)}
                        className={cn(
                          'rounded-lg border px-2 py-1 text-left text-xs font-semibold capitalize',
                          config.walls.rightSide === opt
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700',
                        )}
                      >
                        {opt === 'none' ? 'None' : `${opt} wall`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Front Wall */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Front Wall (Optional)
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['none', 'half', 'full'] as WallOptionId[]).map((opt) => {
              const active = config.walls.front === opt;
              const addPrice =
                opt === 'none'
                  ? '$0'
                  : sizePrice
                    ? `+${formatCurrency(opt === 'half' ? sizePrice.frontWallHalf : sizePrice.frontWallFull)}`
                    : '+Add';
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setFrontWall(opt)}
                  className={cn(
                    'rounded-xl border px-2.5 py-2 text-left transition',
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                  )}
                >
                  <div className="text-xs font-bold capitalize">
                    {opt === 'none' ? 'Open Front' : opt === 'half' ? 'Half Front' : 'Full Front'}
                  </div>
                  <div
                    className={cn('text-[10px]', active ? 'text-amber-300' : 'text-slate-400')}
                  >
                    {addPrice}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Wall Print Type */}
        {anyWallsSelected && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Wall Print Coverage
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'single-sided', label: 'Single-Sided Print' },
                  { id: 'double-sided', label: 'Double-Sided (+45%)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setWallPrintType(item.id)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
                    config.walls.printType === item.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* D. Quantity */}
      <section>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              4. Quantity
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Save 5% on 2+, 10% on 5+, 15% on 10+
            </p>
          </div>
          <div className="flex items-center rounded-xl border border-slate-300 bg-white">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, config.quantity - 1))}
              disabled={config.quantity <= 1}
              aria-label="Decrease quantity"
              className="p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              min={1}
              max={500}
              aria-label="Quantity"
              value={config.quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="w-12 border-x border-slate-200 py-1.5 text-center text-sm font-bold text-slate-900 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setQuantity(config.quantity + 1)}
              aria-label="Increase quantity"
              className="p-2 text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Included Highlights */}
      <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs text-emerald-900">
        <div className="flex items-center gap-1.5 font-bold">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Included with your tent
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-emerald-800">
          Roller bag, anchor stakes & ropes, unlimited full-color dye-sublimation, and a free
          digital artwork proof prior to production.
        </p>
      </div>

      {/* Step Actions */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
        <button
          type="button"
          onClick={() => setStep(2)}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
        >
          Next: Branding
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Configuration?"
        description="This will restore the default 10' × 10' canopy setup and clear custom artwork across all surfaces."
        confirmLabel="Reset Configurator"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetConfiguration();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
