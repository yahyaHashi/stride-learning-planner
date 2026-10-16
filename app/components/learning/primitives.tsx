import Link from 'next/link';
import Image from 'next/image';
import type { ReactNode, CSSProperties, ButtonHTMLAttributes } from 'react';

export function Logo({ href = "/", className = "" }: { href?: string; className?: string }) { return <Link className={`stride-logo ${className}`} href={href} aria-label="Stride home"><Image src="/assets/stride-logo/stride-mark.svg" width={48} height={61} alt="Stride" unoptimized /><span className="stride-wordmark" aria-hidden="true">Stride</span></Link>; }
export function Icon({ name, screen = '07-new-user-dashboard', className = '' }: { name: string; screen?: string; className?: string }) {
  return <span aria-hidden="true" className={`stride-icon ${className}`} style={{ '--icon-url': `url('/assets/screens/${screen}/icons/${name}.svg')` } as CSSProperties} />;
}
export function PrimaryButton({ children, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) { return <button className={`primary-button ${className}`} {...props}>{children}</button>; }
export function ErrorMessage({ children }: { children: ReactNode }) { return children ? <p className="form-error" role="alert">{children}</p> : null; }
export function SplitLayout({ children, screen, illustration, caption, kind = 'onboarding', homeRoute = '/' }: { children: ReactNode; screen: string; illustration: string; caption: ReactNode; kind?: 'auth' | 'onboarding'; homeRoute?: string }) {
  return <main className={`split-layout split-${kind} screen-${screen.slice(0,2)}`}><section className="split-main"><Logo href={homeRoute} />{children}</section><aside className="split-art" aria-label="Learning illustration"><div className="illustration-frame"><Image className="spark-art" src={`/assets/screens/${screen}/${illustration}.png`} width={screen.startsWith('02') || screen.startsWith('03') ? 1374 : 1536} height={screen.startsWith('02') || screen.startsWith('03') ? 1145 : 1024} alt="" unoptimized loading="eager" /></div><div className="art-caption"><h2>{caption}</h2><Image src={`/assets/screens/${screen}/ui/caption-underline.svg`} width={540} height={28} alt="" unoptimized /></div></aside></main>;
}
