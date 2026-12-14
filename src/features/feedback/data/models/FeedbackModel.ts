import type { DocumentData } from 'firebase/firestore'
import { intField, textField } from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import { FEEDBACK_TYPES, type Feedback } from '../../domain/entities/Feedback'

// Collection "feedback": created by the user, never changed. Same fields as
// FeedbackModel.kt, the type stored as its name: the Firestore rules refuse
// any other field. null for a type this version does not know.
export const feedbackMapping: FirestoreMapping<Feedback> = {
  idOf: (feedback) => feedback.id,
  read: (id: string, data: DocumentData): Feedback | null => {
    const type = FEEDBACK_TYPES.find((it) => it === data.type)
    if (!type) return null
    return {
      id,
      type,
      subject: textField(data.subject),
      message: textField(data.message),
      contactEmail: textField(data.contactEmail),
      device: {
        appVersion: textField(data.appVersion),
        androidVersion: textField(data.androidVersion),
        device: textField(data.device),
      },
      createdAt: intField(data.createdAt),
    }
  },
  write: (feedback) => ({
    id: feedback.id,
    type: feedback.type,
    subject: feedback.subject,
    message: feedback.message,
    contactEmail: feedback.contactEmail,
    appVersion: feedback.device.appVersion,
    androidVersion: feedback.device.androidVersion,
    device: feedback.device.device,
    createdAt: feedback.createdAt,
  }),
}
