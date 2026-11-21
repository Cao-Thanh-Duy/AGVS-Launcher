import {
  Cpu,
  Gauge,
  HardDrive,
  Laptop,
  Lightbulb,
  Monitor,
  MonitorCog,
  MemoryStick,
  type LucideIcon,
} from 'lucide-react';
import { useRef, useState, type KeyboardEvent } from 'react';

import { StatusPill } from '@/shared/components/StatusPill';
import { cn } from '@/shared/lib/utils';

type Device = 'laptop' | 'pc';
type SpecKey = 'os' | 'cpu' | 'ram' | 'gpu' | 'disk' | 'screen' | 'quality';

const SPEC_ROWS: { key: SpecKey; label: string; icon: LucideIcon }[] = [
  { key: 'os', label: 'Hệ điều hành', icon: MonitorCog },
  { key: 'cpu', label: 'Bộ xử lý (CPU)', icon: Cpu },
  { key: 'ram', label: 'Bộ nhớ (RAM)', icon: MemoryStick },
  { key: 'gpu', label: 'Card đồ hoạ', icon: Gauge },
  { key: 'disk', label: 'Ổ đĩa', icon: HardDrive },
  { key: 'screen', label: 'Màn hình', icon: Monitor },
  { key: 'quality', label: 'Mức đồ hoạ trong mô phỏng', icon: Lightbulb },
];

type Spec = Record<SpecKey, string>;

// Cấu hình đề xuất cho bản mô phỏng Unity 6 (URP, DirectX 11/12). Bản cài ~1,2 GB + chỗ cho gói tải về khi cập nhật.
const SPECS: Record<Device, { min: Spec; rec: Spec }> = {
  laptop: {
    min: {
      os: 'Windows 10 64-bit (22H2)',
      cpu: 'Intel Core i5-10300H / AMD Ryzen 5 4600H',
      ram: '8 GB',
      gpu: 'NVIDIA GTX 1650 4 GB / AMD Radeon RX 5500M',
      disk: '5 GB trống, nên là SSD',
      screen: '1366 × 768',
      quality: 'Thấp · khoảng 30 khung hình/giây',
    },
    rec: {
      os: 'Windows 11 64-bit',
      cpu: 'Intel Core i7-12700H / AMD Ryzen 7 6800H',
      ram: '16 GB',
      gpu: 'NVIDIA RTX 3050 Ti 4 GB trở lên (RTX 3060 6 GB)',
      disk: '10 GB trống trên SSD NVMe',
      screen: '1920 × 1080',
      quality: 'Cao · từ 60 khung hình/giây',
    },
  },
  pc: {
    min: {
      os: 'Windows 10 64-bit (22H2)',
      cpu: 'Intel Core i5-8400 / AMD Ryzen 5 2600',
      ram: '8 GB',
      gpu: 'NVIDIA GTX 1050 Ti 4 GB / AMD Radeon RX 570 4 GB',
      disk: '5 GB trống, nên là SSD',
      screen: '1366 × 768',
      quality: 'Thấp · khoảng 30 khung hình/giây',
    },
    rec: {
      os: 'Windows 11 64-bit',
      cpu: 'Intel Core i5-12400F / AMD Ryzen 5 5600',
      ram: '16 GB',
      gpu: 'NVIDIA RTX 3060 / AMD Radeon RX 6600 (8 GB)',
      disk: '10 GB trống trên SSD NVMe',
      screen: '1920 × 1080',
      quality: 'Cao hoặc Rất cao · từ 60 khung hình/giây',
    },
  },
};

const TIPS: Record<Device, string[]> = {
  laptop: [
    'Cắm sạc khi tập. Chạy pin, Windows hạ xung card đồ hoạ nên hình giật.',
    'Windows ▸ Cài đặt ▸ Hệ thống ▸ Màn hình ▸ Đồ hoạ: thêm AGVS.exe, chọn "Hiệu năng cao" để chạy bằng card rời.',
    'Card đồ hoạ tích hợp (Intel UHD, Iris Xe, Radeon Graphics) chưa được hỗ trợ chính thức.',
  ],
  pc: [
    'Cắm cáp màn hình vào card đồ hoạ rời, không cắm vào cổng trên bo mạch chủ.',
    'Cập nhật driver card đồ hoạ mới nhất từ NVIDIA / AMD.',
  ],
};

const COMMON_TIPS = [
  'Cần mạng khi đăng nhập và tải bản mô phỏng. Mất mạng giữa bài thì kết quả được gửi lại khi có mạng.',
  'Trong bản mô phỏng: Esc ▸ Cài đặt ▸ Đồ hoạ để đổi mức đồ hoạ cho hợp máy.',
  'Dùng bàn phím và chuột. Ổ C sắp đầy thì đổi thư mục cài ở mục Cài đặt của Launcher.',
];

const DEVICES: { id: Device; label: string; icon: LucideIcon }[] = [
  { id: 'laptop', label: 'Laptop', icon: Laptop },
  { id: 'pc', label: 'Máy bàn (PC)', icon: Monitor },
];

/** Hướng dẫn ▸ Cấu hình máy đề xuất: tối thiểu và khuyến nghị cho laptop / PC (LCH-04). */
export function SystemRequirements() {
  const [device, setDevice] = useState<Device>('laptop');
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const spec = SPECS[device];

  // Mũi tên trái / phải đổi tab như tablist chuẩn
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const index = DEVICES.findIndex((d) => d.id === device);
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + DEVICES.length) % DEVICES.length;
    const option = DEVICES[next];
    if (!option) return;
    setDevice(option.id);
    tabs.current[next]?.focus();
  };

  return (
    <section aria-labelledby="sysreq-title" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1 pl-1">
          <h2 id="sysreq-title" className="text-lg font-bold">
            Cấu hình máy đề xuất
          </h2>
          <p className="text-xs text-muted-foreground">
            Cho bản mô phỏng AGVS (Unity, DirectX 11/12). Máy dưới mức tối thiểu có thể không mở được hoặc
            giật.
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Loại máy"
          onKeyDown={onKeyDown}
          className="flex h-11 items-center gap-1 rounded-full bg-secondary p-1"
        >
          {DEVICES.map((d, i) => {
            const on = d.id === device;
            const Icon = d.icon;
            return (
              <button
                key={d.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`sysreq-tab-${d.id}`}
                aria-selected={on}
                aria-controls="sysreq-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => setDevice(d.id)}
                className={cn(
                  'flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-[background,color] duration-300 outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                  on
                    ? 'bg-primary text-primary-foreground shadow-cta'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="size-4" />
                {d.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id="sysreq-panel"
        role="tabpanel"
        aria-labelledby={`sysreq-tab-${device}`}
        key={device}
        className="grid animate-in grid-cols-2 gap-3.5 duration-300 fade-in-0 slide-in-from-bottom-2"
      >
        <SpecCard title="Tối thiểu" note="Chạy được ở mức đồ hoạ Thấp" spec={spec.min} />
        <SpecCard title="Khuyến nghị" note="Mượt ở mức đồ hoạ Cao" spec={spec.rec} recommended />
      </div>

      <div className="flex flex-col gap-2 rounded-[28px] bg-card p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <Lightbulb className="size-4 stroke-[1.8]" />
          Lưu ý
        </h3>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted-foreground marker:text-foreground/40">
          {[...TIPS[device], ...COMMON_TIPS].map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function SpecCard({
  title,
  note,
  spec,
  recommended = false,
}: {
  title: string;
  note: string;
  spec: Spec;
  recommended?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-[28px] bg-card p-2">
      <div className="flex items-center justify-between gap-2 px-3 pt-2">
        <span className="flex flex-col leading-tight">
          <h3 className="text-base font-bold">{title}</h3>
          <span className="text-xs text-muted-foreground">{note}</span>
        </span>
        {recommended && <StatusPill tone="ok">Nên dùng</StatusPill>}
      </div>
      <dl className="flex flex-col">
        {SPEC_ROWS.map(({ key, label, icon: Icon }, i) => (
          <div
            key={key}
            className={cn('flex items-center gap-3 px-2.5 py-2', i > 0 && 'border-t border-border')}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary">
              <Icon className="size-[15px] stroke-[1.8]" />
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-sm font-semibold">{spec[key]}</dd>
            </span>
          </div>
        ))}
      </dl>
    </div>
  );
}
