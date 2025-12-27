
import React from 'react';

export const UploadIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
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
    <path d="M20.8 15.5c.3-1 .4-2 .2-3-1-3.3-4-5.2-7-5-2.5.2-4.5 1.7-5.5 4-2.2.8-3.5 3-2.5 5.2.8 1.8 2.6 3 4.7 3h6.3c2.4 0 4.3-1.5 5-3.5z" />
    <polyline points="16 11.5 12 7.5 8 11.5" />
    <line x1="12" y1="7.5" x2="12" y2="17.5" />
  </svg>
);
