import { redirect } from 'next/navigation';
import { getSessionUserId } from '@/lib/auth';
import GoalEditor from './GoalEditor';

export const dynamic = 'force-dynamic';

export default async function GoalPage() {
  const uid = await getSessionUserId();
  if (!uid) redirect('/login');
  return <GoalEditor />;
}
