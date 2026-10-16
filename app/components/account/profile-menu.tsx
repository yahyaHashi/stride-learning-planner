'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { UserRound, Settings, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLearning } from '@/components/learning/provider';
import { ProfileAvatar } from './profile-avatar';
import { postJSON } from '@/lib/http-client';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';

export function ProfileMenu() {
  const { data, preview, path } = useLearning();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpened = useRef(false);
  const loggingOut = useRef(false);
  function keepOpen() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }
  function leave() {
    keepOpen();
    if (hoverOpened.current) closeTimer.current = setTimeout(() => {
      if (!loggingOut.current) setOpen(false);
    }, 220);
  }
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);
  async function logout() {
    if (loggingOut.current) return;
    loggingOut.current = true;
    setBusy(true);
    setError('');
    try {
      if (!preview) await postJSON('/api/auth/sign-out', {});
      router.push(path('/log-in'));
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not log out. Try again.');
      loggingOut.current = false;
      setBusy(false);
      setOpen(true);
    }
  }
  return <DropdownMenu modal={false} open={open} onOpenChange={value => {
    keepOpen();
    if (!loggingOut.current) setOpen(value);
  }}>
    <DropdownMenuTrigger asChild>
      <button type="button" className="header-profile-trigger" aria-label="Account menu" aria-busy={busy}
        onPointerEnter={event => {
          keepOpen();
          if (event.pointerType === 'mouse' && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !open) { hoverOpened.current = true; setOpen(true); }
        }}
        onPointerLeave={leave}
        onPointerDown={event => { if (event.pointerType === 'mouse' && open) event.preventDefault(); }}
        onKeyDown={() => { hoverOpened.current = false; keepOpen(); }}>
        <ProfileAvatar size={64} className="neutral-avatar" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" sideOffset={10} className="header-profile-menu"
      onPointerEnter={keepOpen} onPointerLeave={leave}
      onKeyDown={() => { hoverOpened.current = false; keepOpen(); }}
      onCloseAutoFocus={event => { if (hoverOpened.current) event.preventDefault(); }}>
      <DropdownMenuLabel className="profile-menu-heading">{data.profile.display_name || 'Your account'}</DropdownMenuLabel>
      <DropdownMenuGroup>
        <DropdownMenuItem asChild disabled={busy}><Link href={path('/account')}><UserRound aria-hidden="true" />Your profile</Link></DropdownMenuItem>
        <DropdownMenuItem asChild disabled={busy}><Link href={path('/settings')}><Settings aria-hidden="true" />Settings</Link></DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem className="profile-menu-logout" disabled={busy} onSelect={event => { event.preventDefault(); void logout(); }}><LogOut aria-hidden="true" />{busy ? 'Logging out…' : 'Log out'}</DropdownMenuItem>
      </DropdownMenuGroup>
      {error && <p className="profile-menu-error" role="alert">{error}</p>}
    </DropdownMenuContent>
  </DropdownMenu>;
}
