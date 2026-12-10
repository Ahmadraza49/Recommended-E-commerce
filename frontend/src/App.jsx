import { useEffect, lazy, Suspense } from 'react'
import { useAuthStore } from './store/authStore'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { ThemeProvider } from './lib/ThemeContext'

import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ChatWidget from './components/ChatWidget'
import ProtectedRoute from './components/ProtectedRoute'
import ErrorBoundary from './components/ErrorBoundary'
import WelcomeOffer from './components/WelcomeOffer'
import { ConfirmProvider } from './components/ConfirmDialog'
import NotFound from './pages/NotFound'

import Hero from './components/Hero'
import PromoBanner from './components/PromoBanner'
import Categories from './components/Categories'
import FlashSaleSection from './components/FlashSaleSection'
import RecommendedForYou from './components/RecommendedForYou'
import TrendingProducts from './components/TrendingProducts'
import WhyChooseUs from './components/WhyChooseUs'
import Testimonials from './components/Testimonials'
import Newsletter from './components/Newsletter'

import Login from './pages/Login'
import Signup from './pages/Signup'
import ForgotPassword from './pages/auth/ForgotPassword'
import VerifyOTP from './pages/auth/VerifyOTP'

import ProductListing from './pages/ProductListing'
import ProductDetail from './pages/ProductDetail'
import SmartSearch from './pages/SmartSearch'
import StorePage from './pages/StorePage'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Orders from './pages/Orders'
import OrderDetail from './pages/OrderDetail'
import Wishlist from './pages/Wishlist'
import Profile from './pages/Profile'

const About = lazy(() => import('./pages/About'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Terms = lazy(() => import('./pages/Terms'))
const Help = lazy(() => import('./pages/Help'))
const Returns = lazy(() => import('./pages/Returns'))
const Contact = lazy(() => import('./pages/Contact'))
const Careers = lazy(() => import('./pages/Careers'))
const SellerOnboarding = lazy(() => import('./pages/seller/SellerOnboarding'))
const SellerLayout = lazy(() => import('./pages/seller/SellerLayout'))
const SellerOverview = lazy(() => import('./pages/seller/SellerOverview'))
const SellerProducts = lazy(() => import('./pages/seller/SellerProducts'))
const SellerProductForm = lazy(() => import('./pages/seller/SellerProductForm'))
const SellerOrders = lazy(() => import('./pages/seller/SellerOrders'))
const SellerInsights = lazy(() => import('./pages/seller/SellerInsights'))
const SellerStore = lazy(() => import('./pages/seller/SellerStore'))

const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const AdminSellers = lazy(() => import('./pages/admin/AdminSellers'))
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'))
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'))
const AdminCoupons = lazy(() => import('./pages/admin/AdminCoupons'))
const AdminRecommendations = lazy(() => import('./pages/admin/AdminRecommendations'))
function LandingPage() {
  return (
    <>
      <Hero />
      <PromoBanner />
      <Categories />
      <FlashSaleSection />
      <RecommendedForYou />
      <TrendingProducts />
      <WhyChooseUs />
      <Testimonials />
      <Newsletter />
    </>
  )
}

// Login and Signup are full-screen split pages with their own logo, so the site navbar and
// footer stay hidden there (otherwise the navbar sits on top of the page and the logo shows twice).
const FULL_SCREEN_AUTH = ['/login', '/signup']

function SiteNavbar() {
  const { pathname } = useLocation()
  return FULL_SCREEN_AUTH.includes(pathname) ? null : <Navbar />
}

function SiteFooter() {
  const { pathname } = useLocation()
  return FULL_SCREEN_AUTH.includes(pathname) ? null : <Footer />
}

export default function App() {
  const { token, refreshMe } = useAuthStore()

  useEffect(() => {
    if (token) refreshMe()
  }, [])

  return (
    <ThemeProvider>
      <ConfirmProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-paper dark:bg-ink text-ink dark:text-paper">
          <SiteNavbar />
          <main>
            <ErrorBoundary>
            <Suspense fallback={<div className="pt-32 text-center text-slate-550">Loading…</div>}>
            <Routes>
              <Route path="/" element={<LandingPage />} />

              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/verify-otp" element={<VerifyOTP />} />

              <Route path="/products" element={<ProductListing />} />
              <Route path="/products/:slug" element={<ProductDetail />} />
              <Route path="/search" element={<SmartSearch />} />
              <Route path="/about" element={<About />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/help" element={<Help />} />
              <Route path="/returns" element={<Returns />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/careers" element={<Careers />} />
              <Route path="/stores/:slug" element={<StorePage />} />

              <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
              <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
              <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
              <Route path="/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
              <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

              <Route path="/sell/start" element={<ProtectedRoute><SellerOnboarding /></ProtectedRoute>} />
              <Route
                path="/seller"
                element={
                  <ProtectedRoute roles={['seller', 'admin']}>
                    <SellerLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<SellerOverview />} />
                <Route path="products" element={<SellerProducts />} />
                <Route path="products/new" element={<SellerProductForm />} />
                <Route path="products/:id/edit" element={<SellerProductForm />} />
                <Route path="orders" element={<SellerOrders />} />
                <Route path="insights" element={<SellerInsights />} />
                <Route path="store" element={<SellerStore />} />
              </Route>

              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminOverview />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="sellers" element={<AdminSellers />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="coupons" element={<AdminCoupons />} />
                <Route path="recommendations" element={<AdminRecommendations />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
            </ErrorBoundary>
          </main>
          <SiteFooter />
          <ChatWidget />
          <WelcomeOffer />
        </div>
      </BrowserRouter>
      </ConfirmProvider>
    </ThemeProvider>
  )
}