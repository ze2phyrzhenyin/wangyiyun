import { type ReactNode, useState } from "react";
import { type MessageKey, useCopy } from "../../i18n";
import { PageSizeSelector } from "./PageSizeSelector";
import type { CommentFilters, CommentRequestType } from "../../types/comment";

const resetFilters: CommentFilters = {
  keyword: "",
  nickname: "",
  minLikes: "",
  maxLikes: "",
  startDate: "",
  endDate: "",
  sourceSongId: "",
  cacheOnly: false,
  type: "all",
  sort: "liked_desc",
};

export function CommentToolbar({
  requestType,
  pageSize,
  pageSizeOptions,
  allowCustomPageSize,
  filters,
  loading,
  exportSlot,
  sourceOptions = [],
  onRequestTypeChange,
  onPageSizeChange,
  onFiltersChange,
}: {
  requestType: CommentRequestType;
  pageSize: number;
  pageSizeOptions: number[];
  allowCustomPageSize: boolean;
  filters: CommentFilters;
  loading: boolean;
  exportSlot?: ReactNode;
  sourceOptions?: { value: string; label: string }[];
  onRequestTypeChange(value: CommentRequestType): void;
  onPageSizeChange(value: number): void;
  onFiltersChange(value: CommentFilters): void;
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const { t } = useCopy();

  return (
    <>
      <section className="comment-toolbar" aria-label={t("评论工具")}>
        <div className="toolbar-left">
          <div className="segment-control segmented-control">
            {([
              ["mixed", "热门 + 最新"],
              ["hot", "只看热门"],
              ["latest", "只看最新"],
            ] satisfies Array<[CommentRequestType, MessageKey]>).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={requestType === value ? "active" : ""}
                data-active={requestType === value}
                onClick={() => onRequestTypeChange(value)}
                disabled={loading}
              >
                {t(label)}
              </button>
            ))}
          </div>
        </div>
        <div className="toolbar-right">
          <label className="toolbar-search">
            <span className="screen-reader-only">{t("搜索评论内容")}</span>
            <input
              className="comment-search-input"
              value={filters.keyword}
              onChange={(event) =>
                onFiltersChange({ ...filters, keyword: event.target.value })
              }
              placeholder={t("在评论里找一句话")}
            />
          </label>
          <label className="toolbar-select">
            <span className="screen-reader-only">{t("排序")}</span>
            <select
              className="sort-select"
              value={filters.sort}
              onChange={(event) =>
                onFiltersChange({
                  ...filters,
                  sort: event.target.value as CommentFilters["sort"],
                })
              }
            >
              <option value="smart">{t("综合排序")}</option>
              <option value="time_desc">{t("最新优先")}</option>
              <option value="time_asc">{t("最早优先")}</option>
              <option value="liked_desc">{t("热度最高")}</option>
              <option value="source_group">{t("按来源版本")}</option>
            </select>
          </label>
          <button
            className="ghost-button filter-button"
            type="button"
            onClick={() => setFilterOpen(true)}
          >
            {t("筛选")}
          </button>
          {exportSlot}
        </div>
      </section>
      {filterOpen && (
        <div
          className="toolbar-popover-backdrop"
          role="presentation"
          onClick={() => setFilterOpen(false)}
        >
          <aside
            className="filter-popover"
            aria-label={t("高级筛选")}
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <p className="section-kicker">Filters</p>
                <h2>{t("只听想听的回声")}</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label={t("关闭筛选")}
              >
                ×
              </button>
            </header>
            <div className="drawer-grid">
              <PageSizeSelector
                value={pageSize}
                options={pageSizeOptions}
                allowCustom={allowCustomPageSize}
                disabled={loading}
                onChange={onPageSizeChange}
              />
              <label>
                <span>{t("来源版本")}</span>
                <select
                  value={filters.sourceSongId}
                  onChange={(event) =>
                    onFiltersChange({
                      ...filters,
                      sourceSongId: event.target.value,
                    })
                  }
                >
                  <option value="">{t("全部版本")}</option>
                  {sourceOptions.map((option) => (
                    <option value={option.value} key={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>{t("昵称")}</span>
                <input
                  value={filters.nickname}
                  onChange={(event) =>
                    onFiltersChange({
                      ...filters,
                      nickname: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                <span>{t("最低点赞")}</span>
                <input
                  type="number"
                  min={0}
                  value={filters.minLikes}
                  onChange={(event) =>
                    onFiltersChange({
                      ...filters,
                      minLikes: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                <span>{t("最高点赞")}</span>
                <input
                  type="number"
                  min={0}
                  value={filters.maxLikes}
                  onChange={(event) =>
                    onFiltersChange({
                      ...filters,
                      maxLikes: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                <span>{t("开始日期")}</span>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(event) =>
                    onFiltersChange({
                      ...filters,
                      startDate: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                <span>{t("结束日期")}</span>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(event) =>
                    onFiltersChange({ ...filters, endDate: event.target.value })
                  }
                />
              </label>
              <label>
                <span>{t("评论类型")}</span>
                <select
                  value={filters.type}
                  onChange={(event) =>
                    onFiltersChange({
                      ...filters,
                      type: event.target.value as CommentFilters["type"],
                    })
                  }
                >
                  <option value="all">{t("全部")}</option>
                  <option value="hot">{t("热门")}</option>
                  <option value="latest">{t("最新")}</option>
                </select>
              </label>
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={filters.cacheOnly}
                  onChange={(event) =>
                    onFiltersChange({
                      ...filters,
                      cacheOnly: event.target.checked,
                    })
                  }
                />
                <span>{t("只看已缓存来源")}</span>
              </label>
            </div>
            <footer>
              <button
                className="ghost-button"
                type="button"
                onClick={() => onFiltersChange(resetFilters)}
              >
                {t("重置筛选")}
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={() => setFilterOpen(false)}
              >
                {t("看这些评论")}
              </button>
            </footer>
          </aside>
        </div>
      )}
    </>
  );
}
