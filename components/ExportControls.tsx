// import React, { useState, useRef, useEffect } from 'react';
// import { DownloadIcon } from './icons';

// interface ExportControlsProps {
//   onExport: (format: 'png' | 'jpeg' | 'svg' | 'text') => void;
// }

// export const ExportControls: React.FC<ExportControlsProps> = ({ onExport }) => {
//   const [isOpen, setIsOpen] = useState(false);
//   const wrapperRef = useRef<HTMLDivElement>(null);

//   useEffect(() => {
//     const handleClickOutside = (event: MouseEvent) => {
//       if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
//         setIsOpen(false);
//       }
//     };
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   const handleExportClick = (format: 'png' | 'jpeg' | 'svg' | 'text') => {
//     onExport(format);
//     setIsOpen(false);
//   };

//   return (
//     <div ref={wrapperRef} className="absolute top-4 right-4 z-20">
//       <button
//         onClick={() => setIsOpen(!isOpen)}
//         className="px-4 py-2 bg-slate-700 text-white font-semibold rounded-md hover:bg-slate-600 transition-colors duration-200 flex items-center space-x-2 shadow-lg"
//         aria-haspopup="true"
//         aria-expanded={isOpen}
//         title="Export flowchart"
//       >
//         <DownloadIcon />
//         <span>Export</span>
//       </button>
//       {isOpen && (
//         <div className="absolute right-0 mt-2 w-48 bg-slate-700 rounded-md shadow-xl py-1 animate-fade-in-fast">
//           <a
//             href="#"
//             onClick={(e) => { e.preventDefault(); handleExportClick('png'); }}
//             className="block px-4 py-2 text-sm text-slate-200 hover:bg-cyan-600 hover:text-white"
//           >
//             Download as PNG
//           </a>
//           <a
//             href="#"
//             onClick={(e) => { e.preventDefault(); handleExportClick('jpeg'); }}
//             className="block px-4 py-2 text-sm text-slate-200 hover:bg-cyan-600 hover:text-white"
//           >
//             Download as JPEG
//           </a>
//           <a
//             href="#"
//             onClick={(e) => { e.preventDefault(); handleExportClick('svg'); }}
//             className="block px-4 py-2 text-sm text-slate-200 hover:bg-cyan-600 hover:text-white"
//           >
//             Download as SVG
//           </a>
//           <div className="border-t border-slate-600 my-1"></div>
//           <a
//             href="#"
//             onClick={(e) => { e.preventDefault(); handleExportClick('text'); }}
//             className="block px-4 py-2 text-sm text-slate-200 hover:bg-cyan-600 hover:text-white"
//           >
//             Copy as Text
//           </a>
//         </div>
//       )}
//     </div>
//   );
// };
import React, { useState, useRef, useEffect } from 'react';
import { DownloadIcon } from './icons';

type ExportFormat = 'png' | 'jpeg' | 'svg' | 'text';

interface ExportOptions {
  format: ExportFormat;
  width?: number;
  height?: number;
  pixelRatio?: number;
  background?: string | null;
}

interface ExportControlsProps {
  /** Element that renders the on-screen preview (canvas/SVG/root container). */
  targetRef: React.RefObject<HTMLElement>;
  /** Your export function should honor width/height/pixelRatio/background. */
  onExport: (options: ExportOptions) => void;
}

export const ExportControls: React.FC<ExportControlsProps> = ({ onExport, targetRef }) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const collectPreviewExactOptions = (): Omit<ExportOptions, 'format'> => {
    const el = targetRef.current;
    if (!el) return {};
    // Exact CSS pixel size on screen
    const rect = el.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);

    // Respect screen density to match visual crispness
    const pixelRatio = window.devicePixelRatio || 1;

    // Try to capture effective background so transparent exports don’t look different
    const bg = getComputedStyle(el).backgroundColor;
    const background = bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : null;

    return { width, height, pixelRatio, background };
  };

  const handleExportClick = (format: ExportFormat) => {
    const exact = collectPreviewExactOptions();
    onExport({ format, ...exact });
    setIsOpen(false);
  };

  return (
    <div ref={wrapperRef} className="absolute top-4 right-4 z-20">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 py-2 bg-slate-700 text-white font-semibold rounded-md hover:bg-slate-600 transition-colors duration-200 flex items-center space-x-2 shadow-lg"
        aria-haspopup="true"
        aria-expanded={isOpen}
        title="Export flowchart"
      >
        <DownloadIcon />
        <span>Export</span>
      </button>

      {isOpen && (
        <div
          className="absolute right-0 mt-2 w-52 bg-slate-700 rounded-md shadow-xl py-1 animate-fade-in-fast"
          role="menu"
          aria-label="Export options"
        >
          <div className="px-4 py-2 text-[11px] uppercase tracking-wide text-slate-300 opacity-80">
            Exact preview size
          </div>
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); handleExportClick('png'); }}
            className="block px-4 py-2 text-sm text-slate-200 hover:bg-cyan-600 hover:text-white"
            role="menuitem"
          >
            Download as PNG
          </a>
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); handleExportClick('jpeg'); }}
            className="block px-4 py-2 text-sm text-slate-200 hover:bg-cyan-600 hover:text-white"
            role="menuitem"
          >
            Download as JPEG
          </a>
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); handleExportClick('svg'); }}
            className="block px-4 py-2 text-sm text-slate-200 hover:bg-cyan-600 hover:text-white"
            role="menuitem"
          >
            Download as SVG
          </a>
          <div className="border-t border-slate-600 my-1" />
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); handleExportClick('text'); }}
            className="block px-4 py-2 text-sm text-slate-200 hover:bg-cyan-600 hover:text-white"
            role="menuitem"
          >
            Copy as Text
          </a>
        </div>
      )}
    </div>
  );
};
