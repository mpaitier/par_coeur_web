// Longest subject and message kept with a feedback, same as Feedback.kt and
// the Firestore rules
export const MAX_FEEDBACK_SUBJECT_LENGTH = 100
export const MAX_FEEDBACK_LENGTH = 2000

export const FEEDBACK_TYPES = ['BUG', 'IDEA'] as const
export type FeedbackType = (typeof FEEDBACK_TYPES)[number]

// Versions sent with each feedback to understand a bug. On the site,
// androidVersion stays empty and device names the browser and the system.
export interface DeviceInfo {
  readonly appVersion: string
  readonly androidVersion: string
  readonly device: string
}

// A bug report or an idea sent from the settings. contactEmail is empty unless
// the user agreed to be contacted back.
export interface Feedback {
  readonly id: string
  readonly type: FeedbackType
  readonly subject: string
  readonly message: string
  readonly contactEmail: string
  readonly device: DeviceInfo
  // Epoch milliseconds
  readonly createdAt: number
}
