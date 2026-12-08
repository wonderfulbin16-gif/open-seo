import { useLocale } from "@/client/lib/locale";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { revalidateLogic, useStore } from "@tanstack/react-form";
import { Seg, Spinner } from "@/client/components/optic";
import { useAppForm } from "@/client/components/form/useAppForm";
import { LocationChipSelect } from "@/client/components/LocationSelect";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/client/components/ui/dialog";
import type { ProjectMarket } from "@/client/features/projects/types";
import { getLanguageCode } from "@/client/features/keywords/locations";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { getFieldError } from "@/client/lib/forms";
import { getIsoCountryCode } from "@/shared/keyword-locations";
import { domainField, normalizeDomain } from "@/types/schemas/domain";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";
import { withBrowserTimeZone } from "../scheduleTime";
import {
  useSaveConfigMutations,
  type SaveConfigInput,
} from "../useSaveConfigMutations";
import { SuggestionStep } from "./SuggestionStep";
import {
  buildTrackerFormDefaults,
  CopyKeywordsRow,
  CostEstimate,
  LockedMarketRow,
} from "./TrackerFormCost";
import {
  DomainInputRow,
  FieldRow,
  SelectRow,
  DEPTH_ITEMS,
  LANGUAGE_ITEMS,
  validate,
  ScheduleRow,
  TargetingField,
  type FormValues,
} from "./TrackerFormFields";

type Props = {
  projectId: string;
  existingConfig?: RankTrackingConfig | null;
  /** Source tracker when adding another location for the same domain. */
  addLocationFrom?: {
    config: RankTrackingConfig;
    keywordCount: number;
  } | null;
  onClose: () => void;
  onSaved: (createdConfigId?: string) => void;
  onConfigCreated?: () => void;
  /** Switch from edit settings into the add-location dialog for this domain. */
  onAddLocation?: () => void;
};

/**
 * Add a domain to track, add another location for a domain, or change a
 * tracker. A new domain starts from the project's market and then offers the
 * keywords the site already ranks for.
 */
export function TrackerFormDialog(props: Props) {
  const { t } = useLocale();
  const { projectId, existingConfig, addLocationFrom, onClose } = props;
  const projectsQuery = useQuery({
    ...projectsQueryOptions(),
    enabled: !existingConfig && !addLocationFrom,
  });
  const initialMarket =
    existingConfig ??
    addLocationFrom?.config ??
    projectsQuery.data?.find((project) => project.id === projectId);

  if (!initialMarket) {
    return (
      <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
        <DialogContent className="o-area-rank-tracking rt-dialog gap-0 p-6 sm:max-w-lg">
          <DialogTitle className="o-sr">
            {t("Add domain", "添加域名")}
          </DialogTitle>
          <div className="rt-form-wait">
            {projectsQuery.isPending ? (
              <Spinner label={t("Loading the project", "正在加载项目")} />
            ) : (
              <>
                <p>
                  {getStandardErrorMessage(
                    projectsQuery.error,
                    "Couldn't load the project.",
                  )}
                </p>
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  disabled={projectsQuery.isFetching}
                  onClick={() => void projectsQuery.refetch()}
                >
                  {t("Try again", "重试")}
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  }
  return <TrackerForm {...props} initialMarket={initialMarket} />;
}

function TrackerForm({
  projectId,
  existingConfig,
  addLocationFrom,
  initialMarket,
  onClose,
  onSaved,
  onConfigCreated,
  onAddLocation,
}: Props & { initialMarket: ProjectMarket }) {
  const { t } = useLocale();
  const id = useId();
  const isEdit = !!existingConfig;
  const isAddLocation = !isEdit && !!addLocationFrom;
  const sourceConfig = addLocationFrom?.config ?? null;
  const sourceKeywordCount = addLocationFrom?.keywordCount ?? 0;
  const [createdConfigId, setCreatedConfigId] = useState<string>();
  const [copyKeywords, setCopyKeywords] = useState(
    isAddLocation && sourceKeywordCount > 0,
  );
  // An untouched edit leaves the stored run time alone; anything that changes
  // the schedule sends the time on screen so it is the one that gets saved.
  const [scheduleTimeEdited, setScheduleTimeEdited] = useState(false);
  const [showTime, setShowTime] = useState(false);

  const { createMutation, updateMutation } = useSaveConfigMutations({
    projectId,
    existingConfig,
    isAddLocation,
    onCreated: (configId, { copiedFromSource }) => {
      onConfigCreated?.();
      if (copiedFromSource) return onSaved(configId);
      setCreatedConfigId(configId);
    },
    onUpdated: () => onSaved(),
  });

  // Built once: the schedule default is random, and new default values would
  // reset the form on every render.
  const [defaultValues] = useState<FormValues>(() =>
    buildTrackerFormDefaults({ existingConfig, sourceConfig, initialMarket }),
  );

  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: ({ value }) => validate(value) },
    onSubmit: async ({ value, formApi }) => {
      const domain = domainField.parse(value.domain);
      formApi.setFieldValue("domain", domain);
      const sendScheduleTime =
        value.schedule !== "manual" &&
        (!existingConfig ||
          scheduleTimeEdited ||
          value.schedule !== existingConfig.scheduleInterval);
      const input: SaveConfigInput = {
        ...value,
        domain,
        scheduleTime: sendScheduleTime
          ? withBrowserTimeZone(value.scheduleTime)
          : undefined,
        copyKeywordsFromConfigId:
          isAddLocation && copyKeywords && sourceConfig
            ? sourceConfig.id
            : undefined,
      };
      await (isEdit
        ? updateMutation.mutateAsync(input)
        : createMutation.mutateAsync(input));
    },
  });
  const values = useStore(form.store, (state) => state.values);
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const closeKeywordStep = () => onSaved(createdConfigId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (open || isSubmitting) return;
        if (createdConfigId) closeKeywordStep();
        else onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className={`o-area-rank-tracking rt-dialog rt-form-dialog gap-0 p-0 ${createdConfigId ? "sm:max-w-3xl" : "sm:max-w-[560px]"}`}
      >
        {createdConfigId ? (
          <SuggestionStep
            configId={createdConfigId}
            projectId={projectId}
            domain={values.domain}
            locationCode={values.locationCode}
            onDone={onSaved}
            onClose={closeKeywordStep}
          />
        ) : (
          <form.AppForm>
            <form.Form className="rt-form rt-tracker-form">
              <header className="rt-form-head">
                <DialogTitle>
                  {isEdit
                    ? t("Tracker settings", "跟踪设置")
                    : isAddLocation
                      ? t("Add a location", "添加位置")
                      : t("Add a domain to track", "添加要跟踪的域名")}
                </DialogTitle>
                <DialogDescription className="o-dialog-body">
                  {isEdit
                    ? `Changes apply from the next check of ${existingConfig.domain}.`
                    : isAddLocation && sourceConfig
                      ? `Track ${sourceConfig.domain} in another city or country.`
                      : t(
                          "You choose the keywords next.",
                          "下一步选择关键词。",
                        )}
                </DialogDescription>
              </header>

              <div className="rt-form-body">
                {!isAddLocation ? (
                  <form.Field
                    name="domain"
                    listeners={{
                      onBlur: ({ value }) => {
                        try {
                          form.setFieldValue("domain", normalizeDomain(value), {
                            dontValidate: true,
                          });
                        } catch {
                          // Keep invalid partial input editable; submit shows the error.
                        }
                      },
                    }}
                  >
                    {(field) => (
                      <DomainInputRow
                        id={`${id}-domain`}
                        value={field.state.value}
                        error={getFieldError(field.state.meta.errors)}
                        autoFocus={!isEdit}
                        onChange={field.handleChange}
                        onBlur={field.handleBlur}
                      />
                    )}
                  </form.Field>
                ) : null}

                {isEdit ? (
                  <LockedMarketRow
                    config={existingConfig}
                    onAddLocation={onAddLocation}
                  />
                ) : (
                  <>
                    <div className="rt-form-pair">
                      <FieldRow
                        label={t("Country", "国家或地区")}
                        htmlFor={`${id}-country`}
                      >
                        <LocationChipSelect
                          value={values.locationCode}
                          onChange={(locationCode) => {
                            form.setFieldValue("locationCode", locationCode);
                            form.setFieldValue(
                              "languageCode",
                              getLanguageCode(locationCode),
                            );
                            // A picked city belongs to the previous country.
                            form.setFieldValue("locationName", undefined);
                          }}
                          trigger={
                            <button
                              type="button"
                              id={`${id}-country`}
                              className="rt-select-btn"
                            />
                          }
                        />
                      </FieldRow>
                      <form.Field name="languageCode">
                        {(field) => (
                          <SelectRow
                            label={t("Language", "语言")}
                            id={`${id}-language`}
                            items={LANGUAGE_ITEMS}
                            value={field.state.value}
                            onChange={field.handleChange}
                          />
                        )}
                      </form.Field>
                    </div>

                    <form.Field name="locationName">
                      {(field) => (
                        <TargetingField
                          mode={values.targetingMode}
                          onMode={(mode) => {
                            form.setFieldValue("targetingMode", mode);
                            if (mode === "national")
                              field.handleChange(undefined);
                          }}
                          locationName={field.state.value}
                          onLocationName={field.handleChange}
                          countryCode={getIsoCountryCode(values.locationCode)}
                          error={
                            getFieldError(field.state.meta.errors) ?? undefined
                          }
                        />
                      )}
                    </form.Field>
                  </>
                )}

                <form.Field name="devices">
                  {(field) => (
                    <FieldRow
                      label={t("Devices", "设备")}
                      hint={
                        field.state.value === "both"
                          ? "Checking both devices uses twice the credits per keyword."
                          : undefined
                      }
                    >
                      <Seg
                        block
                        label={t("Devices", "设备")}
                        value={field.state.value}
                        onChange={(value) => field.handleChange(value)}
                        options={[
                          { value: "mobile", label: t("Mobile", "移动端") },
                          { value: "desktop", label: t("Desktop", "桌面端") },
                          { value: "both", label: t("Both", "两种设备") },
                        ]}
                      />
                    </FieldRow>
                  )}
                </form.Field>

                <ScheduleRow
                  schedule={values.schedule}
                  onSchedule={(schedule) =>
                    form.setFieldValue("schedule", schedule)
                  }
                  time={values.scheduleTime}
                  onTime={(time) => {
                    form.setFieldValue("scheduleTime", time);
                    setScheduleTimeEdited(true);
                  }}
                  showTime={showTime}
                  onShowTime={() => setShowTime(true)}
                />

                <form.Field name="serpDepth">
                  {(field) => (
                    <SelectRow
                      label={t("Search depth", "搜索深度")}
                      id={`${id}-depth`}
                      items={DEPTH_ITEMS}
                      value={field.state.value}
                      onChange={field.handleChange}
                      hint="Ten pages cost about 8× as much as one."
                    />
                  )}
                </form.Field>

                {isAddLocation && sourceConfig && sourceKeywordCount > 0 ? (
                  <CopyKeywordsRow
                    sourceConfig={sourceConfig}
                    keywordCount={sourceKeywordCount}
                    checked={copyKeywords}
                    onChange={setCopyKeywords}
                  />
                ) : null}

                <CostEstimate
                  devices={values.devices}
                  serpDepth={values.serpDepth}
                  schedule={values.schedule}
                  keywordCount={
                    isAddLocation && copyKeywords
                      ? sourceKeywordCount
                      : undefined
                  }
                />
              </div>

              <footer className="rt-form-foot">
                <button
                  type="button"
                  className="o-btn o-btn-quiet"
                  onClick={onClose}
                  disabled={isSubmitting}
                >
                  {t("Cancel", "取消")}
                </button>
                <button
                  type="submit"
                  className="o-btn o-btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? <Spinner size="xs" /> : null}
                  {isEdit
                    ? t("Save changes", "保存更改")
                    : isAddLocation
                      ? t("Add location", "添加位置")
                      : t("Add domain", "添加域名")}
                </button>
              </footer>
            </form.Form>
          </form.AppForm>
        )}
      </DialogContent>
    </Dialog>
  );
}
