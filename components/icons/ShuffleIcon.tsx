import React from 'react';

export const ShuffleIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <polyline points="16.3 3.7 20.7 3.3 21.1 8.1" />
    <line x1="4.5" y1="19.5" x2="20.9" y2="3.5" />
    <polyline points="16.5 10.3 16.2 20.8 5.4 20.5" />
    <line x1="4.1" y1="4.3" x2="10.8" y2="11.2" />
  </svg>
);
