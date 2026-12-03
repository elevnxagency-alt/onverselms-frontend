import { FormEvent, useState } from 'react';
import { errMsg } from '@/lib/api';

/** Shared state for the small team modals: values, error text, field setter, submit handler. */
export function useModalForm<T extends Record<string, string>>(init: T, submit: (f: T) => Promise<unknown>, onDone: () => void) {
  const [f, setF] = useState<T>(init);
  const [err, setErr] = useState('');
  return {
    f,
    err,
    set: (k: keyof T) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }),
    go: async (e: FormEvent) => {
      e.preventDefault();
      setErr('');
      try {
        await submit(f);
        onDone();
      } catch (x) {
        setErr(errMsg(x));
      }
    },
  };
}
