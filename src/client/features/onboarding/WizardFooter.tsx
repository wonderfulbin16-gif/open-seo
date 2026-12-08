import { useLocale } from "@/client/lib/locale";
import type { ReactNode, Ref } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { Btn, btnClass } from "@/client/components/optic";

export function WizardFooter({
  onBack,
  onSkip,
  skipLabel,
  onContinue,
  continueLabel,
  continueDisabled = false,
  continueAction,
  continueRef,
  className,
}: {
  onBack?: () => void;
  onSkip?: () => void;
  skipLabel?: string;
  onContinue?: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
  /** Replaces the continue button; null leaves it out. */
  continueAction?: ReactNode | null;
  continueRef?: Ref<HTMLButtonElement>;
  className?: string;
}) {
  const { t } = useLocale();
  return (
    <div className={cn("o-ob-foot", className)}>
      {onBack ? (
        <Btn
          variant="quiet"
          size="sm"
          className="o-ob-back"
          icon={<ArrowLeftIcon aria-hidden />}
          onClick={onBack}
        >
          {t("Back", "返回")}
        </Btn>
      ) : (
        <span />
      )}
      <div className="o-ob-foot-actions">
        {onSkip ? (
          <Btn variant="quiet" onClick={onSkip}>
            {skipLabel ?? t("Skip", "跳过")}
          </Btn>
        ) : null}
        {continueAction !== undefined ? (
          continueAction
        ) : (
          <button
            ref={continueRef}
            type="button"
            className={btnClass("primary")}
            onClick={onContinue}
            disabled={continueDisabled || !onContinue}
          >
            {continueLabel ?? t("Continue", "继续")}
            <ArrowRightIcon aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
