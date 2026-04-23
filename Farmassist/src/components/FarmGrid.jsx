import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import CropZone from './CropZone';
import { calculateGridLayout } from '../utils/digitalTwinHelpers';

const FarmGrid = React.memo(function FarmGrid({ gridData, onZoneClick, selectedZoneId }) {
  const layout = useMemo(() => {
    if (!gridData || gridData.length === 0) return { width: 800, height: 600, zones: [] };
    return calculateGridLayout(gridData, 800, 600);
  }, [gridData]);

  return (
    <motion.div
      className="w-full h-full flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <svg
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="farm-grid-svg w-full h-full max-h-[600px] bg-white dark:bg-gray-800 rounded-lg shadow-lg"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Farm grid visualization showing crop zones"
      >
        {/* Grid background */}
        <defs>
          <pattern
            id="grid"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="0.5"
            />
          </pattern>
        </defs>
        <rect 
          width={layout.width} 
          height={layout.height} 
          fill="url(#grid)"
          aria-hidden="true"
        />

        {/* Render crop zones */}
        <g role="group" aria-label="Crop zones">
          {gridData.map((zone) => (
            <CropZone
              key={zone.id}
              zone={zone}
              isSelected={selectedZoneId === zone.id}
              onClick={() => onZoneClick(zone.id)}
            />
          ))}
        </g>
      </svg>
    </motion.div>
  );
});

FarmGrid.displayName = 'FarmGrid';

export default FarmGrid;