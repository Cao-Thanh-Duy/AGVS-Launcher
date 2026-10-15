import { AgvsLogo } from '@/shared/icons/AgvsIcons';

/** Màn chờ cho mục trên thanh điều hướng chưa làm (Bài được giao, Kết quả…). */
export function ComingSoon({ title }: { title: string }) {
  return (
    <div className="grid h-full place-items-center p-10 text-center">
      <div className="flex max-w-sm flex-col items-center gap-4">
        <span className="grid size-16 place-items-center rounded-3xl bg-white/[0.04] text-3xl text-brand">
          <AgvsLogo />
        </span>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">Màn hình này sẽ có ở bản tiếp theo của Launcher.</p>
      </div>
    </div>
  );
}
