"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"
import useSWR from "swr"
import { ServerDetailChartLoading } from "@/components/loading/ServerDetailLoading"
import TabSwitch from "@/components/TabSwitch"
import { Card, CardContent } from "@/components/ui/card"
import { type ChartConfig, ChartContainer, ChartTooltip } from "@/components/ui/chart"
import {
  formatBps,
  formatBpsShort,
  formatCount,
  formatTraffic,
  niceTicks,
  timeTicks,
} from "@/lib/history/format"
import {
  HISTORY_RANGES,
  type HistoryColumn,
  type HistoryRange,
  type HistorySeries,
  type HistorySide,
} from "@/lib/history/types"
import { formatTime, nezhaFetcher } from "@/lib/utils"

/** 图上的一个指标：平均画实线，最大画浅线。 */
type Metric = { label: string; color: string; avg: HistoryColumn; max: HistoryColumn }

const isRange = (value: string): value is HistoryRange =>
  (HISTORY_RANGES as readonly string[]).includes(value)

export default function ServerHistoryClient({ server_id }: { server_id: number }) {
  const t = useTranslations("History")
  const [range, setRange] = useState<HistoryRange>("24h")
  const { data, error } = useSWR<HistorySeries, Error & { status?: number }>(
    `/api/history?server_id=${server_id}&range=${range}`,
    nezhaFetcher,
    { refreshInterval: 60_000, keepPreviousData: true },
  )

  return (
    <section className="grid gap-3">
      <div className="flex justify-center">
        <TabSwitch
          tabs={[...HISTORY_RANGES]}
          currentTab={range}
          setCurrentTab={(tab) => isRange(tab) && setRange(tab)}
        />
      </div>
      {error && !data ? (
        <p className="py-8 text-center font-medium text-sm opacity-40">
          {t(error.status === 404 ? "empty" : "error")}
        </p>
      ) : data ? (
        <HistoryCharts data={data} />
      ) : (
        <ServerDetailChartLoading />
      )}
    </section>
  )
}

function HistoryCharts({ data }: { data: HistorySeries }) {
  const t = useTranslations("History")
  const bandwidth = (title: string, side: HistorySide, metric: Metric) => (
    <HistoryChart
      title={title}
      data={data}
      metrics={[metric]}
      format={formatBps}
      formatAxis={formatBpsShort}
      minTop={1e6}
      summary={[
        `${t("peak")} ${formatBps(side.peak?.bps)}`,
        `${t("avg")} ${formatBps(side.avg_bps)}`,
        `${t("traffic")} ${formatTraffic(side.traffic_gb)}`,
      ]}
    />
  )
  const inbound: Metric = { label: t("in"), color: "--chart-4", avg: data.in_avg, max: data.in_max }
  const outbound: Metric = {
    label: t("out"),
    color: "--chart-1",
    avg: data.out_avg,
    max: data.out_max,
  }

  return (
    <>
      <div className="flex flex-col items-center gap-1 text-center text-muted-foreground text-xs">
        <p>
          {t("legend")}
          {data.online_ratio !== undefined &&
            ` · ${t("online")} ${(data.online_ratio * 100).toFixed(2)}%`}
        </p>
        {data.suspect && <p className="text-amber-600 dark:text-amber-400">{t("suspect")}</p>}
      </div>
      <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {bandwidth(t("inbound"), data.in, inbound)}
        {bandwidth(t("outbound"), data.out, outbound)}
        <HistoryChart
          title="CPU"
          data={data}
          metrics={[{ label: "CPU", color: "--chart-3", avg: data.cpu_avg, max: data.cpu_max }]}
          format={(v) => `${v.toFixed(1)}%`}
          formatAxis={(v) => `${v}%`}
          top={100}
        />
        <HistoryChart
          title={t("memory")}
          data={data}
          metrics={[
            { label: t("memory"), color: "--chart-8", avg: data.mem_avg, max: data.mem_max },
          ]}
          format={(v) => `${v.toFixed(1)}%`}
          formatAxis={(v) => `${v}%`}
          top={100}
        />
        <HistoryChart
          title={t("connections")}
          data={data}
          metrics={[
            { label: "TCP", color: "--chart-1", avg: data.tcp_avg, max: data.tcp_max },
            { label: "UDP", color: "--chart-5", avg: data.udp_avg, max: data.udp_max },
          ]}
          format={formatCount}
          formatAxis={formatCount}
          minTop={10}
        />
      </section>
    </>
  )
}

function HistoryChart({
  title,
  data,
  metrics,
  format,
  formatAxis,
  top,
  minTop = 0,
  summary,
}: {
  title: string
  data: HistorySeries
  metrics: Metric[]
  format: (value: number) => string
  formatAxis: (value: number) => string
  top?: number
  minTop?: number
  summary?: string[]
}) {
  const t = useTranslations("History")
  // 时间轴用毫秒；null 会断线，离线时段因此留空。
  const points = Array.from({ length: data.count }, (_, i) => {
    const point: Record<string, number | null> = { time: (data.from + i * data.step) * 1000 }
    metrics.forEach((metric, k) => {
      point[`avg${k}`] = metric.avg[i]
      point[`max${k}`] = metric.max[i]
    })
    return point
  })
  const config = Object.fromEntries(
    metrics.map((metric, k) => [`avg${k}`, { label: metric.label }]),
  ) satisfies ChartConfig
  const isDay = data.to - data.from <= 86_400 * 1.5
  const yTicks = niceTicks(
    top ?? metrics.flatMap((m) => m.max).reduce<number>((a, b) => Math.max(a, b ?? 0), minTop),
  )

  return (
    <Card>
      <CardContent className="px-6 py-3">
        <section className="flex flex-col gap-1">
          <div className="flex items-center gap-4">
            <p className="font-medium text-md">{title}</p>
            {metrics.length > 1 &&
              metrics.map((metric) => (
                <span key={metric.label} className="flex items-center gap-1 text-xs">
                  <span
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: `hsl(var(${metric.color}))` }}
                  />
                  {metric.label}
                </span>
              ))}
          </div>
          {summary && (
            <p className="flex flex-wrap gap-x-3 text-muted-foreground text-xs tabular-nums">
              {summary.map((text) => (
                <span key={text}>{text}</span>
              ))}
            </p>
          )}
          <ChartContainer config={config} className="aspect-auto h-[160px] w-full">
            <LineChart accessibilityLayer data={points} margin={{ top: 12, left: 0, right: 4 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="time"
                type="number"
                scale="time"
                domain={[data.from * 1000, data.to * 1000]}
                ticks={timeTicks(data.from * 1000, data.to * 1000)}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={24}
                tickFormatter={(value) => formatTick(value, isDay)}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={44}
                ticks={yTicks}
                domain={[0, yTicks[yTicks.length - 1]]}
                tickFormatter={formatAxis}
              />
              <ChartTooltip
                isAnimationActive={false}
                content={(props: any) => (
                  <HistoryTooltip {...props} metrics={metrics} format={format} />
                )}
              />
              {data.replaced_at.map((ts) => (
                <ReferenceLine
                  key={ts}
                  x={ts * 1000}
                  stroke="hsl(var(--muted-foreground))"
                  strokeDasharray="3 3"
                  label={{ value: t("replaced"), position: "insideTopRight", fontSize: 10 }}
                />
              ))}
              {metrics.map((metric, k) => (
                <Line
                  key={`max-${metric.label}`}
                  isAnimationActive={false}
                  dataKey={`max${k}`}
                  type="linear"
                  stroke={`hsl(var(${metric.color}))`}
                  strokeWidth={1}
                  strokeOpacity={0.35}
                  dot={false}
                  activeDot={false}
                />
              ))}
              {metrics.map((metric, k) => (
                <Line
                  key={`avg-${metric.label}`}
                  isAnimationActive={false}
                  dataKey={`avg${k}`}
                  type="linear"
                  stroke={`hsl(var(${metric.color}))`}
                  strokeWidth={1.5}
                  dot={false}
                />
              ))}
            </LineChart>
          </ChartContainer>
        </section>
      </CardContent>
    </Card>
  )
}

function formatTick(value: number, isDay: boolean) {
  const date = new Date(value)
  return isDay
    ? `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`
    : `${date.getMonth() + 1}/${date.getDate()}`
}

function HistoryTooltip({
  active,
  payload,
  metrics,
  format,
}: {
  active?: boolean
  payload?: { payload: Record<string, number | null> }[]
  metrics: Metric[]
  format: (value: number) => string
}) {
  const t = useTranslations("History")
  const point = payload?.[0]?.payload
  if (!active || !point) return null

  const show = (value: number | null) => (value === null ? "—" : format(value))
  return (
    <div className="grid gap-1 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs tabular-nums shadow-xl">
      <p className="font-medium">{formatTime(point.time ?? 0)}</p>
      {metrics.map((metric, k) => (
        <p key={metric.label}>
          {metrics.length > 1 && `${metric.label} `}
          {t("avg")} {show(point[`avg${k}`])} · {t("max")} {show(point[`max${k}`])}
        </p>
      ))}
    </div>
  )
}
