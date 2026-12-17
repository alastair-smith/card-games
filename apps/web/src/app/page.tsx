import { connection } from 'next/server';
import { Home } from './_components/home';

export default async function HomePage() {
  await connection();

  return <Home />;
}
