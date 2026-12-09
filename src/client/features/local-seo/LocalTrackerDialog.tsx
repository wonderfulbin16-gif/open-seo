import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { revalidateLogic } from "@tanstack/react-form";
import {
  WarningIcon,
  MagnifyingGlassMinusIcon,
  StorefrontIcon,
} from "@phosphor-icons/react";
import { useAppForm } from "@/client/components/form/useAppForm";
import { cleanKeywords } from "@/client/components/KeywordFields";
import { GlassDialog, Spinner } from "@/client/components/optic";
import { usePrewarmSerpLocations } from "@/client/components/usePrewarmSerpLocations";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import {
  MAX_LOCAL_KEYWORD_LENGTH,
  MAX_LOCAL_KEYWORDS,
} from "@/types/schemas/local-seo";
import {
  createLocalTracker,
  lookupLocalBusiness,
} from "@/serverFunctions/local-seo";
import { useProjectMarket } from "@/client/features/projects/useProjectMarket";
import { getIsoCountryCode } from "@/shared/keyword-locations";
import {
  AreaPicker,
  CenterField,
  CityField,
  FieldBlock,
  KeywordList,
} from "./LocalFields";
import { LocalListingSelection, type Listing } from "./LocalListingChoices";
import { plural } from "./LocalParts";
import { LOCAL_AREAS, type LocalArea } from "./localAreas";

export function LocalTrackerDialog({
  projectId,
  onClose,
  onCreated,
}: {
  projectId: string;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const [listing, setListing] = useState<Listing | null>(null);
  return listing ? (
    <TrackerSettings
      projectId={projectId}
      listing={listing}
      onClose={onClose}
      onCreated={onCreated}
    />
  ) : (
    <ListingLookup
      projectId={projectId}
      onClose={onClose}
      onSelect={setListing}
    />
  );
}

function ListingLookup({
  projectId,
  onClose,
  onSelect,
}: {
  projectId: string;
  onClose: () => void;
  onSelect: (listing: Listing) => void;
}) {
  const { t } = useLocale();
  const market = useProjectMarket(projectId);
  const countryCode = market ? getIsoCountryCode(market.locationCode) : "us";
  usePrewarmSerpLocations(countryCode, Boolean(market));
  const [selected, setSelected] = useState(0);
  const lookup = useMutation({
    mutationFn: (data: { query: string; locationName: string }) =>
      lookupLocalBusiness({ data: { projectId, ...data } }),
    // The error shows inside the dialog.
    meta: { errorToast: false },
    // A single match needs no picking, so setup opens straight away.
    onSuccess: (found) => {
      setSelected(0);
      if (found.length === 1) onSelect(found[0]);
    },
  });
  const form = useAppForm({
    defaultValues: { query: "", locationName: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: z.object({
        query: z.string().trim().min(2, "Enter the business name.").max(200),
        locationName: z.string().min(1, "Pick the city the business is in."),
      }),
    },
    onSubmit: async ({ value }) => {
      await lookup.mutateAsync(value).catch(() => undefined);
    },
  });
  const listings = lookup.data && lookup.data.length > 1 ? lookup.data : null;

  if (listings)
    return (
      <LocalListingSelection
        projectId={projectId}
        listings={listings}
        selected={selected}
        onClose={onClose}
        onReset={() => lookup.reset()}
        onSelect={onSelect}
        onSelectedChange={setSelected}
      />
    );

  return (
    <GlassDialog
      className="o-area-local-seo"
      title={t("Add a business", "添加商家")}
      onClose={onClose}
      note={
        lookup.isPending
          ? t(
              "Searching Google Maps. This usually takes a few seconds.",
              "正在搜索 Google 地图，通常需要几秒钟。",
            )
          : undefined
      }
      actions={
        <>
          <button type="button" className="o-btn o-btn-quiet" onClick={onClose}>
            {t("Cancel", "取消")}
          </button>
          <button
            type="submit"
            form="local-business-lookup"
            className="o-btn o-btn-primary"
            disabled={lookup.isPending}
          >
            {lookup.isPending ? <Spinner size="xs" /> : null}
            {t("Find listing", "查找商家信息")}
          </button>
        </>
      }
    >
      <form.AppForm>
        <form.Form id="local-business-lookup" className="o-ls-form">
          <form.Field name="query">
            {(field) => {
              const error = field.state.meta.errors[0]?.message;
              return (
                <FieldBlock
                  label={t("Business name", "商家名称")}
                  htmlFor="local-business-name"
                  error={error}
                >
                  <div
                    className="o-field"
                    data-invalid={error ? "" : undefined}
                  >
                    <StorefrontIcon aria-hidden />
                    <input
                      id="local-business-name"
                      autoFocus
                      autoComplete="off"
                      placeholder="e.g. Joe's Pizza"
                      value={field.state.value}
                      aria-invalid={Boolean(error)}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                    />
                  </div>
                </FieldBlock>
              );
            }}
          </form.Field>
          <form.Field name="locationName">
            {(field) => (
              <CityField
                value={field.state.value || undefined}
                onChange={(next) => field.handleChange(next ?? "")}
                countryCode={countryCode}
                error={field.state.meta.errors[0]?.message}
              />
            )}
          </form.Field>
        </form.Form>
      </form.AppForm>
      {lookup.isError ? (
        <p className="o-error-strip o-ls-strip" role="alert">
          <WarningIcon aria-hidden />
          <span>
            <b>{t("Couldn't look up this business.", "无法查询此商家。")}</b>{" "}
            {getStandardErrorMessage(
              lookup.error,
              t("Please try again in a moment.", "请稍后重试。"),
            )}
          </span>
        </p>
      ) : null}
      {lookup.isSuccess && lookup.data.length === 0 ? (
        <p className="o-notice o-ls-strip">
          <MagnifyingGlassMinusIcon aria-hidden />
          <span>
            {t(
              "No Google Maps listing found. Check that the name matches the listing and the city is right.",
              "未找到 Google 地图商家。请检查名称是否与商家信息一致，城市是否正确。",
            )}
          </span>
        </p>
      ) : null}
    </GlassDialog>
  );
}

function TrackerSettings({
  projectId,
  listing,
  onClose,
  onCreated,
}: {
  projectId: string;
  listing: Listing;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const { t } = useLocale();
  const { business, suggestedKeywords } = listing;
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: (input: Parameters<typeof createLocalTracker>[0]["data"]) =>
      createLocalTracker({ data: input }),
    // The error shows inside the dialog.
    meta: { errorToast: false },
    onSuccess: (tracker) => {
      void queryClient.invalidateQueries({ queryKey: ["localSeo", projectId] });
      onCreated(tracker.id);
    },
  });
  const form = useAppForm({
    defaultValues: {
      keywords: suggestedKeywords.length ? suggestedKeywords : [""],
      area: "town" as LocalArea,
      center: { latitude: business.latitude, longitude: business.longitude },
    },
    onSubmit: async ({ value }) => {
      const area = LOCAL_AREAS[value.area];
      await create
        .mutateAsync({
          projectId,
          // The tracker's coordinates are the grid's center.
          business: { ...business, ...value.center },
          keywords: cleanKeywords(value.keywords),
          gridSize: area.gridSize,
          spacingKm: area.spacingKm,
        })
        .catch(() => undefined);
    },
  });
  return (
    <GlassDialog
      className="o-area-local-seo"
      size="wide"
      title={t("Set up tracking", "设置跟踪")}
      description={
        <>
          <b className="o-ls-biz-name">{business.title}</b>
          {business.address ? ` · ${business.address}` : null}
        </>
      }
      onClose={onClose}
      busy={create.isPending}
      note={
        <form.Subscribe
          selector={(state) => ({
            keywords: cleanKeywords(state.values.keywords).length,
            points: LOCAL_AREAS[state.values.area].gridSize ** 2,
          })}
        >
          {({ keywords, points }) =>
            keywords
              ? `Each check runs ${plural(keywords, "keyword")} × ${points} points = ${plural(keywords * points, "search", "searches")}.`
              : "Add keywords now or later. Nothing is checked until you run a check."
          }
        </form.Subscribe>
      }
      actions={
        <>
          <button
            type="button"
            className="o-btn o-btn-quiet"
            disabled={create.isPending}
            onClick={onClose}
          >
            {t("Cancel", "取消")}
          </button>
          <button
            type="submit"
            form="local-tracker-settings"
            className="o-btn o-btn-primary"
            disabled={create.isPending}
          >
            {create.isPending ? <Spinner size="xs" /> : null}
            {t("Save business", "保存商家")}
          </button>
        </>
      }
    >
      <form.AppForm>
        <form.Form id="local-tracker-settings" className="o-ls-setup">
          <div className="o-ls-setup-col">
            <form.Field name="keywords">
              {(field) => (
                <KeywordList
                  label={t("Keywords to track", "要跟踪的关键词")}
                  placeholder="e.g. pizza delivery"
                  description={t(
                    "The searches customers use to find this business.",
                    "客户查找此商家时使用的搜索词。",
                  )}
                  max={MAX_LOCAL_KEYWORDS}
                  maxLength={MAX_LOCAL_KEYWORD_LENGTH}
                  value={field.state.value}
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
          </div>
          <div className="o-ls-setup-col">
            <form.Field name="area">
              {(field) => (
                <AreaPicker
                  value={field.state.value}
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
            <form.Subscribe selector={(state) => state.values.area}>
              {(area) => (
                <form.Field name="center">
                  {(field) => (
                    <CenterField
                      projectId={projectId}
                      center={field.state.value}
                      grid={LOCAL_AREAS[area]}
                      onChange={field.handleChange}
                      note={
                        business.address
                          ? undefined
                          : t(
                              "This listing has no public address, so Google's location for it may differ.",
                              "该商家没有公开地址，Google 显示的位置可能有偏差。",
                            )
                      }
                    />
                  )}
                </form.Field>
              )}
            </form.Subscribe>
          </div>
        </form.Form>
      </form.AppForm>
      {create.isError ? (
        <p className="o-error-strip o-ls-strip" role="alert">
          <WarningIcon aria-hidden />
          <span>
            {getStandardErrorMessage(
              create.error,
              t("Could not save this business.", "无法保存此商家。"),
            )}
          </span>
        </p>
      ) : null}
    </GlassDialog>
  );
}
