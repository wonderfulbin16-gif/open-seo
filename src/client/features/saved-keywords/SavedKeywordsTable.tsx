import { useLocale } from "@/client/lib/locale";
import { Link } from "@tanstack/react-router";
import { CopyIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import {
  copyLines,
  DataGrid,
  Difficulty,
  fmtDecimal,
  fmtInt,
  fmtMoney,
  IntentLabel,
  type GridColumn,
  type GridSort,
} from "@/client/components/optic";
import type { SavedKeywordRow } from "@/types/keywords";
import { TagChip } from "./TagChip";
import { formatFetchedDate, toKeywordIntent } from "./savedKeywordsUtils";

/** Tags a row shows before folding the rest into "+N". */
const ROW_TAG_LIMIT = 2;

const nil = <span className="o-nil">–</span>;

export function SavedKeywordsTable({
  projectId,
  rows,
  sort,
  onSort,
  selected,
  onSelect,
  selectedTagIds,
  onToggleTag,
  showTags,
  compact,
}: {
  projectId: string;
  rows: SavedKeywordRow[];
  sort: GridSort | undefined;
  onSort: (field: string) => void;
  selected: Set<string>;
  onSelect: (next: Set<string>) => void;
  selectedTagIds: string[];
  onToggleTag: (tagId: string) => void;
  /** The project has tags, so the Tags column earns its place. */
  showTags: boolean;
  /** Narrow screens: no hover actions. */
  compact: boolean;
}) {
  const { t } = useLocale();
  const columns: GridColumn<SavedKeywordRow>[] = [
    {
      id: "keyword",
      header: t("Keyword", "关键词"),
      width: "minmax(120px, 340px)",
      sortable: true,
      cell: (row) => (
        <span className="o-kw" title={row.keyword}>
          <span>{row.keyword}</span>
        </span>
      ),
    },
    {
      id: "searchVolume",
      header: t("Volume", "搜索量"),
      width: compact ? "72px" : "88px",
      align: "end",
      sortable: true,
      help: t("Average monthly searches", "平均月搜索量"),
      cell: (row) =>
        row.searchVolume == null ? nil : fmtInt(row.searchVolume),
    },
    {
      id: "keywordDifficulty",
      header: compact ? "KD" : "Difficulty",
      width: compact ? "64px" : "108px",
      align: "end",
      sortable: true,
      help: t(
        "Organic ranking difficulty, 0–100. Higher means harder to reach Google's top 10.",
        "自然搜索排名难度，范围为 0 至 100。数值越高，越难进入 Google 前 10 名。",
      ),
      cell: (row) => <Difficulty value={row.keywordDifficulty} />,
    },
    {
      id: "cpc",
      header: t("CPC", "每次点击费用"),
      width: "76px",
      align: "end",
      sortable: true,
      help: t("Cost per click in USD", "每次点击费用（美元）"),
      hideBelow: 820,
      cell: (row) => (row.cpc == null ? nil : fmtMoney(row.cpc)),
    },
    {
      id: "competition",
      header: t("Competition", "竞争度"),
      width: "108px",
      align: "end",
      sortable: true,
      help: t(
        "Paid-search competition from Google Ads, 0–1. Higher means more advertisers bidding.",
        "Google Ads 的付费搜索竞争度，范围为 0 至 1。数值越高，参与竞价的广告主越多。",
      ),
      hideBelow: 1240,
      cell: (row) =>
        row.competition == null ? nil : fmtDecimal(row.competition),
    },
    {
      id: "intent",
      header: t("Intent", "搜索意图"),
      width: "124px",
      hideBelow: 960,
      cell: (row) => {
        const intent = toKeywordIntent(row.intent);
        return intent === "unknown" ? nil : <IntentLabel intent={intent} />;
      },
    },
    {
      id: "fetchedAt",
      header: t("Updated", "已更新"),
      width: "84px",
      align: "end",
      sortable: true,
      help: t(
        "When volume, difficulty and CPC were last fetched",
        "上次获取搜索量、难度和每次点击费用的时间",
      ),
      hideBelow: 1080,
      cell: (row) =>
        row.fetchedAt == null ? (
          <span className="o-nil" title={t("Not fetched yet", "尚未获取")}>
            –
          </span>
        ) : (
          <span
            className="o-sk-date"
            title={new Date(row.fetchedAt).toLocaleString()}
          >
            {formatFetchedDate(row.fetchedAt)}
          </span>
        ),
    },
    {
      id: "tags",
      header: t("Tags", "标签"),
      width: "minmax(150px, 1fr)",
      hideBelow: 600,
      cell: (row) => (
        <RowTags
          tags={row.tags}
          selectedTagIds={selectedTagIds}
          onToggleTag={onToggleTag}
        />
      ),
    },
  ];

  return (
    <DataGrid
      label={t("Saved keywords", "已保存的关键词")}
      columns={showTags ? columns : columns.filter((c) => c.id !== "tags")}
      rows={rows}
      getRowId={(row) => row.id}
      sort={sort}
      onSort={onSort}
      selection={{ selected, onChange: onSelect }}
      actionsWidth="72px"
      rowActions={
        compact
          ? undefined
          : (row) => (
              <>
                <Link
                  to="/p/$projectId/keywords"
                  params={{ projectId }}
                  search={{ q: row.keyword, loc: row.locationCode }}
                  className="o-btn o-btn-quiet o-sm o-icon-btn"
                  aria-label={`Research ${row.keyword}`}
                  title={t("Research this keyword", "研究此关键词")}
                  tabIndex={-1}
                >
                  <MagnifyingGlassIcon aria-hidden />
                </Link>
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn"
                  aria-label={`Copy ${row.keyword}`}
                  title={t("Copy keyword", "复制关键词")}
                  tabIndex={-1}
                  onClick={() => void copyLines([row.keyword])}
                >
                  <CopyIcon aria-hidden />
                </button>
              </>
            )
      }
    />
  );
}

function RowTags({
  tags,
  selectedTagIds,
  onToggleTag,
}: {
  tags: SavedKeywordRow["tags"];
  selectedTagIds: string[];
  onToggleTag: (tagId: string) => void;
}) {
  if (tags.length === 0) return null;
  const shown = tags.slice(0, ROW_TAG_LIMIT);
  const title = (from: number) =>
    tags
      .slice(from)
      .map((tag) => tag.name)
      .join(", ");
  // Two counts: a narrow cell shows one tag, so its "+N" counts one more.
  // The stylesheet picks one with a container query on the cell.
  return (
    <span className="o-sk-tags">
      {shown.map((tag) => (
        <TagChip
          key={tag.id}
          tag={tag}
          pressed={selectedTagIds.includes(tag.id)}
          onClick={() => onToggleTag(tag.id)}
        />
      ))}
      {tags.length > ROW_TAG_LIMIT ? (
        <span className="o-sk-more o-sk-more-wide" title={title(ROW_TAG_LIMIT)}>
          +{tags.length - ROW_TAG_LIMIT}
        </span>
      ) : null}
      {tags.length > 1 ? (
        <span className="o-sk-more o-sk-more-narrow" title={title(1)}>
          +{tags.length - 1}
        </span>
      ) : null}
    </span>
  );
}
