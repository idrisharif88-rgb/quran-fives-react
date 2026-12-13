import './AgentCardButton.css';

/**
 * «المساعد» من البطاقة (اختيار المالك، 2026-12-13، الشكل «أ»): نجمة مصمتة ثابتة تحت ركن البطاقة الأيمن،
 * على خطّ سهم «المدني» وبلونه — هادئة بلا حركة. اللمسة تفتح المساعد فوق الشاشة، والرجوع يعيد إليها.
 */
export default function AgentCardButton({ onClick }) {
  return (
    <button type="button" className="agent-card-btn" onClick={onClick} title="المساعد" aria-label="افتح المساعد">
      <svg viewBox="0 0 18 18" width="36" height="36" aria-hidden="true">
        <path d="M9 1.5 L11 7 L16.5 9 L11 11 L9 16.5 L7 11 L1.5 9 L7 7 Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
