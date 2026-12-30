'use client';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { api, apiUpload, errMsg } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import { fileSize, frameFrom } from '@/lib/videos';
import CoursePicker from '@/components/courses/CoursePicker';
import PromptEditor from './PromptEditor';
import ThumbnailField from './ThumbnailField';
import type { Prompt, Video } from '@/types/api';

type Phase = 'idle' | 'creating' | 'uploading' | 'finishing';

const VIDEO_EXT = /\.(mp4|m4v|mov|mkv|webm|avi|wmv|mpg|mpeg|flv|3gp|ts)$/i;

export default function VideoUploadModal({ onClose, onDone }: { onClose: () => void; onDone: (message: string) => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [thumb, setThumb] = useState<File | null>(null);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState('');
  const abort = useRef<AbortController | null>(null);
  const busy = phase !== 'idle';

  // Leaving the page mid upload would cancel it, so ask first.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setErr('');
    setFile(f);
    if (f && !title.trim()) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim());
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    if (!file) return setErr('Choose a video file first.');
    if (!file.type.startsWith('video/') && !VIDEO_EXT.test(file.name)) return setErr('That does not look like a video file.');

    let created: Video | null = null;
    try {
      setPhase('creating');
      setProgress(0);
      created = await api<Video>('/videos', { method: 'POST', body: { title, description, courseIds, prompts, fileName: file.name, sizeBytes: file.size } });
      setPhase('uploading');
      abort.current = new AbortController();
      await apiUpload(`/videos/${created._id}/file`, file, { onProgress: setProgress, signal: abort.current.signal });
      // The video is safe by now, so a failed thumbnail must not delete it.
      let note = '';
      const picture = thumb ?? (await frameFrom(file));
      if (picture) {
        setPhase('finishing');
        await apiUpload(`/videos/${created._id}/thumbnail`, picture).catch((x) => { note = ` The thumbnail failed (${errMsg(x)}). Add it again with Edit.`; });
      }
      onDone(`Uploaded. Bunny Stream is processing it now, and students on its courses will see it once it is ready.${note}`);
    } catch (x) {
      setErr(errMsg(x));
      setPhase('idle');
      setProgress(0);
      // Do not leave an empty shell behind for the next attempt to sit beside.
      if (created) await api(`/videos/${created._id}`, { method: 'DELETE' }).catch(() => {});
    }
  }

  const pct = Math.round(progress * 100);
  const label =
    phase === 'creating' ? 'Getting ready'
    : phase === 'uploading' ? (pct >= 100 ? 'Finishing the upload, almost done' : `Uploading ${pct}%`)
    : phase === 'finishing' ? 'Saving the thumbnail'
    : '';

  return (
    <Modal title="Upload video" onClose={busy ? () => {} : onClose} wide>
      <form onSubmit={submit}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} disabled={busy} placeholder="What is this video about?" /></Field>
        <Field label="Description, optional"><textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} disabled={busy} /></Field>
        <CoursePicker value={courseIds} onChange={setCourseIds} disabled={busy} />
        <ThumbnailField onPick={setThumb} disabled={busy} />
        <PromptEditor value={prompts} onChange={setPrompts} disabled={busy} />
        <Field label="Video file">
          <input type="file" accept="video/*" onChange={pick} disabled={busy} required />
        </Field>
        {file && <p className="muted vid-file">{file.name}, {fileSize(file.size)}</p>}

        {busy && (
          <div aria-live="polite">
            <div className="vid-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={phase === 'uploading' ? pct : undefined} aria-label="Upload progress">
              <i style={{ width: `${phase === 'uploading' ? pct : 0}%` }} />
            </div>
            <p className="muted vid-file">{label}. Keep this window open until it finishes.</p>
          </div>
        )}

        <div className="actions">
          {phase === 'uploading'
            ? <button type="button" className="btn" onClick={() => abort.current?.abort()}>Cancel upload</button>
            : <button type="button" className="btn" onClick={onClose} disabled={busy}>Close</button>}
          <button className="btn btn-primary" disabled={busy}>Upload video</button>
        </div>
      </form>
    </Modal>
  );
}
