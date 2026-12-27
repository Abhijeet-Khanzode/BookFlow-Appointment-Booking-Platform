import { useEffect } from "react";

export default function NotificationToast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const { type = "info", title, message } = toast;

  const getStyle = () => {
    switch (type) {
      case "alert":
        return "bg-gradient-to-r from-emerald-700 via-green-800 to-emerald-900 text-white border-emerald-400 shadow-xl shadow-emerald-950/30";
      case "success":
      case "chime":
      case "info":
      default:
        return "bg-gradient-to-r from-emerald-600 via-green-700 to-emerald-800 text-white border-emerald-300 shadow-xl shadow-emerald-600/30";
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm transition-all duration-300 transform translate-y-0 animate-bounce-short">
      <div className={`flex items-start gap-3.5 rounded-2xl border-2 p-4 ${getStyle()}`}>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-lg backdrop-blur-sm shrink-0">
          {type === "success" && "🎉"}
          {type === "alert" && "🔔"}
          {(type === "chime" || type === "info") && "🟢"}
        </div>
        <div className="flex-1">
          {title && <h4 className="font-display text-sm font-bold text-white mb-0.5">{title}</h4>}
          <p className="text-xs font-medium text-emerald-100">{message}</p>
        </div>
        <button
          onClick={onClose}
          className="text-emerald-200 hover:text-white font-bold text-sm leading-none p-1 rounded-lg hover:bg-white/10 transition-colors"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
