"use client";

import { SheetSectionHeading } from '@/common/components/ui/BottomSheet/SheetSectionHeading';
import { ContentBottomButton } from '@/common/components/ui/ContentBottomButton';


import { BottomSheetHeading } from '@/common/components/ui/BottomSheet/BottomSheetHeading';
import { BottomSheetPickerHeader } from "@/common/components/ui/BottomSheet/BottomSheetPickerHeader";

import { authAction } from "@/common/auth/authAction";
import { FilterPickerRow } from "@/common/components/ui/FilterPickerRow";
import SoberCard from "@/common/components/features/Sober/SoberCard";
import AppPageLayout from "@/common/components/layout/AppPageLayout";
import { APP_LIST_COLUMNS } from "@/common/components/layout/AppPageContainer";
import AppPageTitle from "@/common/components/layout/AppPageTitle";
import { BottomSheetPicker } from "@/common/components/ui/BottomSheet/BottomSheetPicker";
import EmptyStateCard from "@/common/components/ui/EmptyStateCard";
import InfoNotice from "@/common/components/ui/InfoNotice";
import { showNotice } from "@/common/components/ui/Notice/notice";
import { SoberSortModal } from "@/common/components/features/Sober/SoberSortModal";
import Toolbar from "@/common/components/ui/Toolbar";
import ToolbarButton from "@/common/components/ui/ToolbarButton";
import { AddIcon, CheckIcon, FilterIcon, SortIcon } from "@/common/constants/appIcons";
import {
  getSoberSummary,
  SOBER_DAY_MS,
  sortSobers,
} from "@/common/functions/sober";
import { useStoredFilters } from "@/common/hooks/useStoredFilters";
import { soberQueries } from "@/common/queries/soberQueries";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SoberDurationChart from "./_components/SoberDurationChart";

const DEFAULT_SOBER_FILTERS = { priority: false, minDays: 0 };

export default function SoberClientPage() {
  const {
    data: items,
    isPending,
    isError,
    refetch,
  } = useQuery(soberQueries.list(authAction));
  const [now, setNow] = useState(Date.now());
  const router = useRouter();

  const [picker, setPicker] = useState<"sort" | "filter" | null>(null);
  const [sort, setSort] = useState<"DESC" | "ASC" | "CUSTOM">("DESC");
  const [recordSort, setRecordSort] = useState<"DESC" | "ASC">("DESC");
  const [customOrder, setCustomOrder] = useState<number[]>([]);
  const { value: filters, setStoredValue: setFilters, isStorageReady: filtersReady } =
    useStoredFilters("sober", DEFAULT_SOBER_FILTERS);
  const { priority, minDays } = filters;
  const [priorityFirst, setPriorityFirst] = useState(false);
  const [preferencesReady, setPreferencesReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("took:sober-sort") ?? "{}");
      if (["DESC", "ASC", "CUSTOM"].includes(saved.sort)) setSort(saved.sort);
      if (Array.isArray(saved.customOrder)) setCustomOrder(saved.customOrder.filter((id: unknown) => Number.isSafeInteger(id) && (id as number) > 0));
      if (["DESC", "ASC"].includes(saved.recordSort)) {
        setRecordSort(saved.recordSort);
      } else if (saved.sort === "SHORT") {
        setRecordSort("ASC");
      }
      if (typeof saved.priorityFirst === "boolean")
        setPriorityFirst(saved.priorityFirst);
    } catch {}
    setPreferencesReady(true);
  }, []);

  useEffect(() => {
    if (preferencesReady) {
      localStorage.setItem(
        "took:sober-sort",
        JSON.stringify({ sort, priorityFirst, recordSort, customOrder }),
      );
    }
  }, [sort, priorityFirst, recordSort, customOrder, preferencesReady]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const ordered = sortSobers(
    items ?? [],
    { sort, priorityFirst, recordSort, customOrder },
    now,
  );
  const filtered = ordered.filter(
    (entry) =>
      (!priority || entry.isPriority) &&
      getSoberSummary(entry, entry.restarts, now).current.duration >=
        minDays * SOBER_DAY_MS,
  );
  const sortLabel = sort === "CUSTOM" ? "자유" :
    [
      priorityFirst ? "중요" : "",
      recordSort === "ASC" ? "짧은 기록" : "",
      sort === "ASC" ? "과거" : "",
    ]
      .filter(Boolean)
      .join(" · ") || "정렬";
  const filterLabel =
    [
      priority ? "중요" : "",
      minDays
        ? (
            {
              3: "3일+",
              7: "1주+",
              14: "2주+",
              30: "1개월+",
              90: "3개월+",
            } as Record<number, string>
          )[minDays]
        : "",
    ]
      .filter(Boolean)
      .join(" · ") || "필터";

  return (
    <>
      <AppPageLayout
        header={<AppPageTitle title="거리두기" hashtags="#절제 #디톡스" />}
        toolbar={
          <Toolbar alignToList>
            <ToolbarButton
              variant="list"
              onClick={() => setPicker("sort")}
              aria-label="거리두기 정렬"
            >
              <SortIcon size={18} />
              {sortLabel}
            </ToolbarButton>
            <ToolbarButton
              variant="list"
              onClick={() => setPicker("filter")}
              disabled={!filtersReady}
              aria-label="거리두기 필터"
            >
              <FilterIcon size={18} />
              {filterLabel}
            </ToolbarButton>
            <div className="-mr-3 ml-auto shrink-0">
              <ToolbarButton
                variant="listIcon"
                onClick={() => {
                  if (items && items.length >= 10) {
                    showNotice("거리두기는 최대 10개까지 만들 수 있어요.");
                  } else {
                    router.push("/sober/new", { scroll: false });
                  }
                }}
                disabled={!items}
                aria-label="거리두기 추가"
              >
                <AddIcon size={20} />
              </ToolbarButton>
            </div>
          </Toolbar>
        }
      >
        <section className={`grid w-full gap-6 desktop:items-start ${APP_LIST_COLUMNS}`}>
          <div className="min-w-0">
            {!filtersReady || isPending ? (
              <p
                role="status"
                className="py-20 text-center text-theme-text-secondary"
              >
                기록을 불러오는 중이에요.
              </p>
            ) : isError ? (
              <div className="space-y-3 py-20 text-center">
                <p>거리두기 목록을 불러오지 못했어요.</p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="text-theme-accent"
                >
                  다시 시도
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <EmptyStateCard
                title={
                  items?.length
                    ? "선택한 조건의 거리두기가 없어요."
                    : "아직 시작한 거리두기가 없어요."
                }
                description={
                  items?.length
                    ? "필터 조건을 바꿔보세요."
                    : "잠시 거리를 두고 싶은 것을 추가해보세요."
                }
              />
            ) : (
              <>
                {filtered.map((entry) => (
                  <SoberCard key={entry.id} item={entry} now={now} />
                ))}
              </>
            )}
            {items && items.length > 0 && items.length < 10 && (
              <button
                type="button"
                onClick={() => router.push("/sober/new", { scroll: false })}
                aria-label="거리두기 추가"
                className={`flex h-44 w-full flex-col items-center justify-center gap-2 px-2 py-5 text-theme-accent ${filtered.length === 0 ? "border-t border-theme-border/50" : ""}`}
              >
                <AddIcon className="text-[2rem]" aria-hidden="true" />
                <span className="text-xs text-theme-text-tertiary">
                  ({items.length}/10)
                </span>
              </button>
            )}
          </div>
          {filtersReady && !isPending && !isError && (
            <SoberDurationChart items={filtered} now={now} />
          )}
        </section>
      </AppPageLayout>

      <AnimatePresence>
        {picker === "sort" && (
          <SoberSortModal
            items={items}
            isError={isError}
            onRetry={() => void refetch()}
            sort={sort}
            recordSort={recordSort}
            priorityFirst={priorityFirst}
            customOrder={customOrder}
            now={now}
            onClose={() => setPicker(null)}
            onApply={(value, important, records, order) => {
              setRecordSort(records);
              setSort(value);
              setPriorityFirst(important);
              setCustomOrder(order);
              setPicker(null);
            }}
          />
        )}
        {picker === "filter" && (
          <SoberFilterPicker
            priority={priority}
            minDays={minDays}
            onClose={() => setPicker(null)}
            onApply={(important, days) => {
              setFilters({ priority: important, minDays: days });
              setPicker(null);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

interface SoberFilterPickerProps {
  priority: boolean;
  minDays: number;
  onClose: () => void;
  onApply: (priority: boolean, days: number) => void;
}

function SoberFilterPicker({
  priority,
  minDays,
  onClose,
  onApply,
}: SoberFilterPickerProps) {
  const [important, setImportant] = useState(priority);
  const [days, setDays] = useState(minDays);
  const [periodOpen, setPeriodOpen] = useState(false);
  const periods = [
    { days: 0, label: "전체" },
    { days: 3, label: "3일 이상" },
    { days: 7, label: "1주 이상" },
    { days: 14, label: "2주 이상" },
    { days: 30, label: "1개월 이상" },
    { days: 90, label: "3개월 이상" },
  ];

  return (
    <>
      <BottomSheetPicker
        labelledBy="sober-filter-title"
        onClose={() => {
          if (!periodOpen) onClose();
        }}
       header={<BottomSheetPickerHeader>
            <BottomSheetHeading id="sober-filter-title">
              거리두기 필터
            </BottomSheetHeading>
            <button
              type="button"
              onClick={() => onApply(important, days)}
              className="absolute right-0 min-h-11 text-lg font-normal text-theme-accent"
            >
              적용
            </button>
          </BottomSheetPickerHeader>}>
        <div className="flex flex-col gap-8 pb-6">
          <div className="flex flex-col gap-10">
            <SheetSectionHeading icon={FilterIcon} title="필터 조건" />
            <div className="flex flex-col gap-6 pl-7">
              <label className="flex min-h-7 cursor-pointer items-center justify-between gap-3 text-base font-semibold text-theme-text-secondary">
                중요한 항목만 보기
                <input
                  type="checkbox"
                  checked={important}
                  onChange={(event) => setImportant(event.currentTarget.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-theme-text-on-accent transition-colors motion-reduce:transition-none peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-theme-accent ${important ? 'border-theme-accent/75 bg-theme-accent/75' : 'border-theme-accent/60 bg-theme-surface'}`}
                >
                  {important && <CheckIcon className="h-3.5 w-3.5" />}
                </span>
              </label>
              <section className="space-y-3">
                <h3 className="text-base font-semibold text-theme-text-secondary">최소 유지 기간</h3>
                <FilterPickerRow
                  label={
                    periods.find((entry) => entry.days === days)?.label ?? "전체"
                  }
                  accessibilityLabel="최소 유지 기간 선택"
                  onClick={() => setPeriodOpen(true)}
                />
                <InfoNotice>현재 기록이 선택한 기간 이상인 항목만 보여요.</InfoNotice>
              </section>
            </div>
          </div>
        <ContentBottomButton
                type="button"
                onClick={() => {
                  setImportant(false);
                  setDays(0);
                }}

              >
                초기화
              </ContentBottomButton>
        </div>
      </BottomSheetPicker>

      <AnimatePresence>
        {periodOpen && (
          <BottomSheetPicker
            labelledBy="sober-period-title"
            onClose={() => setPeriodOpen(false)}
           header={<BottomSheetHeading id="sober-period-title">
                최소 유지 기간
              </BottomSheetHeading>}>
            <div className="flex flex-col gap-3 pb-6">

              {periods.map((entry) => (
                <button
                  key={entry.days}
                  type="button"
                  aria-label={`현재 기록 ${entry.label}`}
                  aria-pressed={entry.days === days}
                  onClick={() => {
                    setDays(entry.days);
                    setPeriodOpen(false);
                  }}
                  className={`min-h-12 rounded-xl border ${entry.days === days ? "border-theme-accent bg-theme-accent/10 text-theme-accent-deep" : "border-theme-border/70"}`}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </BottomSheetPicker>
        )}
      </AnimatePresence>
    </>
  );
}
