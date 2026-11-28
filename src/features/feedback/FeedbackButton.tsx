import { useState } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { MessageSquareHeart } from 'lucide-react'
import { Button, Modal } from '../../components/ui'
import { ageBandFromBirthYear } from '../authentication/ageBand'
import { useSession } from '../authentication/useSession'
import { useMyProfile } from '../onboarding/useReferenceData'
import { FeedbackForm } from './FeedbackForm'

/** 13 and over may type (a hint only: send_feedback checks the age band again). An unknown birth year gets presets. */
export function useCanTypeFeedback() {
  const { session } = useSession()
  const year = useMyProfile(session?.user.id).data?.birth_year
  return year != null && ageBandFromBirthYear(year) !== 'under13'
}

/** The form in a modal, for screens that are not already inside a <dialog> (React passes a dialog's close event up). */
export function FeedbackButton({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const canType = useCanTypeFeedback()
  const { pathname } = useLocation()
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)} className={className}>
        <MessageSquareHeart size={18} aria-hidden /> {t('feedback.title')}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('feedback.title')}>
        {open && <FeedbackForm canType={canType} screen={pathname} />}
      </Modal>
    </>
  )
}
