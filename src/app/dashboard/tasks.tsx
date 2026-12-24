'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';

const tasks = [
  ['/dashboard', 'Overview'],
  ['/dashboard/appointments', 'Appointments'],
  ['/dashboard/queue', 'Queue'],
  ['/dashboard/services', 'Services'],
  ['/dashboard/availability', 'Availability'],
];

export default function Tasks() {
  const current = usePathname();
  return tasks.map(([href, name]) =>
    <Link key={href} href={href} aria-current={href===current ? 'page' : undefined}>{name}</Link>);
}
