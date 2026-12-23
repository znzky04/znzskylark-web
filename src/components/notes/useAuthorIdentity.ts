import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export function useAuthorIdentity() {
  // undefined while the initial auth event is pending, null when signed out.
  const [userId, setUserId] = useState<string | null | undefined>(supabase ? undefined : null)
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return userId
}
