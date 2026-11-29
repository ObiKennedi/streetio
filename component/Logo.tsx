export default function Logo() {
  return (
    <svg
      viewBox="0 0 162 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <text
        x="0"
        y="35"
        fontFamily="var(--font-display, 'Inter Display', 'Inter', 'Helvetica Neue', Arial, sans-serif)"
        fontSize="42"
        fontWeight="900"
        letterSpacing="-2.2"
      >
        <tspan className="logo__street">street</tspan>
        <tspan className="logo__io">io</tspan>
      </text>
    </svg>
  );
}
