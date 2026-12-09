import type { AuthProvider } from '../../domain/entities/AuthProvider'
import type { User } from '../../domain/entities/User'
import type { UserModel } from '../models/UserModel'

const PROVIDERS: Partial<Record<string, AuthProvider>> = {
  password: 'PASSWORD',
  'google.com': 'GOOGLE',
}

// Unknown providers are left out: the app only offers these two
export function toUser(model: UserModel): User {
  const providers = new Set<AuthProvider>()
  for (const id of model.providerIds) {
    const provider = PROVIDERS[id]
    if (provider) providers.add(provider)
  }
  return {
    id: model.id,
    email: model.email,
    isEmailVerified: model.isEmailVerified,
    providers,
  }
}
