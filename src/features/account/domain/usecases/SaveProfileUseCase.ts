import type { ProfileRepository } from '../repositories/ProfileRepository'
import type { SchoolRepository } from '../repositories/SchoolRepository'

// Saves the school and the promo. The school also joins the shared list, so
// the next users find it.
export class SaveProfileUseCase {
  readonly #repository: ProfileRepository
  readonly #schoolRepository: SchoolRepository

  constructor(repository: ProfileRepository, schoolRepository: SchoolRepository) {
    this.#repository = repository
    this.#schoolRepository = schoolRepository
  }

  execute(userId: string, school: string, promo: string): void {
    const profile = { school: school.trim(), promo: promo.trim() }
    this.#repository.saveProfile(userId, profile)
    if (profile.school !== '') this.#schoolRepository.addSchool(profile.school)
  }
}
