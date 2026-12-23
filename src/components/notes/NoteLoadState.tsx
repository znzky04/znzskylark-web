import { Link } from 'react-router-dom'
import { PageMetadata } from '../layout/RouteMetadata'

export function NoteLoadState({ error, retry }: { error: boolean; retry: () => void }) {
  return (
    <main className="notes-library page-width" aria-busy={!error}>
      <PageMetadata title={error ? '记录暂时无法加载' : '正在打开记录'} robots={error ? 'noindex, follow' : undefined} />
      <Link to="/notes" className="notes-back-link">返回记录</Link>
      <h1 className="notes-state-heading">{error ? '暂时无法打开这篇记录' : '正在打开记录'}</h1>
      {error ? <div className="notes-error" role="alert"><p>请检查网络后重试。已保存在这台设备上的记录不会被删除。</p><button type="button" className="notes-text-button" onClick={retry}>重新加载</button></div> : <p className="notes-loading" role="status">正在读取内容，请稍候…</p>}
    </main>
  )
}
