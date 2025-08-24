import React from 'react';

export const RectangleIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="none" className="w-6 h-6">
    <rect x="3" y="6" width="18" height="12" rx="2" />
  </svg>
);

export const OvalIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="none" className="w-6 h-6">
    <ellipse cx="12" cy="12" rx="10" ry="7" />
  </svg>
);

export const DiamondIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="none" className="w-6 h-6">
    <path d="M12 2L22 12L12 22L2 12Z" />
  </svg>
);

export const DownloadIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 13a1 1 0 01.707.293l3-3a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414l3 3A1 1 0 0110 13zM9 2a1 1 0 011 1v8a1 1 0 11-2 0V3a1 1 0 011-1z" />
        <path d="M3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" />
    </svg>
);

export const HistoryIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

export const UndoIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11 15l-3-3m0 0l3-3m-3 3h8a5 5 0 000-10H9" />
    </svg>
);

export const RedoIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 15l3-3m0 0l-3-3m3 3H5a5 5 0 000 10h1" />
    </svg>
);

export const SparkleIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M10 3a1 1 0 011 1v2.586l1.293-1.293a1 1 0 111.414 1.414L12.414 8l1.293 1.293a1 1 0 11-1.414 1.414L11 9.414V12a1 1 0 11-2 0V9.414l-1.293 1.293a1 1 0 11-1.414-1.414L7.586 8 6.293 6.707a1 1 0 111.414-1.414L9 6.586V4a1 1 0 011-1zM3 10a1 1 0 011-1h2.586l-1.293-1.293a1 1 0 111.414-1.414L8.414 7.586l1.293-1.293a1 1 0 111.414 1.414L9.828 9H12a1 1 0 110 2h-2.172l1.293 1.293a1 1 0 11-1.414 1.414L8.414 12.414l-1.293 1.293a1 1 0 11-1.414-1.414L7.086 11H4.5a1 1 0 01-1-1.5z" clipRule="evenodd" />
    </svg>
);

export const ProjectIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
);

export const FlowchartIcon: React.FC = () => (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="4" width="24" height="12" rx="6" fill="#475569"/>
        <rect x="2" y="26" width="36" height="16" rx="4" fill="#475569"/>
        <path d="M48 26L60 34L48 42L36 34L48 26Z" fill="#475569"/>
        <rect x="20" y="50" width="24" height="10" rx="4" fill="#475569"/>
        <path d="M20 16V26" stroke="#22d3ee" strokeWidth="2"/>
        <path d="M20 42V50" stroke="#22d3ee" strokeWidth="2"/>
        <path d="M38 34H32" stroke="#22d3ee" strokeWidth="2"/>
        <path d="M32 34L32 50" stroke="#22d3ee" strokeWidth="2"/>
        <path d="M48 42V55C48 57.2091 46.2091 59 44 59H44" stroke="#22d3ee" strokeWidth="2"/>
    </svg>
);