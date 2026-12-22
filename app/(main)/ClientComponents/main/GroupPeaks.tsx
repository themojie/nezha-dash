"use client"

import { useTranslations } from "next-intl"
import useSWR from "swr"
import { useHistoryEnabled } from "@/app/context/history-context"
import { formatBps } from "@/lib/history/format"
import type { HistoryPeaks } from "@/lib/history/types"
import { nezhaFetcher } from "@/lib/utils"

/** 分组 24 小时峰值。tag 不传时列出全部分组。取不到数据就不显示，不影响首页其他内容。 */
export default function GroupPeaks({ tag }: { tag?: string }) {
  const enabled = useHistoryEnabled()
  const t = useTranslations("History")
  const { data } = useSWR<HistoryPeaks>(enabled ? "/api/history/peaks" : null, nezhaFetcher, {
    refreshInterval: 60_000,
    shouldRetryOnError: false,
  })

  const groups = data?.groups.filter((group) => !tag || group.name === tag)
  if (!groups?.length) return null

  return (
    <section
      aria-label={t("peak_24h")}
      className="scrollbar-hidden flex items-center gap-2 overflow-x-auto p-px text-xs"
    >
      <span className="shrink-0 text-muted-foreground">{t("peak_24h")}</span>
      {groups.map((group) => (
        <div
          key={group.name}
          title={group.suspect ? t("suspect") : undefined}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-card px-2.5 py-1.5 tabular-nums ring ring-stone-200 dark:ring-stone-800"
        >
          <span className="font-semibold">{group.name}</span>
          <span>
            {t("in")} {formatBps(group.in?.bps)}
          </span>
          <span>
            {t("out")} {formatBps(group.out?.bps)}
          </span>
          {group.suspect && <span className="text-amber-600 dark:text-amber-400">*</span>}
        </div>
      ))}
    </section>
  )
}
