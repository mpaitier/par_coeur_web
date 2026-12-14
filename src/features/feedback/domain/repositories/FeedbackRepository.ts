import type { Feedback } from '../entities/Feedback'

// Feedback sent by the signed-in user, read by the developer from the
// Firebase console and by e-mail (Cloud Function notifyFeedback)
export interface FeedbackRepository {
  addFeedback(userId: string, feedback: Feedback): Promise<void>
}
