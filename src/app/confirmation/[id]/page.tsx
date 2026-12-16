export default async function Confirmation({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  return <main className="container"><h1>Appointment confirmed</h1>
    <p>Save your reference: {id}</p><p>Contact the business to reschedule or cancel before your appointment.</p></main>;
}
