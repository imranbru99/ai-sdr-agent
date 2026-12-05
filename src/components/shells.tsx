import { logout } from "@/server/actions/auth";
import { ADMIN_NAV, DESK_NAV, PUBLIC_NAV } from "@/lib/constants";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./ui";

export function PublicHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Logo />
        <div className="hidden md:block">
          <NavLinks items={PUBLIC_NAV} label="Primary" direction="row" />
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {signedIn ? (
            <a className="btn btn-primary btn-small" href="/dashboard">
              Open desk
            </a>
          ) : (
            <>
              <a className="btn btn-secondary btn-small" href="/login">
                Log in
              </a>
              <a className="btn btn-primary btn-small hidden sm:inline-flex" href="/register">
                Create account
              </a>
            </>
          )}
        </div>
      </div>
      <details className="border-t border-line md:hidden">
        <summary className="px-4 py-3 text-sm font-semibold">Menu</summary>
        <div className="px-4 pb-4">
          <NavLinks items={PUBLIC_NAV} label="Mobile" />
        </div>
      </details>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">Research the account, write the first note, and book the meeting from one desk.</p>
        </div>
        <div>
          <p className="text-sm font-semibold">Product</p>
          <ul className="mt-2 grid gap-1 text-sm text-muted">
            <li><a href="/features">Features</a></li>
            <li><a href="/pricing">Pricing</a></li>
            <li><a href="/blog">Blog</a></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Company</p>
          <ul className="mt-2 grid gap-1 text-sm text-muted">
            <li><a href="/about">About</a></li>
            <li><a href="/contact">Contact</a></li>
            <li><a href="/privacy">Privacy</a></li>
            <li><a href="/terms">Terms</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

export function DeskShell({
  children,
  name,
  role,
  unread,
  admin,
}: {
  children: React.ReactNode;
  name: string;
  role: string;
  unread: number;
  admin: boolean;
}) {
  const items = admin ? [...DESK_NAV, { href: "/admin", label: "Admin" }] : DESK_NAV;
  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="hidden border-r border-line bg-paper-2 md:flex md:flex-col md:gap-6 md:p-4">
        <Logo />
        <NavLinks items={items} label="Desk" />
        <p className="mt-auto text-sm text-muted">
          {name}
          <span className="block text-xs uppercase tracking-wide">{role}</span>
        </p>
      </aside>
      <div>
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="md:hidden">
            <Logo compact />
          </div>
          <p className="hidden text-sm text-muted md:block">
            {unread > 0 ? `${unread} unread notification${unread === 1 ? "" : "s"}` : "Desk is clear"}
          </p>
          <div className="flex items-center gap-2">
            <a className="btn btn-secondary btn-small" href="/notifications">
              Inbox{unread > 0 ? ` (${unread})` : ""}
            </a>
            <ThemeToggle />
            <form action={logout}>
              <button className="btn btn-secondary btn-small" type="submit">
                Log out
              </button>
            </form>
          </div>
        </header>
        <details className="border-b border-line md:hidden">
          <summary className="px-4 py-3 text-sm font-semibold">Desk menu</summary>
          <div className="px-4 pb-4">
            <NavLinks items={items} label="Desk mobile" />
          </div>
        </details>
        <main id="main" className="mx-auto max-w-6xl px-4 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AdminShell({
  children,
  name,
  role,
}: {
  children: React.ReactNode;
  name: string;
  role: string;
}) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="hidden border-r border-line bg-paper-2 md:flex md:flex-col md:gap-6 md:p-4">
        <Logo />
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">Admin</p>
        <NavLinks items={ADMIN_NAV} label="Admin" />
        <a className="nav-link" href="/dashboard">
          Back to desk
        </a>
        <p className="mt-auto text-sm text-muted">
          {name}
          <span className="block text-xs uppercase tracking-wide">{role}</span>
        </p>
      </aside>
      <div>
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <p className="text-sm font-semibold">Admin console</p>
          <div className="flex items-center gap-2">
            <a className="btn btn-secondary btn-small" href="/dashboard">
              Desk
            </a>
            <ThemeToggle />
            <form action={logout}>
              <button className="btn btn-secondary btn-small" type="submit">
                Log out
              </button>
            </form>
          </div>
        </header>
        <details className="border-b border-line md:hidden">
          <summary className="px-4 py-3 text-sm font-semibold">Admin menu</summary>
          <div className="px-4 pb-4">
            <NavLinks items={ADMIN_NAV} label="Admin mobile" />
          </div>
        </details>
        <main id="main" className="mx-auto max-w-6xl px-4 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
