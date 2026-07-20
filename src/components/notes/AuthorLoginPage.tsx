import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, KeyRound, LogIn } from 'lucide-react'
import { supabase } from '../../lib/supabase'

export function AuthorLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) {
      setStatus('Supabase 尚未配置。')
      return
    }

    setStatus('正在验证…')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setStatus('登录失败，请检查邮箱和密码。')
      return
    }
    navigate('/notes')
  }

  return (
    <main className="notes-library relative z-10 grid min-h-screen place-items-center px-4 py-28">
      <section className="notes-writing-sheet w-full max-w-md rounded-[30px] p-7 shadow-[0_24px_80px_rgba(0,0,0,0.2)] sm:p-10">
        <Link to="/notes" className="inline-flex items-center gap-2 text-sm text-[#596473] transition hover:text-[#1d2330]"><ArrowLeft size={16} />返回记录空间</Link>
        <div className="mt-9"><p className="notes-eyebrow">Author access</p><h1 className="mt-4 text-4xl font-black tracking-[-0.05em] text-[#1d2330]">作者登录</h1><p className="mt-4 leading-7 text-[#596473]">仅用于同步、编辑和发布你的文章。</p></div>
        <form className="mt-8 grid gap-4" onSubmit={(event) => void signIn(event)}>
          <label className="grid gap-2 text-sm font-bold text-[#343b49]">邮箱<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="notes-auth-input" autoComplete="email" /></label>
          <label className="grid gap-2 text-sm font-bold text-[#343b49]">密码<input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="notes-auth-input" autoComplete="current-password" /></label>
          <button className="notes-save-button mt-2 justify-center" type="submit"><LogIn size={16} />进入作者模式</button>
        </form>
        {status ? <p className="mt-5 text-sm text-[#596473]">{status}</p> : null}
        <p className="mt-8 flex gap-2 text-xs leading-5 text-[#737987]"><KeyRound size={15} className="mt-0.5 shrink-0" />作者账号仅在 Supabase 控制台创建，本站不开放注册。</p>
      </section>
    </main>
  )
}
