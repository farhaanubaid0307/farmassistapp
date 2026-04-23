import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";

export default function LanguageSelect({ setPage, setLang }) {
  const [focusedLang, setFocusedLang] = useState(null);

  useEffect(() => {
    const savedLang = localStorage.getItem('appLang');
    if (savedLang) {
      setLang(savedLang);
    }
  }, [setLang]);

  const handleLanguageSelect = (lang) => {
    setLang(lang);
    localStorage.setItem('appLang', lang);
    setPage('auth-login');
  };

  const handleKeyDown = (e, lang) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleLanguageSelect(lang);
    }
  };

  const buttonVariants = {
    hover: { scale: 1.05 },
    tap: { scale: 0.95 }
  };

  const languages = [
    { code: 'english', text: 'Hello', label: 'Select English', flag: '🇬🇧' },
    { code: 'kannada', text: 'ನಮಸ್ಕಾರ', label: 'ಕನ್ನಡವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ', flag: '🇮🇳' },
    { code: 'hindi', text: 'नमस्ते', label: 'हिंदी चुनें', flag: '🇮🇳' }
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-primary-600">
      <div className="max-w-md w-full">
        <h1 className="text-3xl sm:text-4xl font-bold mb-4 text-white text-center">
          Fasal Vision
        </h1>
        <p className="text-white mb-12 text-sm sm:text-base text-center font-medium">Select your language / भाषा चुनें / ಭಾಷೆ ಆಯ್ಕೆ ಮಾಡಿ</p>

        <div className="flex flex-col gap-4 w-full">
          {languages.map((lang) => (
            <motion.button
              key={lang.code}
              onClick={() => handleLanguageSelect(lang.code)}
              onKeyDown={(e) => handleKeyDown(e, lang.code)}
              onFocus={() => setFocusedLang(lang.code)}
              onBlur={() => setFocusedLang(null)}
              variants={buttonVariants}
              whileHover="hover"
              whileTap="tap"
              className={`text-3xl sm:text-4xl font-extrabold cursor-pointer px-6 sm:px-8 py-4 sm:py-6 rounded-lg transition-all duration-200 min-h-[48px] bg-white text-primary-600 hover:bg-gray-100 focus:outline-none ${
                focusedLang === lang.code 
                  ? 'ring-4 ring-primary-700 ring-offset-2' 
                  : ''
              }`}
              aria-label={lang.label}
              role="button"
              tabIndex={0}
            >
              {lang.flag} {lang.text}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}