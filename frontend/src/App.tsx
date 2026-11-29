import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from '@/theme/ThemeProvider'
import { AppLayout } from '@/components/AppLayout'
import { Bill } from '@/features/bill/Bill'

const Activity = lazy(() => import('@/features/activity/Activity').then((m) => ({ default: m.Activity })))
const CustomerLedger = lazy(() => import('@/features/khata/CustomerLedger').then((m) => ({ default: m.CustomerLedger })))
const Khata = lazy(() => import('@/features/khata/Khata').then((m) => ({ default: m.Khata })))
const OrderList = lazy(() => import('@/features/stock/OrderList').then((m) => ({ default: m.OrderList })))
const ProductDetail = lazy(() => import('@/features/stock/ProductDetail').then((m) => ({ default: m.ProductDetail })))
const Stock = lazy(() => import('@/features/stock/Stock').then((m) => ({ default: m.Stock })))
const Reports = lazy(() => import('@/features/reports/Reports').then((m) => ({ default: m.Reports })))
const Settings = lazy(() => import('@/features/settings/Settings').then((m) => ({ default: m.Settings })))
const Gallery = lazy(() => import('@/pages/Gallery').then((m) => ({ default: m.Gallery })))

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Bill />} />
            <Route path="/khata" element={<Khata />} />
            <Route path="/khata/:id" element={<CustomerLedger />} />
            <Route path="/stock" element={<Stock />} />
            <Route path="/stock/order-list" element={<OrderList />} />
            <Route path="/stock/:id" element={<ProductDetail />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/activity" element={<Activity />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/gallery" element={<Gallery />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
