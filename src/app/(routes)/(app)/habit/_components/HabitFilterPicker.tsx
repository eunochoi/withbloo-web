"use client";

import { SheetSectionHeading } from '@/common/components/ui/BottomSheet/SheetSectionHeading';
import { CheckIcon, FilterIcon } from '@/common/constants/appIcons';
import { ContentBottomButton } from '@/common/components/ui/ContentBottomButton';


import { BottomSheetHeading } from '@/common/components/ui/BottomSheet/BottomSheetHeading';
import { BottomSheetPickerHeader } from "@/common/components/ui/BottomSheet/BottomSheetPickerHeader";

import { BottomSheetPicker } from "@/common/components/ui/BottomSheet/BottomSheetPicker";
import { HabitPriority } from "@/common/components/ui/Habit/HabitPriority";
import InfoNotice from "@/common/components/ui/InfoNotice";
import { useState } from "react";

const HabitFilterPicker = ({
  completedOnly,
  priorities,
  onClose,
  onApply,
}: {
  completedOnly: boolean;
  priorities: number[];
  onClose: () => void;
  onApply: (completedOnly: boolean, priorities: number[]) => void;
}) => {
  const [completed, setCompleted] = useState(completedOnly);
  const [selected, setSelected] = useState(priorities);
  return (
    <BottomSheetPicker labelledBy="habit-filter-title" onClose={onClose} header={<BottomSheetPickerHeader>
          <BottomSheetHeading id="habit-filter-title">
            습관 필터
          </BottomSheetHeading>
          <button
            type="button"
            onClick={() => onApply(completed, selected)}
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
              완료한 항목만 보기
              <input
                type="checkbox"
                checked={completed}
                onChange={(event) => setCompleted(event.currentTarget.checked)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-theme-text-on-accent transition-colors motion-reduce:transition-none peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-theme-accent ${completed ? 'border-theme-accent/75 bg-theme-accent/75' : 'border-theme-accent/60 bg-theme-surface'}`}
              >
                {completed && <CheckIcon className="h-3.5 w-3.5" />}
              </span>
            </label>
            <section className="flex flex-col gap-3">
              <div className="flex justify-between gap-3">
                <h3 className="text-base font-semibold text-theme-text-secondary">중요도</h3>
                <span className="text-sm text-theme-text-secondary">
                  {selected.length
                    ? selected
                        .slice()
                        .sort()
                        .map((priority) =>
                          priority === 0 ? "자유 기록" : "★".repeat(priority),
                        )
                        .join(", ")
                    : "전체"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[0, 1, 2, 3].map((priority) => (
                  <button
                    key={priority}
                    type="button"
                    role="checkbox"
                    aria-checked={selected.includes(priority)}
                    onClick={() =>
                      setSelected((previous) =>
                        previous.includes(priority)
                          ? previous.filter((item) => item !== priority)
                          : [...previous, priority],
                      )
                    }
                    className={`flex min-h-12 flex-col items-center justify-center gap-2 rounded-xl border px-1 py-3 ${selected.includes(priority) ? "border-theme-accent bg-theme-accent/10 text-theme-accent" : "border-theme-border/70 text-theme-text-secondary"}`}
                  >
                    <HabitPriority
                      priority={priority}
                      className="gap-0 text-base"
                    />
                    <span className="text-sm">
                      {["자유 기록", "낮음", "보통", "높음"][priority]}
                    </span>
                  </button>
                ))}
              </div>
              <InfoNotice>중요도는 여러 개 선택할 수 있어요.</InfoNotice>
            </section>
          </div>
        </div>
        <ContentBottomButton
              type="button"
              onClick={() => {
                setCompleted(false);
                setSelected([]);
              }}

            >
              초기화
            </ContentBottomButton>
      </div>
    </BottomSheetPicker>
  );
};

export default HabitFilterPicker;
