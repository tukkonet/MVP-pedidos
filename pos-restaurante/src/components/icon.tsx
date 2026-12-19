import { cn } from '@/lib/utils'

/**
 * Íconos duotono propios del diseño. Cada uno es un trazo de 1.6px con una
 * capa `.d` de relleno suave (ver index.css). Son constantes estáticas.
 */
const PATHS = {
  cloche: '<path class="d" d="M4.5 16a7.5 7.5 0 0 1 15 0z"/><path d="M4.5 16a7.5 7.5 0 0 1 15 0M2.5 16.5h19M5 19.5h14"/><path d="M8.6 11.6a4.4 4.4 0 0 1 2.3-1.8"/><circle class="f" cx="12" cy="6.6" r="1.5"/>',
  table: '<path class="d" d="M3 8.5h18l-1.6 3H4.6z"/><path d="M3 8.5h18l-1.6 3H4.6zM6.5 11.5 5.2 20.5M17.5 11.5l1.3 9M8.2 16h7.6"/>',
  chart: '<path d="M3.5 3.5v17h17"/><rect class="d" x="7" y="11" width="3" height="6" rx="1"/><rect class="d" x="12.5" y="7" width="3" height="10" rx="1"/><path d="M8.5 17v-6M14 17V7M19 17V4"/>',
  settings: '<circle class="d" cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  clipboard: '<rect class="d" x="4.5" y="4" width="15" height="17.5" rx="3"/><rect x="4.5" y="4" width="15" height="17.5" rx="3"/><path d="M9 4v-.8C9 2.5 9.5 2 10.2 2h3.6c.7 0 1.2.5 1.2 1.2V4"/><path d="m8.5 11.8 1.7 1.7 3.3-3.3M8.5 17.3h7"/>',
  list: '<path class="d" d="M6 2.5h12v19l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z"/><path d="M6 2.5h12v19l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z"/><path d="M9 7.5h6M9 11h6M9 14.5h3.5"/>',
  pot: '<path class="d" d="M5 11h14v5.5a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 5 16.5z"/><path d="M5 11h14v5.5a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 5 16.5zM3 11h18M2.5 14H5m14 0h2.5"/><path d="M10 7.8c0-1.1 1-1.4 1-2.5S10 4 10 4m4 3.8c0-1.1 1-1.4 1-2.5S14 4 14 4"/>',
  coins: '<ellipse class="d" cx="9" cy="7" rx="6" ry="2.8"/><ellipse cx="9" cy="7" rx="6" ry="2.8"/><path d="M3 7v5c0 1.5 2.7 2.8 6 2.8s6-1.3 6-2.8V7M3 12v5c0 1.5 2.7 2.8 6 2.8 1.3 0 2.5-.2 3.5-.5"/><circle cx="17.5" cy="16" r="3.5"/>',
  user: '<circle class="d" cx="12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-3.6 3.8-5.8 7.5-5.8s6.7 2.2 7.5 5.8"/>',
  search: '<circle class="d" cx="10.5" cy="10.5" r="6.5"/><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
  bag: '<path class="d" d="M5 8h14l-1 12.5H6z"/><path d="M5 8h14l-1 12.5H6zM9 10.5V6a3 3 0 0 1 6 0v4.5"/>',
  moto: '<rect class="d" x="2.5" y="7.5" width="7" height="5.5" rx="1"/><rect x="2.5" y="7.5" width="7" height="5.5" rx="1"/><circle cx="6" cy="17.5" r="2.5"/><circle cx="18" cy="17.5" r="2.5"/><path d="M8.5 17.5h7M15 17.5l-1.5-7H17l1 7M13.5 10.5H12"/>',
  cash: '<rect class="d" x="3" y="6" width="18" height="12.5" rx="2.5"/><rect x="3" y="6" width="18" height="12.5" rx="2.5"/><circle cx="12" cy="12.25" r="2.75"/><path d="M6.5 9.5h.5m10 5.5h.5"/>',
  printer: '<path d="M7 9V3.5h10V9"/><rect class="d" x="3.5" y="9" width="17" height="8" rx="2"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
  card: '<rect class="d" x="2.5" y="5.5" width="19" height="13" rx="2.5"/><rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
  phone: '<rect class="d" x="6.5" y="2.5" width="11" height="19" rx="2.5"/><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13.5h10L18 7"/>',
  play: '<path class="d" d="M7 4.5v15l12-7.5z"/><path d="M7 4.5v15l12-7.5z"/>',
  stop: '<rect class="d" x="6" y="6" width="12" height="12" rx="1.5"/><rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  download: '<path d="M12 3.5v12M7 11l5 5 5-5M4.5 20.5h15"/>',
  cup: '<path class="d" d="M4.5 8.5h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M4.5 8.5h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM16.5 10h1.5a2.5 2.5 0 0 1 0 5h-1.7M8.5 3.5V6M12.5 3.5V6"/>',
  grid: '<rect class="d" x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  alert: '<path class="d" d="M12 3.5 21.5 20h-19z"/><path d="M12 3.5 21.5 20h-19zM12 10v4.5M12 17.2v.3"/>',
  pin: '<path class="d" d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  open: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13M18 14v5.5H4.5V6H10"/>',
  edit: '<path class="d" d="M15.5 4.5l4 4L9 19l-5 1 1-5z"/><path d="M15.5 4.5l4 4L9 19l-5 1 1-5zM13 7l4 4"/>',
  fry: '<circle class="d" cx="10" cy="13" r="6.5"/><circle cx="10" cy="13" r="6.5"/><path d="M15 8.5l5.5-5"/><path d="M8 11.5c1-1 2.5-1 3.5 0"/>',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={cn('ico inline-block size-5 flex-none align-middle', className)}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: PATHS[name] }}
    />
  )
}
