import type {Visit} from '@/app/visit';
import Freshness from './freshness';

export default function QueueStatus({visit,checkedAt}:{visit:Visit;checkedAt:number}) {
  const {place,status,number,signal,zone}=visit;
  if(status!=='waiting' && status!=='serving') return null;
  return <section className="card ticket" aria-label="Visit progress">
    <div role="status">
      <div className="kicker">Checked in · Ticket #{number}</div>
      {status==='serving'?<h2>Please see the team now.</h2>:<>
        {place!=null && place>0
          ? <div className="position">Position {place}
              <span>{place===1?'First in line':(place-1)+' waiting ahead'}</span>
            </div>
          : <p>Position unavailable. Ask the team for an update.</p>}
        <p>Stay nearby. Watch for the team to call you.</p>
      </>}
    </div>
    <Freshness checkedAt={checkedAt} zone={zone} signal={signal}/>
  </section>;
}
