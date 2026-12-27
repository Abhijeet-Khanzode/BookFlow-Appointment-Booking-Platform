export function Button({ variant = "primary", className = "", children, ...props }) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-dusk-500 text-white hover:bg-dusk-600",
    ember: "bg-ember-400 text-ink hover:bg-ember-500",
    ghost: "bg-transparent text-ink hover:bg-dusk-50",
    outline: "border border-dusk-200 text-ink hover:bg-dusk-50",
    danger: "bg-clay-500 text-white hover:bg-clay-600",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Input({ label, error, className = "", id, ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ink-soft">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`rounded-lg border border-dusk-200 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-dusk-300 focus:border-dusk-500 focus:outline-none focus:ring-1 focus:ring-dusk-500 ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-clay-500">{error}</span>}
    </div>
  );
}

export function Select({ label, className = "", id, children, ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ink-soft">
          {label}
        </label>
      )}
      <select
        id={id}
        className={`rounded-lg border border-dusk-200 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-dusk-500 focus:outline-none focus:ring-1 focus:ring-dusk-500 ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

export function Textarea({ label, className = "", id, ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ink-soft">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={`rounded-lg border border-dusk-200 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-dusk-300 focus:border-dusk-500 focus:outline-none focus:ring-1 focus:ring-dusk-500 ${className}`}
        {...props}
      />
    </div>
  );
}

export function Card({ className = "", children }) {
  return (
    <div className={`rounded-xl border border-dusk-100 bg-white shadow-panel ${className}`}>{children}</div>
  );
}

export function Badge({ tone = "default", children }) {
  const tones = {
    default: "bg-dusk-50 text-dusk-600",
    success: "bg-sage-500/10 text-sage-600",
    warning: "bg-ember-400/15 text-ember-600",
    danger: "bg-clay-500/10 text-clay-600",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Spinner({ className = "" }) {
  return (
    <div
      className={`h-5 w-5 animate-spin rounded-full border-2 border-dusk-200 border-t-dusk-500 ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {description && <p className="max-w-sm text-sm text-dusk-500">{description}</p>}
      {action}
    </div>
  );
}
