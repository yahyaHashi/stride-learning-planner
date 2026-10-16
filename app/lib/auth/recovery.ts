// Only pass claims returned by auth.getClaims(), never decoded browser input.
export const recoveryWindowSeconds = 15 * 60;

export function hasRecentRecovery(claims: Record<string, unknown> | undefined, userId: string, now = Date.now()) {
  if (!claims || claims.sub !== userId || claims.role !== 'authenticated' || typeof claims.session_id !== 'string' || !claims.session_id || !Array.isArray(claims.amr)) return false;
  const seconds = Math.floor(now / 1000);
  return claims.amr.some(entry => entry && typeof entry === 'object' && entry.method === 'recovery' && typeof entry.timestamp === 'number' && Number.isFinite(entry.timestamp) && entry.timestamp <= seconds && seconds - entry.timestamp < recoveryWindowSeconds);
}
