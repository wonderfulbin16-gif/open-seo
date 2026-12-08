import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import { useLocale } from "@/client/lib/locale";

const LANGUAGES = {
  en: "English",
  "zh-CN": "简体中文",
};

export function LanguageSwitcher({
  className,
  label,
}: {
  className?: string;
  label?: string;
}) {
  const { locale, setLocale, t } = useLocale();

  return (
    <Select
      items={LANGUAGES}
      value={locale}
      onValueChange={(value) => {
        if (value === "en" || value === "zh-CN") setLocale(value);
      }}
    >
      <SelectTrigger
        aria-label={label ?? t("Language", "语言")}
        className={className}
        size="sm"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="en">
          <span lang="en">English</span>
        </SelectItem>
        <SelectItem value="zh-CN">
          <span lang="zh-CN">简体中文</span>
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
