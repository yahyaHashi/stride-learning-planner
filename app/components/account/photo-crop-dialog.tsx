'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ErrorMessage, PrimaryButton } from '@/components/learning/primitives';
import { exportPhotoCrop, getPhotoCrop, type PhotoPosition } from '@/lib/profile-photo-crop';
import styles from './photo-crop-dialog.module.css';

type LoadedPhoto = { image: HTMLImageElement; url: string };
type Drag = { id: number; x: number; y: number; center: PhotoPosition; scale: number };

export function PhotoCropDialog({ file, saving, onSave, onCancel, restoreFocus }: {
  file: File;
  saving: boolean;
  onSave: (photo: File) => Promise<void>;
  onCancel: () => void;
  restoreFocus: () => void;
}) {
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [position, setPosition] = useState<PhotoPosition>({ x: 0.5, y: 0.5 });
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<Drag | null>(null);
  const submitting = useRef(false);
  const busy = saving || processing;

  useEffect(() => {
    let active = true;
    const url = URL.createObjectURL(file);
    const image = new window.Image();
    image.src = url;
    image.decode().then(() => {
      if (!active) return;
      if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 64_000_000) {
        setError('This photo is too large to edit. Choose a smaller version.');
        return;
      }
      setPhoto({ image, url });
    }).catch(() => { if (active) setError('This photo could not be opened. Choose another JPG, PNG or WebP.'); });
    return () => { active = false; URL.revokeObjectURL(url); };
  }, [file]);

  const width = photo?.image.naturalWidth ?? 1;
  const height = photo?.image.naturalHeight ?? 1;
  const crop = getPhotoCrop(width, height, zoom, position);

  function changeZoom(value: number) {
    if (busy || !photo) return;
    const next = Math.min(3, Math.max(1, value));
    setPosition(getPhotoCrop(width, height, next, crop.center).center);
    setZoom(next);
  }
  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!photo || busy || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, center: crop.center, scale: crop.size / event.currentTarget.getBoundingClientRect().width };
    setDragging(true);
  }
  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId || busy) return;
    setPosition(getPhotoCrop(width, height, zoom, {
      x: start.center.x - (event.clientX - start.x) * start.scale / width,
      y: start.center.y - (event.clientY - start.y) * start.scale / height,
    }).center);
  }
  function endDrag() { drag.current = null; setDragging(false); }
  function moveWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (!photo || busy || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const step = crop.size * (event.shiftKey ? 0.1 : 0.02);
    const x = event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0;
    const y = event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0;
    setPosition(getPhotoCrop(width, height, zoom, { x: crop.center.x + x / width, y: crop.center.y + y / height }).center);
  }
  async function save() {
    if (!photo || busy || submitting.current) return;
    submitting.current = true;
    setProcessing(true);
    setError('');
    try { await onSave(await exportPhotoCrop(photo.image, crop)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Your photo could not be saved. Try again.'); }
    finally { submitting.current = false; setProcessing(false); }
  }

  return <Dialog open onOpenChange={open => { if (!open && !busy) onCancel(); }}>
    <DialogContent className={styles.dialog} showCloseButton={false}
      onInteractOutside={event => event.preventDefault()}
      onEscapeKeyDown={event => { if (busy) event.preventDefault(); }}
      onCloseAutoFocus={event => { event.preventDefault(); restoreFocus(); }}>
      <header>
        <DialogTitle className={styles.title}>Adjust your photo</DialogTitle>
        <DialogDescription className={styles.description}>Drag your photo to fit the circle, then zoom to frame it.</DialogDescription>
      </header>
      <div className={styles.stage} data-dragging={dragging} tabIndex={photo && !busy ? 0 : -1}
        role="group" aria-label="Photo position" aria-describedby="photo-crop-keyboard" aria-busy={!photo && !error}
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={event => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          endDrag();
        }} onPointerCancel={endDrag} onLostPointerCapture={endDrag} onKeyDown={moveWithKeyboard}>
        {photo ? <>
          {/* Local blob preview needs the original dimensions and free positioning. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt="" draggable={false} style={{ width: `${width / crop.size * 100}%`, height: `${height / crop.size * 100}%`, left: `${-crop.x / crop.size * 100}%`, top: `${-crop.y / crop.size * 100}%` }} />
          <span className={styles.mask} aria-hidden="true" />
        </> : <p role="status">{error ? 'Choose another photo to continue.' : 'Opening photo…'}</p>}
      </div>
      <p id="photo-crop-keyboard" className="sr-only">Use arrow keys to move the photo. Hold Shift for larger steps. Use the Zoom slider to change its size.</p>
      <div className={styles.controls}>
        <div className={styles.controlHeading}><label htmlFor="photo-crop-zoom">Zoom <output>{Math.round(zoom * 100)}%</output></label>
          <button type="button" disabled={!photo || busy} onClick={() => { setPosition({ x: 0.5, y: 0.5 }); setZoom(1); }}>Reset</button></div>
        <div className={styles.zoomRow}>
          <button type="button" aria-label="Zoom out" disabled={!photo || busy || zoom <= 1} onClick={() => changeZoom(zoom - 0.1)}>−</button>
          <input id="photo-crop-zoom" type="range" min="1" max="3" step="0.01" value={zoom} aria-valuetext={`${Math.round(zoom * 100)}%`} disabled={!photo || busy} onChange={event => changeZoom(Number(event.target.value))} />
          <button type="button" aria-label="Zoom in" disabled={!photo || busy || zoom >= 3} onClick={() => changeZoom(zoom + 0.1)}>+</button>
        </div>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      <footer className={styles.actions}>
        <button type="button" className={styles.cancel} disabled={busy} onClick={onCancel}>Cancel</button>
        <PrimaryButton type="button" disabled={!photo || busy} onClick={save}>{busy ? 'Saving photo…' : 'Save photo'}</PrimaryButton>
      </footer>
    </DialogContent>
  </Dialog>;
}
