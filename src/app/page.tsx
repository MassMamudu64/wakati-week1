import Link from 'next/link';
import {createClient} from '@/lib/supabase/server';
import CalendarArt from './calendar-art';
import './home.css';

type Shop = {slug: string; title: string; services: string[]};
type Search = {q?: string; p?: string};

function Hero({term}: {term: string}) {
  return <section className="hero">
    <div>
      <div className="kicker">Appointments &amp; check-in</div>
      <h1>Bookings Made Easy,<br/><em>Waiting Made Clear.</em></h1>
      <p>Find a service, book a time and follow your place in line after you check in.</p>
      <form className="form search" action="/#discover" role="search">
        <label className="srOnly" htmlFor="query">Search for a business or service</label>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
        </svg>
        <input key={term} name="q" id="query" type="search" placeholder="Business or service" maxLength={80} defaultValue={term}/>
        <button>Search</button>
      </form>
    </div>
    <CalendarArt/>
  </section>;
}

function Directory({shops, term, page, failed}: {shops: Shop[]; term: string; page: number; failed: boolean}) {
  const url = (n: number) => '/?q='+encodeURIComponent(term)+'&p='+n+'#discover';
  return <section id="discover" tabIndex={-1} aria-labelledby="results">
    <div className="row">
      <h2 id="results">{term ? 'Results for “'+term+'”' : 'Explore businesses'}</h2>
      {term && <Link href="/#query">Clear search</Link>}
    </div>
    {failed ? <p role="alert">Unable to load businesses. <a href={url(page)}>Try again</a></p>
      : !shops.length ? <p className="card" role="status">No businesses found. {term ?
        'Try a shorter name or another service.' : 'Check back when businesses publish hours.'}</p>
      : <div className="shops">{shops.slice(0,12).map(shop =>
        <Link key={shop.slug} className="card shop" href={'/book/'+shop.slug}>
          <span className="monogram" aria-hidden="true">{Array.from(shop.title)[0]?.toUpperCase()}</span>
          <div><h3>{shop.title}</h3><p>{shop.services.join(' · ')}</p></div>
          <span className="button">Book appointment <span aria-hidden="true">→</span></span>
        </Link>)}</div>}
    {(page>0 || shops.length>12) && <nav aria-label="Results pages" className="row">
      {page>0 && <Link href={url(page-1)}>Previous</Link>}
      {shops.length>12 && <Link href={url(page+1)}>Next</Link>}
    </nav>}
  </section>;
}

function BookingHelp({guest}: {guest: boolean}) {
  return <>
    <section className="benefits" aria-label="How booking works">
      <div><h3>Find a service.</h3><p>Compare services and see how long each appointment takes.</p></div>
      <div><h3>Save your spot.</h3><p>Choose an available time in the business’s time zone. You can book as a guest.</p></div>
      <div><h3>Know your turn.</h3><p>Check in from your confirmation when you arrive, then follow your position.</p></div>
    </section>
    <section id="visits" className="helpBlock" tabIndex={-1}>
      <h2>Already booked?</h2>
      <p>Use My visits for appointments booked with your customer account. If you booked as a guest, reopen your private confirmation link. Contact the business directly for changes.</p>
      <Link href="/account">My visits <span aria-hidden="true"> →</span></Link>
    </section>
    {guest ? <section id="business" className="ownerCta" tabIndex={-1}>
      <div><div className="kicker">For business owners</div><h2>Your time. Your business.</h2>
        <p>Set your hours, organize appointments and see who’s waiting.</p></div>
      <div><Link className="button" href="/register">Set up your business</Link>
        <Link href="/login">Business sign in</Link></div>
    </section> : <Link className="button" href="#query">Find another service</Link>}
  </>;
}

export default async function Home({searchParams}: {searchParams: Promise<Search>}) {
  const query = await searchParams;
  const term = String(query.q || '').trim().slice(0,80);
  const page = Math.min(10000,Math.max(0,Math.floor(Number(query.p)||0)));
  const db = await createClient();
  const [directory, auth] = await Promise.all([
    db.rpc('discover',{term,page_index:page}), db.auth.getUser(),
  ]);
  return <main id="main" tabIndex={-1} className="container home">
    <Hero term={term}/>
    <Directory shops={directory.data??[]} term={term} page={page} failed={!!directory.error}/>
    <BookingHelp guest={!auth.data.user}/>
  </main>;
}
