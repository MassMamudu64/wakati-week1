'use client';

import {useActionState, useState, type FormEvent, type ReactNode} from 'react';

type SaveResult = {ok: boolean; message: string};
export type SaveFormProps = {
  action: (previous: SaveResult | null, form: FormData) => Promise<SaveResult>;
  children: ReactNode;
  submit: string;
  successPath: string;
  className?: string;
  destructive?: boolean;
  busy?: string;
};

export default function SaveForm({action, children, submit, successPath, destructive, busy='Saving…', className='form'}: SaveFormProps) {
  // Retain the server form for submissions before hydration. After hydration the
  // production router can stall on a same-page transition even after the POST
  // finishes. Navigate from the action result, never from a timer or a retry.
  const [initial, save, submitting] = useActionState(action, null);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<SaveResult | null>(null);
  const pending = submitting || saving;
  const result = failure ?? initial;
  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const response = await action(null, data);
      if (response.ok) {
        window.location.replace(successPath);
        return;
      }
      setFailure(response);
    } catch {
      setFailure({ok:false, message:'Save not confirmed. Refresh to check before trying again.'});
    }
    setSaving(false);
  }
  return <form className={className} action={save} onSubmit={submitForm}>
    {children}
    <button className={destructive ? 'danger' : undefined} disabled={pending}>{pending ? busy : submit}</button>
    {result && !pending && <p role={result.ok ? 'status' : 'alert'}
      className={result.ok ? 'success' : 'warning'}>{result.message}</p>}
  </form>;
}
