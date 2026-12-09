import type { Profile } from '../../domain/entities/Profile'
import type { ProfileModel } from '../models/ProfileModel'

export const toProfile = (model: ProfileModel): Profile => ({
  username: model.username,
  school: model.school,
  promo: model.promo,
})
