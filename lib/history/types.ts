/** 历史服务（nezha-history）返回给前端的数据。只有类型和常量，客户端和服务端都能引用。 */

export const HISTORY_RANGES = ["24h", "7d", "30d"] as const
export type HistoryRange = (typeof HISTORY_RANGES)[number]

/** 每列 count 个点，第 i 个点的时间是 from + i * step（Unix 秒）；null 表示离线或没采到。 */
export type HistoryColumn = (number | null)[]

export interface HistoryPeak {
  bps: number
  at: number
}

export interface HistorySide {
  avg_bps: number | null
  /** 1 分钟平均的最高值 */
  peak: HistoryPeak | null
  traffic_gb: number
}

export interface HistorySeries {
  from: number
  to: number
  step: number
  count: number
  in_avg: HistoryColumn
  in_max: HistoryColumn
  out_avg: HistoryColumn
  out_max: HistoryColumn
  cpu_avg: HistoryColumn
  cpu_max: HistoryColumn
  mem_avg: HistoryColumn
  mem_max: HistoryColumn
  tcp_avg: HistoryColumn
  tcp_max: HistoryColumn
  udp_avg: HistoryColumn
  udp_max: HistoryColumn
  in: HistorySide
  out: HistorySide
  online_ratio?: number
  /** 换过机器的时间点 */
  replaced_at: number[]
  /** 旧探针时段，带宽可能重复计 */
  suspect: boolean
}

export interface HistoryGroupPeak {
  name: string
  in: HistoryPeak | null
  out: HistoryPeak | null
  suspect: boolean
}

export interface HistoryPeaks {
  groups: HistoryGroupPeak[]
}
