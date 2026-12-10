import { failure } from '../../../../core/utils/result'
import type { Reauthentication } from '../../../auth/domain/entities/Reauthentication'
import type { AuthRepository, AuthResult } from '../../../auth/domain/repositories/AuthRepository'
import { MIN_PASSWORD_LENGTH } from '../../../auth/domain/usecases/authValidation'
import type { UserDataRepository } from '../repositories/UserDataRepository'

// The address may have been verified in the meantime, from the link of the email
export class RefreshUserUseCase {
  readonly #repository: AuthRepository

  constructor(repository: AuthRepository) {
    this.#repository = repository
  }

  execute(): Promise<AuthResult<void>> {
    return this.#repository.refreshUser()
  }
}

export class SendEmailVerificationUseCase {
  readonly #repository: AuthRepository

  constructor(repository: AuthRepository) {
    this.#repository = repository
  }

  execute(): Promise<AuthResult<void>> {
    return this.#repository.sendEmailVerification()
  }
}

// Lets an account created with Google also sign in with its address and a password
export class LinkPasswordUseCase {
  readonly #repository: AuthRepository

  constructor(repository: AuthRepository) {
    this.#repository = repository
  }

  execute(password: string): Promise<AuthResult<void>> {
    if (password.length < MIN_PASSWORD_LENGTH) return Promise.resolve(failure('WEAK_PASSWORD'))
    return this.#repository.linkPassword(password)
  }
}

// Proves the identity again, deletes the data, then the account. Each step
// stops the next one when it fails: the data is never deleted with a wrong
// password, and the account is never deleted with its data left. Same as
// DeleteAccountUseCase.kt.
export class DeleteAccountUseCase {
  readonly #authRepository: AuthRepository
  readonly #userDataRepository: UserDataRepository

  constructor(authRepository: AuthRepository, userDataRepository: UserDataRepository) {
    this.#authRepository = authRepository
    this.#userDataRepository = userDataRepository
  }

  async execute(userId: string, reauthentication: Reauthentication): Promise<AuthResult<void>> {
    if (reauthentication.kind === 'PASSWORD' && reauthentication.password === '') {
      return failure('INVALID_CREDENTIALS')
    }
    const proof = await this.#authRepository.reauthenticate(reauthentication)
    if (!proof.ok) return proof
    const data = await this.#userDataRepository.deleteAllData(userId)
    if (!data.ok) return data
    return this.#authRepository.deleteAccount()
  }
}
