const authErrors: Record<string, string> = {
  'google-cancelled': 'Google sign-in was cancelled. Try again or use email.',
  'google-failed': 'Google sign-in could not be completed. Try again or use email.',
  'linkedin-cancelled': 'LinkedIn sign-in was cancelled. Try again or use email.',
  'linkedin-failed': 'LinkedIn sign-in could not be completed. Try again or use email.',
  'accounts-unavailable': 'Accounts are not available yet. Please try again later.',
};

export function authErrorMessage(code: unknown): string {
  return typeof code === 'string' && Object.hasOwn(authErrors, code) ? authErrors[code] : '';
}
