export function BananaIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 7.5C6.5 15.5 13 19.5 20.5 15.5C15.5 15 10.5 12 8.2 6.2L5 7.5Z"
        fill="#FFE14D"
        stroke="#8F620A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M4.2 5.2L6.8 6.8" stroke="#5C3A16" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
