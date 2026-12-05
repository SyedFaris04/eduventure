import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

/** The privacy notice and the terms, side by side, wherever the game shows its small print. */
export function PrivacyLink({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const link = 'text-sm font-semibold text-water-dark underline'
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <Link to="/privacy" className={link}>
        {t('feedback.privacy')}
      </Link>
      <span aria-hidden className="text-wood-dark/50">·</span>
      <Link to="/terms" className={link}>
        {t('feedback.terms')}
      </Link>
    </span>
  )
}
