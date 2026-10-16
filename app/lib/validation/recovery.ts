import { z } from 'zod';
export const resetPasswordSchema = z.object({
  password: z.string().min(8, 'Use at least 8 characters.').max(128),
  confirmation: z.string().min(1, 'Confirm your new password.').max(128),
}).strict().refine(value => value.password === value.confirmation, { message: 'Passwords don’t match. Check both fields and try again.', path: ['confirmation'] });
