import { useLocale } from "@/client/lib/locale";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUpIcon, SquareIcon } from "@phosphor-icons/react";

/**
 * The message bar: the same refracting glass as the search bar, a text area
 * that grows with the message, and one round-cornered button that sends, or
 * stops the running turn.
 */
export function ChatComposer({
  busy,
  onSend,
  onStop,
}: {
  busy: boolean;
  onSend: (text: string) => void;
  /** Cancels the running turn; while busy the send button becomes Stop. */
  onStop: () => void;
}) {
  const { t } = useLocale();
  const [value, setValue] = useState("");

  function submit() {
    const text = value.trim();
    if (!text || busy) return;
    onSend(text);
    setValue("");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit();
  }

  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <form
      className="o-search o-lens o-thick o-cast o-sam-composer"
      data-glass="search"
      onSubmit={handleSubmit}
    >
      <label className="o-q">
        <span className="o-sr">{t("Message SAM", "给 SAM 发消息")}</span>
        <textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKey}
          rows={1}
          placeholder={t(
            "Ask SAM to research, analyze, or track anything…",
            "让 SAM 开展研究、分析或跟踪…",
          )}
        />
      </label>
      <div className="o-search-tools">
        {busy ? (
          <button
            type="button"
            className="o-btn o-btn-secondary o-icon-btn o-sam-send"
            aria-label={t("Stop", "停止")}
            title={t("Stop", "停止")}
            onClick={onStop}
          >
            <SquareIcon aria-hidden />
          </button>
        ) : (
          <button
            type="submit"
            className="o-btn o-btn-primary o-icon-btn o-sam-send"
            aria-label={t("Send message", "发送消息")}
            title={t("Send (Enter)", "发送（Enter）")}
            disabled={!value.trim()}
          >
            <ArrowUpIcon aria-hidden />
          </button>
        )}
      </div>
    </form>
  );
}
