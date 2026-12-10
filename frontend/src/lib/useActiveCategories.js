
import { useEffect, useState } from 'react'
import api from './api'

export default function useActiveCategories() {
  const [names, setNames] = useState(null)

  useEffect(() => {
    api
      .get('/products/categories')
      .then(({ data }) => setNames(data.data))
      .catch(() => setNames([]))
  }, [])

  return names
}