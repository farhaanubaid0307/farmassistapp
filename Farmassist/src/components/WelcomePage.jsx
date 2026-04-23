import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getText } from '../data/translations';

export default function WelcomePage({ setPage, lang = 'english' }) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipShown, setTooltipShown] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const tooltipTimeoutRef = useRef(null);

  const features = [
    {
      icon: '🌾',
      titleKey: 'welcome.feature1',
      descKey: 'welcome.feature1Desc'
    },
    {
      icon: '💧',
      titleKey: 'welcome.feature2',
      descKey: 'welcome.feature2Desc'
    },
    {
      icon: '📊',
      titleKey: 'welcome.feature3',
      descKey: 'welcome.feature3Desc'
    },
    {
      icon: '🤖',
      titleKey: 'welcome.feature4',
      descKey: 'welcome.feature4Desc'
    }
  ];

  useEffect(() => {
    // Detect if device supports touch
    const hasTouch = () => {
      return (('ontouchstart' in window) ||
              (navigator.maxTouchPoints > 0) ||
              (navigator.msMaxTouchPoints > 0));
    };
    setIsTouchDevice(hasTouch());
  }, []);

  const handleTooltipTap = (e) => {
    // Only use tap logic on touch devices
    if (!isTouchDevice) {
      setPage('about-us');
      return;
    }

    e.stopPropagation();
    
    // If tooltip hasn't been shown yet on this interaction, show it and return
    if (!tooltipShown) {
      setShowTooltip(true);
      setTooltipShown(true);
      
      // Auto-hide after 2 seconds on mobile
      if (tooltipTimeoutRef.current) {
        clearTimeout(tooltipTimeoutRef.current);
      }
      
      tooltipTimeoutRef.current = setTimeout(() => {
        setShowTooltip(false);
        setTooltipShown(false);
      }, 2000);
      return;
    }
    
    // If tooltip was already shown, navigate on second tap
    setShowTooltip(false);
    setTooltipShown(false);
    setPage('about-us');
  };

  const handleTooltipLeave = () => {
    if (tooltipTimeoutRef.current) {
      clearTimeout(tooltipTimeoutRef.current);
    }
    // Reset tooltip state on mouse leave
    if (!isTouchDevice) {
      setShowTooltip(false);
      setTooltipShown(false);
    }
  };

  const buttonVariants = {
    initial: { scale: 1 },
    whileHover: { scale: 1.05 },
    whileTap: { scale: 0.95 }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-primary-600"
    >
      <div className="max-w-2xl w-full text-center">
        {/* Logo and Tagline */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-8 sm:mb-12"
        >
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">
            Welcome to Fasal Vision
          </h1>
          <p className="text-lg sm:text-xl text-white mb-8 font-medium">
            {getText(lang, 'welcome.tagline') || 'Smart Farming for a Better Tomorrow'}
          </p>
        </motion.div>

        {/* Features Grid */}
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12"
          initial="hidden"
          animate="visible"
        >
          {features.map((feature, index) => (
            <motion.div
              key={index}
              custom={index}
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: (i) => ({
                  opacity: 1,
                  y: 0,
                  transition: {
                    delay: i * 0.1,
                    duration: 0.4,
                    ease: "easeOut"
                  }
                })
              }}
              className="bg-white/10 backdrop-blur-sm rounded-lg p-6 text-white hover:bg-white/20 transition-colors"
            >
              <div className="text-4xl mb-3">{feature.icon}</div>
              <h3 className="text-lg font-bold mb-2">
                {getText(lang, feature.titleKey)}
              </h3>
              <p className="text-sm text-white/90">
                {getText(lang, feature.descKey)}
              </p>
            </motion.div>
          ))}
        </motion.div>

        {/* Button Actions */}
        <div className="flex flex-col gap-4 mt-8">
          {/* Get Started Button */}
          <motion.button
            variants={buttonVariants}
            initial="initial"
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => setPage('language-select')}
            className="w-full bg-white text-primary-600 py-4 px-6 rounded-lg font-bold text-lg hover:bg-gray-100 transition-colors min-h-[48px] shadow-lg"
            aria-label={getText(lang, 'welcome.getStarted') || 'Get Started'}
          >
            {getText(lang, 'welcome.getStarted') || 'Get Started'}
          </motion.button>

          {/* Learn More About Us Button with Tooltip */}
          <div
            className="group relative"
            onClick={handleTooltipTap}
            onMouseLeave={handleTooltipLeave}
          >
            <motion.button
              variants={buttonVariants}
              initial="initial"
              whileHover="whileHover"
              whileTap="whileTap"
              className="w-full border-2 border-white text-white py-3 px-6 rounded-lg font-bold text-lg hover:bg-white/10 transition-colors min-h-[48px]"
              aria-label={getText(lang, 'welcome.learnMore')}
            >
              {getText(lang, 'welcome.learnMore')}
            </motion.button>

            {/* Tooltip */}
            <div
              className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-900 text-white text-sm px-3 py-1.5 rounded-lg pointer-events-none transition-all duration-200 whitespace-nowrap
                after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-4 after:border-transparent after:border-t-gray-900
                ${showTooltip ? 'opacity-100 visible' : 'opacity-0 invisible group-hover:opacity-100 group-hover:visible'}`}
            >
              {getText(lang, 'welcome.aboutUs') || 'About Us'}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
