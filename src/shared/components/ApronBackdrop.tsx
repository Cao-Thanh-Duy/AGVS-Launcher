import { MEDIA } from '@/shared/constants/media';

export function ApronBackdrop() {
  return (
    <div className="apron-backdrop" aria-hidden="true">
      <img src={MEDIA.launcherApron} alt="" />
    </div>
  );
}
