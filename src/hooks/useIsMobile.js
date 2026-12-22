import { useEffect, useState } from 'react'

export const MOBILE_QUERY = '(max-width: 768px)'

/** True on phone-sized screens. Used to show a simpler layout with fewer details. */
export default function useIsMobile(query = MOBILE_QUERY) {
  const get = () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches
  const [matches, setMatches] = useState(get)
  useEffect(() => {
    const mq = window.matchMedia?.(query)
    if (!mq) return
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}
