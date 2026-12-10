import { create } from 'zustand'
import api from '../lib/api'

export const useWishlistStore = create((set, get) => ({
  products: [],
  loading: false,

  isWishlisted: (productId) => get().products.some((p) => p._id === productId),

  fetchWishlist: async () => {
    set({ loading: true })
    try {
      const { data } = await api.get('/wishlist')
      set({ products: data.data, loading: false })
    } catch {
      set({ loading: false })
    }
  },

  toggle: async (productId) => {
    const { data } = await api.post(`/wishlist/${productId}`)
    // backend only returns ids on toggle — refetch full objects
    await get().fetchWishlist()
    return data.added
  },
}))
