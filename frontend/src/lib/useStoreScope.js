import { useEffect, useState } from 'react'
import { useLocation, matchPath } from 'react-router-dom'
import api from './api'

// If the current page is a store page (/stores/:slug), returns that store's
// slug and the category names of its products. Elsewhere slug is null.
export default function useStoreScope() {
  const { pathname } = useLocation()
  const slug = matchPath('/stores/:slug', pathname)?.params.slug || null
  const [names, setNames] = useState(null)

  useEffect(() => {
    if (!slug) {
      setNames(null)
      return
    }
    let cancelled = false
    api
      .get(`/stores/${slug}`)
      .then(({ data }) => {
        if (!cancelled) setNames([...new Set(data.data.products.map((p) => p.category))])
      })
      .catch(() => {
        if (!cancelled) setNames(null)
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  return { slug, names }
}