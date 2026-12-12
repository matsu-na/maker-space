import { lazy, Suspense } from 'react'
import { LoaderCircle, MapPinOff } from 'lucide-react'
import { Route, Routes } from 'react-router'

import { AppLayout } from '@/components/layout/app-layout'
import { PlaceholderPage } from '@/pages/placeholder'
import { SettingsPage } from '@/pages/settings'
import { WelcomePage } from '@/pages/welcome'

const CheckInPage = lazy(() =>
  import('@/pages/checkin').then((module) => ({
    default: module.CheckInPage,
  })),
)

const DocsPage = lazy(() =>
  import('@/pages/docs').then((module) => ({
    default: module.DocsPage,
  })),
)

const LivePage = lazy(() =>
  import('@/pages/live').then((module) => ({
    default: module.LivePage,
  })),
)

const MemoPage = lazy(() =>
  import('@/pages/memo').then((module) => ({
    default: module.MemoPage,
  })),
)

const WatchPage = lazy(() =>
  import('@/pages/watch').then((module) => ({
    default: module.WatchPage,
  })),
)

const StoragePage = lazy(() =>
  import('@/pages/storage').then((module) => ({
    default: module.StoragePage,
  })),
)

const ToolsPage = lazy(() =>
  import('@/pages/tools').then((module) => ({
    default: module.ToolsPage,
  })),
)

const ToolDetailPage = lazy(() =>
  import('@/pages/tool-detail').then((module) => ({
    default: module.ToolDetailPage,
  })),
)

function PageLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<WelcomePage />} />
        <Route
          path="checkin"
          element={
            <Suspense fallback={<PageLoading />}>
              <CheckInPage />
            </Suspense>
          }
        />
        <Route
          path="storage"
          element={
            <Suspense fallback={<PageLoading />}>
              <StoragePage />
            </Suspense>
          }
        />
        <Route
          path="tools"
          element={
            <Suspense fallback={<PageLoading />}>
              <ToolsPage />
            </Suspense>
          }
        />
        <Route
          path="tools/:toolKey"
          element={
            <Suspense fallback={<PageLoading />}>
              <ToolDetailPage />
            </Suspense>
          }
        />
        <Route
          path="docs"
          element={
            <Suspense fallback={<PageLoading />}>
              <DocsPage />
            </Suspense>
          }
        />
        <Route
          path="docs/:docId"
          element={
            <Suspense fallback={<PageLoading />}>
              <DocsPage />
            </Suspense>
          }
        />
        <Route path="settings" element={<SettingsPage />} />
        <Route
          path="live"
          element={
            <Suspense fallback={<PageLoading />}>
              <LivePage />
            </Suspense>
          }
        />
        <Route
          path="memo"
          element={
            <Suspense fallback={<PageLoading />}>
              <MemoPage />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <PlaceholderPage
              icon={MapPinOff}
              title="页面走丢了"
              description="你访问的页面不存在，或者还没有被创建。回到首页，继续你的旅程。"
            />
          }
        />
      </Route>

      {/* 手机观看页占满整屏，不套用工作台布局。 */}
      <Route
        path="watch"
        element={
          <Suspense fallback={<PageLoading />}>
            <WatchPage />
          </Suspense>
        }
      />
    </Routes>
  )
}

export default App
