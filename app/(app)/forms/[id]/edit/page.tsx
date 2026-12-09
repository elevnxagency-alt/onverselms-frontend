'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, errMsg } from '@/lib/api';
import FormBuilder from '@/components/forms/FormBuilder';
import type { FormDef } from '@/types/api';

export default function EditForm() {
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<FormDef | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => { api<FormDef>(`/forms/${id}`).then(setForm).catch((x) => setErr(errMsg(x))); }, [id]);

  if (err) return <p className="err" role="alert">{err}</p>;
  if (!form) return null;
  if (!form.manage) return <p className="err" role="alert">You can read this form&apos;s responses, but only its own branch or a superadmin can change it.</p>;
  return <FormBuilder form={form} />;
}
