import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  FileDown,
  Loader2,
  Send,
  ShoppingBag,
} from 'lucide-react';
import {
  CANOPY_PRODUCT_DEFINITION,
  CANOPY_SURFACES,
  QuoteSubmissionResponse,
  SurfaceId,
  getSizeSpec,
  quoteSubmissionSchema,
} from '@configurator/shared';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { formatCurrency } from '../../utils/colorUtils';
import { generateProductionSummaryPdf } from '../../services/pdf/productionPdfGenerator';
import { shopifyApi } from '../../services/shopify/shopifyApi';
import { configuratorApi } from '../../services/api/configuratorApi';
import { getSceneController } from '../../services/three/screenshotCapture';

interface StepQuoteProps {
  onAddToCartSuccess?: (total: number) => void;
  onQuoteSubmitted?: (quoteId: string) => void;
}

export function StepQuote({ onAddToCartSuccess, onQuoteSubmitted }: StepQuoteProps) {
  const config = useConfiguratorStore((s) => s.config);
  const setStep = useConfiguratorStore((s) => s.setStep);
  const setCart = useConfiguratorStore((s) => s.setCart);
  const setCartOpen = useConfiguratorStore((s) => s.setCartOpen);
  const pushToast = useConfiguratorStore((s) => s.pushToast);

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [designNotes, setDesignNotes] = useState(config.branding.customNotes);

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [pdfBusy, setPdfBusy] = useState(false);
  const [cartBusy, setCartBusy] = useState(false);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteConfirmation, setQuoteConfirmation] = useState<QuoteSubmissionResponse | null>(null);

  const sizeSpec = getSizeSpec(config.size);
  const customizedSurfaces = CANOPY_SURFACES.filter(
    (s) => config.surfaces[s.id as SurfaceId].some((e) => e.visible),
  );

  const handleGeneratePdf = async () => {
    setPdfBusy(true);
    try {
      const result = await generateProductionSummaryPdf(config, {
        customerName,
        email,
        phone,
        organization,
        eventDate,
        designNotes,
      });
      pushToast('success', `Downloaded production summary: ${result.fileName}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'PDF generation failed.');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleAddToCart = async () => {
    setCartBusy(true);
    try {
      const previewImageDataUrl = getSceneController()?.captureCurrentView() ?? undefined;
      const variantTitle = `${sizeSpec.label} ${config.setupType === 'canopy-frame' ? 'Canopy + Frame' : 'Canopy Only'}`;
      const cartRes = await shopifyApi.addToCart({
        productId: CANOPY_PRODUCT_DEFINITION.id,
        variantId: `gid://shopify/ProductVariant/${config.size.replace('.', '')}`,
        variantTitle,
        quantity: config.quantity,
        unitPrice: config.pricing.unitPrice,
        totalPrice: config.pricing.total,
        currency: 'USD',
        configurationId: config.id,
        configuration: config,
        designReference: `DES-${config.id}-${config.branding.style.toUpperCase()}`,
        previewImageDataUrl,
      });
      setCart(cartRes);
      setCartOpen(true);
      onAddToCartSuccess?.(config.pricing.total);
      pushToast('success', 'Added configured canopy tent to mock Shopify cart.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to add item to cart.');
    } finally {
      setCartBusy(false);
    }
  };

  const handleSubmitQuote = async (e: FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    const parsed = quoteSubmissionSchema.safeParse({
      configurationId: config.id,
      customerName,
      email,
      phone,
      organization,
      eventDate,
      designNotes,
      configuration: config,
    });

    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        nextErrs[key] = issue.message;
      }
      setFormErrors(nextErrs);
      return;
    }

    setQuoteBusy(true);
    try {
      const previewImageDataUrl = getSceneController()?.captureCurrentView() ?? undefined;
      const response = await configuratorApi.submitQuote({
        ...parsed.data,
        configuration: config,
        previewImageDataUrl,
      });
      setQuoteConfirmation(response);
      onQuoteSubmitted?.(response.quoteId);
      pushToast('success', `Quote ${response.quoteId} submitted to mock CRM.`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Quote submission failed.');
    } finally {
      setQuoteBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Configuration Summary Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="font-bold uppercase tracking-wider text-slate-600">
            Configuration Summary
          </h3>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
            {config.id}
          </span>
        </div>

        <div className="space-y-2 divide-y divide-slate-100">
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="font-bold text-slate-900">
                {sizeSpec.label} ·{' '}
                {config.setupType === 'canopy-frame' ? 'Canopy + Frame' : 'Canopy Only'}
              </p>
              <p className="text-[11px] text-slate-500">
                Walls: Back {config.walls.back}, Left {config.walls.leftSide}, Right{' '}
                {config.walls.rightSide}, Front {config.walls.front} ({config.walls.printType})
              </p>
              <p className="text-[11px] text-slate-500">Quantity: {config.quantity} unit(s)</p>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-900"
            >
              <Edit3 className="h-3 w-3" />
              Edit Setup
            </button>
          </div>

          <div className="flex items-start justify-between pt-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                  <span
                    className="h-3 w-3 rounded-full border border-slate-300"
                    style={{ backgroundColor: config.colors.primary }}
                  />
                  {config.colors.primary}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                  <span
                    className="h-3 w-3 rounded-full border border-slate-300"
                    style={{ backgroundColor: config.colors.secondary }}
                  />
                  {config.colors.secondary}
                </span>
              </div>
              <p className="text-[11px] text-slate-600">
                Style: <span className="font-semibold capitalize">{config.branding.style}</span> (
                {config.branding.variant}) · Text: &ldquo;{config.branding.text || 'None'}&rdquo;
              </p>
              <p className="text-[11px] text-slate-500">
                Logo: {config.branding.logo ? config.branding.logo.name : 'None'} · Customized
                panels: {customizedSurfaces.map((s) => s.shortLabel).join(', ') || 'None'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-900"
            >
              <Edit3 className="h-3 w-3" />
              Edit Branding
            </button>
          </div>
        </div>
      </div>

      {/* Price Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
        <h3 className="mb-2 font-bold uppercase tracking-wider text-slate-600">
          Price Breakdown ({config.pricing.currency})
        </h3>
        <div className="space-y-1">
          {config.pricing.breakdown.map((item) => (
            <div key={item.code} className="flex justify-between text-slate-600">
              <span>{item.label}</span>
              <span className={item.totalAmount < 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-slate-900'}>
                {item.totalAmount < 0 ? '-' : ''}
                {formatCurrency(Math.abs(item.totalAmount), config.pricing.currency)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2">
          <span className="font-bold text-slate-900">
            Total ({config.quantity} × {formatCurrency(config.pricing.unitPrice)})
          </span>
          <span className="font-display text-lg font-extrabold text-slate-900">
            {formatCurrency(config.pricing.total, config.pricing.currency)}
          </span>
        </div>
      </div>

      {/* Primary Action Buttons: PDF + Add to Cart */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void handleGeneratePdf()}
          disabled={pdfBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
        >
          {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
          {pdfBusy ? 'Building PDF...' : 'Download PDF'}
        </button>

        <button
          type="button"
          onClick={() => void handleAddToCart()}
          disabled={cartBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm transition hover:bg-amber-400 disabled:opacity-60"
        >
          {cartBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ShoppingBag className="h-4 w-4" />
          )}
          {cartBusy ? 'Adding...' : 'Add to Cart (Mock Shopify)'}
        </button>
      </div>

      {/* Quote Request Form */}
      {quoteConfirmation ? (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>Quote Request Received — {quoteConfirmation.quoteId}</span>
          </div>
          <p className="mt-1.5 leading-relaxed">{quoteConfirmation.message}</p>
          <p className="mt-1 font-medium text-emerald-800">
            {quoteConfirmation.estimatedTurnaround}
          </p>
          <button
            type="button"
            onClick={() => setQuoteConfirmation(null)}
            className="mt-3 rounded-lg border border-emerald-300 bg-white px-3 py-1 font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            Submit Another Request
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitQuote}
          noValidate
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5"
        >
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Request Artwork Proof & Quote
            </h3>
            <p className="text-[11px] text-slate-500">
              Free artwork proof · No charge until you approve (Mock CRM)
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="quote-name" className="mb-1 block text-[11px] font-semibold text-slate-700">
                Customer Name *
              </label>
              <input
                id="quote-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="ELAMPARITHI"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
              {formErrors.customerName && (
                <p className="mt-0.5 text-[11px] text-red-600">{formErrors.customerName}</p>
              )}
            </div>

            <div>
              <label htmlFor="quote-email" className="mb-1 block text-[11px] font-semibold text-slate-700">
                Email Address *
              </label>
              <input
                id="quote-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elamparithi@company.com"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
              {formErrors.email && (
                <p className="mt-0.5 text-[11px] text-red-600">{formErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="quote-phone" className="mb-1 block text-[11px] font-semibold text-slate-700">
                Phone (optional)
              </label>
              <input
                id="quote-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 012-3456"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="quote-org" className="mb-1 block text-[11px] font-semibold text-slate-700">
                Organization (optional)
              </label>
              <input
                id="quote-org"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="ELAMPARITHI Studio"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="quote-date" className="mb-1 block text-[11px] font-semibold text-slate-700">
                Event Date (optional)
              </label>
              <input
                id="quote-date"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="quote-notes" className="mb-1 block text-[11px] font-semibold text-slate-700">
                Design Notes
              </label>
              <textarea
                id="quote-notes"
                rows={2}
                value={designNotes}
                onChange={(e) => setDesignNotes(e.target.value)}
                placeholder="Any special artwork placement or deadline details..."
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={quoteBusy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {quoteBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {quoteBusy ? 'Submitting Quote...' : 'Request Your Quote'}
          </button>
        </form>
      )}

      <button
        type="button"
        onClick={() => setStep(2)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Branding
      </button>
    </div>
  );
}
