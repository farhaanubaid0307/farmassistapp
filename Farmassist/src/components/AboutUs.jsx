import { motion } from 'framer-motion';
import { getText } from '../data/translations';

const AboutUs = ({ setPage, lang = 'english' }) => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: 'easeOut' },
    },
  };

  const buttonVariants = {
    whileHover: { scale: 1.05 },
    whileTap: { scale: 0.95 },
  };

  const features = [
    {
      emoji: '👨‍🌾',
      titleKey: 'aboutUs.feature1',
      descKey: 'aboutUs.feature1Desc',
    },
    {
      emoji: '📊',
      titleKey: 'aboutUs.feature2',
      descKey: 'aboutUs.feature2Desc',
    },
    {
      emoji: '🌱',
      titleKey: 'aboutUs.feature3',
      descKey: 'aboutUs.feature3Desc',
    },
    {
      emoji: '👥',
      titleKey: 'aboutUs.feature4',
      descKey: 'aboutUs.feature4Desc',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-primary-600"
    >
      <motion.div
        className="max-w-2xl w-full space-y-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header */}
        <motion.div variants={itemVariants} className="text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-2">
            {getText(lang, 'aboutUs.title')}
          </h1>
          <div className="h-1 w-16 bg-white mx-auto rounded-full"></div>
        </motion.div>

        {/* Mission Section */}
        <motion.div
          variants={itemVariants}
          className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20 hover:bg-white/20 transition-colors"
        >
          <h2 className="text-2xl font-bold text-white mb-3">🎯 {getText(lang, 'aboutUs.missionTitle')}</h2>
          <p className="text-white/90 text-lg leading-relaxed">
            {getText(lang, 'aboutUs.mission')}
          </p>
        </motion.div>

        {/* Vision Section */}
        <motion.div
          variants={itemVariants}
          className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20 hover:bg-white/20 transition-colors"
        >
          <h2 className="text-2xl font-bold text-white mb-3">💡 {getText(lang, 'aboutUs.visionTitle')}</h2>
          <p className="text-white/90 text-lg leading-relaxed">
            {getText(lang, 'aboutUs.vision')}
          </p>
        </motion.div>

        {/* Team Section */}
        <motion.div
          variants={itemVariants}
          className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20 hover:bg-white/20 transition-colors"
        >
          <h2 className="text-2xl font-bold text-white mb-3">👥 {getText(lang, 'aboutUs.teamTitle')}</h2>
          <p className="text-white/90 text-lg leading-relaxed">
            {getText(lang, 'aboutUs.team')}
          </p>
        </motion.div>

        {/* Features Grid */}
        <motion.div variants={itemVariants}>
          <h2 className="text-2xl font-bold text-white mb-6 text-center">
            {getText(lang, 'aboutUs.featuresTitle')}
          </h2>
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {features.map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="bg-white/10 backdrop-blur-sm rounded-lg p-5 border border-white/20 hover:bg-white/20 transition-colors text-center"
              >
                <div className="text-4xl mb-2">{feature.emoji}</div>
                <h3 className="text-lg font-bold text-white mb-2">
                  {getText(lang, feature.titleKey)}
                </h3>
                <p className="text-white/80 text-sm">
                  {getText(lang, feature.descKey)}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        {/* Continue Button */}
        <motion.button
          variants={buttonVariants}
          whileHover="whileHover"
          whileTap="whileTap"
          onClick={() => setPage('language-select')}
          className="w-full bg-white text-primary-600 py-4 px-6 rounded-lg font-bold text-lg hover:bg-gray-100 transition-colors min-h-[48px] shadow-lg"
          aria-label={getText(lang, 'aboutUs.continue')}
        >
          {getText(lang, 'aboutUs.continue')}
        </motion.button>
      </motion.div>
    </motion.div>
  );
};

export default AboutUs;
