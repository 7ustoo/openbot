import type { BillingPaymentDueProduct } from "@openbot/contracts/billing";
import type { BillingDesktopApi } from "@openbot/contracts/ipc";
import { PaymentDueNotice } from "@openbot/ui/features/billing/PaymentDueNotice";
import { currentText } from "@openbot/ui/text";
import { createEffect, createSignal, Show } from "solid-js";
import { actionToast } from "../../action-toast";
import { type DesktopAnalyticsProperties, desktopAnalytics } from "../../analytics";

type PaymentDueCalls = Pick<BillingDesktopApi, "getPaymentDue" | "openPortal">;

const RELOAD_MS = 6 * 60 * 60_000;
const SHOWN_FOCUS_RELOAD_MS = 30_000;

export function PaymentDueBanner(props: { accountId: string; billing: PaymentDueCalls }) {
  const [products, setProducts] = createSignal<readonly BillingPaymentDueProduct[]>([]);
  const [opening, setOpening] = createSignal(false);
  let shownProduct: AnalyticsProduct | null = null;
  let loadedAt = 0;

  createEffect(
    () => ({ accountId: props.accountId, billing: props.billing }),
    ({ accountId, billing }) => {
      setProducts([]);
      shownProduct = null;
      if (!accountId) return;
      let stopped = false;
      const load = async () => {
        loadedAt = Date.now();
        try {
          const due = await billing.getPaymentDue();
          if (stopped) return;
          setProducts(due.products);
          const product = analyticsProduct(due.products);
          if (product && product !== shownProduct) track("shown", product);
          shownProduct = product;
        } catch {}
      };
      const focus = () => {
        const waitMs = shownProduct ? SHOWN_FOCUS_RELOAD_MS : RELOAD_MS;
        if (Date.now() - loadedAt >= waitMs) void load();
      };
      const timer = window.setInterval(() => void load(), RELOAD_MS);
      window.addEventListener("focus", focus);
      void load();
      return () => {
        stopped = true;
        window.clearInterval(timer);
        window.removeEventListener("focus", focus);
      };
    },
  );

  async function updatePayment(): Promise<void> {
    if (opening()) return;
    setOpening(true);
    try {
      await props.billing.openPortal({ flow: "manage" });
      if (shownProduct) track("opened", shownProduct);
      loadedAt = 0;
    } catch (error) {
      const text = currentText();
      actionToast.error(text.errorMessage(error, text.t("billing.portalFailed")));
    } finally {
      setOpening(false);
    }
  }

  return (
    <Show when={products().length > 0}>
      <PaymentDueNotice products={products()} busy={opening()} onUpdatePayment={() => void updatePayment()} />
    </Show>
  );
}

type AnalyticsProduct = DesktopAnalyticsProperties<"payment_due_banner">["product"];

function analyticsProduct(products: readonly BillingPaymentDueProduct[]): AnalyticsProduct | null {
  if (products.length > 1) return "both";
  return products[0] ?? null;
}

function track(action: DesktopAnalyticsProperties<"payment_due_banner">["action"], product: AnalyticsProduct): void {
  desktopAnalytics.track("payment_due_banner", { action, product });
}
