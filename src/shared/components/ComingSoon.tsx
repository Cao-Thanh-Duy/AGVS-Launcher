import { MEDIA } from '@/shared/constants/media';

/** Màn chờ cho mục trên thanh điều hướng chưa làm (Hướng dẫn, Cài đặt…). */
export function ComingSoon({ title }: { title: string }) {
  return (
    <div className="grid h-full place-items-center p-10 pl-0 text-center">
      <div className="flex max-w-sm flex-col items-center gap-4">
        <img
          src={MEDIA.brand.launcher}
          alt=""
          className="size-16 animate-[float_5s_ease-in-out_infinite] rounded-[20%] shadow-cta"
        />
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">Màn hình này sẽ có ở bản tiếp theo của Launcher.</p>
      </div>
    </div>
  );
}
