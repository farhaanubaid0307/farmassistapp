import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useRef } from 'react';

export default function LinkPreviewCard({
  url,
  title,
  description,
  icon,
  isVisible,
  onClose,
  position,
  t // Translation function prop
}) {
  const cardRef = useRef(null);
  const clickListenerTimeoutRef = useRef(null);
  const handleClickOutsideRef = useRef(null);

  useEffect(() => {
    if (!isVisible) {
      // Clean up any pending listener setup
      if (clickListenerTimeoutRef.current) {
        clearTimeout(clickListenerTimeoutRef.current);
      }
      // Remove event listener if it exists
      if (handleClickOutsideRef.current) {
        document.removeEventListener('click', handleClickOutsideRef.current, true);
      }
      return;
    }

    // Define handleClickOutside in the main useEffect scope
    const handleClickOutside = (e) => {
      // Ignore clicks on the card itself
      if (cardRef.current && cardRef.current.contains(e.target)) {
        return;
      }
      
      onClose();
    };

    // Store in ref for cleanup access
    handleClickOutsideRef.current = handleClickOutside;

    // Delay click-outside listener attachment to avoid immediate dismissal
    clickListenerTimeoutRef.current = setTimeout(() => {
      document.addEventListener('click', handleClickOutside, true);
    }, 150);

    return () => {
      if (clickListenerTimeoutRef.current) {
        clearTimeout(clickListenerTimeoutRef.current);
      }
      document.removeEventListener('click', handleClickOutside, true);
    };
  }, [isVisible, onClose]);

  // Defensive check for URL
  const isValidUrl = url && typeof url === 'string' && url.trim().length > 0;

  const cardContent = (
    <>
      {/* Icon and Title */}
      <div className="flex items-start gap-2 mb-2">
        {icon && <span className="text-lg flex-shrink-0">{icon}</span>}
        <div className="flex-1 min-w-0">
          <h3 className="text-xs sm:text-sm font-bold text-gray-800 truncate">
            {title}
          </h3>
          <p className="text-xs text-gray-600 line-clamp-2 mt-1">
            {description}
          </p>
        </div>
      </div>
      <div className="text-xs text-blue-600 font-medium flex items-center gap-1">
        🔗 {t('open_link')} {/* Use translation key here */}
      </div>
    </>
  );

  return (
    <>
      {isVisible && (
        <div
          onClick={(e) => {
            e.stopPropagation();
          }}
          className="fixed inset-0 z-40"
        />
      )}
      {isValidUrl ? (
        <motion.a
          ref={cardRef}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          initial={{ opacity: 0, y: -10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className="fixed bg-white rounded-lg shadow-lg border border-gray-200 p-3 z-50 pointer-events-auto cursor-pointer hover:shadow-xl hover:border-blue-300 transition-all duration-200 max-w-xs"
          style={{
            left: `${position.x}px`,
            top: `${position.y}px`,
            transform: 'translateX(-50%)'
          }}
        >
          {cardContent}
        </motion.a>
      ) : (
        <motion.div
          ref={cardRef}
          onClick={(e) => {
            e.stopPropagation();
          }}
          initial={{ opacity: 0, y: -10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className="fixed bg-white rounded-lg shadow-lg border border-gray-200 p-3 z-50 pointer-events-auto max-w-xs"
          style={{
            left: `${position.x}px`,
            top: `${position.y}px`,
            transform: 'translateX(-50%)'
          }}
        >
          {cardContent}
        </motion.div>
      )}
    </>
  );
}
