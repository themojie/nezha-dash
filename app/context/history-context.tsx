"use client"

import { createContext, type ReactNode, useContext } from "react"

const HistoryContext = createContext(false)

/** enabled 由服务端布局按环境变量传入，没配置历史服务时所有历史入口都不显示。 */
export function HistoryProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return <HistoryContext.Provider value={enabled}>{children}</HistoryContext.Provider>
}

export const useHistoryEnabled = () => useContext(HistoryContext)
