// النجمة الثمانية الساكنة بلون السمة، وداخلها حلقة رفيعة (خيار C، المالك 2026-12-24)
export default function GlobeStar({ side, ring }) {
  const square = { x: 21 - side / 2, y: 21 - side / 2, width: side, height: side, rx: 2.5 };
  return (
    <>
      <g className="verse-globe-star">
        <rect {...square} />
        <rect {...square} transform="rotate(45 21 21)" />
      </g>
      <circle className="verse-globe-ring" cx="21" cy="21" r={ring} />
    </>
  );
}
