import type { HTMLAttributes, ReactNode } from 'react'

type CardProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'section' | 'article' | 'aside'
  strong?: boolean
  compact?: boolean
  children: ReactNode
}

export function Card({
  as: Tag = 'section',
  strong = false,
  compact = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  const classes = [
    'ix-card',
    strong ? 'ix-card-strong' : '',
    compact ? 'ix-card-compact' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  )
}
