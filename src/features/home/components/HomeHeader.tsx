import { Bell, Search } from 'lucide-react';
import { useState } from 'react';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/shared/lib/utils';

export interface Notice {
  key: string;
  title: string;
  detail: string;
  tone: 'warn' | 'error' | 'neutral';
}

const TONE_DOT: Record<Notice['tone'], string> = {
  warn: 'bg-warn',
  error: 'bg-destructive',
  neutral: 'bg-muted-foreground',
};

/** Đầu trang Home: tên hệ thống, ô lọc bài, chuông thông báo, thẻ người dùng (mở Hồ sơ P-01). */
export function HomeHeader({
  query,
  onQuery,
  searchPlaceholder,
  notices,
  user,
  onProfile,
}: {
  query: string;
  onQuery: (value: string) => void;
  searchPlaceholder: string;
  notices: Notice[];
  user: { fullName: string; roleLabel: string; initials: string };
  onProfile: () => void;
}) {
  // Chấm đỏ tắt sau khi đã mở xem; có thông báo mới (danh sách đổi) thì hiện lại
  const [seen, setSeen] = useState('');
  const signature = notices.map((n) => n.key).join('|');
  const unread = notices.length > 0 && seen !== signature;

  return (
    <header className="flex h-14 animate-[rise_.7s_var(--ease-out-expo)_both] items-center justify-between gap-6">
      <h1 className="min-w-0 truncate text-[22px] leading-tight font-extrabold tracking-tight xl:text-[26px]">
        Airport Ground Vehicle Simulation System
      </h1>
      <div className="flex shrink-0 items-center gap-2.5">
        <label className="group flex h-11 w-[220px] items-center gap-2.5 rounded-full bg-secondary px-4 text-[13px] text-muted-foreground shadow-soft transition-[background,width,box-shadow] duration-500 ease-out-expo focus-within:w-[260px] focus-within:bg-white focus-within:shadow-[0_0_0_2px_var(--ring)]">
          <Search className="size-4 shrink-0 transition-colors group-focus-within:text-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full bg-transparent text-foreground outline-none"
          />
        </label>

        <Popover onOpenChange={(open) => open && setSeen(signature)}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={unread ? `Thông báo (${notices.length} mới)` : 'Thông báo'}
              className="relative grid size-11 place-items-center rounded-full bg-card shadow-soft transition-transform duration-300 hover:scale-105 active:scale-95"
            >
              <Bell
                className={cn(
                  'size-[18px] stroke-[1.8]',
                  unread && 'animate-[bell-ring_2.8s_ease-in-out_infinite]',
                )}
              />
              {unread && (
                <span className="absolute top-2.5 right-[11px] size-2 rounded-full border-2 border-card bg-destructive" />
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent>
            <p className="px-2 pt-1 pb-2 text-sm font-bold">Thông báo</p>
            {notices.length === 0 ? (
              <p className="px-2 pb-2 text-sm text-muted-foreground">Không có thông báo mới.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {notices.map((n, i) => (
                  <li
                    key={n.key}
                    className="flex animate-[rise_.5s_var(--ease-out-expo)_both] gap-3 rounded-2xl px-2 py-2.5 hover:bg-secondary"
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', TONE_DOT[n.tone])} />
                    <span className="flex flex-col gap-0.5">
                      <b className="text-[13px] font-bold">{n.title}</b>
                      <span className="text-xs text-muted-foreground">{n.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </PopoverContent>
        </Popover>

        <button
          type="button"
          onClick={onProfile}
          aria-label={`Hồ sơ của ${user.fullName}`}
          className="flex h-11 items-center gap-2.5 rounded-full bg-card pr-4 pl-1 shadow-soft transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.97]"
        >
          <span className="grid size-9 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            {user.initials}
          </span>
          <span className="flex flex-col text-left leading-tight">
            <b className="max-w-[140px] truncate text-[13px] font-bold">{user.fullName}</b>
            <span className="text-[11px] text-muted-foreground">{user.roleLabel}</span>
          </span>
        </button>
      </div>
    </header>
  );
}
