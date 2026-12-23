'use client';
import { FormEvent, useState } from 'react';
import { api, apiUpload, errMsg } from '@/lib/api';
import { Field, Modal } from '@/components/ui';
import PromptEditor from './PromptEditor';
import ThumbnailField from './ThumbnailField';
import type { Video } from '@/types/api';

export default function VideoEditModal({ video, onClose, onDone }: { video: Video; onClose: () => void; onDone: (message: string) => void }) {
  const [title, setTitle] = useState(video.title);
  const [description, setDescription] = useState(video.description ?? '');
  const [prompts, setPrompts] = useState(video.prompts);
  const [thumb, setThumb] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api(`/videos/${video._id}`, { method: 'PATCH', body: { title, description, prompts } });
      if (thumb) await apiUpload(`/videos/${video._id}/thumbnail`, thumb);
      onDone('Saved.');
    } catch (x) {
      setErr(errMsg(x));
      setBusy(false);
    }
  }

  return (
    <Modal title="Edit video" onClose={onClose} wide>
      <form onSubmit={submit}>
        {err && <p className="err" role="alert">{err}</p>}
        <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} disabled={busy} /></Field>
        <Field label="Description, optional"><textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} disabled={busy} /></Field>
        <ThumbnailField current={video.thumbnailUrl} onPick={setThumb} disabled={busy} />
        <PromptEditor value={prompts} onChange={setPrompts} disabled={busy} />
        <div className="actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
