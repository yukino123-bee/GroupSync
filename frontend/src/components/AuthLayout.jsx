import AuthShowcase from './AuthShowcase'
import Logo from './Logo'
import LogoIntro from './LogoIntro'

export default function AuthLayout({ children, footer }) {
  return (
    <main className="min-h-screen bg-panel p-3 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-3 lg:bg-white">
      <LogoIntro />
      <section className="flex min-h-[calc(100vh-1.5rem)] flex-col px-2 py-4 sm:px-10 lg:py-5">
        <div className="hidden lg:block">
          <Logo size={46} />
        </div>
        <div className="gs-card-in m-auto w-full max-w-md py-4">
          <div className="mb-5 flex flex-col items-center text-center lg:hidden">
            <Logo size={44} />
            <p className="mt-2 text-xs text-slate-600">Collaborate on class projects without the chaos</p>
          </div>
          <div className="rounded-[20px] border border-[#E6EDF2] bg-white p-6 shadow-md sm:rounded-3xl sm:border-0 sm:p-10 sm:shadow-xl sm:ring-1 sm:ring-slate-100">
            {children}
          </div>
          <p className="mt-5 text-center text-sm text-slate-600 sm:mt-6 sm:text-base">{footer}</p>
        </div>
      </section>
      <AuthShowcase />
    </main>
  )
}
