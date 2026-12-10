import { create } from 'zustand'
import api from '../lib/api'

// State of the 15% new-account welcome offer for the signed-in user.
//   offer = { eligible, claimed, used, expired, active, percent, code, validDays, expiresAt }
export const useOfferStore = create((set, get) => ({
  offer: null,
  popupOpen: false,
  claiming: false,
  error: '',

  fetchOffer: async () => {
    try {
      const { data } = await api.get('/coupons/welcome')
      set({ offer: data.data })
      return data.data
    } catch {
      set({ offer: null })
      return null
    }
  },

  claim: async () => {
    set({ claiming: true, error: '' })
    try {
      const { data } = await api.post('/coupons/welcome/claim')
      set({ offer: data.data, claiming: false })
      return true
    } catch (err) {
      set({ claiming: false, error: err.response?.data?.message || 'Could not claim the offer. Please try again.' })
      return false
    }
  },

  openPopup: () => set({ popupOpen: true, error: '' }),
  closePopup: () => set({ popupOpen: false }),
  reset: () => set({ offer: null, popupOpen: false, claiming: false, error: '' }),
}))
