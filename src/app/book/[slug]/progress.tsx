const steps = ['Service','Date & time','Your details','Confirmation'];

export default function Progress({step}: {step: 1 | 2 | 3 | 4}) {
  return <ol className="progress" aria-label="Booking steps">
    {steps.map((label,index) =>
      <li key={label} aria-current={index+1===step ? 'step' : undefined}>
        <span aria-hidden="true">{index+1}</span>{label}
      </li>)}
  </ol>;
}
