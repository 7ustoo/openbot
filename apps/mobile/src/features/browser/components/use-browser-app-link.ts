import { useEffect, useRef } from "react";
import { useText } from "@/shared/lib/text";

export function useBrowserAppLink(noticeId: string | undefined, notify: (message: string) => void): void {
  const { t } = useText();
  const seen = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!noticeId || seen.current === noticeId) return;
    seen.current = noticeId;
    notify(t("mobile.browser.notice.appLink"));
  }, [noticeId, notify, t]);
}
