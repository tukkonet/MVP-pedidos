import tukko from '@/assets/tukko.svg'
import texture from '@/assets/mast-texture.webp'
import { Icon } from '@/components/icon'
import { Link } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { hhmm } from '@/lib/format'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'

/** `station`: qué pantalla es. La caja no elige mesero y enlaza de vuelta a la vista de meseros. */
export function Header({ station = 'mesero' }: { station?: 'mesero' | 'caja' }) {
  const isCash = station === 'caja'
  const waiters = usePos((s) => s.config.waiters)
  const now = useUi((s) => s.now)
  const sim = useUi((s) => s.sim)
  const me = useUi((s) => s.me)
  const { open, setSim, setMe } = useUi.getState()
  const d = new Date(now)

  return (
    <header
      className="sticky top-0 z-20 border-b-4 border-[#b88c4c] bg-mast pt-[env(safe-area-inset-top)] text-mast-text"
      style={{ backgroundImage: `url(${texture})`, backgroundSize: 340, backgroundPosition: 'center' }}
    >
      <div className="mx-auto flex max-w-[1580px] items-center gap-2.5 px-3.5 py-2 md:gap-3.5 md:px-8">
        <button
          className="flex min-w-0 items-center gap-2.5 text-left md:gap-3"
          onClick={() => open({ kind: 'settings' })}
          title="Configurar restaurante"
        >
<img src={tukko} alt="Tukko" className="size-10 flex-none rounded-[9px] md:size-11" />
          <div className="min-w-0">
            <b className="flex items-center gap-2 truncate text-base font-bold tracking-tight md:text-[19px]">
              Tukko
              <span className="rounded-[2px] border border-[#b88c4c] px-1.5 py-px text-[9px] font-bold tracking-[.14em] text-[#e2c08a]">MVP</span>
            </b>
            <small className="mt-0.5 block truncate text-[9.5px] font-semibold tracking-[.14em] text-mast-muted uppercase">
              {isCash ? 'Caja · cobros del día' : 'Gestión de pedidos'}
            </small>
          </div>
        </button>

        <div className="ml-auto hidden pr-1.5 text-right leading-tight lg:block">
          <b className="block text-xl font-bold tracking-tight">{hhmm(d)}</b>
          <small className="text-[11px] text-mast-muted">
            {d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}
          </small>
        </div>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          {isCash ? (
            <Link to="/" className={buttonVariants({ variant: 'mast', size: 'touch' })} title="Ir a la vista de meseros">
              <Icon name="clipboard" />
              <span className="hidden sm:inline">Vista de meseros</span>
            </Link>
          ) : (
          /* Mesero que usa este dispositivo */
          <label className="relative flex min-h-[42px] items-center gap-1.5 rounded-[4px] border border-[#6b6455] bg-white/5 pr-2 pl-2.5 text-sm font-semibold">
            <Icon name="user" className="size-[18px] text-amber" />
            <select
              aria-label="Mesero de este dispositivo"
              value={me}
              onChange={(e) => setMe(e.target.value)}
              className="max-w-[110px] appearance-none truncate bg-transparent pr-4 outline-none md:max-w-none [&>option]:text-ink"
            >
              <option value="">¿Quién eres?</option>
              {waiters.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-2 text-[10px] text-mast-muted">▼</span>
          </label>
          )}
          {/* La simulación se activa en Configuración; aquí solo se avisa que está corriendo */}
          {sim && (
            <Button variant="mast" size="touch" onClick={() => setSim(false)} title="Detener la simulación de hora pico">
              <span className="size-2 animate-pulse-soft rounded-full bg-amber" />
              <span className="hidden sm:inline">Demo en curso ·</span> Detener
            </Button>
          )}
          <Button
            variant="mast"
            size="touch-icon"
            aria-label="Configuración"
            title="Configuración"
            onClick={() => open({ kind: 'settings' })}
          >
            <Icon name="settings" />
          </Button>
        </div>
      </div>
    </header>
  )
}
