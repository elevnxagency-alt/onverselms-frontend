'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Course } from '@/types/api';

export function useCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  useEffect(() => { api<Course[]>('/courses').then(setCourses).catch(() => {}); }, []);
  return courses;
}

/** A list of checkboxes that keeps an array of ids. */
export function Checks({ label, options, value, onChange, disabled }: {
  label: string; options: { id: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; disabled?: boolean;
}) {
  return (
    <fieldset className="field" disabled={disabled} style={{ border: 0, padding: 0, maxHeight: 220, overflowY: 'auto' }}>
      <span>{label}</span>
      {options.length === 0 && <p className="muted">Nothing to pick yet.</p>}
      {options.map((o) => (
        <label key={o.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={value.includes(o.id)}
            onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

export default function CoursePicker(props: { value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) {
  const courses = useCourses();
  return <Checks label="Courses" options={courses.map((c) => ({ id: c._id, label: c.title }))} {...props} />;
}
