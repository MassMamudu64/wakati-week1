'use client';
export default function Failure({reset}:{reset:()=>void}) {
  return <section className="container">
    <h1>We couldn’t load this page</h1>
    <p role="alert">If you just booked, check your email before submitting again.</p>
    <button onClick={reset}>Reload page</button>
  </section>;
}
