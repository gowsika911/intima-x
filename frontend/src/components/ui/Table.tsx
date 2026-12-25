import type { ReactNode } from 'react'

export type TableColumn<T> = {
  key: string
  header: string
  align?: 'left' | 'right'
  render: (row: T) => ReactNode
}

type TableProps<T> = {
  rows: T[]
  columns: TableColumn<T>[]
  rowKey: (row: T, index: number) => string | number
  caption?: string
}

export function Table<T>({ rows, columns, rowKey, caption }: TableProps<T>) {
  return (
    <>
      <div className="ix-table-wrap ix-table-desktop">
        <table className="ix-table">
          {caption && <caption className="ix-sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={col.align === 'right' ? 'ix-align-right' : undefined}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={rowKey(row, index)}>
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={col.align === 'right' ? 'ix-align-right' : undefined}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ix-stacked-list">
        {rows.map((row, index) => (
          <article className="ix-stacked-card" key={rowKey(row, index)}>
            {columns.map((col) => (
              <div className="ix-stacked-row" key={col.key}>
                <span className="ix-stacked-label">{col.header}</span>
                <span>{col.render(row)}</span>
              </div>
            ))}
          </article>
        ))}
      </div>
    </>
  )
}
