import { Icon } from './Icon'
import { useT } from '../lib/language'
import { Banner } from './Banner'
import type { ICONS } from './icons'

export function PageHeader({ icon, title, action, onAction }: { icon: keyof typeof ICONS; title: string; action: string; onAction: () => void }) {
  return (
    <Banner icon={icon} title={title}>
      <button onClick={onAction} className="inline-flex min-h-13 items-center gap-2 rounded-full bg-page px-6 text-left font-bold text-ink transition duration-200 hover:brightness-150 active:scale-97">
        <Icon name="plus" className="size-5 shrink-0 text-accent" />{action}
      </button>
    </Banner>
  )
}

export function EditLink({ of, onClick }: { of: string; onClick: () => void }) {
  const t = useT()
  return (
    <button aria-label={t('editOf', { title: of })} className="min-h-12 shrink-0 px-2 max-sm:-ml-2 font-semibold text-accent underline-offset-4 hover:underline" onClick={onClick}>
      {t('edit')}
    </button>
  )
}
