import { BookingBackgroundAnimation } from "../components/BookingBackgroundAnimation";

export function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="flex min-h-screen bg-ink">
      <div className="hidden w-1/2 flex-col justify-between bg-dusk-900 p-12 text-paper lg:flex">
        <div className="font-display text-xl font-semibold tracking-tight flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-dusk-500 font-display text-sm font-bold text-white">
            B
          </div>
          <span>BookFlow</span>
        </div>
        <div className="max-w-md">
          <h1 className="font-display text-4xl font-semibold leading-tight">
            One appointment platform for every business.
          </h1>
          <p className="mt-4 text-dusk-200 text-sm leading-relaxed">
            Clinics, salons, gyms, coaches, lawyers, and freelancers — one clean system to manage
            staff, services, customers, and bookings without double-booking headaches.
          </p>
        </div>
        <div className="flex gap-6 text-xs text-dusk-300">
          <span>Multi-role access</span>
          <span>Conflict-free scheduling</span>
          <span>Built-in live token tracking</span>
        </div>
      </div>

      <div className="relative flex w-full items-center justify-center bg-paper p-4 sm:p-8 lg:w-1/2 overflow-hidden min-h-screen">
        {/* Layer 1 — Background Booking Flow Animation */}
        <BookingBackgroundAnimation />

        {/* Layer 2 — Existing Login / Register Content */}
        <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-md p-6 sm:p-8 rounded-2xl shadow-2xl border border-dusk-100/80 my-auto">
          <div className="mb-6 flex items-center justify-between">
            <div className="font-display text-xl font-extrabold text-ink flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-dusk-500 font-display text-xs font-bold text-white">
                B
              </div>
              BookFlow
            </div>
            <span className="text-[11px] font-semibold text-dusk-500 bg-dusk-50 px-2.5 py-1 rounded-full border border-dusk-200">
              ✨ Grow Business Faster
            </span>
          </div>

          <h2 className="font-display text-2xl font-bold text-ink">{title}</h2>
          {subtitle && <p className="mt-1 text-xs sm:text-sm text-dusk-500">{subtitle}</p>}
          <div className="mt-6">{children}</div>

          <div className="mt-6 pt-5 border-t border-dusk-100 text-center">
            <p className="text-[11px] sm:text-xs text-dusk-500 font-medium tracking-wide">
              Created and directed by vibe coder{" "}
              <span className="font-semibold text-ink">Mr.Abhijeet-Khanzode</span> ✨
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
