import {active, type Visit} from '@/app/visit';
import Freshness from './freshness';
import './ticket.css';

type Waiting = Pick<Visit,'place' | 'estimate'>;

export function WaitingMetrics({place, estimate}: Waiting) {
  const hasEstimate = estimate != null && estimate >= 0;
  return <div className="waitMetrics">
    <div>
      {place != null && place > 0 ? <>
        <strong>Position {place}</strong>
        <span>{place === 1 ? 'First in line' : (place-1)+' waiting ahead'}</span>
      </> : <span>Position unavailable. Ask the team for an update.</span>}
    </div>
    <div>
      <span>Estimated wait</span>
      <strong>{hasEstimate ? 'About '+estimate+' min' : 'Unavailable'}</strong>
    </div>
  </div>;
}

export default function QueueStatus({visit, checkedAt}: {visit: Visit; checkedAt: number}) {
  const {place,status,number,signal,zone} = visit;
  if (number == null && !active(visit)) return null;
  return <section className="card ticket" aria-label="Visit progress">
    <div className="kicker">{number == null ? 'Checked in' : 'Ticket #'+number}</div>
    {status==='waiting' && <>
      <h2>Waiting made clear.</h2>
      <div role="status" aria-atomic="true">
        <WaitingMetrics place={place} estimate={visit.estimate}/>
      </div>
      <p>Stay nearby and listen for the team. The estimate uses the full length of visits ahead of you. Your wait may change.</p>
    </>}
    {status==='serving' && <h2>Please see the team now.</h2>}
    {status==='done' && <p>Your visit is over. Thank you for coming in.</p>}
    {status==='cancelled' && <p>This ticket is no longer in line. Ask the team if you still need service.</p>}
    {active(visit) && <Freshness checkedAt={checkedAt} zone={zone} signal={signal}/>}
  </section>;
}
