
import React from 'react';

export const SpinnerIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="animate-spin"
    {...props}
  >
    <path d="M19.78,14.63 C19.4,18.83 15.63,22 11,22 C6.03,22 2,17.97 2,13 C2,8.03 6.03,4 11,4 C14.39,4 17.3,6.04 18.5,9" />
  </svg>
);
