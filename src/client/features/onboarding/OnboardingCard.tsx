import { useLocale } from "@/client/lib/locale";
import type { ReactNode } from "react";
import { Panel } from "@/client/components/optic";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/client/components/ui/tooltip";

export function OnboardingCard({
  step,
  steps,
  onStepChange,
  disabled,
  children,
}: {
  step: number;
  steps: string[];
  onStepChange: (index: number) => void;
  disabled: boolean;
  children: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <div className="w-full max-w-xl py-8">
      <div className="o-ob-brand">
        <img src="/transparent-logo.png" alt="" />
        OpenSEO
      </div>
      <Panel as="main" className="o-ob-card">
        <nav
          className="o-ob-steps"
          aria-label={t("Onboarding steps", "入门设置步骤")}
        >
          {steps.map((label, index) => (
            <Tooltip key={label}>
              <TooltipTrigger
                render={<button type="button" />}
                aria-label={t(
                  `Step ${index + 1}: ${label}`,
                  `第 ${index + 1} 步：${label}`,
                )}
                aria-current={index === step - 1 ? "step" : undefined}
                disabled={disabled}
                onClick={() => onStepChange(index)}
              >
                <span />
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          ))}
        </nav>
        {children}
      </Panel>
    </div>
  );
}
