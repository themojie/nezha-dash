/**
 * 从历史服务取数。只在服务端用：令牌来自环境变量，不会到浏览器。
 * 只用标准 fetch 和 Web API，Vercel 和 Cloudflare Workers 都能跑。
 */

import getEnv from "@/lib/env-entry"
import type { HistoryPeaks, HistoryRange, HistorySeries } from "./types"

export class HistoryError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message)
    this.name = "HistoryError"
  }
}

export function isHistoryEnabled(): boolean {
  return Boolean(getEnv("HistoryBaseUrl") && getEnv("HistoryToken"))
}

async function request(path: string, params: Record<string, string> = {}): Promise<any> {
  const base = getEnv("HistoryBaseUrl")?.replace(/\/+$/, "")
  if (!base) {
    throw new HistoryError("History is not configured", 404)
  }

  let response: Response
  try {
    response = await fetch(`${base}/api/v1/${path}?${new URLSearchParams(params)}`, {
      headers: { Authorization: `Bearer ${getEnv("HistoryToken")}` },
      // 带着令牌，不跟随跳转。
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
      next: { revalidate: 0 },
    })
  } catch (error) {
    console.error("History service unreachable:", error)
    throw new HistoryError("History service unreachable", 502)
  }

  if (response.status === 404) {
    throw new HistoryError("No history yet", 404)
  }
  if (!response.ok) {
    console.error(`History service returned HTTP ${response.status}`)
    throw new HistoryError("History service error", 502)
  }
  return await response.json()
}

// 1 分钟一个点画四张图太密，24 小时用 2 分钟一个点；最大值不受影响。
const STEP: Partial<Record<HistoryRange, string>> = { "24h": "120" }

const REPLACED = new Set(["replace", "swap", "swapip"])

/**
 * 取一台机器的曲线。历史服务按机器名把替补前后的条目接起来；
 * 有同名机器时 only 为 true，只看这个条目自己的。
 * 原始数据里有机器 IP，这里只挑前端要用的字段返回。
 */
export async function getHistorySeries(
  serverId: number,
  range: HistoryRange,
  only: boolean,
): Promise<HistorySeries> {
  const step = STEP[range]
  const s = await request("series", {
    id: String(serverId),
    range,
    ...(step && { step }),
    ...(only && { only: "1" }),
  })
  const side = (x: any) => ({ avg_bps: x.avg_bps, peak: x.peak, traffic_gb: x.traffic_gb })
  return {
    from: s.from,
    to: s.to,
    step: s.step,
    count: s.count,
    in_avg: s.in_avg,
    in_max: s.in_max,
    out_avg: s.out_avg,
    out_max: s.out_max,
    cpu_avg: s.cpu_avg,
    cpu_max: s.cpu_max,
    mem_avg: s.mem_avg,
    mem_max: s.mem_max,
    tcp_avg: s.tcp_avg,
    tcp_max: s.tcp_max,
    udp_avg: s.udp_avg,
    udp_max: s.udp_max,
    in: side(s.in),
    out: side(s.out),
    online_ratio: s.online_ratio,
    replaced_at: s.events.filter((e: any) => REPLACED.has(e.kind)).map((e: any) => e.ts),
    suspect: s.suspect_ranges.length > 0,
  }
}

/** 各分组的 24 小时峰值，只返回 visibleTags 里的分组。 */
export async function getHistoryPeaks(visibleTags: Set<string>): Promise<HistoryPeaks> {
  const o = await request("overview")
  return {
    groups: o.groups
      .filter((g: any) => visibleTags.has(g.name))
      .map((g: any) => ({
        name: g.name,
        in: g.peak_24h?.in ?? null,
        out: g.peak_24h?.out ?? null,
        suspect: Boolean(g.suspects?.length),
      })),
  }
}
