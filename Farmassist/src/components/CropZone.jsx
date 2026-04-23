import React from 'react';
import { motion } from 'framer-motion';

const CropZone = React.memo(function CropZone({ zone, isSelected, onClick }) {
  const statusColors = {
    healthy: '#22c55e',
    warning: '#eab308',
    critical: '#ef4444'
  };

  const statusDarkerColors = {
    healthy: '#16a34a',
    warning: '#ca8a04',
    critical: '#dc2626'
  };

  const moistureColors = {
    dry: '#ef4444',
    medium: '#f59e0b',
    wet: '#3b82f6'
  };

  const baseColor = statusColors[zone.status] || statusColors.healthy;
  const darkerColor = statusDarkerColors[zone.status] || statusDarkerColors.healthy;
  const fillColor = `url(#gradient-${zone.id})`;

  return (
    <motion.g
      className="crop-zone"
      onClick={onClick}
      whileHover={{ scale: 1.05, filter: 'brightness(1.1)' }}
      whileTap={{ scale: 0.98 }}
    >
      <defs>
        <linearGradient id={`gradient-${zone.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={baseColor} stopOpacity={0.8} />
          <stop
            offset={`${zone.growthPercent}%`}
            stopColor={darkerColor}
            stopOpacity={1}
          />
          <stop offset="100%" stopColor={baseColor} stopOpacity={0.6} />
        </linearGradient>
      </defs>

      {/* Zone rectangle */}
      <rect
        x={zone.position.x}
        y={zone.position.y}
        width={zone.position.width}
        height={zone.position.height}
        fill={fillColor}
        stroke={isSelected ? '#1e40af' : '#d1d5db'}
        strokeWidth={isSelected ? 3 : 1}
        rx="4"
        className="transition-all"
      />

      {/* Crop icon/emoji */}
      <text
        x={zone.position.x + zone.position.width / 2}
        y={zone.position.y + zone.position.height / 2 - 10}
        textAnchor="middle"
        fontSize="24"
        dominantBaseline="middle"
      >
        {zone.cropIcon || '🌾'}
      </text>

      {/* Growth percentage */}
      <text
        x={zone.position.x + zone.position.width / 2}
        y={zone.position.y + zone.position.height / 2 + 15}
        textAnchor="middle"
        fontSize="12"
        fill="#374151"
        dominantBaseline="middle"
        fontWeight="bold"
      >
        {zone.growthPercent}%
      </text>

      {/* Moisture indicator */}
      <circle
        cx={zone.position.x + zone.position.width - 8}
        cy={zone.position.y + 8}
        r="4"
        fill={moistureColors[zone.moistureLevel] || moistureColors.medium}
        stroke="white"
        strokeWidth="1"
      />

      {/* Alert badges */}
      {zone.alerts && zone.alerts.length > 0 && (
        <circle
          cx={zone.position.x + 8}
          cy={zone.position.y + 8}
          r="5"
          fill="#ef4444"
          className="alert-badge"
        />
      )}

      {/* Tooltip */}
      <title>
        {zone.cropName} - {zone.growthStage} ({zone.area} acres)
      </title>
    </motion.g>
  );
});

export default CropZone;