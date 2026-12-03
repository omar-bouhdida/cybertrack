import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { CommandCenterPage } from '@/features/command-center/CommandCenterPage'
import { SectionPlaceholderPage } from '@/features/placeholder/SectionPlaceholderPage'
import { navigationItems } from '@/config/navigation'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<CommandCenterPage />} />
          {navigationItems
            .filter((item) => item.path !== '/')
            .map((item) => (
              <Route
                key={item.path}
                path={item.path.slice(1)}
                element={<SectionPlaceholderPage item={item} />}
              />
            ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
