import { useEffect, useState } from 'react';

function sanitizeKeyboardValue(value, config = {}) {
  const { allowColon = false, maxLength, singleColon = true } = config;
  let nextValue = String(value ?? '');

  nextValue = allowColon
    ? nextValue.replace(/[^0-9:]/g, '')
    : nextValue.replace(/[^0-9]/g, '');

  if (!allowColon) {
    nextValue = nextValue.replace(/:/g, '');
  } else if (singleColon) {
    const colonIndex = nextValue.indexOf(':');
    if (colonIndex !== -1) {
      nextValue = `${nextValue.slice(0, colonIndex + 1)}${nextValue.slice(colonIndex + 1).replace(/:/g, '')}`;
    }
  }

  if (Number.isInteger(maxLength) && maxLength > 0) {
    nextValue = nextValue.slice(0, maxLength);
  }

  return nextValue;
}

export function useCustomKeyboard(fields) {
  const [openField, setActiveField] = useState(null);
  // حقل اختفى من القائمة يُعدّ مغلقاً — كان أثراً يصفّر الحالة بعد الرسم
  const activeField = openField && fields[openField] ? openField : null;
  const activeConfig = activeField ? fields[activeField] : null;

  const openKeyboard = (fieldName, event) => {
    if (!fields[fieldName]) return;

    if (event) {
      event.preventDefault?.();
      event.stopPropagation?.();
      event.currentTarget?.blur?.();
    }

    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    setActiveField(fieldName);
  };

  const closeKeyboard = () => {
    setActiveField(null);
  };

  // ضغطة خارج اللوحة وخارج حقول الإدخال تغلقها — ومعها الانتقال إلى قسم آخر، وهو ضغطة أيضاً.
  // كانت تبقى مفتوحة فوق القسم الجديد. الضغط على الحقل نفسه يعيد فتحها.
  useEffect(() => {
    if (!activeField || typeof document === 'undefined') return undefined;
    const onPointerDown = (event) => {
      const target = event.target;
      if (target instanceof Element && target.closest('.custom-keyboard-shell, .custom-keyboard-target')) return;
      setActiveField(null);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [activeField]);

  const setKeyboardValue = (nextValue) => {
    if (!activeConfig?.setValue) return;

    if (typeof nextValue === 'function') {
      activeConfig.setValue((previousValue) => (
        sanitizeKeyboardValue(nextValue(String(previousValue ?? '')), activeConfig)
      ));
      return;
    }

    activeConfig.setValue(sanitizeKeyboardValue(nextValue, activeConfig));
  };

  const handleKeyboardKeyPress = (key) => {
    if (!activeConfig) return;
    if (key === ':' && !activeConfig.allowColon) return;

    setKeyboardValue((previousValue) => `${previousValue}${key}`);
  };

  const handleKeyboardBackspace = () => {
    setKeyboardValue((previousValue) => previousValue.slice(0, -1));
  };

  const handleKeyboardSubmit = () => {
    activeConfig?.onSubmit?.();
    if (activeConfig?.closeOnSubmit !== false) {
      closeKeyboard();
    }
  };

  const getInputProps = (fieldName, extraProps = {}) => {
    const { className, onClick, onFocus, ...restProps } = extraProps;

    return {
      readOnly: true,
      inputMode: 'none',
      autoComplete: 'off',
      enterKeyHint: 'done',
      className: ['custom-keyboard-target', className].filter(Boolean).join(' '),
      onFocus: (event) => {
        openKeyboard(fieldName, event);
        onFocus?.(event);
      },
      onClick: (event) => {
        openKeyboard(fieldName, event);
        onClick?.(event);
      },
      ...restProps,
    };
  };

  return {
    activeField,
    activeConfig,
    closeKeyboard,
    getInputProps,
    handleKeyboardBackspace,
    handleKeyboardKeyPress,
    handleKeyboardSubmit,
    showKeyboard: Boolean(activeConfig),
  };
}
