export default function CustomKeyboard({
  visible,
  label,
  value,
  allowColon = false,
  submitLabel = 'إدخال',
  showPlaceholder = true,
  onInsert,
  onBackspace,
  onSubmit,
  onClose,
}) {
  if (!visible) return null;

  const keyRows = [
    { value: '1', area: 'one' },
    { value: '2', area: 'two' },
    { value: '3', area: 'three' },
    { value: '4', area: 'four' },
    { value: '5', area: 'five' },
    { value: '6', area: 'six' },
    { value: '7', area: 'seven' },
    { value: '8', area: 'eight' },
    { value: '9', area: 'nine' },
  ];

  const noCtx = (e) => e.preventDefault();

  return (
    <>
      <div className="custom-keyboard-spacer" aria-hidden="true" />
      <div className="custom-keyboard-shell" role="dialog" aria-label={label || 'لوحة إدخال'} aria-modal="false" onContextMenu={noCtx}>
        <div className="custom-keyboard-sheet">
          <div className="custom-keyboard-entry-row">
            <div className="custom-keyboard-preview" dir="ltr">
              <span className="custom-keyboard-preview-text">
                {value || (showPlaceholder ? label : '') || ' '}
              </span>
              <span className="custom-keyboard-cursor" aria-hidden="true">|</span>
            </div>
            <button
              type="button"
              className="custom-keyboard-submit-top"
              onClick={onSubmit}
            >
              {submitLabel}
            </button>
            <button
              type="button"
              className="custom-keyboard-close-top"
              onClick={onClose}
              aria-label="إغلاق لوحة الإدخال"
            >
              إغلاق
            </button>
          </div>

          <div className="custom-keyboard-grid">
            {keyRows.map((key) => (
              <button
                key={key.value}
                type="button"
                className={`custom-keyboard-key custom-keyboard-key-${key.area}`}
                onClick={() => onInsert(key.value)}
              >
                {key.value}
              </button>
            ))}

            <button
              type="button"
              className="custom-keyboard-key custom-keyboard-key-erase custom-keyboard-key-alt"
              onClick={onBackspace}
            >
              ⌫
            </button>

            <button
              type="button"
              className="custom-keyboard-key custom-keyboard-key-zero"
              onClick={() => onInsert('0')}
            >
              0
            </button>

            <button
              type="button"
              className="custom-keyboard-key custom-keyboard-key-colon"
              onClick={() => onInsert(':')}
              disabled={!allowColon}
            >
              :
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
