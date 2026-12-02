import AuthShowcase from './AuthShowcase'
import Logo from './Logo'
import LogoIntro from './LogoIntro'

export default function AuthLayout({ children, footer }) {
  return (
    <main className="min-h-screen bg-white p-3 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-3">
      <LogoIntro />
      <section className="flex min-h-[calc(100vh-1.5rem)] flex-col px-4 py-5 sm:px-10">
        <Logo size={46} />
        <div className="gs-card-in m-auto w-full max-w-md py-4">
          <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-100 sm:p-10">{children}</div>
          <p className="mt-6 text-center text-base text-slate-600">{footer}</p>
        </div>
      </section>
      <AuthShowcase />
    </main>
  )
}
