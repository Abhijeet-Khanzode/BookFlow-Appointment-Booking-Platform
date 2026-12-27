import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function BookingBackgroundAnimation() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((prev) => (prev + 1) % 5);
    }, 2400); // 2.4s per step -> 12s total loop
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-paper select-none"
    >
      {/* Subtle Soft Background Orbs */}
      <div className="absolute top-10 left-10 h-72 w-72 rounded-full bg-blue-100/50 blur-3xl opacity-70" />
      <div className="absolute bottom-10 right-10 h-72 w-72 rounded-full bg-indigo-100/50 blur-3xl opacity-70" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-sage-100/40 blur-3xl opacity-60" />

      {/* Progress Flow Indicator (Top Edge) */}
      <div className="absolute top-5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 opacity-40">
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === step ? "w-6 bg-dusk-600" : "w-1.5 bg-dusk-200"
            }`}
          />
        ))}
      </div>

      {/* 1. DATE CARD (Top-Left) */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{
          opacity: step >= 0 ? 0.7 : 0.2,
          y: step === 0 ? 0 : -4,
          scale: step === 0 ? 1.02 : 0.95,
        }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="absolute top-10 left-3 sm:top-12 sm:left-8 lg:top-14 lg:left-10 w-44 sm:w-52 rounded-2xl border border-dusk-100 bg-white/90 p-3 shadow-lg shadow-dusk-200/40 backdrop-blur-md"
      >
        <div className="flex items-center justify-between text-xs font-semibold text-ink mb-1.5">
          <span>May 2025</span>
          <span className="text-[10px] text-dusk-400 font-medium">📅 Date</span>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[9px] font-medium text-dusk-400 mb-1">
          <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-ink">
          <span className="text-dusk-300">11</span>
          <span className="text-dusk-300">12</span>
          <span className="text-dusk-300">13</span>
          <span className="text-dusk-300">14</span>
          <span className="text-dusk-300">15</span>
          <span className="text-dusk-300">16</span>
          <span className="text-dusk-300">17</span>
          <span className="text-dusk-300">18</span>
          <span className="text-dusk-300">19</span>
          <motion.span
            animate={{
              scale: step >= 0 ? [1, 1.15, 1] : 1,
              backgroundColor: step >= 0 ? "#2563eb" : "#f1f5f9",
              color: step >= 0 ? "#ffffff" : "#0f172a",
            }}
            transition={{ duration: 0.5 }}
            className="rounded-full py-0.5 font-bold shadow-sm"
          >
            20
          </motion.span>
          <span>21</span>
          <span>22</span>
          <span>23</span>
          <span>24</span>
        </div>
      </motion.div>

      {/* 2. SERVICE CARD (Top-Right) */}
      <motion.div
        initial={{ opacity: 0, x: 15 }}
        animate={{
          opacity: step >= 1 ? 0.75 : 0.2,
          x: 0,
          scale: step === 1 ? 1.02 : 0.95,
        }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="absolute top-12 right-3 sm:top-14 sm:right-8 lg:top-16 lg:right-10 w-48 sm:w-56 rounded-2xl border border-dusk-100 bg-white/90 p-3 shadow-lg shadow-dusk-200/40 backdrop-blur-md"
      >
        <div className="text-[10px] font-semibold text-dusk-400 uppercase tracking-wider mb-1.5">
          Choose Service
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between rounded-lg p-1.5 text-[11px] border border-dusk-100 bg-dusk-50/50 text-dusk-500">
            <span>General Consultation</span>
            <span className="text-[10px] text-dusk-400">₹500</span>
          </div>

          <motion.div
            animate={{
              borderColor: step >= 1 ? "#2563eb" : "#e2e8f0",
              backgroundColor: step >= 1 ? "#eff6ff" : "#ffffff",
            }}
            transition={{ duration: 0.4 }}
            className="flex items-center justify-between rounded-lg p-1.5 text-[11px] font-semibold border text-ink shadow-sm"
          >
            <div className="flex items-center gap-1.5">
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: step >= 1 ? 1 : 0 }}
                className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-blue-600 text-[8px] text-white"
              >
                ✓
              </motion.span>
              <span>Dental Checkup</span>
            </div>
            <span className="text-[10px] text-blue-600 font-bold">₹800</span>
          </motion.div>
        </div>
      </motion.div>

      {/* 3. TIME SLOT CARD (Bottom-Left) */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{
          opacity: step >= 2 ? 0.8 : 0.2,
          y: 0,
          scale: step === 2 ? 1.02 : 0.95,
        }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="absolute bottom-20 left-3 sm:bottom-24 sm:left-8 lg:bottom-24 lg:left-10 w-44 sm:w-52 rounded-2xl border border-dusk-100 bg-white/90 p-3 shadow-lg shadow-dusk-200/40 backdrop-blur-md"
      >
        <div className="text-[10px] font-semibold text-dusk-400 uppercase tracking-wider mb-1.5">
          Select Time Slot
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-center text-[11px]">
          <span className="rounded-lg border border-dusk-100 bg-dusk-50/60 py-1 text-dusk-400 line-through">
            09:30 AM
          </span>
          <motion.span
            animate={{
              borderColor: step >= 2 ? "#10b981" : "#e2e8f0",
              backgroundColor: step >= 2 ? "#ecfdf5" : "#ffffff",
              color: step >= 2 ? "#047857" : "#334155",
            }}
            transition={{ duration: 0.4 }}
            className="rounded-lg border py-1 font-bold shadow-sm flex items-center justify-center gap-1"
          >
            {step >= 2 && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />}
            10:30 AM
          </motion.span>
          <span className="rounded-lg border border-dusk-100 bg-white py-1 text-dusk-600">
            11:30 AM
          </span>
          <span className="rounded-lg border border-dusk-100 bg-white py-1 text-dusk-600">
            02:00 PM
          </span>
        </div>
      </motion.div>

      {/* 4. CUSTOMER DETAILS CARD & 5. CONFIRMATION CARD (Bottom-Right) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{
          opacity: step >= 3 ? 0.85 : 0.15,
          scale: step >= 3 ? 1 : 0.92,
        }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="absolute bottom-10 right-3 sm:bottom-12 sm:right-8 lg:bottom-16 lg:right-10 w-52 sm:w-60 rounded-2xl border border-dusk-100 bg-white/95 p-3.5 shadow-xl shadow-dusk-200/50 backdrop-blur-md"
      >
        <AnimatePresence mode="wait">
          {step < 4 ? (
            <motion.div
              key="customer"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center gap-2.5"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-bold text-xs">
                JD
              </div>
              <div className="overflow-hidden text-[11px]">
                <div className="font-bold text-ink truncate">John Doe</div>
                <div className="text-[10px] text-dusk-400 truncate">john.doe@email.com</div>
                <div className="mt-0.5 text-[9px] font-semibold text-emerald-600 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Details Verified
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="confirmed"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="flex items-center gap-2.5"
            >
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 0.3 }}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-white font-bold text-base shadow-md shadow-emerald-500/30"
              >
                ✓
              </motion.div>
              <div>
                <div className="text-xs font-bold text-ink">Appointment Confirmed!</div>
                <div className="text-[10px] text-emerald-600 font-semibold">Tue, 20 May at 10:30 AM</div>
                <div className="text-[9px] text-dusk-400">Conflict-free slot reserved</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
