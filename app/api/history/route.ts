import { type NextRequest, NextResponse } from "next/server"
import { createErrorResponse, requireApiSession } from "@/lib/api-route"
import { getHistorySeries, isHistoryEnabled } from "@/lib/history/server"
import { HISTORY_RANGES, type HistoryRange } from "@/lib/history/types"
import { GetServerData } from "@/lib/serverFetchV2"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const unauthorizedResponse = await requireApiSession()
  if (unauthorizedResponse) {
    return unauthorizedResponse
  }
  if (!isHistoryEnabled()) {
    return NextResponse.json({ error: "History is not configured" }, { status: 404 })
  }

  const { searchParams } = new URL(req.url)
  const serverId = Number(searchParams.get("server_id"))
  const range = searchParams.get("range") as HistoryRange
  if (!Number.isInteger(serverId) || serverId <= 0) {
    return NextResponse.json({ error: "server_id must be a valid number" }, { status: 400 })
  }
  if (!HISTORY_RANGES.includes(range)) {
    return NextResponse.json({ error: "range must be 24h, 7d or 30d" }, { status: 400 })
  }

  try {
    // 对访客隐藏的机器不在这个列表里，历史也不能给看。
    const { result: servers } = await GetServerData()
    const server = servers.find((item) => item.id === serverId)
    if (!server) {
      return NextResponse.json({ error: "Server not found" }, { status: 404 })
    }
    const sameName = servers.some((item) => item.id !== serverId && item.name === server.name)

    return NextResponse.json(await getHistorySeries(serverId, range, sameName), {
      headers: { "Cache-Control": "private, max-age=30" },
    })
  } catch (error) {
    console.error("Error in GET handler:", error)
    return createErrorResponse(error)
  }
}
