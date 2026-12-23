'use client';
import { useEffect, useState } from 'react';
import { Field } from '@/components/ui';

export default function ThumbnailField({ current, onPick, disabled }: { current?: string; onPick: (f: File | null) => void; disabled?: boolean }) {
  const [preview, setPreview] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  return (
    <>
      <Field label="Thumbnail, JPG, PNG or WebP up to 5 MB">
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          const tooBig = !!f && f.size > 5 * 1024 * 1024;
          setErr(tooBig ? 'That picture is over 5 MB. Choose a smaller one.' : '');
          if (tooBig) e.target.value = '';
          onPick(tooBig ? null : f);
          setPreview(f && !tooBig ? URL.createObjectURL(f) : '');
        }} />
      </Field>
      {err && <p className="err" role="alert">{err}</p>}
      {(preview || current) && <img src={preview || current} alt="Thumbnail preview" style={{ width: 200, aspectRatio: '16/9', objectFit: 'cover', borderRadius: 8, marginBottom: 16 }} />}
    </>
  );
}
