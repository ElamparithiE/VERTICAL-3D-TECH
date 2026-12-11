import { useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, AlertCircle } from 'lucide-react';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { formatCurrency } from '../../utils/colorUtils';

export function LivePriceSummary() {
  const pricing = useConfiguratorStore((s) => s.config.pricing);
  const pricingStatus = useConfiguratorStore((s) => s.pricingStatus);
  const pricingError = useConfiguratorStore((s) => s.pricingError);
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Live Estimated Total
            </span>
            {pricingStatus === 'loading' && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
            )}
          </div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="font-display text-xl font-extrabold text-slate-900">
              {formatCurrency(pricing.total, pricing.currency)}
            </span>
            <span className="text-xs text-slate-500">
              ({formatCurrency(pricing.unitPrice, pricing.currency)} / unit × {pricing.quantity})
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          Details
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {pricing.discount > 0 && (
        <p className="mt-1 text-[11px] font-semibold text-emerald-700">
          Includes {pricing.discountPercent}% quantity discount (-
          {formatCurrency(pricing.discount, pricing.currency)})
        </p>
      )}

      {pricingError && (
        <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{pricingError}</span>
        </div>
      )}

      {expanded && pricing.breakdown.length > 0 && (
        <div className="mt-2.5 space-y-1 border-t border-slate-200 pt-2 text-xs">
          {pricing.breakdown.map((item) => (
            <div key={item.code} className="flex items-center justify-between text-slate-600">
              <span className="truncate pr-2">{item.label}</span>
              <span
                className={
                  item.totalAmount < 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-slate-900'
                }
              >
                {item.totalAmount < 0 ? '-' : ''}
                {formatCurrency(Math.abs(item.totalAmount), pricing.currency)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
