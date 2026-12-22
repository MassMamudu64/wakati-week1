import type {SupabaseClient} from '@supabase/supabase-js';

// Both the initial render and the browser refresh use the caller's session and RLS.
export async function readQueue(db: SupabaseClient, business: string) {
  const {data, error} = await db.from('queue').select('number,state,appointments(customer)')
    .eq('business_id', business).in('state', ['waiting','serving']).order('number');
  if (error) return null;
  return data.map(row => {
    const visit = Array.isArray(row.appointments) ? row.appointments[0] : row.appointments;
    return {number: Number(row.number), state: String(row.state), customer: String(visit?.customer ?? '')};
  });
}

export type QueueRows = Awaited<ReturnType<typeof readQueue>>;
