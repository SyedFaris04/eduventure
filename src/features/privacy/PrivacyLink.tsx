import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

export function PrivacyLink({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <Link to="/privacy" className={`text-sm font-semibold text-water-dark underline ${className}`}>
      {t('feedback.privacy')}
    </Link>
  )
}
