import { Link, NavLink } from 'react-router'
import { cn } from '@/lib/utils'

const links = [
  { to: '/', label: 'Overview', short: 'Home' },
  { to: '/chat', label: 'Ask the archive', short: 'Ask' },
  { to: '/documents-view', label: 'Documents', short: 'Files' },
  { to: '/usage-report', label: 'Usage', short: 'Usage' },
]

function NavBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/78 backdrop-blur-md">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-5 sm:gap-8 sm:px-8"
      >
        <Link
          to="/"
          className="group flex items-center gap-2.5 text-fg"
          aria-label="Depth Seminar home"
        >
          <span
            aria-hidden="true"
            className="size-2.5 rounded-[3px] bg-accent shadow-[0_0_0_3px_var(--accent-wash)] transition-transform duration-300 group-hover:rotate-45"
          />
          <span className="text-[15px] font-semibold tracking-tight">
            <span className="sm:hidden">Depth</span>
            <span className="hidden sm:inline">Depth Seminar</span>
          </span>
        </Link>

        <ul className="ms-auto flex items-center gap-1">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'relative rounded-md px-2 py-1.5 text-sm transition-colors duration-200 sm:px-3',
                    'text-fg-muted hover:text-fg',
                    isActive && 'text-fg',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="sm:hidden">{link.short}</span>
                    <span className="hidden sm:inline">{link.label}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute inset-x-2 -bottom-px h-px origin-left bg-accent transition-transform duration-300 sm:inset-x-3',
                        isActive ? 'scale-x-100' : 'scale-x-0',
                      )}
                    />
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

export default NavBar
