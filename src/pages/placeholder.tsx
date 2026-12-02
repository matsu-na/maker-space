import type { LucideIcon } from 'lucide-react'
import { ArrowLeft, Construction } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

type PlaceholderPageProps = {
  title: string
  description: string
  icon: LucideIcon
}

export function PlaceholderPage({
  title,
  description,
  icon: Icon,
}: PlaceholderPageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="flex min-h-[58vh] flex-col items-center justify-center px-4 text-center"
    >
      <div className="relative mb-6">
        <div className="absolute inset-0 scale-150 rounded-full bg-primary/10 blur-2xl" />
        <div className="relative flex size-16 items-center justify-center rounded-2xl border bg-card text-primary shadow-sm">
          <Icon className="size-7" />
        </div>
      </div>

      <Badge variant="outline" className="mb-4 bg-background/60">
        <Construction />
        页面占位
      </Badge>

      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        {description}
      </p>

      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Button asChild variant="outline">
          <Link to="/">
            <ArrowLeft />
            返回欢迎页
          </Link>
        </Button>
      </div>

      <div className="mt-10 w-full max-w-sm rounded-2xl border border-dashed bg-card/40 p-4 text-left">
        <p className="text-xs font-medium">下一步</p>
        <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
          在 <code className="rounded bg-muted px-1.5 py-0.5">src/pages</code>{' '}
          创建页面，然后在{' '}
          <code className="rounded bg-muted px-1.5 py-0.5">src/App.tsx</code>{' '}
          中替换这个占位组件。
        </p>
      </div>
    </motion.div>
  )
}
