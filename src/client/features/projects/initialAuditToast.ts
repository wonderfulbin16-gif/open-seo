import { toast } from "sonner";
import { getStandardErrorMessage } from "@/client/lib/error-messages";

/** Tells the user whether saving a website started its first site scan. */
export function toastInitialAudit(
  initialAudit:
    | { status: "started" | "pending" }
    | { status: "unavailable"; code: string }
    | null,
  t: (english: string, chinese: string) => string = (english) => english,
) {
  if (initialAudit?.status === "unavailable")
    toast.warning(
      t(
        "Website saved. The first scan could not start.",
        "网站已保存，但无法开始首次扫描。",
      ),
      {
        description: getStandardErrorMessage(new Error(initialAudit.code)),
      },
    );
  else if (initialAudit?.status === "started")
    toast.success(
      t("Your 50-page site scan is running", "正在扫描网站的 50 个页面"),
    );
}
