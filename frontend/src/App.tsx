import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from '@/theme/ThemeProvider'
import { AppLayout } from '@/components/AppLayout'
import { Activity } from '@/features/activity/Activity'
import { Bill } from '@/features/bill/Bill'
import { CustomerLedger } from '@/features/khata/CustomerLedger'
import { Khata } from '@/features/khata/Khata'
import { OrderList } from '@/features/stock/OrderList'
import { ProductDetail } from '@/features/stock/ProductDetail'
import { Stock } from '@/features/stock/Stock'
import { Reports } from '@/features/reports/Reports'
import { Settings } from '@/features/settings/Settings'
import { Gallery } from '@/pages/Gallery'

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
