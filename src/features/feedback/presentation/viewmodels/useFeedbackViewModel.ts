import { useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { browserDeviceInfo } from '../../data/browserInfo'
import {
  MAX_FEEDBACK_LENGTH,
  MAX_FEEDBACK_SUBJECT_LENGTH,
  type FeedbackType,
} from '../../domain/entities/Feedback'
import { SendFeedbackUseCase } from '../../domain/usecases/SendFeedbackUseCase'

interface FeedbackState {
  readonly type: FeedbackType
  readonly subject: string
  readonly message: string
  // The address of the account goes with the feedback only when this is checked
  readonly allowContact: boolean
  readonly sending: boolean
  readonly sent: boolean
  readonly failed: boolean
}

const EMPTY: FeedbackState = {
  type: 'BUG',
  subject: '',
  message: '',
  allowContact: false,
  sending: false,
  sent: false,
  failed: false,
}

// The form of the help tab, like FeedbackViewModel.kt
export function useFeedbackViewModel() {
  const user = useCurrentUser()
  const { feedbackRepository } = useAppContainer()
  const send = useMemo(
    () => new SendFeedbackUseCase(feedbackRepository, browserDeviceInfo(navigator.userAgent)),
    [feedbackRepository],
  )
  const [state, setState] = useState<FeedbackState>(EMPTY)
  // Without an address on the account (rare), nobody can be contacted back
  const email = user.email?.trim() ? user.email.trim() : null

  return {
    state,
    email,
    canSend: state.subject.trim() !== '' && state.message.trim() !== '' && !state.sending,
    setType: (type: FeedbackType) => setState((it) => ({ ...it, type })),
    setSubject: (subject: string) =>
      setState((it) => ({
        ...it,
        subject: subject.slice(0, MAX_FEEDBACK_SUBJECT_LENGTH),
        sent: false,
        failed: false,
      })),
    setMessage: (message: string) =>
      setState((it) => ({
        ...it,
        message: message.slice(0, MAX_FEEDBACK_LENGTH),
        sent: false,
        failed: false,
      })),
    setAllowContact: (allowContact: boolean) => setState((it) => ({ ...it, allowContact })),
    // Saved in the Firestore cache right away, sent once online
    send: async () => {
      setState((it) => ({ ...it, sending: true }))
      const contact = state.allowContact ? email : null
      try {
        const sent = await send.execute(user.id, state.type, state.subject, state.message, contact)
        setState((it) =>
          sent ? { ...EMPTY, type: it.type, sent: true } : { ...it, sending: false, failed: true },
        )
      } catch {
        setState((it) => ({ ...it, sending: false, failed: true }))
      }
    },
  }
}
