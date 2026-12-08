import { formatRelativeTime } from "@/client/lib/relative-time";
import type { ContextAuthor } from "@/types/schemas/projectContext";

const AUTHOR_LABELS: Record<ContextAuthor, string> = {
  user: "you",
  sam: "SAM",
  mcp: "your AI client",
};

const AUTHOR_LABELS_ZH: Record<ContextAuthor, string> = {
  user: "你",
  sam: "SAM",
  mcp: "你的 AI 客户端",
};

/** "Updated by SAM · 2 hours ago": who last wrote a piece of context. */
export function provenance(
  by: ContextAuthor,
  locale: string,
  at?: string,
): string {
  if (locale === "zh-CN") {
    const author = AUTHOR_LABELS_ZH[by];
    return at
      ? `由${author}更新 · ${formatRelativeTime(at, locale)}`
      : `由${author}添加`;
  }
  return at
    ? `Updated by ${AUTHOR_LABELS[by]} · ${formatRelativeTime(at)}`
    : `Added by ${AUTHOR_LABELS[by]}`;
}
