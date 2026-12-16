import Access,{type AccessQuery} from '../access';
export default async function Page({searchParams}:{searchParams:Promise<AccessQuery>}) {
  return <Access query={await searchParams} signup/>;
}