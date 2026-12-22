/**
 * 从面板里的机器名解析标签，所有显示机器名的地方共用。
 *
 * - 末尾的「空格＋#标签」可以写多个：`JP45-HY2-DNS #hy2-rs #测试`
 * - 以 `-RS` 结尾（区分大小写）等于标签 `hy2-rs`：`JP45-HY2-DNS-RS`
 *
 * 只用于显示和搜索；按名字匹配数据时仍用原名。
 */

const TRAILING_TAG = /\s#([^\s#]\S*)$/
const RS_SUFFIX = "-RS"
const RS_TAG = "hy2-rs"

export type ParsedServerName = {
  displayName: string
  tags: string[]
}

export function parseServerName(name: string): ParsedServerName {
  let displayName = name.trim()
  const tags: string[] = []

  for (let match = TRAILING_TAG.exec(displayName); match; match = TRAILING_TAG.exec(displayName)) {
    tags.unshift(match[1])
    displayName = displayName.slice(0, match.index).trimEnd()
  }

  if (displayName.endsWith(RS_SUFFIX)) {
    tags.unshift(RS_TAG)
    displayName = displayName.slice(0, -RS_SUFFIX.length).trimEnd()
  }

  if (!displayName || tags.length === 0) {
    return { displayName: name, tags: [] }
  }

  return { displayName, tags: [...new Set(tags)] }
}
