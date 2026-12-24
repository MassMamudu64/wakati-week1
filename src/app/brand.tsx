import Image from 'next/image';
import Link from 'next/link';

export default function Brand({reversed = false}: {reversed?: boolean}) {
  return <Link className="brand" href="/" aria-label="Wakati home">
    <Image src={reversed ? '/brand/primary-dark.svg' : '/brand/primary-light.svg'}
      width={165} height={50} alt="Wakati" priority />
  </Link>;
}
