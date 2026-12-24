'use client';

import Link from 'next/link';

export default function Failure({reset}: {reset: ()=>void}) {
  return <main id="main" tabIndex={-1} className="container narrow">
    <section className="card">
      <h1>We couldn’t load this page</h1>
      <p role="alert">If you just tried to book, check My visits or ask the business before booking again.</p>
      <div className="row">
        <button onClick={reset}>Reload page</button>
        <Link href="/account">My visits</Link>
      </div>
    </section>
  </main>;
}
