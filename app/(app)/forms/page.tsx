'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { day } from '@/lib/format';
import { copyText, publicUrl } from '@/lib/forms';
import { Empty } from '@/components/ui';
import { useMe } from '@/components/layout/MeContext';
import type { FormListItem } from '@/types/api';

export default function Forms() {
  const me = useMe();
  const router = useRouter();
  const [forms, setForms] = useState<FormListItem[] | null>(null);
  const [copied, setCopied] = useState('');

  useEffect(() => { api<FormListItem[]>('/forms').then(setForms); }, []);

  async function copy(f: FormListItem) {
    if (await copyText(publicUrl(f.slug))) {
      setCopied(f._id);
      setTimeout(() => setCopied(''), 2500);
    }
  }

  return (
    <>
      <div className="bar-head">
        <div>
          <h1 className="h-page">Forms</h1>
          <p className="muted">Make a form, share its link with anyone, and read the answers here. People do not need an account to fill it in.</p>
        </div>
        <Link href="/forms/new" className="btn btn-primary">New form</Link>
      </div>

      {forms && forms.length === 0 ? <Empty>No forms yet. Make one and share its link.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Form</th><th>For</th><th className="r">Responses</th><th>Link</th><th /></tr></thead>
            <tbody>
              {(forms ?? []).map((f) => (
                <tr key={f._id} className="click" onClick={() => router.push(`/forms/${f._id}`)}>
                  <td>
                    <Link href={`/forms/${f._id}`} onClick={(e) => e.stopPropagation()}><strong>{f.title}</strong></Link>
                    <span className="sub">
                      {f.open ? 'Accepting responses' : 'Closed'}
                      {f.system ? ', built in' : ''}
                    </span>
                  </td>
                  <td>{f.branch ?? 'Every branch'}</td>
                  <td className="r num">
                    {f.responseCount}
                    {f.lastResponseAt && <span className="sub">Latest {day(f.lastResponseAt)}</span>}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <button className="btn" onClick={() => copy(f)}>{copied === f._id ? 'Copied' : 'Copy link'}</button>
                  </td>
                  <td className="r" onClick={(e) => e.stopPropagation()}>
                    {f.manage && <Link href={`/forms/${f._id}/edit`} className="btn btn-quiet">Edit</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {me?.role !== 'SUPERADMIN' && forms && forms.some((f) => !f.manage) && (
        <p className="note">Forms made for every branch can be read here but only a superadmin can change them. You see the responses from {me?.branch}.</p>
      )}
    </>
  );
}
