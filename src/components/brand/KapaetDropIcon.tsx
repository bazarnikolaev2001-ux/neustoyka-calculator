type Props = {
  className?: string;
  size?: number;
  /** @deprecated kept for API compatibility */
  gradientId?: string;
};

export function KapaetDropIcon({ className = "", size = 40 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <path
        d="M28 7C28 7 13.5 25.2 13.5 33.5C13.5 40.9569 19.9931 47 28 47C36.0069 47 42.5 40.9569 42.5 33.5C42.5 25.2 28 7 28 7Z"
        stroke="#1a6fd4"
        strokeWidth="2.25"
        strokeLinejoin="round"
      />
      <path
        d="M11 50.5C11 46.5 18 44 28 44C38 44 45 46.5 45 50.5"
        stroke="#4d9cf5"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M16 53.25C16 50.5 21.5 49 28 49C34.5 49 40 50.5 40 53.25"
        stroke="#bae0fd"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
