import { useState, useEffect } from "react";
import { Button } from "./ui";
import { soundFx } from "../utils/audio";

const CUSTOMER_TOUR_STEPS = [
  {
    step: 1,
    target: "customer-header",
    title: "Welcome to BookFlow Customer Portal! 👋",
    subtitle: "Step 1 of 6 • Welcome",
    icon: "👋",
    gradient: "from-sage-600 to-emerald-700",
    arrowDirection: "bottom",
    description:
      "Welcome to your personal appointment hub! BookFlow makes it effortless to book time slots and track live token queues in real time.",
    highlights: [
      { icon: "🎟️", text: "Real-time digital token tracking on your phone." },
      { icon: "🕒", text: "Guaranteed 1-click booking with green time slots." },
      { icon: "🔔", text: "Instant audio turn chimes when your turn is called!" },
    ],
  },
  {
    step: 2,
    target: "customer-book-cta",
    title: "Book Appointments & How-To Guide 🚀",
    subtitle: "Step 2 of 6 • Bookings",
    icon: "🚀",
    gradient: "from-blue-600 to-indigo-600",
    arrowDirection: "left",
    description:
      "Click '+ Book Appointment' to choose your preferred service, select a specialist, and pick an available green time slot pill.",
    highlights: [
      { icon: "🟢", text: "Green Pills = Open slots ready to book instantly." },
      { icon: "💡", text: "How to Book?: Click anytime to re-open the booking tutorial." },
    ],
  },
  {
    step: 3,
    target: "customer-stats",
    title: "Track Booking Metrics 📊",
    subtitle: "Step 3 of 6 • Overview",
    icon: "📊",
    gradient: "from-purple-600 to-dusk-600",
    arrowDirection: "bottom",
    description:
      "Monitor your upcoming visits, total appointments, completed appointments, and cancelled records at a glance.",
    highlights: [
      { icon: "📅", text: "Upcoming counter alerts you to scheduled visits." },
      { icon: "📜", text: "Completed counter keeps track of your service history." },
    ],
  },
  {
    step: 4,
    target: "customer-live-token",
    title: "Live Token Queue Tracking 🎟️",
    subtitle: "Step 4 of 6 • Live Queue",
    icon: "🎟️",
    gradient: "from-emerald-600 to-teal-700",
    arrowDirection: "left",
    description:
      "When you check in at a business, your Live Token Card appears here automatically! Track your exact queue position and estimated wait time.",
    highlights: [
      { icon: "🔢", text: "My Position: See how many customers are ahead of you." },
      { icon: "🩺", text: "Live Staff Status: See if specialist is Available 🟢, On Break ☕, or Delayed ⚠️." },
      { icon: "🔔", text: "Audio Turn Chime: Plays an alert sound when your token is CALLED!" },
    ],
  },
  {
    step: 5,
    target: "customer-upcoming",
    title: "Upcoming Appointments & Actions 📅",
    subtitle: "Step 5 of 6 • Appointments",
    icon: "📅",
    gradient: "from-indigo-600 to-dusk-700",
    arrowDirection: "left",
    description:
      "Review all upcoming bookings with date, time, business location, service details, and notes.",
    highlights: [
      { icon: "📍", text: "Location & Notes: View appointment details and specialist names." },
      { icon: "❌", text: "Easy Cancellation: Cancel bookings anytime with instant confirmation." },
    ],
  },
  {
    step: 6,
    target: "customer-businesses",
    title: "Explore Local Businesses & Menus 🏬",
    subtitle: "Step 6 of 6 • Browse Businesses",
    icon: "🏬",
    gradient: "from-amber-600 to-ember-600",
    arrowDirection: "top",
    description:
      "Browse registered clinics, salons, fitness centers, and consultancies. Check opening hours, contact details, and full service menus with prices in ₹.",
    highlights: [
      { icon: "🔍", text: "Search Filter: Search businesses by name, type, or address." },
      { icon: "🕒", text: "Working Hours: Inspect open days and operating hours." },
      { icon: "✨", text: "Replay Tour: Click 'Guided Tour' in topbar anytime to replay this guide!" },
    ],
  },
];

export function CustomerOnboardingTourModal({ isOpen, onClose, userName = "Customer" }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState(null);

  const current = CUSTOMER_TOUR_STEPS[currentStep];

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

  const progressPercent = ((currentStep + 1) / CUSTOMER_TOUR_STEPS.length) * 100;

  const handleNext = () => {
    soundFx.playChime();
    if (currentStep < CUSTOMER_TOUR_STEPS.length - 1) {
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

  if (targetRect && window.innerWidth >= 640) {
    isPositioned = true;
    const cardHeight = 350;
    const cardWidth = 420;

    const calculatedTop = Math.max(
      20,
      Math.min(window.innerHeight - cardHeight - 20, targetRect.top > window.innerHeight - 300 ? targetRect.top - 360 : targetRect.bottom + 16)
    );

    const calculatedLeft = Math.max(
      20,
      Math.min(window.innerWidth - cardWidth - 20, targetRect.left)
    );

    tooltipStyle = {
      top: calculatedTop,
      left: calculatedLeft,
    };

    arrowStyle = {
      top: targetRect.top > window.innerHeight - 300 ? targetRect.top - 24 : targetRect.bottom + 4,
      left: targetRect.left + Math.min(targetRect.width / 2, 80),
    };
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none">
      {/* Dimmed Backdrop */}
      <div className="fixed inset-0 bg-ink/65 backdrop-blur-xs transition-opacity duration-300" onClick={onClose} />

      {/* Glowing Spotlight Ring around Target Element */}
      {targetRect && (
        <div
          className="fixed z-50 pointer-events-none rounded-xl border-2 border-emerald-400 bg-emerald-400/10 shadow-[0_0_25px_rgba(52,211,153,0.5)] transition-all duration-300 ease-out animate-pulse"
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
          className="fixed z-50 text-2xl font-bold text-emerald-400 animate-bounce pointer-events-none drop-shadow-md"
          style={arrowStyle}
        >
          {targetRect.top > window.innerHeight - 300 ? "👇" : "👆"}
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
            className="bg-emerald-500 h-1.5 transition-all duration-300 ease-out"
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

              <Button variant="primary" onClick={handleNext} className="text-xs py-1.5 px-4 shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white">
                {currentStep === CUSTOMER_TOUR_STEPS.length - 1 ? "Finish & Start 🚀" : "Next Step ➔"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
