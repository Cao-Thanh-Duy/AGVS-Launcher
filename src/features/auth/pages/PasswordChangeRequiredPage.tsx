import { useState } from 'react';
import { Navigate } from 'react-router';

import { TitleBar } from '@/components/layout/TitleBar';
import { ApronBackdrop } from '@/shared/components/ApronBackdrop';
import { ROUTES } from '@/shared/constants/routes';

import { ProfileDialog } from '../components/ProfileDialog';
import { useAuth } from '../hooks/authContext';

export function PasswordChangeRequiredPage() {
  const { session } = useAuth();
  const [passwordChanged, setPasswordChanged] = useState(false);

  if (!session) return <Navigate to={ROUTES.login} replace />;
  if (!session.user.mustChangePassword) {
    return <Navigate to={ROUTES.home} replace state={{ passwordChanged }} />;
  }

  return (
    <div className="relative isolate h-full">
      <ApronBackdrop />
      <TitleBar />
      <ProfileDialog onRequiredSuccess={() => setPasswordChanged(true)} />
    </div>
  );
}
