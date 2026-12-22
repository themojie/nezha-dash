import { NextResponse } from "next/server"
import { createErrorResponse, requireApiSession } from "@/lib/api-route"
import { getHistoryPeaks, isHistoryEnabled } from "@/lib/history/server"
import { GetServerData } from "@/lib/serverFetchV2"

export const dynamic = "force-dynamic"

export async function GET() {
  const unauthorizedResponse = await requireApiSession()
  if (unauthorizedResponse) {
    return unauthorizedResponse
  }
  if (!isHistoryEnabled()) {
    return NextResponse.json({ error: "History is not configured" }, { status: 404 })
  }

  try {
    const { result: servers } = await GetServerData()
    const tags = new Set(servers.map((server) => server.tag).filter(Boolean))
    return NextResponse.json(await getHistoryPeaks(tags), {
      headers: { "Cache-Control": "private, max-age=60" },
    })
  } catch (error) {
    console.error("Error in GET handler:", error)
    return createErrorResponse(error)
  }
}
