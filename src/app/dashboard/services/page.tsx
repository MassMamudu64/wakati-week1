import { createService, toggleService, updateService } from '@/app/actions';
import { requireBusiness } from '@/lib/auth';
import SaveForm from '../save-form';

export default async function Services({searchParams}:{searchParams:Promise<{error?:string;notice?:string}>}) {
  const {supabase,business}=await requireBusiness();
  const {data:services,error:dbError}=await supabase.from('services')
    .select('id,name,description,duration_minutes,active')
    .eq('business_id',business.id).order('created_at',{ascending:false});
  const {error,notice}=await searchParams;
  return <>
    <div className="eyebrow">Business setup · 2</div>
    <h1>Services</h1>
    <p>Active services appear on your booking page when you set weekly hours.</p>
    {error&&<p role="alert" className="warning">{error}</p>}
    {(notice==='Service created'||notice==='Service updated')&&<p role="status" className="success">{notice}</p>}
    {dbError&&<p role="alert" className="warning">Failed to load services.</p>}
    <div className="grid">
      <section className="card">
        <h2>Add a service</h2>
        <SaveForm action={createService} submit="Add service" successPath="/dashboard/services?notice=Service%20created">
          <label className="field">Service name<input name="name" required minLength={2} maxLength={100} placeholder="Haircut"/></label>
          <label className="field">Description<textarea name="description" maxLength={500} rows={3} defaultValue=""/></label>
          <label className="field">Duration (minutes)<input type="number" name="duration_minutes" min={5} max={480} defaultValue={30} required/></label>
        </SaveForm>
      </section>
      <section className="card">
        <h2>Your services ({services?.length??0})</h2>
        {services?.length===0&&<p>No services yet. Create your first service.</p>}
        {services?.map(s=><article className="service" key={s.id} style={{borderTop:'1px solid #dae7e7',padding:'12px 0'}}>
          <SaveForm action={updateService} submit="Save changes" successPath="/dashboard/services?notice=Service%20updated">
            <input type="hidden" name="id" value={s.id}/>
            <label className="field">Name<input name="name" defaultValue={s.name} required minLength={2} maxLength={100}/></label>
            <label className="field">Description<textarea name="description" defaultValue={s.description??''} maxLength={500}/></label>
            <label className="field">Duration<input type="number" name="duration_minutes" min={5} max={480} defaultValue={s.duration_minutes} required/></label>
          </SaveForm>
          <form action={toggleService}>
            <input type="hidden" name="id" value={s.id}/>
            <input type="hidden" name="active" value={String(s.active)}/>
            <button className="secondary">{s.active?'Deactivate':'Activate'}</button>
          </form>
          <span className="muted">Status: {s.active?'Active':'Inactive'}</span>
        </article>)}
      </section>
    </div>
  </>;
}
