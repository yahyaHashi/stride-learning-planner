"use client";

import { learningXP } from "@/lib/rankings/model";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Dashboard } from "@/components/dashboard/dashboard";
import { CommunityProvider, useCommunity } from "@/components/community/provider";
import { useLearning } from "@/components/learning/provider";
import { Icon, PrimaryButton, ErrorMessage } from "@/components/learning/primitives";
import { fields, type CommunityData } from "@/lib/community/model";
import { dayInZone, shiftDay } from "@/lib/learning";

import { ProfileAvatar, refreshProfilePhoto } from "@/components/account/profile-avatar";
import { maxPhotoBytes, photoTypes } from "@/lib/profile-photo";
import { PhotoCropDialog } from "@/components/account/photo-crop-dialog";

const interestLabels: Record<string,string> = { technology:"Computer Science", design:"Arts and Humanities", business:"Business", languages:"Language Learning", science:"Physical Science and Engineering", "personal-growth":"Personal Development" };


function ProfileContent({ edit }: { edit: boolean }) {
  const { data, path, preview, updateProfile } = useLearning();
  const { data: community, owner } = useCommunity();
  const router = useRouter();
  const [name, setName] = useState(data.profile.display_name === "Learner" ? "" : data.profile.display_name);
  const [bio, setBio] = useState(data.profile.bio ?? "");
  const [selected, setSelected] = useState<string[]>(() => data.profile.interests.map(value => interestLabels[value] ?? value).filter((value, index, all) => all.indexOf(value) === index && fields.includes(value as typeof fields[number])));
  const [interestsTouched, setInterestsTouched] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const photoButton = useRef<HTMLButtonElement>(null);
  const savedPhotoButton = useRef<HTMLButtonElement>(null);
  const photoReturnFocus = useRef<HTMLElement | null>(null);
  const openingPhotoRef = useRef(false);
  const [openingPhoto, setOpeningPhoto] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [photoSaved, setPhotoSaved] = useState(false);
  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploading) return;
    setPhotoError(""); setPhotoSaved(false);
    if (!photoTypes.includes(file.type as typeof photoTypes[number])) { setPhotoError("Choose a JPG, PNG or WebP photo."); return; }
    if (file.size === 0 || file.size > maxPhotoBytes) { setPhotoError("Choose a photo smaller than 5 MB."); return; }
    photoReturnFocus.current = photoButton.current;
    setPhotoFile(file);
  }
  async function editSavedPhoto() {
    if (openingPhotoRef.current || uploading || busy) return;
    openingPhotoRef.current = true; setOpeningPhoto(true);
    setPhotoError(""); setPhotoSaved(false);
    photoReturnFocus.current = savedPhotoButton.current;
    try {
      const response = await fetch("/api/profile/photo", { cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (response.status === 401) throw new Error("Sign in again to edit your profile photo.");
      if (!response.ok) throw new Error("Your photo could not be opened. Please try again.");
      const photo = await response.blob();
      if (!photoTypes.includes(photo.type as typeof photoTypes[number]) || !photo.size) throw new Error("No saved photo yet. Open Edit profile and choose Upload photo.");
      if (photo.size > maxPhotoBytes) throw new Error("Choose a photo smaller than 5 MB in Edit profile.");
      setPhotoFile(new File([photo], "current-profile-photo", { type: photo.type }));
    } catch (cause) {
      setPhotoError(cause instanceof Error && !(cause instanceof TypeError) && cause.name !== "TimeoutError" ? cause.message : "Your photo could not be opened. Check your connection and try again.");
    } finally { openingPhotoRef.current = false; setOpeningPhoto(false); }
  }
  async function savePhoto(file: File) {
    setUploading(true);
    try {
      const body = new FormData(); body.append("photo",file);
      const response = await fetch("/api/profile/photo",{method:"POST",body,signal:AbortSignal.timeout(30000)});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Your photo could not be saved.");
      refreshProfilePhoto(); setPhotoSaved(true); setPhotoFile(null);
    } catch (cause) {
      if (cause instanceof Error && cause.name === "TimeoutError") throw new Error("The upload took too long. Check your connection and try again.");
      if (cause instanceof TypeError || cause instanceof SyntaxError) throw new Error("Your photo could not be uploaded. Check your connection and try again.");
      throw cause;
    }
    finally { setUploading(false); }
  }
  const completed = data.sessions.filter(session => session.completed_at).sort((a,b) => String(b.completed_at).localeCompare(String(a.completed_at)));
  const xp = learningXP(data).total;
  const today = dayInZone(data.profile.timezone), learned = new Set(completed.map(session => session.completed_date)), rests = new Set(data.rests.map(rest => rest.date));
  let cursor = learned.has(today) || rests.has(today) ? today : shiftDay(today, -1), streak = 0;
  for (let n = 0; n <= learned.size + rests.size; n++) { if (learned.has(cursor)) streak++; else if (!rests.has(cursor)) break; cursor = shiftDay(cursor,-1); }
  const circles = community.circles.filter(circle => !circle.example && community.members.some(member => member.circle_id === circle.id && member.user_id === owner));
  const firstCircle = circles[0];
  const displayName = data.profile.display_name === "Learner" ? "You" : data.profile.display_name;
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy || uploading || openingPhoto) return;
    setError(""); setBusy(true);
    try {
      await updateProfile({display_name:name.trim() || "Learner",bio:bio.trim(),...(interestsTouched ? {interests:selected} : {})});
      router.push(path("/account"));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Your profile could not be saved."); }
    finally { setBusy(false); }
  }
  function toggle(value: string) {
    setInterestsTouched(true);
    setSelected(current => current.includes(value) ? current.filter(item => item !== value) : current.length < 6 ? [...current,value] : current);
  }

  const editablePhoto = <button type="button" ref={savedPhotoButton} className="account-photo-edit"
    aria-label="Edit profile photo" aria-haspopup="dialog" aria-busy={openingPhoto}
    disabled={preview || uploading || busy || openingPhoto} onClick={editSavedPhoto}>
    <ProfileAvatar size={edit ? 150 : 124} />
    <span aria-hidden="true">{openingPhoto ? "Opening…" : "Edit"}</span>
  </button>;

  return <Dashboard section={`Your account / ${edit ? "Edit profile" : "Profile"}`} variant="community"><main className={`account-page ${edit ? "account-edit" : "account-profile"}`}>
    {edit ? <><Link className="account-back" href={path("/account")}><Icon name="arrow-left" screen="41-edit-profile" />Back to profile</Link><h1>Edit profile</h1><form onSubmit={save} className="account-edit-form"><div className="account-edit-columns"><div className="account-edit-left"><h2>Profile photo</h2><div className="account-photo-row">{editablePhoto}<div><input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose profile photo" onChange={choosePhoto} hidden /><button type="button" ref={photoButton} className="outline-button" disabled={preview || uploading || busy || openingPhoto} onClick={() => photoInput.current?.click()}>{uploading ? "Uploading…" : "Upload photo"}</button><p>{preview ? "Sign in to save a profile photo." : "JPG, PNG or WebP · up to 5 MB. Crop before saving."}</p>{photoSaved && <p role="status">Photo saved.</p>}<ErrorMessage>{photoError}</ErrorMessage></div></div><label>Display name<input value={name} onChange={event => setName(event.target.value)} placeholder="Enter your display name" maxLength={60} required /></label><label>Bio (optional)<textarea value={bio} onChange={event => setBio(event.target.value)} placeholder="Tell your learning community a little about yourself." maxLength={400} rows={5} /></label></div><div className="account-edit-right"><h2>Learning interests</h2><p>Choose the fields you want to explore.</p><div className="account-interest-options">{fields.map(field => <button type="button" key={field} className={selected.includes(field) ? "selected" : ""} aria-pressed={selected.includes(field)} onClick={() => toggle(field)}>{selected.includes(field) && <span aria-hidden="true">✓</span>}{field}</button>)}</div><small>Choose up to six interests.</small></div></div><ErrorMessage>{error}</ErrorMessage><footer><PrimaryButton disabled={busy || uploading || openingPhoto}>{busy ? "Saving…" : "Save changes"}</PrimaryButton><Link href={path("/account")}>Cancel</Link></footer></form></> : <><header className="account-title"><h1>Your profile</h1><Link className="primary-button" href={path("/account/edit")}><Icon name="pencil" screen="40-your-profile" />Edit profile</Link></header><section className="account-identity">{editablePhoto}<div><h2>{displayName}</h2><p>{data.profile.bio || "Bio not added yet."}</p>{photoSaved && <p role="status">Photo saved.</p>}<ErrorMessage>{photoError}</ErrorMessage></div></section><h2 className="account-section-title">Learning snapshot</h2><div className="account-stats">{[["chart-no-axes-column-increasing","Level","1"],["zap","XP",`${xp} XP`],["flame","Streak",streak ? `${streak} day${streak === 1 ? "" : "s"}` : "Not started"]].map(([icon,label,value]) => <section key={label}><span><Icon name={icon} screen="40-your-profile" /></span><div><small>{label}</small><strong>{value}</strong></div></section>)}</div><div className="account-bottom"><div><section className="account-panel"><h2>Learning interests</h2><p>Chosen during onboarding. You can update them anytime.</p><div className="account-interest-chips">{data.profile.interests.length ? data.profile.interests.map(value => <span key={value}>{interestLabels[value] ?? value}</span>) : <span>No interests chosen yet.</span>}</div></section><section className="account-panel account-community"><h2>My community</h2><p>The circles you’re part of.</p>{firstCircle ? <div><span><Icon name="users" screen="40-your-profile" />{firstCircle.name}</span><Link className="outline-button" href={path(`/community/${firstCircle.id}`)}>Open community</Link></div> : <div><span>No joined communities yet.</span><Link className="outline-button" href={path("/community")}>Explore community</Link></div>}</section></div><section className="account-recent"><h2>Recent learning</h2>{completed.length ? <div className="account-recent-list"><strong>{completed[0].topic}</strong><p>{completed[0].actual_minutes} minutes logged</p><Link className="primary-button" href={path("/courses")}>View courses</Link></div> : <><Image src="/assets/screens/40-your-profile/spark-seedling.png" alt="Spark waters a seedling" width={260} height={170} unoptimized /><h3>No study sessions yet.</h3><Link className="primary-button" href={path("/courses")}>Start learning</Link></>}</section></div></>}
    {photoFile && <PhotoCropDialog file={photoFile} saving={uploading} onSave={savePhoto} onCancel={() => setPhotoFile(null)} restoreFocus={() => (photoReturnFocus.current ?? photoButton.current)?.focus()} />}
  </main></Dashboard>;
}

export function ProfileScreen({edit=false,initial}:{edit?:boolean;initial?:CommunityData}) { return <CommunityProvider initial={initial}><ProfileContent edit={edit}/></CommunityProvider>; }
