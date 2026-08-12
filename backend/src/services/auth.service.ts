import bcrypt from 'bcryptjs';
import { findUserByEmail, findUserById } from '../repositories/users.repo';
import { signToken } from '../utils/jwt';
import { ApiError } from '../utils/ApiError';

export async function login(email: string, password: string) {
  const user = await findUserByEmail(email);
  if (!user || !user.is_active) {
    throw ApiError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) {
    throw ApiError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const token = signToken({ userId: user.id, role: user.role });
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

export async function getCurrentUser(userId: number) {
  const user = await findUserById(userId);
  if (!user) throw ApiError.notFound('User not found.');
  return user;
}
