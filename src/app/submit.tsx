'use client';

import {useFormStatus} from 'react-dom';
import type {ComponentProps} from 'react';

type Props = ComponentProps<'button'> & {busy?: string};

export default function Submit({busy = 'Saving…', children, disabled, ...props}: Props) {
  const {pending} = useFormStatus();
  return <button {...props} type="submit" aria-busy={pending} disabled={disabled || pending}>
    {pending ? busy : children}
  </button>;
}
