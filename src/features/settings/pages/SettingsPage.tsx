import { InstallDirCard } from '../components/InstallDirCard';

/** Cài đặt Launcher (LCH-04): hiện có thư mục cài bản mô phỏng. */
export function SettingsPage() {
  return (
    <div className="flex h-full flex-col gap-[18px] overflow-y-auto pt-5 pr-5 pb-4">
      <header className="flex flex-col gap-1 pl-1">
        <h1 className="text-3xl font-extrabold tracking-tight">Cài đặt</h1>
        <p className="text-sm text-muted-foreground">Thiết lập của Launcher trên máy này.</p>
      </header>
      <div className="flex max-w-3xl flex-col gap-3.5">
        <InstallDirCard />
      </div>
    </div>
  );
}
