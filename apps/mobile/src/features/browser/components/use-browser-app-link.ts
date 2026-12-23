import { useEffect, useRef } from "react";
import { showWarningAlert } from "@/features/analytics/failure-reports";
import { useText } from "@/shared/lib/text";

export function useBrowserAppLink(noticeId: string | undefined): void {
  const { t } = useText();
  const shown = useRef(new Set<string>());

  useEffect(() => {
    if (!noticeId || shown.current.has(noticeId)) return;
    shown.current.add(noticeId);
    showWarningAlert("browser", t("mobile.browser.appLink.title"), t("mobile.browser.appLink.description"));
  }, [noticeId, t]);
}
