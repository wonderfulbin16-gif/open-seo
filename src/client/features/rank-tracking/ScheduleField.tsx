import { useLocale } from "@/client/lib/locale";
import { useId, useState } from "react";
import { InfoIcon } from "@phosphor-icons/react";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/client/components/ui/field";
import { Input } from "@/client/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";
import {
  WEEKDAYS,
  weekdayLabel,
  browserTimeZoneLabel,
  describeSchedule,
  type LocalScheduleTime,
} from "./scheduleTime";

type Schedule = RankTrackingConfig["scheduleInterval"];

const SCHEDULE_ITEMS: { value: Schedule; label: readonly [string, string] }[] =
  [
    { value: "daily", label: ["Daily", "每天"] },
    { value: "weekly", label: ["Weekly", "每周"] },
    { value: "monthly", label: ["Monthly (end of month)", "每月（月末）"] },
    { value: "manual", label: ["Manual only", "仅手动"] },
  ];

type Props = {
  schedule: Schedule;
  onScheduleChange: (schedule: Schedule) => void;
  scheduleTime: LocalScheduleTime;
  onScheduleTimeChange: (scheduleTime: LocalScheduleTime) => void;
  /** AI visibility pauses tracking instead of offering a manual schedule. */
  allowManual?: boolean;
};

export function ScheduleField({
  schedule,
  onScheduleChange,
  scheduleTime,
  onScheduleTimeChange,
  allowManual = true,
}: Props) {
  const { locale, t } = useLocale();
  const weekdayItems = WEEKDAYS.map((_, index) => ({
    value: index,
    label: weekdayLabel(index, locale),
  }));
  const id = useId();
  const items = allowManual
    ? SCHEDULE_ITEMS
    : SCHEDULE_ITEMS.filter((item) => item.value !== "manual");
  const [showScheduleTime, setShowScheduleTime] = useState(false);

  return (
    <Field>
      <FieldLabel htmlFor={id}>{t("Schedule", "检查计划")}</FieldLabel>
      <Select
        items={items.map((item) => ({ ...item, label: t(...item.label) }))}
        value={schedule}
        onValueChange={(value) => {
          if (value) onScheduleChange(value);
        }}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {t(...item.label)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {schedule !== "manual" && (
        <FieldDescription>
          {describeSchedule(schedule, scheduleTime, locale)}
          {!showScheduleTime && (
            <>
              {" "}
              &middot;{" "}
              <button
                type="button"
                className="o-ws-link"
                onClick={() => setShowScheduleTime(true)}
              >
                {t("change", "更改")}
              </button>
            </>
          )}
        </FieldDescription>
      )}
      {schedule !== "manual" && showScheduleTime && (
        <>
          <div className="flex gap-2">
            {schedule === "weekly" && (
              <Select
                items={weekdayItems}
                value={scheduleTime.weekday}
                onValueChange={(weekday) => {
                  if (weekday !== null) {
                    onScheduleTimeChange({ ...scheduleTime, weekday });
                  }
                }}
              >
                <SelectTrigger aria-label={t("Day of week", "星期几")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {weekdayItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Input
              type="time"
              className="w-auto"
              aria-label={t("Time of day", "检查时间")}
              value={`${String(scheduleTime.hour).padStart(2, "0")}:${String(scheduleTime.minute).padStart(2, "0")}`}
              onChange={(e) => {
                const [hour, minute] = e.target.value.split(":").map(Number);
                // Clearing the field yields "", which has no time to keep.
                if (Number.isNaN(hour) || Number.isNaN(minute)) return;
                onScheduleTimeChange({ ...scheduleTime, hour, minute });
              }}
            />
          </div>
          <FieldDescription>
            {t("In your local timezone: ", "按你的本地时区： ")}
            {browserTimeZoneLabel()}
          </FieldDescription>
        </>
      )}
      {schedule === "daily" && (
        <p className="flex items-start gap-1.5 text-xs text-warning">
          <InfoIcon className="mt-0.5 size-3.5 shrink-0" />
          {t(
            "Daily checks use 7x more credits than weekly",
            "每日检查消耗的积分是每周检查的 7 倍",
          )}
        </p>
      )}
    </Field>
  );
}
