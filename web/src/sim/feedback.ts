/** Tester feedback mailto: prefilled version so bug reports are actionable. */
export const FEEDBACK_EMAIL = 'phatass731@gmail.com';
export function feedbackMailto(version: string, lang: 'en' | 'es' = 'en'): string {
  const subject = lang === 'es'
    ? `Scrap Yard Simulator v${version} — comentarios`
    : `Scrap Yard Simulator v${version} — feedback`;
  const body = lang === 'es'
    ? `Versión: ${version}\nQué pasó:\nQué esperaba:\n`
    : `Version: ${version}\nWhat happened:\nWhat I expected:\n`;
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
