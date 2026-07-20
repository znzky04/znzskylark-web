import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <main className="relative z-10 grid min-h-screen place-items-center px-5 pt-24">
      <div className="vn-panel max-w-lg rounded-[32px] p-8 text-center">
        <p className="fine-label">404</p>
        <h1 className="mt-4 text-4xl font-black">这个入口暂时不存在</h1>
        <p className="mt-4 text-[var(--muted)]">可能是文章路径、分类或页面地址写错了。</p>
        <Link className="mt-8 inline-flex rounded-full bg-[var(--ink)] px-5 py-3 font-semibold text-[#071316]" to="/">
          回到首页
        </Link>
      </div>
    </main>
  )
}
