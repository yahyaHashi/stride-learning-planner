import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/learning/primitives';
import { legalPolicy } from '@/lib/legal-policy';
import styles from './legal.module.css';

export default function LegalLayout({ children }: { children: ReactNode }) {
  const contact = legalPolicy.supportEmail;
  return <div className={styles.page}>
    <header className={styles.header}><Logo href="/sign-up" /><Link href="/log-in">Back to log in</Link></header>
    <main className={styles.content}>
      <p className={styles.notice}>Effective <time dateTime={legalPolicy.effectiveDateISO}>{legalPolicy.effectiveDate}</time> · Version {legalPolicy.version}</p>
      {children}
      <section id="contact"><h2>Contact Stride</h2><p>Operator: {legalPolicy.operatorName}.</p><p>For account support, privacy requests or community concerns, email <a href={`mailto:${contact}`}>{contact}</a>. Include the relevant item or request; do not send passwords or verification codes.</p></section>
    </main>
    <footer className={styles.footer}><span>Stride</span><nav aria-label="Legal"><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms</Link></nav></footer>
  </div>;
}
