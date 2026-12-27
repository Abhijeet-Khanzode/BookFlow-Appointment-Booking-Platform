import { useState, useEffect } from "react";
import { Button } from "./ui";
import { soundFx } from "../utils/audio";

const TOUR_STEPS = [
  {
    step: 1,
    target: "brand-logo",
    title: "Welcome to BookFlow Business Hub! 🚀",
    subtitle: "Step 1 of 8 • Workspace Overview",
    icon: "🏢",
    gradient: "from-blue-600 to-dusk-600",
    arrowDirection: "left",
    description:
      "This is your active business workspace badge. All services, live token queues, staff members, and appointments are configured under your registered business.",
    highlights: [
      { icon: "🏢", text: "Multi-business isolation for clinics, consultancies, salons & firms." },
      { icon: "⚡", text: "Instant real-time sync across all staff desks and customer phones." },
    ],
  },
  {
    step: 2,
    target: "nav-dashboard",
    title: "Dashboard Analytics & Metrics 📊",
    subtitle: "Step 2 of 8 • Dashboard",
    icon: "📊",
    gradient: "from-indigo-600 to-dusk-600",
    arrowDirection: "left",
    description:
      "The Dashboard tab gives you a high-level summary of today's total appointments, checked-in token counts, active wait times, and revenue analytics.",
    highlights: [
      { icon: "📈", text: "Daily appointment metrics & completion rates." },
      { icon: "⏳", text: "Live queue volume & estimated wait time indicators." },
    ],
  },
  {
    step: 3,
    target: "nav-queue",
    title: "Live Queue & Token Desk 🎟️",
    subtitle: "Step 3 of 8 • Live Desk Command",
    icon: "📢",
    gradient: "from-sage-600 to-emerald-700",
    arrowDirection: "left",
    description:
      "Your core live desk command center! Here you can call next waiting patients, manage active consultations, and broadcast real-time staff status updates.",
    highlights: [
      { icon: "📢", text: "Call Next Token: Calls next patient with audio chime alert 🔔." },
      { icon: "▶️", text: "Start Serving: Marks token IN PROGRESS with timestamp." },
      { icon: "✅", text: "Complete Consultation: Finishes appointment & updates history ✨." },
      { icon: "✕", text: "Skip Token: Cancels absent walk-ins with instant alert ⚠️." },
    ],
  },
  {
    step: 4,
    target: "nav-appointments",
    title: "Appointments & Pending Alerts 📅",
    subtitle: "Step 4 of 8 • Bookings",
    icon: "📅",
    gradient: "from-purple-600 to-indigo-700",
    arrowDirection: "left",
    description:
      "View and manage all customer bookings scheduled online or created manually.",
    highlights: [
      { icon: "🔔", text: "Pending Alert Dot: A red pulsing notification appears whenever new pending bookings arrive." },
      { icon: "⏱️", text: "Day Timeline: Visualizes appointments as time blocks against working hours." },
      { icon: "🔄", text: "Reschedule & Cancel: Update appointment times or cancel with reason logs." },
    ],
  },
  {
    step: 5,
    target: "nav-customers",
    title: "Customer CRM & History 👥",
    subtitle: "Step 5 of 8 • Customer Management",
    icon: "👥",
    gradient: "from-cyan-600 to-blue-700",
    arrowDirection: "left",
    description:
      "Access your complete customer directory, contact information, notes, and past appointment history.",
    highlights: [
      { icon: "📇", text: "Customer Records: View phone numbers, emails, and notes." },
      { icon: "📜", text: "Past History: Track previous visits and consultation records." },
      { icon: "🗑️", text: "3-Tier Cascade Erasure: Delete customer profiles permanently when needed." },
    ],
  },
  {
    step: 6,
    target: "nav-services",
    title: "Service Offerings & Pricing 🏷️",
    subtitle: "Step 6 of 8 • Services",
    icon: "🏷️",
    gradient: "from-ember-600 to-amber-600",
    arrowDirection: "left",
    description:
      "Configure the services offered by your business (e.g., Dental Checkup, Legal Consultation, Haircut).",
    highlights: [
      { icon: "⏱️", text: "Duration Setup: Set slot lengths (15m, 30m, 60m)." },
      { icon: "💰", text: "Pricing & Active Toggles: Set prices in Indian Rupees (₹) and toggle availability." },
    ],
  },
  {
    step: 7,
    target: "nav-staff",
    title: "Staff Members & Specialists 🩺",
    subtitle: "Step 7 of 8 • Team Management",
    icon: "🩺",
    gradient: "from-teal-600 to-emerald-600",
    arrowDirection: "left",
    description:
      "Add specialists and staff members to your business. Assign specific services to each staff member so customers can select their preferred specialist during booking.",
    highlights: [
      { icon: "👨‍⚕️", text: "Staff Accounts: Provision staff credentials for desk operators." },
      { icon: "🎯", text: "Service Assignment: Link staff members to specific offered services." },
    ],
  },
  {
    step: 8,
    target: "user-profile",
    title: "Settings, Security & Profile 🔒",
    subtitle: "Step 8 of 8 • Account Security",
    icon: "🔒",
    gradient: "from-dusk-600 to-ink",
    arrowDirection: "left",
    description:
      "Manage your business operating hours, business details, or update your account password securely.",
    highlights: [
      { icon: "⚙️", text: "Settings: Update opening hours, phone, address, and default durations." },
      { icon: "🔒", text: "Password Update: Update password anytime with automatic session logout." },
      { icon: "❓", text: "Replay Tour: Click 'Guided Tour' in topbar anytime to replay this walkthrough!" },
    ],
  },
];

export function BusinessOnboardingTourModal({ isOpen, onClose, userName = "Business Owner", businessName = "" }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState(null);

  const current = TOUR_STEPS[currentStep];

  const updateTargetRect = () => {
    if (!current?.target) {
      setTargetRect(null);
      return;
    }

    const el = document.querySelector(`[data-tour="${current.target}"]`);
    if (el) {
      const rect = el.getBoundingClientRect();
      setTargetRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        bottom: rect.bottom,
        right: rect.right,
      });
    } else {
      setTargetRect(null);
    }
  };

  useEffect(() => {
    if (isOpen) {
      updateTargetRect();
      window.addEventListener("resize", updateTargetRect);
      window.addEventListener("scroll", updateTargetRect, true);
      return () => {
        window.removeEventListener("resize", updateTargetRect);
        window.removeEventListener("scroll", updateTargetRect, true);
      };
    }
  }, [isOpen, currentStep]);

  if (!isOpen) return null;

  const progressPercent = ((currentStep + 1) / TOUR_STEPS.length) * 100;

  const handleNext = () => {
    soundFx.playChime();
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      soundFx.playSuccess();
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  // Determine tooltip modal position with viewport bounding limits
  let isPositioned = false;
  let tooltipStyle = {};
  let arrowStyle = {};

  if (targetRect && window.innerWidth >= 768) {
    isPositioned = true;
    const cardHeight = 360;
    const cardWidth = 440;

    const calculatedTop = Math.max(
      20,
      Math.min(window.innerHeight - cardHeight - 20, targetRect.top - 20)
    );

    tooltipStyle = {
      top: calculatedTop,
      left: Math.min(window.innerWidth - cardWidth - 20, targetRect.right + 20),
    };

    arrowStyle = {
      top: Math.max(30, Math.min(window.innerHeight - 50, targetRect.top + Math.min(targetRect.height / 2, 20) - 12)),
      left: targetRect.right + 4,
    };
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none">
      {/* Dimmed Backdrop */}
      <div className="fixed inset-0 bg-ink/65 backdrop-blur-xs transition-opacity duration-300" onClick={onClose} />

      {/* Glowing Spotlight Ring around Target Element */}
      {targetRect && (
        <div
          className="fixed z-50 pointer-events-none rounded-xl border-2 border-amber-400 bg-amber-400/10 shadow-[0_0_25px_rgba(251,191,36,0.5)] transition-all duration-300 ease-out animate-pulse"
          style={{
            top: targetRect.top - 4,
            left: targetRect.left - 4,
            width: targetRect.width + 8,
            height: targetRect.height + 8,
          }}
        />
      )}

      {/* Animated Pointer Arrow Indicator */}
      {isPositioned && (
        <div
          className="fixed z-50 text-2xl font-bold text-amber-400 animate-bounce pointer-events-none drop-shadow-md"
          style={arrowStyle}
        >
          {current.arrowDirection === "left" ? "👈" : "👆"}
        </div>
      )}

      {/* Main Tour Tooltip Card */}
      <div
        className={`fixed z-50 w-full max-w-md rounded-2xl border border-dusk-100 bg-white shadow-2xl overflow-hidden flex flex-col transition-all duration-300 ${
          !isPositioned ? "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" : ""
        }`}
        style={isPositioned ? tooltipStyle : {}}
      >
        {/* Header Banner */}
        <div className={`bg-gradient-to-r ${current.gradient} px-5 py-4 text-white relative`}>
          <button
            onClick={onClose}
            className="absolute top-3 right-3 text-white/80 hover:text-white text-lg font-bold transition-colors"
            title="Skip Tour"
          >
            ✕
          </button>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm mb-1.5">
            {current.subtitle}
          </div>
          <h2 className="font-display text-lg font-bold tracking-tight flex items-center gap-2">
            <span>{current.icon}</span>
            <span>{current.title}</span>
          </h2>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-dusk-100 h-1.5">
          <div
            className="bg-dusk-500 h-1.5 transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Content */}
        <div className="p-5 flex-1 flex flex-col justify-between space-y-3.5">
          <p className="text-xs text-ink-soft leading-relaxed font-normal">{current.description}</p>

          {/* Highlights Box */}
          <div className="grid grid-cols-1 gap-2 bg-dusk-50/70 p-3 rounded-xl border border-dusk-100">
            {current.highlights.map((h, i) => (
              <div key={i} className="flex items-start gap-2 text-[11px] text-ink">
                <span className="text-sm leading-none select-none">{h.icon}</span>
                <span className="font-medium">{h.text}</span>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-2.5 border-t border-dusk-100">
            <button
              onClick={onClose}
              className="text-xs font-semibold text-dusk-400 hover:text-dusk-600 transition-colors"
            >
              Skip
            </button>

            <div className="flex items-center gap-2">
              {currentStep > 0 && (
                <Button variant="ghost" onClick={handlePrev} className="text-xs py-1.5 px-3">
                  ← Back
                </Button>
              )}

              <Button variant="primary" onClick={handleNext} className="text-xs py-1.5 px-4 shadow-sm">
                {currentStep === TOUR_STEPS.length - 1 ? "Finish & Start 🚀" : "Next Step ➔"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
