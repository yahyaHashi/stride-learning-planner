/** Public policy details. Changes to these values require a new deployed policy version. */
export const minimumAge = 18;

export const legalPolicy = {
  version: '1.1',
  effectiveDate: '15 October 2026',
  effectiveDateISO: '2026-10-15',
  siteURL: 'https://stride-chi-plum.vercel.app',
  operatorName: 'Yahye Abdi Hashi',
  supportEmail: process.env.STRIDE_SUPPORT_EMAIL?.trim() || 'yahyeabdihashi189@gmail.com',
};
