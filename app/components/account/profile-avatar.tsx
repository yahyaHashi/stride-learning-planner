"use client";
import Image from 'next/image';
import { useState, useSyncExternalStore } from 'react';
import { useLearning } from '@/components/learning/provider';

const placeholder = '/assets/screens/40-your-profile/ui/avatar-placeholder.svg';
let revision = 0;
const listeners = new Set<() => void>();
export function refreshProfilePhoto() { revision++; for (const listener of listeners) listener(); }
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
function AvatarImage({size,className,src}:{size:number;className?:string;src:string}) {
  const [failed,setFailed] = useState(false);
  return <Image src={failed ? placeholder : src} alt="" width={size} height={size} className={className} style={{objectFit:'cover',borderRadius:'50%'}} onError={() => setFailed(true)} unoptimized />;
}
export function ProfileAvatar({size,className}:{size:number;className?:string}) {
  const {data,preview} = useLearning();
  const version = useSyncExternalStore(subscribe,() => revision,() => 0);
  const src = !preview && data.account_id ? `/api/profile/photo?v=${version}` : placeholder;
  return <AvatarImage key={`${data.account_id}-${version}`} size={size} className={className} src={src} />;
}
