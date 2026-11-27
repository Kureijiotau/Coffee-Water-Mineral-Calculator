// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { type SVGProps } from 'react';

export function AlchemistMark({
  className = '',
  size = 18,
  ...props
}: {
  className?: string;
  size?: number;
} & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      {...props}
    >
      <path d="M10.75 3.5h6.5M13 3.5v6.2L7 19.05a3.1 3.1 0 0 0 2.6 4.7h8.8a3.1 3.1 0 0 0 2.6-4.7L15 9.7V3.5" fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M9.2 17.5h9.6" stroke="currentColor" strokeOpacity=".72" strokeWidth="1.1" strokeLinecap="round" />
      <path d="m21.5 5.2.65 1.8 1.85.65-1.85.65-.65 1.8-.65-1.8L19 7.65l1.85-.65.65-1.8Z" fill="currentColor" />
      <circle cx="12.3" cy="20.1" r=".8" fill="currentColor" />
    </svg>
  );
}

export function WatermancerMark({
  className = '',
  size = 18,
  ...props
}: {
  className?: string;
  size?: number;
} & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      {...props}
    >
      <path
        d="M14 2.75C14 2.75 6.25 10.1 6.25 16.15a7.75 7.75 0 0 0 15.5 0C21.75 10.1 14 2.75 14 2.75Z"
        fill="currentColor"
        fillOpacity=".14"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <ellipse
        cx="14"
        cy="14"
        rx="8.35"
        ry="3.35"
        stroke="currentColor"
        strokeOpacity=".72"
        strokeWidth="1"
        transform="rotate(-28 14 14)"
      />
      <ellipse
        cx="14"
        cy="14"
        rx="7"
        ry="2.75"
        stroke="currentColor"
        strokeOpacity=".45"
        strokeWidth="1"
        transform="rotate(42 14 14)"
      />
      <path
        d="m14 8.2 2.25 4-2.25 4-2.25-4 2.25-4Z"
        fill="currentColor"
        fillOpacity=".85"
      />
      <circle cx="14" cy="12.2" r="1.1" fill="#0f172a" />
      <circle cx="8.8" cy="18.2" r=".75" fill="currentColor" />
      <circle cx="19.2" cy="18.2" r=".75" fill="currentColor" />
    </svg>
  );
}
