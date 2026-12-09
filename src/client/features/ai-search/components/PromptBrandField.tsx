import { useId, useState } from "react";
import { AtIcon, CaretDownIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { useLocale } from "@/client/lib/locale";

/**
 * Optional brand to look for in each answer. Empty reads "Brand"; once set, the
 * name shows and a clear button takes the chevron's place.
 */
export function BrandField({
  value,
  onChange,
  suggestions,
}: {
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const id = useId();
  const set = value.trim() !== "";
  const picks = suggestions.filter(
    (name) => name.toLowerCase() !== value.trim().toLowerCase(),
  );
  return (
    <div className="o-market">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              className={cn(
                "o-btn o-btn-quiet pe-chip min-w-0",
                set ? "pe-chip-set" : "pe-chip-empty",
              )}
              aria-label={
                set
                  ? t(`Highlighted brand: ${value}`, `已高亮品牌：${value}`)
                  : t("Highlight a brand", "高亮品牌")
              }
            />
          }
        >
          <AtIcon aria-hidden />
          <span className="pe-chip-text">
            {set ? value : t("Brand", "品牌")}
          </span>
          {set ? null : <CaretDownIcon aria-hidden />}
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={10}
          className="o-pop pe-pop gap-0"
        >
          <div className="o-pop-h">
            <b>{t("Highlight a brand", "高亮品牌")}</b>
            <span>{t("Optional", "选填")}</span>
          </div>
          <div className="o-pop-field">
            <label className="o-field" htmlFor={id}>
              <AtIcon aria-hidden />
              <input
                id={id}
                value={value}
                placeholder={t(
                  "A brand name, like Ahrefs",
                  "品牌名称，例如 Ahrefs",
                )}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    setOpen(false);
                  }
                }}
              />
            </label>
          </div>
          {picks.length > 0 ? (
            <div className="o-pop-field">
              <span className="o-pop-label">{t("Suggestions", "建议")}</span>
              <div className="pe-picks">
                {picks.map((name, index) => (
                  <button
                    key={name}
                    type="button"
                    className="o-preset"
                    onClick={() => {
                      onChange(name);
                      setOpen(false);
                    }}
                  >
                    {name}
                    {index === 0 && suggestions[0] === name ? (
                      <span className="pe-pick-note">
                        {t("yours", "你的品牌")}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
      {set ? (
        <button
          type="button"
          className="o-clear"
          aria-label={t("Clear brand", "清除品牌")}
          onClick={() => onChange("")}
        >
          <XIcon aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
