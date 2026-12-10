import {
  Laptop, Shirt, Home, Watch, Camera, Gamepad2,
  Smartphone, Sparkles, Dumbbell, Baby, BookOpen, Car,
} from 'lucide-react'

// Single source of truth for category names + icons — used by the Navbar
// mega-menu, the homepage Categories grid, the product listing filter
// sidebar, and the seller "add product" form. Keep this in sync with
// backend/src/data/seedData.js if you add/rename a category there.
export const CATEGORIES = [
  { name: 'Electronics', icon: Laptop },
  { name: 'Mobiles & Tablets', icon: Smartphone },
  { name: 'Fashion', icon: Shirt },
  { name: 'Home & Living', icon: Home },
  { name: 'Watches', icon: Watch },
  { name: 'Cameras', icon: Camera },
  { name: 'Gaming', icon: Gamepad2 },
  { name: 'Beauty & Personal Care', icon: Sparkles },
  { name: 'Sports & Outdoor', icon: Dumbbell },
  { name: 'Kids & Baby', icon: Baby },
  { name: 'Books & Stationery', icon: BookOpen },
  { name: 'Automotive & Motorbike', icon: Car },
]

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name)
