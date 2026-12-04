import { useEffect, useRef, useState } from 'react';
import { Check, Image as ImageIcon, RefreshCw, RotateCcw, SwitchCamera, X } from 'lucide-react';
import { processFile, processImage, useObjectUrl } from '../../checkin/image';
import { PHOTO_VIEWS, type PhotoView } from '../../checkin/model';
import type { NewPhoto } from '../../checkin/repo';
import { sounds, unlockAudio } from '../../lib/sound';

/*
 * Kamera für Fortschrittsfotos – direkt in der App, das Foto landet NICHT in der iPhone-Galerie.
 *
 * Posen-Hilfe: Das letzte Foto derselben Ansicht liegt halb durchsichtig über dem Kamerabild.
 * So stellst du dich jedes Mal gleich hin und hast den gleichen Abstand.
 * Selbstauslöser: 3 oder 10 Sekunden, damit du das iPhone hinstellen und zurücktreten kannst.
 *
 * Die Frontkamera wird (wie ein Spiegel) gespiegelt angezeigt, gespeichert wird das Foto aber
 * seitenrichtig. Die Posen-Hilfe wird dafür genauso gespiegelt wie das Kamerabild.
 */

type Facing = 'user' | 'environment';
const TIMERS = [0, 3, 10] as const;

export function Camera({
  view,
  ghost,
  onDone,
  onClose,
}: {
  view: PhotoView;
  /** Letztes Foto dieser Ansicht (für die Posen-Hilfe). */
  ghost?: Blob;
  onDone: (photo: NewPhoto) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [facing, setFacing] = useState<Facing>('environment');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timer, setTimer] = useState<(typeof TIMERS)[number]>(10);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [ghostOn, setGhostOn] = useState(true);
  const [shot, setShot] = useState<NewPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const ghostUrl = useObjectUrl(ghost);
  const shotUrl = useObjectUrl(shot?.image);
  const label = PHOTO_VIEWS.find((v) => v.id === view)!;

  // Kamera starten (und beim Wechsel vorne/hinten neu starten). Beim Schließen immer ausschalten.
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    setReady(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Dieser Browser erlaubt keine Kamera in der App. Nimm das Foto mit der iPhone-Kamera oder aus der Galerie auf.');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false })
      .then(async (s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = s;
        await video.play().catch(() => undefined);
        setError(null);
        setReady(true);
      })
      .catch((err: unknown) => {
        const denied = err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
        setError(
          denied
            ? 'Die App darf die Kamera nicht benutzen. Erlaube es beim nächsten Nachfragen oder in den iPhone-Einstellungen. Bis dahin: Foto mit der iPhone-Kamera oder aus der Galerie.'
            : 'Die Kamera lässt sich gerade nicht starten. Nimm das Foto mit der iPhone-Kamera oder aus der Galerie auf.',
        );
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  // Selbstauslöser
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setCountdown(null);
      void capture();
      return;
    }
    sounds.tick();
    const id = setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(id);
    // capture ist bewusst nicht in der Liste (würde den Countdown neu starten).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown]);

  async function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    setBusy(true);
    try {
      const p = await processImage(video, video.videoWidth, video.videoHeight, view);
      sounds.phase();
      setShot(p);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Das Foto konnte nicht gespeichert werden.');
    } finally {
      setBusy(false);
    }
  }

  async function fromFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      setShot(await processFile(file, view));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Das Foto konnte nicht geöffnet werden.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const mirrored = facing === 'user';

  return (
    <div className="cam" role="dialog" aria-modal="true" aria-label={`Foto ${label.label}`}>
      <div className="cam-top">
        <button type="button" className="cam-icon" aria-label="Schließen" onClick={onClose}>
          <X size={26} />
        </button>
        <p className="cam-title">{label.label}</p>
        <button
          type="button"
          className="cam-icon"
          aria-label="Kamera wechseln"
          disabled={!!error || !!shot || countdown !== null}
          onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
        >
          <SwitchCamera size={26} />
        </button>
      </div>

      <div className="cam-stage">
        {shot && shotUrl ? (
          <img className="cam-media" src={shotUrl} alt={`Dein Foto ${label.label}`} />
        ) : (
          <>
            <video ref={videoRef} className={`cam-media${mirrored ? ' is-mirrored' : ''}`} playsInline muted autoPlay aria-hidden="true" />
            {ghostUrl && ghostOn && !error && <img className={`cam-media cam-ghost${mirrored ? ' is-mirrored' : ''}`} src={ghostUrl} alt="" />}
            {countdown !== null && (
              <p className="cam-countdown num" aria-live="assertive">
                {countdown}
              </p>
            )}
            {error && (
              <div className="cam-error">
                <p>{error}</p>
              </div>
            )}
            {!error && !ready && <p className="cam-wait">Kamera startet …</p>}
          </>
        )}
      </div>

      <div className="cam-bottom">
        {shot ? (
          <>
            <p className="cam-hint">Passt das Foto?</p>
            <div className="cam-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShot(null)}>
                <RotateCcw size={20} aria-hidden="true" /> Nochmal
              </button>
              <button type="button" className="btn btn-primary" onClick={() => onDone(shot)}>
                <Check size={22} aria-hidden="true" /> Foto nehmen
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="cam-hint">{label.hint}</p>
            {!error && (
              <div className="cam-options">
                <div className="cam-timer" role="radiogroup" aria-label="Selbstauslöser">
                  {TIMERS.map((t) => (
                    <button key={t} type="button" role="radio" aria-checked={timer === t} className="cam-chip" onClick={() => setTimer(t)}>
                      {t === 0 ? 'Sofort' : `${t} s`}
                    </button>
                  ))}
                </div>
                {ghostUrl && (
                  <button type="button" className="cam-chip" aria-pressed={ghostOn} onClick={() => setGhostOn((g) => !g)}>
                    Posen-Hilfe
                  </button>
                )}
              </div>
            )}
            <div className="cam-actions">
              <button type="button" className="cam-side" onClick={() => fileRef.current?.click()} disabled={busy || countdown !== null}>
                <ImageIcon size={24} aria-hidden="true" />
                <span>{error ? 'Foto wählen' : 'Galerie'}</span>
              </button>
              {!error && (
                <button
                  type="button"
                  className="cam-shutter"
                  aria-label={countdown !== null ? 'Selbstauslöser abbrechen' : 'Foto aufnehmen'}
                  disabled={!ready || busy}
                  onClick={() => {
                    unlockAudio();
                    if (countdown !== null) setCountdown(null);
                    else if (timer === 0) void capture();
                    else setCountdown(timer);
                  }}
                >
                  {countdown !== null ? <X size={30} /> : busy ? <RefreshCw size={26} className="spin" /> : null}
                </button>
              )}
              <span className="cam-side" aria-hidden="true" />
            </div>
          </>
        )}
      </div>
      {/* Galerie oder (wenn die Kamera in der App nicht geht) die iPhone-Kamera. */}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => void fromFile(e.target.files?.[0])} />
    </div>
  );
}
