const translations = {
  english: {
    welcome: {
      tagline: 'Smart Farming for a Better Tomorrow',
      feature1: 'Crop Management',
      feature1Desc: 'Track and manage multiple crops with ease',
      feature2: 'Smart Irrigation',
      feature2Desc: 'Optimize water usage with intelligent recommendations',
      feature3: 'Real-time Analytics',
      feature3Desc: 'Get insights on weather, soil, and crop health',
      feature4: 'AI Assistant',
      feature4Desc: '24/7 farming guidance powered by AI',
      getStarted: 'Get Started',
      learnMore: 'Learn More About Us',
      aboutUs: 'About Us'
    },
    aboutUs: {
      title: 'About Fasal Vision',
      missionTitle: 'Our Mission',
      mission: 'Our mission is to empower farmers with smart technology and data-driven insights to increase productivity, reduce costs, and promote sustainable farming practices.',
      visionTitle: 'Our Vision',
      vision: 'We envision a future where every farmer has access to intelligent farming tools that help them make informed decisions and achieve better yields.',
      teamTitle: 'Our Team',
      team: 'Fasal Vision is built by two students passionate about transforming Indian agriculture through technology.',
      featuresTitle: 'Why Choose Us',
      feature1: 'Expert Guidance',
      feature1Desc: 'Access to agricultural experts and AI-powered recommendations',
      feature2: 'Data-Driven Insights',
      feature2Desc: 'Make informed decisions based on real-time data and analytics',
      feature3: 'Sustainable Practices',
      feature3Desc: 'Promote eco-friendly farming methods for long-term success',
      feature4: 'Made in India,For India',
      feature4Desc: 'Developed right inside the heart of India"s technological centre, Bangalore ',
      continue: 'Continue to Language Selection'
    },
    login: {
      welcome: 'Welcome to FarmAssist',
      description: 'Get personalized farming recommendations based on your soil, location, and irrigation.',
      start: 'Get Started',
      title: 'Login or Register',
      localNote: 'Data stored locally for demo',
      emailPlaceholder: 'Email',
      passwordPlaceholder: 'Password',
      continueGuest: 'Continue as Guest',
      invalid: 'Enter a valid email and password.'
    },
    onboarding: {
      area: 'Area',
      areaUnit: 'acres',
      region: 'Region',
      ph: 'Soil pH Level',
      phDescription: 'Measure your soil pH using test strips or a pH meter. A pH value of 0-14 indicates the acidity or alkalinity of your soil.',
      soilType: 'Soil Type',
      soilTypeDropdown: 'Soil Type',
      selectSoilType: 'Select soil type',
      chooseManually: 'Choose Manually Instead',
      // NEW: Indian soil type translations
      alluvial: 'Alluvial Soil',
      black: 'Black Soil (Regur)',
      red: 'Red Soil',
      laterite: 'Laterite Soil',
      desert: 'Desert Soil',
      mountain: 'Mountain Soil',
      saline: 'Saline/Alkaline Soil',
      peaty: 'Peaty/Marshy Soil',
      unknown: 'Unknown Soil Type',
      // OLD: Keep for backward compatibility
      sandy: 'Sandy Soil',
      loamy: 'Loamy Soil',
      clay: 'Clay Soil',
      soilTypeHelp: 'Indian soil types are classified based on geological formation, regional characteristics, and textural properties.',
      irrigation: 'Irrigation Method',
      labour: 'Labour Availability',
      labourOptions: {
        familyOnly: 'Family Labour Only',
        hiredDaily: 'Hired Daily Workers',
        machineryAssisted: 'Machinery-Assisted',
      },
      labourCostLevels: {
        low: 'Low Cost',
        medium: 'Medium Cost',
        high: 'High Cost'
      },
      labourHoursLabel: 'Average labour hours per day',
      labourHoursHelp: 'How many hours per day do you typically need labour?',
      labourDaysLabel: 'Average days per week',
      labourDaysHelp: 'How many days per week do you need hired workers?',
      noExternalLabourExplanation: 'This means relying on family members only. Our recommendations will focus on low-labour crops and methods that require less daily work.',
      availableLabourQuestion: 'Available labour: full-time workers or seasonal?',
      selectedCrops: 'Select Crops',
      cropDetails: 'Crop Details',
      treatmentForAllCrops: 'Treatment Plan',
      plantingInstructionsForAll: 'Planting Instructions',
      confirmAllCrops: 'Confirm Selection',
      howToCheckPH: 'How to check pH?',
      conversion: 'Equivalent',
      recommendCrops: 'Recommend Crops for Me',
      loadingRecommendations: 'Analyzing your farm conditions...',
      recommendationScore: 'Compatibility Score',
      recommendationReasons: 'Why this crop?',
      recommendationHint: 'Tip',
      acceptingShowsTreatment: 'Accepting these recommendations will show detailed soil treatment plans tailored to each crop.',
      selectThisCrop: 'Select This Crop',
      viewAllCrops: 'View All Crops Instead',
      topRecommendations: 'Top Recommendations for Your Farm',
      useRecommendations: 'Use These Recommendations',
      soilTreatmentAdvice: 'Soil Treatment Required',
      cropIncompatible: 'This crop is not ideal for your current soil conditions',
      compatibilityWarning: 'Compatibility Warning',
      phAdjustmentNeeded: 'pH Adjustment Needed',
      soilAmendmentsNeeded: 'Soil Amendments Needed',
      proceedWithTreatment: 'I understand and will treat the soil accordingly',
      chooseDifferentCrop: 'Choose a Different Crop',
      complementaryCrops: 'These crops work well together',
      // pH Video Modal
      phVideo: {
        title: 'How to Test Soil pH',
        description: 'This video demonstrates how to test your soil pH using simple pH test strips. pH testing helps determine soil acidity/alkalinity, which is crucial for crop selection and soil treatment.',
        close: 'Close'
      },
      soilTexture: {
        title: 'Soil Texture',
        helper: 'Soil texture is determined by the relative proportion of sand, silt, and clay particles in the soil.',
        autoDetect: 'Auto-detect',
        clickAutoDetect: 'Click "Auto-detect" below to confirm',
        livePreview: 'Live Preview',
        detected: 'Detected',
        confidence: 'Confidence',
        // NEW KEYS
        knowsSoilTypeQuestion: 'Do you know your soil type?',
        yesIKnow: 'Yes, I know my soil type',
        noHelpDetect: 'No, help me detect it',
        manualSelection: 'Select your soil type from the dropdown below',
        detectionHelper: 'Answer the questions below to help us detect your soil type. You can also provide your soil pH for better accuracy.',
        backToChoice: 'Back to choice',
        needDataError: 'Please enter soil pH and answer at least one texture question, or answer at least two texture questions to detect soil type',
        isRocky: 'Is your soil rocky?',
        isSoft: 'Is your soil soft and crumbly?',
        holdsWater: 'Does your soil hold water?',
        soilColor: 'What is the color of your soil?',
        soilColorRed: 'Red',
        soilColorBlack: 'Black',
        soilColorBrown: 'Brown',
        soilColorWhite: 'White',
        soilColorGray: 'Gray',
        drainageSpeed: 'How quickly does water drain from your soil after rain?',
        drainageFast: 'Fast (within hours)',
        drainageMedium: 'Medium (1-2 days)',
        drainageSlow: 'Slow (stays wet for days)',
        soilDepth: 'How deep is your topsoil layer?',
        depthShallow: 'Shallow (less than 1 foot)',
        depthDeep: 'Deep (more than 1 foot)',
        // Soil auto-detection UI keys
        autoDetected: 'Automatically detected',
        phOptional: 'Soil pH (optional)',
        textureQuestions: 'Soil Texture Questions',
        autoDetectDisabled: 'Enter pH or answer questions to enable detection',
        detectionInProgress: 'Detecting...',
        provideMoreData: 'Provide more data to detect',
        useDetectedType: 'Use this detected type',
      },
      // NEW: Add irrigation methods
      irrigationMethods: {
        drip: 'Drip Irrigation',
        dripSubsurface: 'Drip (Subsurface)',
        sprinkler: 'Sprinkler Irrigation',
        canal: 'Canal Irrigation',
        tanka: 'Tanka (Rainwater Tank)',
        johad: 'Johad (Traditional Pond)',
        floodBasin: 'Flood Basin',
        furrow: 'Furrow Irrigation',
        well: 'Well/Bore Irrigation',
        mhote: 'Mhote (Step Well)',
        none: 'No Irrigation (Rainfed)',
      },
      treatment: {
        simpleExplanation: 'What to do',
        why: 'Why is this important?',
        how: 'How to do it',
        costTips: 'Cost & Tips',
        quickTips: 'Quick Tips',
        prepTime: 'Preparation Time',
        totalCost: 'Estimated Total Cost',
        toolsNeeded: 'Tools Needed',
        kvkContact: 'Contact your nearest KVK (Krishi Vigyan Kendra) for free soil testing and expert advice'
      },
      planting: {
        depth: 'Planting Depth',
        spacing: 'Plant Spacing',
        rate: 'Seed Rate',
        depthUnit: 'cm deep',
        spacingUnit: 'cm spacing',
        rateUnit: 'kg/acre',
        simpleExplanation: 'What to do',
        why: 'Why is this important?',
        how: 'How to do it',
        costTips: 'Cost & Tips',
        guideLinks: 'Guides'
      },
      plantingDepth: 'Planting Depth',
      plantingSpacing: 'Plant Spacing',
      seedRate: 'Seed Rate',
      noTreatmentRequired: 'No specific soil treatment required',
      treatmentCompleted: 'I have completed the soil treatment'
    },
    // NEW: Add irrigationHelp section
    irrigationHelp: {
      title: 'Irrigation Method Information',
      description: 'Description',
      pros: 'Advantages',
      cons: 'Disadvantages',
      suitableCrops: 'Suitable Crops',
      waterEfficiency: 'Water Efficiency',
      costLevel: 'Setup Cost',
      maintenanceLevel: 'Maintenance',
      close: 'Close',
      high: 'High',
      medium: 'Medium',
      low: 'Low',
      na: 'Not Applicable',
      learnMore: 'Learn More',
    },
    validation: {
      areaRequired: 'Please enter your farm size in acres, hectares, bigha, guntha, kani, or cent.',
      regionRequired: '📍 Where is your farm located? Please enter your region or district',
      phRequired: '🧪 Your soil pH is important! Please enter a value between 0-14',
      soilRequired: '🌱 What type of soil do you have? This helps us with crop recommendations',
      irrigationRequired: '💧 How do you water your crops? Please select your irrigation method',
      labourRequired: 'Please select a labour availability option',
      labourDetailsRequired: 'Please provide labour hours and days per week',
      cropsRequired: '🌾 Pick at least one crop you want to grow',
      cropDetailsRequired: '📝 Please complete the details for all selected crops',
      soilChoiceRequired: 'Please choose whether you know your soil type or need help detecting it',
      phInvalid: 'Please enter a valid pH number',
      phOutOfRange: 'pH must be between 0 and 14',
      soilTextureInvalid: 'Invalid soil texture data. Please try again.',
      soilDetectionFailed: 'Error detecting soil type. Please check your inputs and try again.',
      soilDetectionStateError: 'Error saving detection result. Please try again.',
    },
    aiRecommendations: {
      missingDataError: 'Please complete the farm setup first.',
      errorMessage: 'Could not get recommendations. Please try again.'
    },
    aiChat: {
      title: 'AI Farm Assistant',
      subtitle: 'Powered by Gemini AI',
      welcomeMessage: 'Hello! I can help you with farming advice. Ask me about pest management, crop care, irrigation, or weather conditions.',
      disclaimer: 'AI responses are suggestions only. Consult local agricultural experts for critical decisions.',
      inputPlaceholder: 'Ask about crops, pests, irrigation...',
      sendButton: 'Send Message',
      analyzing: 'Analyzing...',
      errorMessage: 'Unable to get a response from the AI assistant. Please try again.',
      rateLimitError: 'You are making requests too quickly. Please wait {seconds} seconds before trying again.',
    },
    common: {
      appName: 'FarmAssist',
      back: 'Back',
      backToDashboard: 'Back to Dashboard',
      next: 'Next',
      submit: 'Submit',
      error: 'Error',
      yes: 'Yes',
      no: 'No',
      notSure: 'Not Sure',
      open_link: 'Open link',
      notes: 'Notes'
    },
    dashboard: {
      finance: 'Finance',
      cropGuide: 'Crop Guide',
      digitalTwin: 'Digital Twin',
      reset: 'Reset',
      confirmReset: 'Click again to confirm',
      selectCrop: 'Select Crop',
      noCropsAvailable: 'No crops available. Please complete farm setup.',
      weatherAlerts: 'Weather Alerts',
      farmSummary: 'Farm Summary',
      growthStage: 'Growth Stage',
      daysToHarvest: 'Days to Harvest',
      expectedYield: 'Expected Yield',
      soilMoisture: 'Soil Moisture',
      classify: 'Classify',
      editFarmInfo: 'Edit Farm Info',
      viewCrop: 'View Crop Guide',
      pestAlert: 'Pest & Disease Alerts',
      schedules: 'Schedule',
      weather: 'Weather',
      forecast: '5-Day Forecast',
      setupIncomplete: 'Setup Incomplete',
      setupIncompleteMessage: 'Please complete your farm setup to access this section.',
      completSetup: 'Complete Farm Setup'
    },
    finance: {
      title: 'Finance',
      selectCrop: 'Select Crop',
      offlineMessage: 'You are offline. Changes will sync when online.',
      expenseTracker: 'Expense Tracker',
      noExpenses: 'No expenses recorded yet',
      total: 'Total',
      enterExpenseName: 'Enter expense name',
      enterCost: 'Enter cost (₹)',
      addExpense: 'Add Expense',
      exportCSV: 'Export CSV',
      incomeProjection: 'Income Projection',
      projectedYield: 'Projected Yield',
      currentPrice: 'Current Price',
      marketPriceAvg: 'Market Price (Avg)',
      projectedRevenue: 'Projected Revenue',
      projectedProfit: 'Projected Profit',
      marketTrends: 'Market Trends',
      whereToSell: 'Where to Sell',
      getDirections: 'Get Directions',
      governmentSchemes: 'Government Schemes',
      schemesLoading: 'Loading schemes...',
      schemesError: 'Unable to load schemes. Please try again later.',
      noSchemesAvailable: 'No schemes available for your crop and farm profile.',
      retry: 'Retry',
      mayNotBeEligible: 'May not be eligible',
      schemeEligibility: 'Eligibility',
      schemeCoverage: 'Coverage',
      schemeBenefits: 'Benefits',
      schemeLink: 'Learn More',
      eligible: 'Eligible',
      notEligible: 'Not Eligible',
      coverage: 'Coverage',
      premium: 'Premium',
      eligibility: 'Eligibility',
      benefits: 'Benefits',
      applyNow: 'Apply Now',
      learnMore: 'Learn More',
      inputCostTitle: '💰 Input Cost Calculator',
      inputCostSubtitle: 'Estimated costs for your farm based on crop selection, area, and farming practices',
      inputCostTotalLabel: 'Total Estimated Input Cost',
      costBreakdown: 'Cost Breakdown',
      seeds: 'Seeds',
      fertilizers: 'Fertilizers',
      irrigation: 'Irrigation',
      labour: 'Labour',
      pesticides: 'Pesticides',
      landPrep: 'Land Preparation',
      farmArea: 'Farm Area (acres)',
      costPerAcre: 'Cost per acre',
      noAreaSpecified: 'No area specified',
      showCostBreakdown: 'Show breakdown',
      hideCostBreakdown: 'Hide breakdown',
      exportCostsCSV: 'Export input costs as CSV',
      exportAsCSV: 'Export as CSV',
      costEstimateDisclaimer: '*Estimates based on average market rates and typical farm practices. Actual costs may vary based on location, market conditions, and specific farming methods.',
      inputCostBreakdown: 'Input Cost Breakdown',
      amount: 'Amount (₹)',
      totalEstimatedInputCost: 'TOTAL ESTIMATED INPUT COST',
      note: 'Note',
      generated: 'Generated'
    },
    cropDetail: {
      title: 'Crop Guide',
      switchCrop: 'Switch Crop',
      noCropSelected: 'No crop selected',
      overview: 'Overview',
      temperature: 'Temperature',
      water: 'Water Requirement',
      soilPH: 'Soil pH',
      season: 'Season',
      plantingGuide: 'Planting Guide',
      seedDepth: 'Seed Depth',
      spacing: 'Spacing',
      seedRate: 'Seed Rate',
      growthStages: 'Growth Stages',
      pests: 'Common Pests',
      commonPests: 'Common Pests',
      diseases: 'Common Diseases',
      commonDiseases: 'Common Diseases',
      identification: 'Identification',
      prevention: 'Prevention',
      symptoms: 'Symptoms',
      organic: 'Organic',
      chemical: 'Chemical',
      treatment: 'Treatment',
      irrigationGuide: 'Irrigation Guide',
      fertilizer: 'Fertilizer',
      harvestMarket: 'Harvest & Market',
      daysToMaturity: 'Days to Maturity',
      marketPrice: 'Market Price',
      storage: 'Storage'
      
    },
    digitalTwin: {
      title: 'Digital Twin',
      subtitle: 'Real-time farm visualization',
      backToDashboard: 'Back to Dashboard',
      showLegend: 'Show Legend',
      legend: 'Legend',
      noData: 'No data available',
      farmZones: 'Farm Zones',
      weatherUnavailable: 'Weather data unavailable',
      addCoordinatesAndApiKey: 'Add farm coordinates and weather API key in settings to enable weather data',
      setupIncomplete: 'Farm Setup Incomplete',
      completeSetupFirst: 'Please complete your farm setup to access Digital Twin features',
      completeSetup: 'Complete Farm Setup',
      noCropsAdded: 'No crops added yet. Add crops in farm setup to visualize your farm.',
    },
    schedule: {
      never: 'Never',
      irrigation: 'Irrigation',
      fertilizer: 'Fertilizer',
      lastCompleted: 'Last Completed',
      nextDue: 'Next Due',
      daysOverdue: 'days overdue',
      dueToday: 'Due Today',
      daysRemaining: 'days remaining',
      markComplete: 'Mark as Complete',
      setInitial: 'Set Initial Date',
      updating: 'Updating...',
      notScheduled: 'Not Scheduled',
      overdue: 'Overdue',
      dueSoon: 'Due Soon',
      upcoming: 'Upcoming',
      noPlantingDate: 'No planting date set. Please update crop information.'
    },
    pestAlert: {
      title: 'Pest & Disease Alerts',
      subtitle: 'Current alerts for {crop} at {stage} stage',
      noPests: 'No pest or disease alerts at this stage',
      noStageSpecificAlerts: 'Check the full crop guide for complete pest and disease information',
      close: 'Close',
      viewFullGuide: 'View Full Guide'
    },
    pestUpload: {
      title: 'Identify Pests & Diseases',
      subtitle: 'Upload a photo of your plant to get instant AI identification',
      uploadButton: 'Upload Plant Image',
      identifyButton: 'Identify Pest',
      dragDropHint: 'Drag & drop or click to upload',
      takePhoto: 'Take Photo',
      changeImage: 'Change Image',
      analyzeButton: 'Analyze Image',
      analyzing: 'Analyzing your image...',
      identified: 'Identified',
      confidence: 'Confidence',
      description: 'Description',
      recommendations: 'Recommendations',
      matched: 'Matched in database',
      tryAnother: 'Try Another Image',
      retry: 'Retry',
      errorMessage: 'Upload error. Please try a different image.'
    },
    dailyAlerts: {
      title: 'Daily Alerts',
      subtitle: 'Weather-based recommendations for your farm',
      checking: 'Checking weather conditions...',
      noAlerts: 'No weather alerts. Conditions are favorable!',
      lastUpdated: 'Last updated',
      refresh: 'Refresh',
      offlineNote: 'You are offline. Showing cached data.',
      today: 'Today',
      tomorrow: 'Tomorrow',
      inDays: 'In {days} days',
      justNow: 'Just now',
      minutesAgo: '{minutes} minutes ago',
      hoursAgo: '{hours} hours ago',
      addLocation: 'Add Location',
      'severity.high': 'High',
      'severity.medium': 'Medium',
      'severity.low': 'Low'
    },
    weather: {
      frostWarning: 'Frost Warning',
      heavyRain: 'Heavy Rain Expected',
      highTemp: 'High Temperature Alert',
      humidity: 'Humidity',
      wind: 'Wind',
      feelsLike: 'Feels like',
      enterCity: 'Enter city name',
      cityRequired: 'Please enter a city name',
      cityNotFound: 'City not found',
      citySearchError: 'Error searching for city',
      geolocationUnsupported: 'Geolocation is not supported',
      locationDenied: 'Location access denied',
      loading: 'Loading weather...',
      loadingForecast: 'Loading forecast...',
      apiError: 'Unable to fetch weather data. Please check your internet connection.',
      invalidApiKey: 'Weather service configuration error. Please contact support.',
      rateLimitExceeded: 'Weather service temporarily unavailable. Please try again later.',
      autoLoading: 'Loading weather for your location...',
      autoLoadFailed: 'Could not load weather automatically. Please search manually.',
      searchPlaceholder: 'Enter city name...',
      noData: 'No weather data available. Search for a location or enable location services.',
      cityNotFound: 'City not found. Please try another location.'
    },
    notifications: {
      title: 'Notifications',
      noNotifications: 'No notifications'
    },
    units: {
      acre: 'Acre',
      hectare: 'Hectare',
      bigha: 'Bigha',
      guntha: 'Guntha',
      kani: 'Kani',
      cent: 'Cent'
    },
    cropRecommendation: {
      title: 'Crop Recommendations',
      description: 'Based on your farm details, here are the best crops for your region and soil conditions.',
      analyzing: 'Analyzing your farm conditions...',
      recommended: 'Recommended Crops',
      compatibility: 'Compatibility',
      whyThisCrop: 'Why this crop:',
      chooseManually: 'Choose Crops Manually',
      noRecommendations: 'No suitable crops found.',
      error: 'Failed to get crop recommendations. Please choose manually.',
      weatherError: 'Using seasonal averages for recommendations.',
      selectMillets: 'Select Foxtail Millet & Barley',
      selectMilletsShort: 'Select Millets',
      selectMilletsTooltip: 'Select Foxtail Millet & Barley (recommended for your region)'
    },
    acceptingShowsTreatment: 'Accepting these recommendations will show detailed soil treatment plans tailored to each crop.',
    recommendationHint: 'Tip',
    locationServicesDisabled: 'Location services are disabled. Please enable them in device settings.',
    locationPermissionDenied: 'Location permission denied. Enable in Settings > Apps > FarmAssist > Permissions.',
    locationUnavailable: 'Location is temporarily unavailable. Please try again.',
    locationTimeout: 'Location request timed out. Please try again.',
  }
};

export const getText = (lang, key) => {
  // Parameter validation
  if (!key || typeof key !== 'string') {
    console.error('[getText] Invalid key parameter:', key);
    return '[Invalid Key]';
  }

  // Dynamic language selection with fallback
  const selectedLang = lang || 'english';
  const obj = translations[selectedLang];
  
  // Validate language object exists
  if (!obj) {
    console.warn('[getText] Translations object is missing for language:', selectedLang);
    // Try fallback to English
    const fallbackObj = translations.english;
    if (!fallbackObj) {
      console.error('[getText] No translations available at all');
      return '[Translation Missing]';
    }
    // Continue with English fallback
    const keys = key.split('.');
    let value = fallbackObj;

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        console.warn('[getText] Translation key not found:', key, 'for language: english (fallback)');
        return '[Translation Missing: ' + key + ']';
      }
    }

    // Validate final value is a string
    if (typeof value !== 'string') {
      console.warn('[getText] Translation key points to an object, not a string:', key, 'Value:', value);
      return '[Invalid Translation]';
    }

    return value;
  }

  // Navigate through nested object using dot notation
  const keys = key.split('.');
  let value = obj;

  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      console.warn('[getText] Translation key not found:', key, 'for language:', selectedLang);
      return '[Translation Missing: ' + key + ']';
    }
  }

  // Validate final value is a string
  if (typeof value !== 'string') {
    console.warn('[getText] Translation key points to an object, not a string:', key, 'Value:', value);
    return '[Invalid Translation]';
  }

  return value;
};

export default translations;