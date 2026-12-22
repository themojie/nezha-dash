import { parseServerName } from "@/lib/server-name"
import { cn } from "@/lib/utils"

const tagClassName =
  "rounded-[4px] bg-blue-100/80 px-1 font-medium text-[10px] text-blue-800 leading-[13px] tracking-normal dark:bg-blue-900/60 dark:text-blue-200"

function ServerTags({ tags, limit }: { tags: string[]; limit?: number }) {
  const shown = tags.slice(0, limit)
  const hidden = tags.length - shown.length

  return (
    <span
      className={cn("flex min-w-0 max-w-full shrink-0 items-center gap-1", !limit && "flex-wrap")}
      title={tags.join(" ")}
    >
      {shown.map((tag) => (
        <span
          key={tag}
          className={cn(tagClassName, "min-w-0 truncate", limit ? "max-w-14" : "max-w-40")}
        >
          {tag}
        </span>
      ))}
      {hidden > 0 && <span className={cn(tagClassName, "shrink-0")}>+{hidden}</span>}
    </span>
  )
}

/** 名字后面跟标签。没有标签时只输出原名，不多套元素。 */
export function ServerName({ name }: { name: string }) {
  const { displayName, tags } = parseServerName(name)
  if (tags.length === 0) return name

  return (
    <span className="inline-flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5 gap-y-1">
      <span className="min-w-0">{displayName}</span>
      <ServerTags tags={tags} />
    </span>
  )
}

// 负边距借用卡片的上下内边距：名字折成两行再加标签，也不会比右边的指标列高。
const stackedLayout = {
  always: "-my-1 flex-col gap-px",
  lg: "items-center gap-1.5 lg:-my-1 lg:flex-col lg:items-start lg:gap-px",
  never: "items-center gap-1.5",
}

/**
 * 机器卡片里的名字。stacked 决定标签放在名字下面还是右边：
 * 名字列宽度固定时放下面，名字独占一行时放右边。
 */
export function ServerCardName({
  name,
  showFlag,
  stacked,
  className,
}: {
  name: string
  showFlag: boolean
  stacked: keyof typeof stackedLayout
  className?: string
}) {
  const { displayName, tags } = parseServerName(name)
  const hasTags = tags.length > 0

  return (
    <div className={cn("relative", hasTags && ["flex min-w-0", stackedLayout[stacked]], className)}>
      <p
        className={cn(
          "break-normal font-bold tracking-tight",
          showFlag ? "text-xs" : "text-sm",
          hasTags && "wrap-break-word min-w-0 max-w-full leading-[14px]",
        )}
      >
        {displayName}
      </p>
      {hasTags && <ServerTags tags={tags} limit={2} />}
    </div>
  )
}
