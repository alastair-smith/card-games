import { connection } from 'next/server';
import { HomeView } from './_components/home-view';

export default async function Home() {
  await connection();

  return <HomeView />;
}
