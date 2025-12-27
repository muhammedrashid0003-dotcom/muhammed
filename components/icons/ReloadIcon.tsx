
import React from 'react';

export const ReloadIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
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
    <path d="M2.5 8.5C3.1 5.4 5.9 3 9.2 3c3.7 0 6.8 2.8 7 6.4.3 4.2-2.9 7.8-7.2 7.8-2.6 0-4.8-1.3-6-3.2" />
    <path d="M2.5 4.5v4h4" />
  </svg>
);
