import { useState, useCallback } from 'react'
import type { PageId } from '@/lib/constants'

export function useNavigation(defaultPage: PageId = 'home') {
  const [activePage, setActivePage] = useState<PageId>(defaultPage)

  const navigateTo = useCallback((pageId: PageId) => {
    setActivePage((current) => (current === pageId ? current : pageId))
  }, [])

  return { activePage, navigateTo }
}
