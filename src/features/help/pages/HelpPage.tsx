import { SystemRequirements } from '../components/SystemRequirements';

/** Hướng dẫn (LCH-04): hiện có cấu hình máy đề xuất cho bản mô phỏng. */
export function HelpPage() {
  return (
    <div className="flex h-full flex-col gap-[18px] overflow-y-auto pt-5 pr-5 pb-4">
      <header className="flex flex-col gap-1 pl-1">
        <h1 className="text-3xl font-extrabold tracking-tight">Hướng dẫn</h1>
        <p className="text-sm text-muted-foreground">Chuẩn bị máy trước khi vào mô phỏng.</p>
      </header>
      <SystemRequirements />
    </div>
  );
}
