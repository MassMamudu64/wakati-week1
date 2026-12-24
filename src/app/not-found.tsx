import Link from 'next/link';

export default function NotFound() {
  return <main id="main" tabIndex={-1} className="container narrow">
    <section className="card">
      <div className="eyebrow">Page unavailable</div>
      <h1>We couldn’t find that page</h1>
      <p>Check the link or return to the directory to find a business.</p>
      <Link className="button" href="/">Find a service</Link>
    </section>
  </main>;
}
