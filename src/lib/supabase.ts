import { createClient } from '@supabase/supabase-js'

declare global {
  interface Window {
    ZNZSKYLARK_CONFIG?: { supabaseUrl?: string; supabasePublishableKey?: string }
  }
}

const runtime = typeof window === 'undefined' ? undefined : window.ZNZSKYLARK_CONFIG
const url = typeof runtime?.supabaseUrl === 'string' && runtime.supabaseUrl.trim()
const key = typeof runtime?.supabasePublishableKey === 'string' && runtime.supabasePublishableKey.trim()
const config = url && key ? { url, key } : {
  url: import.meta.env.VITE_SUPABASE_URL,
  key: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
}

function createNotesClient() {
  if (!config.url || !config.key) return null
  try {
    return createClient(config.url, config.key, { auth: { persistSession: true, autoRefreshToken: true } })
  } catch {
    console.warn('记录空间云端配置无效，当前使用本机模式。')
    return null
  }
}

export const supabase = createNotesClient()
