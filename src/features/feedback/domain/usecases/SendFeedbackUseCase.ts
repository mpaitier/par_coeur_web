import {
  MAX_FEEDBACK_LENGTH,
  MAX_FEEDBACK_SUBJECT_LENGTH,
  type DeviceInfo,
  type FeedbackType,
} from '../entities/Feedback'
import type { FeedbackRepository } from '../repositories/FeedbackRepository'

// Sends a bug report or an idea with the versions of the site and of the
// browser. contactEmail is kept only when the user agreed to be contacted
// back. false when the subject or the message is empty. Same as
// SendFeedbackUseCase.kt.
export class SendFeedbackUseCase {
  readonly #repository: FeedbackRepository
  readonly #device: DeviceInfo
  readonly #newId: () => string
  readonly #clock: () => number

  constructor(
    repository: FeedbackRepository,
    device: DeviceInfo,
    newId: () => string = () => crypto.randomUUID(),
    clock: () => number = Date.now,
  ) {
    this.#repository = repository
    this.#device = device
    this.#newId = newId
    this.#clock = clock
  }

  async execute(
    userId: string,
    type: FeedbackType,
    subject: string,
    message: string,
    contactEmail: string | null,
  ): Promise<boolean> {
    const title = subject.trim().slice(0, MAX_FEEDBACK_SUBJECT_LENGTH)
    const text = message.trim().slice(0, MAX_FEEDBACK_LENGTH)
    if (title === '' || text === '') return false
    await this.#repository.addFeedback(userId, {
      id: this.#newId(),
      type,
      subject: title,
      message: text,
      contactEmail: contactEmail?.trim() ?? '',
      device: this.#device,
      createdAt: this.#clock(),
    })
    return true
  }
}
