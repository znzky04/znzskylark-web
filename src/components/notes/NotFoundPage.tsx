import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { PageMetadata } from '../layout/RouteMetadata'
export function NotFoundPage() {
  return <main className="not-found page-width"><PageMetadata title="页面未找到" robots="noindex, follow" /><p>404</p><h1>这里还没有故事。</h1><p>这个页面可能已经移动，或者地址输入有误。</p><Link className="action-button" reloadDocument to="/"><ArrowLeft size={18} />回到首页</Link></main>
}
