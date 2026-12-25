type SkeletonProps = {
  width?: string | number
  height?: string | number
}

export function Skeleton({ width = '100%', height = 20 }: SkeletonProps) {
  return (
    <div
      className="ix-skeleton"
      style={{ width, height }}
      aria-hidden="true"
    />
  )
}
