import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Users } from 'lucide-react'
import { useFriends } from './friendsApi'

/** The way into Friends from Home, with a badge for new requests and unread messages. */
export function FriendsLink({ uid, className, size = 20 }: { uid: string | undefined; className: string; size?: number }) {
  const { t } = useTranslation()
  const data = useFriends(uid).data
  const news = (data?.incoming.length ?? 0) + (data?.friends.reduce((n, f) => n + f.unread, 0) ?? 0)
  return (
    <Link to="/friends" className={`${className} relative`}>
      <Users size={size} aria-hidden /> {t('friends.open')}
      {news > 0 && (
        <span className="absolute -end-1 -top-1 min-w-5 rounded-full bg-danger px-1 text-center text-xs font-bold text-white" aria-label={t('friends.unread', { n: news })}>
          {news}
        </span>
      )}
    </Link>
  )
}
