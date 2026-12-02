import { lazy, Suspense } from 'react'
import {
  FolderKanban,
  Layers3,
  LoaderCircle,
  MapPinOff,
  Settings2,
} from 'lucide-react'
import { Route, Routes } from 'react-router'

import { AppLayout } from '@/components/layout/app-layout'
import { PlaceholderPage } from '@/pages/placeholder'
import { WelcomePage } from '@/pages/welcome'

const StoragePage = lazy(() =>
  import('@/pages/storage').then((module) => ({
    default: module.StoragePage,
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
          path="projects"
          element={
            <PlaceholderPage
              icon={FolderKanban}
              title="项目"
              description="这里将展示你创建的所有项目。现在是模板预留的位置，可以替换成项目列表、看板或任何你喜欢的样子。"
            />
          }
        />
        <Route
          path="library"
          element={
            <PlaceholderPage
              icon={Layers3}
              title="素材库"
              description="把常用的组件、图标、配色和灵感收集在这里。为你的创作准备一个随时可用的工具箱。"
            />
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
          path="settings"
          element={
            <PlaceholderPage
              icon={Settings2}
              title="设置"
              description="个人资料、偏好设置与主题选项都会出现在这里。先把工作流跑通，再逐步完善。"
            />
          }
        />
        <Route
          path="*"
          element={
            <PlaceholderPage
              icon={MapPinOff}
              title="页面走丢了"
              description="你访问的页面不存在，或者还没有被创建。回到欢迎页，继续你的创作旅程。"
            />
          }
        />
      </Route>
    </Routes>
  )
}

export default App
