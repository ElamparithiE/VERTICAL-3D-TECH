import { useState } from 'react';
import { CheckCircle2, CreditCard, FileDown, Loader2, ShoppingBag, Trash2, X } from 'lucide-react';
import { ShopifyCheckoutResponse } from '@configurator/shared';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { shopifyApi } from '../../services/shopify/shopifyApi';
import { generateProductionSummaryPdf } from '../../services/pdf/productionPdfGenerator';
import { formatCurrency } from '../../utils/colorUtils';

export function CartDrawerModal() {
  const cart = useConfiguratorStore((s) => s.cart);
  const cartOpen = useConfiguratorStore((s) => s.cartOpen);
  const setCartOpen = useConfiguratorStore((s) => s.setCartOpen);
  const setCart = useConfiguratorStore((s) => s.setCart);
  const pushToast = useConfiguratorStore((s) => s.pushToast);

  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutDone, setCheckoutDone] = useState<ShopifyCheckoutResponse | null>(null);

  if (!cartOpen) return null;

  const handleRemove = async (lineItemId: string) => {
    try {
      const updated = await shopifyApi.removeCartItem(lineItemId);
      setCart(updated);
      pushToast('info', 'Removed item from cart.');
    } catch {
      pushToast('error', 'Failed to remove item.');
    }
  };

  const handleCheckout = async () => {
    setCheckingOut(true);
    try {
      const res = await shopifyApi.checkout({});
      setCheckoutDone(res);
      const emptyCart = await shopifyApi.getCart();
      setCart(emptyCart);
      pushToast('success', `Mock checkout completed (${res.orderNumber}).`);
    } catch {
      pushToast('error', 'Mock checkout failed.');
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Mock Shopify Cart"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-amber-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Shopify Cart Summary</h2>
              <p className="text-[11px] font-medium text-amber-700">
                Mock Storefront Integration Mode
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCartOpen(false);
              setCheckoutDone(null);
            }}
            aria-label="Close cart"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {checkoutDone ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-xs text-emerald-900">
              <div className="flex items-center gap-2 text-sm font-bold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Order Confirmed ({checkoutDone.orderNumber})
              </div>
              <p className="mt-2 leading-relaxed">{checkoutDone.notice}</p>
              <div className="mt-3 rounded-lg bg-white p-3 font-mono text-[11px] text-slate-700">
                <div>Checkout ID: {checkoutDone.checkoutId}</div>
                <div>Total: {formatCurrency(checkoutDone.total, checkoutDone.currency)}</div>
                <div className="truncate">Mock URL: {checkoutDone.mockCheckoutUrl}</div>
              </div>
            </div>
          ) : !cart || cart.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-700">Your cart is empty</p>
              <p className="mt-1 text-xs text-slate-500">
                Configure your tent and click &ldquo;Add to Cart&rdquo; on Step 3.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900">
                {cart.notice}
              </div>

              {cart.items.map((item) => (
                <div
                  key={item.lineItemId}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    {item.previewImageDataUrl && (
                      <img
                        src={item.previewImageDataUrl}
                        alt={item.variantTitle}
                        className="h-16 w-16 rounded-lg border border-slate-200 bg-slate-100 object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-xs font-bold text-slate-900">{item.variantTitle}</h3>
                          <p className="font-mono text-[10px] text-slate-500">
                            SKU: {item.sku} · Qty: {item.quantity}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleRemove(item.lineItemId)}
                          aria-label="Remove item"
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-1 text-sm font-extrabold text-slate-900">
                        {formatCurrency(item.lineTotal, item.currency)}
                      </p>
                    </div>
                  </div>

                  {/* Line Item Properties passed to Shopify */}
                  <div className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 text-[11px]">
                    {item.properties.map((prop) => (
                      <div key={prop.name} className="flex justify-between gap-2">
                        <span className="font-semibold text-slate-500">{prop.name}:</span>
                        <span className="truncate text-right text-slate-800">{prop.value}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => void generateProductionSummaryPdf(item.configurationSnapshot)}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Download Order Production PDF
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart && cart.items.length > 0 && !checkoutDone && (
          <div className="border-t border-slate-200 bg-slate-50 p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Subtotal ({cart.itemCount} item{cart.itemCount > 1 ? 's' : ''})
              </span>
              <span className="font-display text-lg font-extrabold text-slate-900">
                {formatCurrency(cart.subtotal, cart.currency)}
              </span>
            </div>
            <button
              type="button"
              disabled={checkingOut}
              onClick={() => void handleCheckout()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {checkingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              {checkingOut ? 'Processing Mock Checkout...' : 'Proceed to Mock Shopify Checkout'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
