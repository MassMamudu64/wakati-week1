import Link from 'next/link';
import {createClient} from '@/lib/supabase/server';

type Shop={slug:string;title:string;services:string[]};
export default async function Home({searchParams}:{searchParams:Promise<{q?:string;p?:string}>}) {
  const query=await searchParams;
  const term=String(query.q||'').trim().slice(0,80);
  const page=Math.min(10000,Math.max(0,Math.floor(Number(query.p)||0)));
  const db=await createClient();
  const {data,error}=await db.rpc('discover',{term,page_index:page});
  const shops:Shop[]=data??[];
  const url=(n:number)=>'/?q='+encodeURIComponent(term)+'&p='+n+'#discover';
  return <main id="main" tabIndex={-1} className="container customer">
    <section className="hero">
      <div><div className="kicker">Appointments · Live queue</div>
        <h1>Bookings Made Easy,<br/><em>Waiting Made Clear.</em></h1>
        <p>Book a visit. Check in when you arrive. Follow your place in line from your phone.</p>
        <form className="form search" action="/#discover" role="search">
          <input name="q" type="search" aria-label="Business or service" placeholder="Salon, barber or service" maxLength={80} defaultValue={term}/>
          <button>Search</button>
        </form>
      </div>
      <svg aria-hidden="true" viewBox="0 0 300 250" width="300">
        <circle cx="145" cy="124" r="116" fill="var(--accent)"/>
        <g transform="rotate(-9 145 120)" stroke="var(--ink)" strokeWidth="4">
          <rect x="50" y="44" width="191" height="162" rx="19" fill="var(--ink)"/>
          <rect x="45" y="36" width="191" height="162" rx="19" fill="var(--surface)"/>
          <path d="M45 79h191M90 24v27m100-27v27" strokeLinecap="round"/>
          {Array.from({length:12},(_,i)=><rect key={i} x={68+i%4*39} y={94+Math.floor(i/4)*31} width="21" height="18" rx="5" stroke="none" fill={i===5?'var(--time)':'var(--accent)'}/>)}
        </g>
        <circle cx="223" cy="174" r="51" fill="var(--time)" stroke="var(--ink)" strokeWidth="4"/>
        <path d="M223 144v31l21 12" fill="none" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round"/>
      </svg>
    </section>
    <section id="discover"><h2>{term?'Results for “'+term+'”':'Explore businesses'}</h2>
      {error?<p role="alert">Unable to load businesses. <Link href="/">Try again</Link></p>:
      !shops.length?<p className="card">No businesses found. {term?<Link href="/">Clear search</Link>:'Check back when businesses publish hours.'}</p>:
      <div className="grid">{shops.slice(0,12).map(s=><Link key={s.slug} className="card shop" href={'/book/'+s.slug}>
        <span className="monogram" aria-hidden="true">{s.title.slice(0,1).toUpperCase()}</span>
        <h3>{s.title}</h3><p>{s.services.join(' · ')}</p><strong>Book a visit →</strong>
      </Link>)}</div>}
      <div className="row">{page>0&&<Link href={url(page-1)}>Previous</Link>}{shops.length>12&&<Link href={url(page+1)}>Next</Link>}</div>
    </section>
    <footer className="row"><Link href="/login">Business sign in</Link><Link href="/account">My visits</Link><Link href="/register">List your business</Link></footer>
  </main>;
}
