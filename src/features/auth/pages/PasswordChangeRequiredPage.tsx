import { useState } from 'react';
import { Navigate } from 'react-router';

import { TitleBar } from '@/components/layout/TitleBar';
import { MEDIA } from '@/shared/constants/media';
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
    <div className="relative h-full">
      <img src={MEDIA.login} alt="" className="absolute inset-0 size-full object-cover opacity-50" />
      <TitleBar />
      <ProfileDialog onRequiredSuccess={() => setPasswordChanged(true)} />
    </div>
  );
}
