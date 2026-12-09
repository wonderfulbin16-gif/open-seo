import { useLocale } from "@/client/lib/locale";
import { useEffect, useEffectEvent, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRightIcon, CheckIcon } from "@phosphor-icons/react";
import { AgentList } from "./AgentList";
import { ONE_CLICK_INSTALLS } from "./agentInstalls";
import {
  AgentSetupPanel,
  AGENT_SETUP_DESCRIPTION,
  AGENT_SETUP_DESCRIPTION_ZH,
} from "./AgentSetupPanel";
import { getAgentSetupPrompt } from "./agentSetupPrompt";
import { captureClientEvent } from "@/client/lib/posthog";
import { WizardFooter } from "@/client/features/onboarding/WizardFooter";
import { Btn, btnClass } from "@/client/components/optic";
import { getMcpAuthorizedAt } from "@/serverFunctions/onboarding";

/** Last onboarding step. Onboarding finishes when the user clicks Go to
 *  dashboard, or when their agent connects over MCP (the server marks it). */
export function AgentSetup({
  onFinish,
  onBack,
}: {
  onFinish: () => void;
  onBack: () => void;
}) {
  const { t } = useLocale();
  const prompt = getAgentSetupPrompt(window.location.origin);
  const [copied, setCopied] = useState(false);
  // Once the user copies the prompt or opens an agent listing, Go to dashboard
  // becomes the main button.
  const [startedSetup, setStartedSetup] = useState(false);
  // Polls while the tab is visible, so the step moves on within a few seconds
  // of the user returning from their agent.
  const { data } = useQuery({
    queryKey: ["mcpAuthorizedAt"],
    queryFn: () => getMcpAuthorizedAt(),
    // Stop once connected: the step is done and moves on by itself.
    refetchInterval: (query) =>
      query.state.data?.authorizedAt ? false : 3_000,
  });
  const connected = Boolean(data?.authorizedAt);

  // Leave "Connected" on screen briefly before moving on.
  const finish = useEffectEvent(onFinish);
  useEffect(() => {
    if (!connected) return;
    const timer = setTimeout(finish, 1_500);
    return () => clearTimeout(timer);
  }, [connected]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="o-ob-title">{t("Set up your agent", "设置 AI 助手")}</h1>
        <p className="o-ob-lede">
          {t(AGENT_SETUP_DESCRIPTION, AGENT_SETUP_DESCRIPTION_ZH)}
        </p>
        <AgentList />
      </div>
      <AgentSetupPanel
        prompt={prompt}
        copyVariant={startedSetup ? "secondary" : "primary"}
        onCopy={() => {
          setCopied(true);
          setStartedSetup(true);
          captureClientEvent("onboarding:setup_prompt_copy");
        }}
        actions={ONE_CLICK_INSTALLS.map(({ agent, name, href, Icon }) => (
          <a
            key={agent}
            href={href}
            target="_blank"
            rel="noreferrer"
            className={btnClass("secondary", "lg")}
            onClick={() => {
              setStartedSetup(true);
              captureClientEvent("onboarding:add_to_agent_click", { agent });
            }}
          >
            <Icon aria-hidden />
            {/* "Add to" drops on narrow screens so both buttons fit one row. */}
            <span>
              <span className="max-sm:sr-only">{t("Add to ", "添加到 ")}</span>
              {name}
            </span>
          </a>
        ))}
      >
        {connected ? (
          <p role="status" className="o-ob-plugin-ok">
            <CheckIcon aria-hidden />
            {t("Connected", "已连接")}
          </p>
        ) : copied ? (
          <p className="o-ob-plugin-note">
            {t(
              "Paste it into your agent and approve the connection.",
              "将其粘贴到 AI 助手中，然后批准连接。",
            )}
          </p>
        ) : null}
      </AgentSetupPanel>
      <div className="o-ob-agent-foot">
        <WizardFooter
          onBack={onBack}
          continueAction={
            <Btn
              variant={startedSetup ? "primary" : "quiet"}
              onClick={onFinish}
            >
              {t("Go to dashboard", "前往项目概览")}{" "}
              <ArrowRightIcon aria-hidden />
            </Btn>
          }
        />
      </div>
    </div>
  );
}
