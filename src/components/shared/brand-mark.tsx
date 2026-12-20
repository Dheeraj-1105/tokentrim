import React from "react";

interface BrandMarkProps {
  className?: string;
  size?: number;
}

export function BrandMark({ className = "", size = 28 }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect width="32" height="32" rx="8" fill="#065F46" />
      <path
        d="M8 10.5H24M16 10.5V23"
        stroke="#ECFDF5"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M19.5 16.5L23.5 21.5M23.5 16.5L19.5 21.5"
        stroke="#34D399"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
