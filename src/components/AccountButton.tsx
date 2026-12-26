import { UserButton } from '@clerk/react';
import { Link } from 'react-router';
import { useSession } from '../auth/session';

export function AccountButton() {
  const { userId, isLoaded } = useSession();
  if (!isLoaded) return <span className="w-8 h-8" />;
  if (userId) return <UserButton />;
  return (
    <Link to="/sign-in" className="btn btn-sm btn-secondary">
      Sign in
    </Link>
  );
}
