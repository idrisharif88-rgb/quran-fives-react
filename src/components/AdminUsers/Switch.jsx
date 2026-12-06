// مفتاح تشغيل/إيقاف (role="switch"): الأخضر تشغيل، والرمادي إيقاف.
export default function Switch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`admin-switch${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="admin-switch-knob" aria-hidden="true" />
    </button>
  );
}
