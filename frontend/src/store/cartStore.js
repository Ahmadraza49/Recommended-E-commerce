import { create } from 'zustand'
import api from '../lib/api'

export const useCartStore = create((set, get) => ({
  items: [],
  loading: false,
  loaded: false, // true once the cart has been fetched at least once

  count: () => get().items.reduce((s, i) => s + i.quantity, 0),
  total: () =>
    get().items.reduce((s, i) => {
      const price = i.product?.discountPrice || i.product?.price || 0
      return s + price * i.quantity
    }, 0),

  fetchCart: async () => {
    set({ loading: true })
    try {
      const { data } = await api.get('/cart')
      set({ items: data.data.items || [], loading: false, loaded: true })
    } catch {
      set({ loading: false, loaded: true })
    }
  },

  addToCart: async (productId, quantity = 1, color = '', size = '') => {
    const { data } = await api.post('/cart', { productId, quantity, color, size })
    set({ items: data.data.items })
  },

  updateQuantity: async (productId, quantity) => {
    const { data } = await api.put(`/cart/${productId}`, { quantity })
    set({ items: data.data.items })
  },

  removeItem: async (productId) => {
    const { data } = await api.delete(`/cart/${productId}`)
    set({ items: data.data.items })
  },

  clearCart: async () => {
    await api.delete('/cart')
    set({ items: [] })
  },
}))
