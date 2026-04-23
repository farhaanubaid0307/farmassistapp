// Simple crop database for FarmAssist

/**
 * Crop Database Schema:
 * Each crop object contains:
 * - name: string - Crop name
 * - season: string - 'Kharif', 'Rabi', or 'Year-round'
 * - harvest: {daysToMaturity: number, yield: number (kg/acre)}
 * - growthStages: array - [{name: string, days: number}, ...]
 * - schedule: {taskType: {stageName: intervalInDays}, ...}
 * - phRange: [min, max] - Soil pH range
 * - waterNeeds: string - 'Low', 'Medium', 'High'
 * - preferredSoilTypes: array - Soil types from soilTypes.js keys
 * - tempRange: [min, max] - Temperature in °C
 * - planting: {seedDepthCm: number, spacingCm: number, seedRatePerAcreKg: number}
 * - favorableIrrigation: string/array - Preferred irrigation methods
 * - soilTreatment: array - Steps to prepare soil for this crop
 * - pests: array - [{name, identification, prevention, vulnerableStages}, ...]
 * - diseases: array - [{name, symptoms, treatment, vulnerableStages}, ...]
 */

const crops = {
  rice: {
    name: 'Rice',
    season: 'Kharif',
    harvest: { daysToMaturity: 120, yield: 1600 },
    priceRangeINRPerQuintal: [2300, 2800],
    growthStages: [
      { name: 'Germination', days: 5 },
      { name: 'Seedling', days: 20 },
      { name: 'Tillering', days: 35 },
      { name: 'Flowering', days: 30 },
      { name: 'Maturity', days: 30 }
    ],
    schedule: {
      irrigation: { Germination: 3, Seedling: 5, Tillering: 7, Flowering: 10, Maturity: 15 },
      fertilizer: { Germination: 30, Tillering: 45, Flowering: 60 }
    },
    phRange: [6.0, 7.0],
    waterNeeds: 'High',
    preferredSoilTypes: ['alluvial', 'black'],
    tempRange: [20, 30],
    planting: { seedDepthCm: 2, spacingCm: 20, seedRatePerAcreKg: 45 },
    favorableIrrigation: ['canal', 'well', 'drip'],
    soilTreatment: [
      'Submergence for 3-4 weeks to control weeds',
      'Apply 10-15 t/ha FYM before puddling',
      'Puddle soil well for proper water retention',
      'Apply lime if pH < 5.5'
    ],
    pests: [
      {
        name: 'Stem Borer',
        identification: 'White streaks on leaves, tillers wilt and dry',
        prevention: 'Use resistant varieties, light traps, spray cartap at 2-3 weeks after transplanting',
        vulnerableStages: ['Seedling', 'Tillering', 'Flowering']
      },
      {
        name: 'Leaf Folder',
        identification: 'Leaves rolled/folded with silk-like threads inside',
        prevention: 'Spray neem oil or insecticides at early infestation',
        vulnerableStages: ['Seedling', 'Tillering']
      },
      {
        name: 'Brown Plant Hopper',
        identification: 'Brown spots on leaves, wilting of entire plant',
        prevention: 'Use resistant varieties, avoid excessive nitrogen, spray with imidacloprid',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Gall Midge',
        identification: 'Maggots feed on florets causing unfilled grains',
        prevention: 'Early irrigation, removal of alternate hosts, insecticide spray',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Armyworm',
        identification: 'Caterpillars feed on leaves creating irregular holes',
        prevention: 'Manual collection of egg masses, spray with spinosad or endosulfan',
        vulnerableStages: ['Seedling', 'Tillering', 'Flowering']
      }
    ],
    diseases: [
      {
        name: 'Blast',
        symptoms: 'Spindle-shaped gray lesions with brown borders on leaves and panicles',
        treatment: 'Spray tricyclazole or hexaconazole at 2-3 weekly intervals',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Brown Spot',
        symptoms: 'Small circular brown spots with yellow halos on leaves',
        treatment: 'Spray carbendazim or tricyclazole, improve sanitation',
        vulnerableStages: ['Seedling', 'Tillering', 'Flowering']
      },
      {
        name: 'Sheath Rot',
        symptoms: 'Gray-brown lesions on leaf sheaths, rotting of panicle base',
        treatment: 'Spray carbendazim or propiconazole at panicle emergence',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Bacterial Leaf Streak',
        symptoms: 'Long narrow lesions on leaves with wavy margins',
        treatment: 'No effective cure, use resistant varieties and proper drainage',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Leaf Scald',
        symptoms: 'White to gray linear streaks on leaf blades',
        treatment: 'Use clean seed, spray copper fungicide if severe',
        vulnerableStages: ['Seedling', 'Tillering']
      }
    ]
  },

  wheat: {
    name: 'Wheat',
    season: 'Rabi',
    harvest: { daysToMaturity: 120, yield: 1400 },
    priceRangeINRPerQuintal: [2500, 3000],
    growthStages: [
      { name: 'Germination', days: 7 },
      { name: 'Seedling', days: 25 },
      { name: 'Tillering', days: 30 },
      { name: 'Booting', days: 20 },
      { name: 'Flowering', days: 20 },
      { name: 'Maturity', days: 18 }
    ],
    schedule: {
      irrigation: { CRI: 2, Tillering: 5, Flowering: 10, Maturity: 15 },
      fertilizer: { Germination: 30, Tillering: 45, Booting: 60 }
    },
    phRange: [6.5, 7.5],
    waterNeeds: 'Medium',
    preferredSoilTypes: ['alluvial', 'black', 'red'],
    tempRange: [15, 25],
    planting: { seedDepthCm: 5, spacingCm: 22, seedRatePerAcreKg: 100 },
    favorableIrrigation: ['sprinkler', 'furrow', 'canal'],
    soilTreatment: [
      'Deep ploughing followed by 2-3 harrowing',
      'Apply FYM 5-10 t/ha 1-2 months before sowing',
      'Incorporate green manure if available',
      'Ensure good drainage to prevent waterlogging'
    ],
    pests: [
      {
        name: 'Armyworm',
        identification: 'Caterpillars feed on leaves creating irregular holes',
        prevention: 'Spray chlorpyrifos or endosulfan at early infestation',
        vulnerableStages: ['Seedling', 'Tillering']
      },
      {
        name: 'Shoot Fly',
        identification: 'Maggots tunnel into shoots causing deadhearts',
        prevention: 'Avoid sowing in monsoon overlap period, spray dimethoate',
        vulnerableStages: ['Seedling', 'Tillering']
      },
      {
        name: 'Termites',
        identification: 'Whitish insects tunnel through soil and plant tissues',
        prevention: 'Treat seed with imidacloprid, apply neem cake to soil',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Aphids',
        identification: 'Small soft-bodied insects on stems and leaves',
        prevention: 'Spray neem oil or insecticides at early stage',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Cutworms',
        identification: 'Seedlings cut at soil level, wilting of plants',
        prevention: 'Soil treatment with insecticides, removal of alternate hosts',
        vulnerableStages: ['Germination', 'Seedling']
      }
    ],
    diseases: [
      {
        name: 'Leaf Blight',
        symptoms: 'Brown lesions with concentric rings on leaves',
        treatment: 'Spray tricyclazole or mancozeb at 10-day intervals',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Stripe Rust',
        symptoms: 'Yellow to orange pustules in stripes on leaves',
        treatment: 'Spray hexaconazole or propiconazole, use resistant varieties',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Powdery Mildew',
        symptoms: 'White powdery coating on leaves and stems',
        treatment: 'Spray sulfur or triadimefon at early infection',
        vulnerableStages: ['Booting', 'Flowering']
      },
      {
        name: 'Loose Smut',
        symptoms: 'Entire spike replaced by soot-like mass',
        treatment: 'Use clean, certified seed, seed treatment with fungicide',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Seedling Blight',
        symptoms: 'Seedlings rot at soil level, poor germination',
        treatment: 'Seed treatment with carbendazim, improve drainage',
        vulnerableStages: ['Germination', 'Seedling']
      }
    ]
  },

  maize: {
    name: 'Maize',
    season: 'Kharif',
    harvest: { daysToMaturity: 120, yield: 1800 },
    priceRangeINRPerQuintal: [2200, 2600],
    growthStages: [
      { name: 'Germination', days: 5 },
      { name: 'Seedling', days: 20 },
      { name: 'Vegetative', days: 40 },
      { name: 'Flowering', days: 30 },
      { name: 'Maturity', days: 25 }
    ],
    schedule: {
      irrigation: { Germination: 3, Seedling: 5, Vegetative: 7, Flowering: 10, Maturity: 15 },
      fertilizer: { Germination: 30, Vegetative: 45, Flowering: 60 }
    },
    phRange: [6.0, 7.5],
    waterNeeds: 'High',
    preferredSoilTypes: ['red', 'alluvial', 'black'],
    tempRange: [20, 30],
    planting: { seedDepthCm: 4, spacingCm: 60, seedRatePerAcreKg: 20 },
    favorableIrrigation: ['drip', 'furrow', 'sprinkler'],
    soilTreatment: [
      'Deep ploughing followed by 2-3 harrowing',
      'Apply FYM 10-15 t/ha before final ploughing',
      'Ensure good drainage, avoid waterlogging',
      'Create ridges in heavy soils'
    ],
    pests: [
      {
        name: 'Stem Borer',
        identification: 'Holes in stems, lodging of plants',
        prevention: 'Use resistant varieties, light traps, spray cartap at 25-35 DAS',
        vulnerableStages: ['Seedling', 'Vegetative', 'Flowering']
      },
      {
        name: 'Fall Armyworm',
        identification: 'Ragged holes in leaves, frass on leaves',
        prevention: 'Spray chlorantraniliprole or fipronil, use pheromone traps',
        vulnerableStages: ['Seedling', 'Vegetative']
      },
      {
        name: 'Shoot Fly',
        identification: 'Maggots tunnel in shoots causing deadhearts',
        prevention: 'Use tolerant varieties, spray imidacloprid at early stage',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Aphids',
        identification: 'Curling of leaves, stunted growth, yellowing',
        prevention: 'Spray neem oil or systemic insecticides',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Grain Borer',
        identification: 'Holes in grains, premature ripening',
        prevention: 'Harvest at right maturity, proper storage conditions',
        vulnerableStages: ['Maturity']
      }
    ],
    diseases: [
      {
        name: 'Leaf Blight',
        symptoms: 'Gray-brown lesions on leaves with concentric rings',
        treatment: 'Spray mancozeb or tricyclazole at 10-day intervals',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Turcicum Leaf Blight',
        symptoms: 'Elliptical lesions with concentric rings on lower leaves',
        treatment: 'Spray carbendazim or mancozeb, remove affected leaves',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Charcoal Rot',
        symptoms: 'Black discoloration of stalk, premature death',
        treatment: 'Use resistant varieties, avoid moisture stress',
        vulnerableStages: ['Maturity']
      },
      {
        name: 'Rust',
        symptoms: 'Reddish-brown pustules on leaf undersurface',
        treatment: 'Spray hexaconazole or propiconazole',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Cob Rot',
        symptoms: 'Rotting of cob and developing kernels',
        treatment: 'Ensure proper drainage, avoid excess moisture',
        vulnerableStages: ['Flowering', 'Maturity']
      }
    ]
  },

  tomato: {
    name: 'Tomato',
    season: 'Year-round',
    harvest: { daysToMaturity: 70, yield: 20000 },
    priceRangeINRPerQuintal: [1000, 2000],
    growthStages: [
      { name: 'Germination', days: 5 },
      { name: 'Seedling', days: 30 },
      { name: 'Flowering', days: 20 },
      { name: 'Fruiting', days: 15 }
    ],
    schedule: {
      irrigation: { Germination: 3, Seedling: 5, Flowering: 7, Fruiting: 7 },
      fertilizer: { Germination: 30, Flowering: 45 }
    },
    phRange: [6.0, 7.0],
    waterNeeds: 'High',
    preferredSoilTypes: ['alluvial', 'red', 'black'],
    tempRange: [20, 30],
    planting: { seedDepthCm: 0.5, spacingCm: 45, seedRatePerAcreKg: 0.4 },
    favorableIrrigation: ['drip', 'sprinkler', 'furrow'],
    soilTreatment: [
      'Fine tilth with incorporated FYM 30-40 t/ha',
      'Ensure good drainage with raised beds',
      'Mulching to conserve moisture',
      'Adequate calcium to prevent blossom-end rot'
    ],
    pests: [
      {
        name: 'Fruit Borer',
        identification: 'Holes in fruits with dark entry/exit points',
        prevention: 'Spray chlorpyrifos or spinosad at 15-20 day intervals',
        vulnerableStages: ['Flowering', 'Fruiting']
      },
      {
        name: 'Leaf Curl Virus Vector',
        identification: 'Severe curling and yellowing of leaves',
        prevention: 'Control whiteflies with neem oil, use resistant varieties',
        vulnerableStages: ['Seedling', 'Flowering']
      },
      {
        name: 'Whiteflies',
        identification: 'Small white insects on leaf undersurface, yellowing',
        prevention: 'Spray neem oil or imidacloprid, use yellow sticky traps',
        vulnerableStages: ['Seedling', 'Flowering', 'Fruiting']
      },
      {
        name: 'Mites',
        identification: 'Fine webbing on leaves, yellowing and browning',
        prevention: 'Maintain humidity, spray sulfur or insecticides',
        vulnerableStages: ['Vegetative', 'Flowering', 'Fruiting']
      },
      {
        name: 'Aphids',
        identification: 'Small insects causing leaf curling and stunting',
        prevention: 'Spray neem oil or systemic insecticides',
        vulnerableStages: ['Seedling', 'Flowering']
      }
    ],
    diseases: [
      {
        name: 'Early Blight',
        symptoms: 'Target-like brown spots with concentric rings on older leaves',
        treatment: 'Spray mancozeb or chlorothalonil, remove affected leaves',
        vulnerableStages: ['Seedling', 'Flowering', 'Fruiting']
      },
      {
        name: 'Late Blight',
        symptoms: 'Water-soaked spots on leaves and fruits, white mold below',
        treatment: 'Spray copper fungicide or metalaxyl, reduce humidity',
        vulnerableStages: ['Flowering', 'Fruiting']
      },
      {
        name: 'Septoria Leaf Spot',
        symptoms: 'Small circular spots with gray center and dark border',
        treatment: 'Spray carbendazim or copper fungicide, improve ventilation',
        vulnerableStages: ['Flowering', 'Fruiting']
      },
      {
        name: 'Bacterial Speck',
        symptoms: 'Dark greasy spots on leaves and fruits',
        treatment: 'Spray copper fungicide, remove affected parts',
        vulnerableStages: ['Seedling', 'Flowering', 'Fruiting']
      },
      {
        name: 'Fusarium Wilt',
        symptoms: 'Wilting of leaves, yellowing, vascular discoloration',
        treatment: 'Use resistant varieties, soil solarization, proper sanitation',
        vulnerableStages: ['Flowering', 'Fruiting']
      }
    ]
  },

  potato: {
    name: 'Potato',
    season: 'Rabi',
    harvest: { daysToMaturity: 90, yield: 8000 },
    priceRangeINRPerQuintal: [800, 1500],
    growthStages: [
      { name: 'Germination', days: 10 },
      { name: 'Vegetative', days: 40 },
      { name: 'Tuberization', days: 25 },
      { name: 'Maturity', days: 15 }
    ],
    schedule: {
      irrigation: { Germination: 5, Vegetative: 7, Tuberization: 10, Maturity: 15 },
      fertilizer: { Germination: 30, Vegetative: 45, Tuberization: 60 }
    },
    phRange: [6.0, 7.0],
    waterNeeds: 'High',
    preferredSoilTypes: ['red', 'alluvial'],
    tempRange: [18, 25],
    planting: { seedDepthCm: 5, spacingCm: 20, seedRatePerAcreKg: 2500 },
    favorableIrrigation: ['drip', 'furrow', 'sprinkler'],
    soilTreatment: [
      'Deep ploughing followed by 2-3 harrowing',
      'Apply well-decomposed FYM 30-40 t/ha',
      'Create ridges for drainage and tuber development',
      'Avoid heavy clay soils prone to waterlogging'
    ],
    pests: [
      {
        name: 'Colorado Beetle',
        identification: 'Yellow beetles and red larvae defoliate plants',
        prevention: 'Hand picking, spray carbaryl or chlorpyrifos',
        vulnerableStages: ['Vegetative', 'Tuberization']
      },
      {
        name: 'Leaf Hoppers',
        identification: 'Yellowing of leaves, stunted growth',
        prevention: 'Spray imidacloprid or thiamethoxam',
        vulnerableStages: ['Vegetative', 'Tuberization']
      },
      {
        name: 'Aphids',
        identification: 'Curling of leaves, yellowing, virus transmission',
        prevention: 'Spray neem oil or systemic insecticides',
        vulnerableStages: ['Vegetative', 'Tuberization']
      },
      {
        name: 'White Grubs',
        identification: 'Underground feeding on tubers creating holes',
        prevention: 'Soil treatment with chlorpyrifos, use resistant varieties',
        vulnerableStages: ['Tuberization', 'Maturity']
      },
      {
        name: 'Stem Borer',
        identification: 'Tunneling in stems causing wilting',
        prevention: 'Remove affected plants, spray chlorpyrifos',
        vulnerableStages: ['Vegetative']
      }
    ],
    diseases: [
      {
        name: 'Early Blight',
        symptoms: 'Brown spots with concentric rings on older leaves',
        treatment: 'Spray mancozeb or chlorothalonil at 10-day intervals',
        vulnerableStages: ['Vegetative', 'Tuberization']
      },
      {
        name: 'Late Blight',
        symptoms: 'Water-soaked lesions on leaves and stems, white mold',
        treatment: 'Spray metalaxyl or copper fungicide, ensure drainage',
        vulnerableStages: ['Tuberization', 'Maturity']
      },
      {
        name: 'Leaf Roll Virus',
        symptoms: 'Upward rolling of leaves, yellowing of margins',
        treatment: 'Use virus-free seed, control aphids',
        vulnerableStages: ['Vegetative', 'Tuberization']
      },
      {
        name: 'Bacterial Wilt',
        symptoms: 'Wilting without yellowing, brown discoloration of vascular tissue',
        treatment: 'Use resistant varieties, avoid waterlogging',
        vulnerableStages: ['Vegetative', 'Tuberization', 'Maturity']
      },
      {
        name: 'Black Scurf',
        symptoms: 'Black crusty spots on tuber surface',
        treatment: 'Use clean seed tubers, crop rotation',
        vulnerableStages: ['Tuberization', 'Maturity']
      }
    ]
  },

  barley: {
    name: 'Barley',
    cropKey: 'barley',
    season: 'rabi',
    tempRange: [10, 25],
    waterNeeds: 'Moderate (400-600 mm)',
    harvest: { daysToMaturity: 120, yield: 1214 },
    priceRangeINRPerQuintal: [2000, 2500],
    sowingMonths: ['October', 'November', 'December'],
    harvestMonths: ['February', 'March', 'April'],
    duration: '100-120 days',
    waterNeeded: 'Moderate',
    idealTemperature: '10-25°C',
    phRange: [6.0, 8.0],
    preferredSoilTypes: ['alluvial', 'black', 'red'],
    planting: { seedDepthCm: 5, spacingCm: 22.5, seedRatePerAcreKg: 40 },
    favorableIrrigation: ['sprinkler', 'furrow', 'canal'],
    soilTreatment: [
      'Deep ploughing followed by 2-3 harrowing',
      'Apply FYM 5-10 t/ha 1-2 months before sowing',
      'Incorporate green manure if available',
      'Ensure good drainage to prevent waterlogging'
    ],
    pests: [
      {
        name: 'Armyworm',
        image: '/images/pests/barley-armyworm.jpg',
        identification: 'Caterpillars feed on leaves creating irregular holes',
        prevention: 'Spray chlorpyrifos or endosulfan at early infestation',
        vulnerableStages: ['Seedling', 'Tillering']
      },
      {
        name: 'Shoot Fly',
        image: '/images/pests/barley-shootfly.jpeg',
        identification: 'Maggots tunnel into shoots causing deadhearts',
        prevention: 'Avoid sowing in monsoon overlap period, spray dimethoate',
        vulnerableStages: ['Seedling', 'Tillering']
      },
      {
        name: 'Termites',
        image: '/images/pests/barley-termites.webp',
        identification: 'Whitish insects tunnel through soil and plant tissues',
        prevention: 'Treat seed with imidacloprid, apply neem cake to soil',
        vulnerableStages: ['Germination', 'Seedling']
      },
    ],
    diseases: [
      {
        name: 'Leaf Blight',
        image: '/images/pests/barley-leaf-bligh.tjpeg',
        symptoms: 'Brown lesions with concentric rings on leaves',
        treatment: 'Spray tricyclazole or mancozeb at 10-day intervals',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Stripe Rust',
        image: '/images/pests/barley-stripe-rust.jpg',
        symptoms: 'Yellow to orange pustules in stripes on leaves',
        treatment: 'Spray hexaconazole or propiconazole, use resistant varieties',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Powdery Mildew',
        image: '/images/pests/barley-powdery-mildew.jpg',
        symptoms: 'White powdery coating on leaves and stems',
        treatment: 'Spray sulfur or triadimefon at early infection',
        vulnerableStages: ['Booting', 'Flowering']
      },
    ]
  },

  foxtailmillet: {
    name: 'Foxtail Millet',
    cropKey: 'foxtailmillet',
    season: 'kharif',
    tempRange: [25, 35],
    waterNeeds: 'Low (300-500 mm)',
    harvest: { daysToMaturity: 75, yield: 486 },
    priceRangeINRPerQuintal: [1500, 3300],
    sowingMonths: ['May', 'June', 'July', 'August'],
    harvestMonths: ['September', 'October', 'November'],
    duration: '60-90 days',
    waterNeeded: 'Low',
    idealTemperature: '25-35°C',
    phRange: [5.5, 7.5],
    preferredSoilTypes: ['red', 'black', 'laterite'],
    planting: { seedDepthCm: 2.5, spacingCm: 45, seedRatePerAcreKg: 3.5 },
    favorableIrrigation: ['none', 'sprinkler', 'furrow'],
    soilTreatment: [
      'One ploughing with mouldboard followed by harrowing',
      'Avoid pulverizing sandy soils',
      'Apply starter N and P fertilizers'
    ],
    pests: [
      {
        name: 'Shoot Fly',
        image: '/images/pests/foxtail-shootfly.jpg',
        identification: 'Maggots tunnel in shoots causing deadhearts',
        prevention: 'Spray dimethoate at early stage',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Stem Borer',
        image: '/images/pests/foxtail-stem-borer.jpeg',
        identification: 'Tunneling causing wilting and lodging',
        prevention: 'Spray cartap or chlorpyrifos',
        vulnerableStages: ['Seedling', 'Tillering', 'Flowering']
      },
      {
        name: 'Earhead Bug',
        image: '/images/pests/foxtail-earhead-bug.webp',
        identification: 'Puncture marks on developing grains',
        prevention: 'Spray carbaryl at earhead emergence',
        vulnerableStages: ['Flowering', 'Maturity']
      },
    ],
    diseases: [
      {
        name: 'Downy Mildew',
        image: '/images/pests/foxtail-downy-mildew.jpg',
        symptoms: 'Stunted plants, sterile ears, white mold',
        treatment: 'Use resistant varieties, seed treatment with metalaxyl',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Smut',
        image: '/images/pests/foxtail-smut.webp',
        symptoms: 'Ears replaced by black mass',
        treatment: 'Use resistant varieties, seed treatment',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Ergot',
        image: '/images/pests/foxtail-ergot.webp',
        symptoms: 'Grains replaced by dark sclerotia',
        treatment: 'Use resistant varieties, proper field sanitation',
        vulnerableStages: ['Flowering', 'Maturity']
      },
    ]
  },

  ragi: {
    name: 'Ragi',
    season: 'Kharif',
    harvest: { daysToMaturity: 120, yield: 800 },
    priceRangeINRPerQuintal: [1800, 2500],
    growthStages: [
      { name: 'Germination', days: 5 },
      { name: 'Seedling', days: 20 },
      { name: 'Tillering', days: 30 },
      { name: 'Flowering', days: 35 },
      { name: 'Maturity', days: 30 }
    ],
    schedule: {
      irrigation: { Germination: 5, Seedling: 7, Flowering: 10 },
      fertilizer: { Germination: 25, Tillering: 45, Flowering: 60 }
    },
    phRange: [5.5, 7.0],
    waterNeeds: 'Medium',
    preferredSoilTypes: ['red', 'laterite', 'black'],
    tempRange: [18, 30],
    planting: { seedDepthCm: 3, spacingCm: 30, seedRatePerAcreKg: 4 },
    favorableIrrigation: ['none', 'sprinkler', 'furrow'],
    soilTreatment: [
      'Apply lime if pH < 5.0',
      'Incorporate 5-10 t/ha FYM',
      'Ensure proper drainage',
      'Apply micronutrients (Zn, Fe, B) based on soil test'
    ],
    pests: [
      {
        name: 'Shoot Fly',
        identification: 'Maggots tunnel in shoots causing deadhearts',
        prevention: 'Spray dimethoate at early stage',
        vulnerableStages: ['Seedling', 'Tillering']
      },
      {
        name: 'Stem Borer',
        identification: 'Tunneling in stems causing wilting',
        prevention: 'Spray cartap or chlorpyrifos',
        vulnerableStages: ['Seedling', 'Tillering', 'Flowering']
      },
      {
        name: 'Earhead Bugs',
        identification: 'Puncture marks on developing grains',
        prevention: 'Spray carbaryl or endosulfan at earhead emergence',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Cutworms',
        identification: 'Seedlings cut at soil level',
        prevention: 'Soil treatment with insecticides',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Pink Stem Borer',
        identification: 'Pink larvae tunnel in stems',
        prevention: 'Spray insecticides at early infestation',
        vulnerableStages: ['Tillering', 'Flowering']
      }
    ],
    diseases: [
      {
        name: 'Blast',
        symptoms: 'Small circular lesions on leaves and panicles',
        treatment: 'Spray tricyclazole or carbendazim at 10-day intervals',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Leaf Spot',
        symptoms: 'Circular brown spots on leaves with concentric rings',
        treatment: 'Spray mancozeb or carbendazim',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Brown Spot',
        symptoms: 'Brown lesions on leaves and stems',
        treatment: 'Spray copper fungicide or carbendazim',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Downy Mildew',
        symptoms: 'Stunted plants, sterile fingers, white mold',
        treatment: 'Use resistant varieties, seed treatment with metalaxyl',
        vulnerableStages: ['Seedling', 'Tillering']
      },
      {
        name: 'Damping-off',
        symptoms: 'Seedlings rot at soil level',
        treatment: 'Seed treatment with carbendazim, improve drainage',
        vulnerableStages: ['Germination', 'Seedling']
      }
    ]
  },

  jowar: {
    name: 'Jowar',
    season: 'Kharif',
    harvest: { daysToMaturity: 110, yield: 1000 },
    priceRangeINRPerQuintal: [1600, 2200],
    growthStages: [
      { name: 'Germination', days: 7 },
      { name: 'Seedling', days: 18 },
      { name: 'Tillering', days: 25 },
      { name: 'Flowering', days: 35 },
      { name: 'Maturity', days: 25 }
    ],
    schedule: {
      irrigation: { Germination: 3, Seedling: 5, Flowering: 10, Maturity: 15 },
      fertilizer: { Germination: 25, Tillering: 45, Flowering: 60 }
    },
    phRange: [6.5, 8.0],
    waterNeeds: 'Medium',
    preferredSoilTypes: ['black', 'red', 'alluvial'],
    tempRange: [25, 30],
    planting: { seedDepthCm: 3, spacingCm: 45, seedRatePerAcreKg: 4 },
    favorableIrrigation: ['none', 'sprinkler', 'furrow', 'canal'],
    soilTreatment: [
      'Deep ploughing followed by harrowing',
      'Ensure proper drainage in black soils',
      'Apply 10-15 t/ha FYM'
    ],
    pests: [
      {
        name: 'Shoot Fly',
        identification: 'Maggots tunnel in shoots, deadhearts appear',
        prevention: 'Spray dimethoate or imidacloprid at early stage',
        vulnerableStages: ['Germination', 'Seedling', 'Tillering']
      },
      {
        name: 'Stem Borer',
        identification: 'Tunneling in stems causing wilting and lodging',
        prevention: 'Spray cartap or chlorpyrifos',
        vulnerableStages: ['Seedling', 'Tillering', 'Flowering']
      },
      {
        name: 'Shoot Bug',
        identification: 'Puncture marks on shoots causing wilting',
        prevention: 'Spray carbaryl or endosulfan',
        vulnerableStages: ['Seedling', 'Tillering']
      },
      {
        name: 'Aphids',
        identification: 'Yellowing and stunting of plants',
        prevention: 'Spray neem oil or imidacloprid',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Earhead Bugs',
        identification: 'Puncture marks on developing grains',
        prevention: 'Spray insecticides at earhead emergence',
        vulnerableStages: ['Flowering', 'Maturity']
      }
    ],
    diseases: [
      {
        name: 'Grain Smut',
        symptoms: 'Entire panicle replaced by black mass',
        treatment: 'Use resistant varieties, seed treatment with fungicide',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Head Mold Complex',
        symptoms: 'Mold growth on developing grains',
        treatment: 'Ensure good drainage, spray fungicides at grain filling',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Downy Mildew',
        symptoms: 'Stunted plants, sterile panicles, white mold',
        treatment: 'Use resistant varieties, seed treatment with metalaxyl',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Rust',
        symptoms: 'Orange to brown pustules on leaves and stems',
        treatment: 'Spray sulfur or hexaconazole',
        vulnerableStages: ['Tillering', 'Flowering']
      },
      {
        name: 'Anthracnose',
        symptoms: 'Dark lesions on leaves and panicle branches',
        treatment: 'Spray carbendazim or mancozeb',
        vulnerableStages: ['Flowering', 'Maturity']
      }
    ]
  },

  bajra: {
    name: 'Bajra',
    season: 'Kharif',
    harvest: { daysToMaturity: 75, yield: 900 },
    priceRangeINRPerQuintal: [1700, 2300],
    growthStages: [
      { name: 'Germination', days: 5 },
      { name: 'Seedling', days: 15 },
      { name: 'Tillering', days: 20 },
      { name: 'Flowering', days: 20 },
      { name: 'Maturity', days: 15 }
    ],
    schedule: {
      irrigation: { Germination: 5, Seedling: 7, Flowering: 10 },
      fertilizer: { Germination: 20, Flowering: 40 }
    },
    phRange: [6.5, 7.5],
    waterNeeds: 'Low',
    preferredSoilTypes: ['red', 'desert', 'alluvial'],
    tempRange: [25, 35],
    planting: { seedDepthCm: 2.5, spacingCm: 45, seedRatePerAcreKg: 3.5 },
    favorableIrrigation: ['none', 'sprinkler', 'furrow'],
    soilTreatment: [
      'One ploughing with mouldboard followed by harrowing',
      'Avoid pulverizing sandy soils',
      'Apply starter N and P fertilizers'
    ],
    pests: [
      {
        name: 'Shoot Fly',
        image: '/images/pests/barley-shootfly.png',
        identification: 'Maggots tunnel in shoots causing deadhearts',
        prevention: 'Spray dimethoate at early stage',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Stem Borer',
        image: '/images/pests/barley-stem-borer.png',
        identification: 'Tunneling causing wilting and lodging',
        prevention: 'Spray cartap or chlorpyrifos',
        vulnerableStages: ['Seedling', 'Tillering', 'Flowering']
      },
      {
        name: 'Earhead Bug',
        image: '/images/pests/barley-earhead-bug.png',
        identification: 'Puncture marks on developing grains',
        prevention: 'Spray carbaryl at earhead emergence',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Head Caterpillars',
        identification: 'Caterpillars feed on developing grains',
        prevention: 'Spray carbaryl or endosulfan at grain filling',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Armyworms',
        identification: 'Caterpillars defoliate plants',
        prevention: 'Spray chlorpyrifos or endosulfan',
        vulnerableStages: ['Seedling', 'Tillering']
      }
    ],
    diseases: [
      {
        name: 'Downy Mildew',
        symptoms: 'Stunted plants, sterile ears, white mold',
        treatment: 'Use resistant varieties, seed treatment with metalaxyl',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Smut',
        symptoms: 'Ears replaced by black mass',
        treatment: 'Use resistant varieties, seed treatment',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Ergot',
        symptoms: 'Grains replaced by dark sclerotia',
        treatment: 'Use resistant varieties, proper field sanitation',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Rust',
        symptoms: 'Orange pustules on leaves',
        treatment: 'Spray sulfur or hexaconazole',
        vulnerableStages: ['Flowering']
      },
      {
        name: 'Blast',
        symptoms: 'Brown lesions on leaves and panicles',
        treatment: 'Spray tricyclazole or carbendazim',
        vulnerableStages: ['Tillering', 'Flowering']
      }
    ]
  },

  groundnut: {
    name: 'Groundnut',
    season: 'Kharif',
    harvest: { daysToMaturity: 120, yield: 800 },
    priceRangeINRPerQuintal: [5000, 7000],
    growthStages: [
      { name: 'Germination', days: 7 },
      { name: 'Seedling', days: 18 },
      { name: 'Flowering', days: 30 },
      { name: 'Pegging', days: 35 },
      { name: 'Maturity', days: 30 }
    ],
    schedule: {
      irrigation: { Germination: 3, Seedling: 5, Flowering: 7, Pegging: 10, Maturity: 15 },
      fertilizer: { Germination: 30, Flowering: 45, Pegging: 60 }
    },
    phRange: [6.0, 7.5],
    waterNeeds: 'Medium',
    preferredSoilTypes: ['red', 'alluvial', 'black'],
    tempRange: [20, 30],
    planting: { seedDepthCm: 5, spacingCm: 30, seedRatePerAcreKg: 48 },
    favorableIrrigation: ['drip', 'furrow', 'sprinkler'],
    soilTreatment: [
      'Fine tilth with no hardpan',
      'Create beds or ridges for drainage',
      'Apply gypsum 200-400 kg/ha at pegging for better pod filling'
    ],
    pests: [
      {
        name: 'Leaf Miner',
        identification: 'Mines in leaves causing whitish tunnels',
        prevention: 'Spray monocrotophos or chlorpyrifos',
        vulnerableStages: ['Seedling', 'Flowering', 'Pegging']
      },
      {
        name: 'Tobacco Caterpillar',
        identification: 'Large green caterpillars defoliate plants',
        prevention: 'Spray carbaryl or endosulfan',
        vulnerableStages: ['Flowering', 'Pegging']
      },
      {
        name: 'Aphids',
        identification: 'Small insects causing yellowing and stunting',
        prevention: 'Spray neem oil or imidacloprid',
        vulnerableStages: ['Seedling', 'Flowering']
      },
      {
        name: 'Thrips',
        identification: 'Silvery streaks on leaves, plant stunting',
        prevention: 'Spray insecticides, vector of PBNV',
        vulnerableStages: ['Seedling', 'Flowering']
      },
      {
        name: 'White Grubs',
        identification: 'Underground feeding on roots and underground parts',
        prevention: 'Soil treatment with chlorpyrifos, use resistant varieties',
        vulnerableStages: ['Pegging', 'Maturity']
      }
    ],
    diseases: [
      {
        name: 'Early Leaf Spot',
        symptoms: 'Small circular brown spots on lower leaves',
        treatment: 'Spray carbendazim or mancozeb at 10-day intervals',
        vulnerableStages: ['Flowering', 'Pegging']
      },
      {
        name: 'Late Leaf Spot',
        symptoms: 'Large brown spots on upper leaves',
        treatment: 'Spray copper fungicide or carbendazim',
        vulnerableStages: ['Flowering', 'Pegging']
      },
      {
        name: 'Rust',
        symptoms: 'Reddish-brown pustules on leaf undersurface',
        treatment: 'Spray sulfur or hexaconazole',
        vulnerableStages: ['Flowering', 'Pegging']
      },
      {
        name: 'Collar Rot',
        symptoms: 'Rotting at soil level causing plant death',
        treatment: 'Use resistant varieties, avoid waterlogging, soil solarization',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Peanut Bud Necrosis Disease',
        symptoms: 'Necrotic spots on leaves and fruits',
        treatment: 'Control thrips vectors with insecticides',
        vulnerableStages: ['Flowering', 'Pegging']
      }
    ]
  },

  sugarcane: {
    name: 'Sugarcane',
    season: 'Year-round',
    harvest: { daysToMaturity: 365, yield: 50000 },
    priceRangeINRPerQuintal: [300, 400],
    growthStages: [
      { name: 'Germination', days: 30 },
      { name: 'Tillering', days: 90 },
      { name: 'Grand Growth', days: 150 },
      { name: 'Maturity', days: 95 }
    ],
    schedule: {
      irrigation: { Germination: 5, Tillering: 7, 'Grand Growth': 10, Maturity: 20 },
      fertilizer: { Germination: 30, Tillering: 60, 'Grand Growth': 90 }
    },
    phRange: [6.5, 7.5],
    waterNeeds: 'High',
    preferredSoilTypes: ['alluvial', 'black', 'red'],
    tempRange: [20, 30],
    planting: { seedDepthCm: 5, spacingCm: 90, seedRatePerAcreKg: 3600 },
    favorableIrrigation: ['drip', 'furrow', 'canal'],
    soilTreatment: [
      'Deep ploughing followed by harrowing',
      'Incorporate 10-20 t/ha FYM',
      'Ensure good drainage'
    ],
    pests: [
      {
        name: 'Early Shoot Borer',
        identification: 'Entry holes in young shoots causing yellowing',
        prevention: 'Use resistant varieties, spray chlorpyrifos',
        vulnerableStages: ['Germination', 'Tillering']
      },
      {
        name: 'Internode Borer',
        identification: 'Tunneling through internodes causing lodging',
        prevention: 'Spray cartap or chlorpyrifos',
        vulnerableStages: ['Tillering', 'Grand Growth']
      },
      {
        name: 'Top Borer',
        identification: 'Damage to shoot apex causing stalk deformity',
        prevention: 'Spray monocrotophos at early infestation',
        vulnerableStages: ['Tillering', 'Grand Growth']
      },
      {
        name: 'White Grub',
        identification: 'Underground feeding on roots',
        prevention: 'Soil treatment with chlorpyrifos, use resistant varieties',
        vulnerableStages: ['Germination', 'Tillering']
      },
      {
        name: 'Scale Insects',
        identification: 'Waxy coating on stalks, yellowing',
        prevention: 'Spray mineral oil or insecticides',
        vulnerableStages: ['Grand Growth', 'Maturity']
      }
    ],
    diseases: [
      {
        name: 'Red Rot',
        symptoms: 'Red discoloration of vascular tissue',
        treatment: 'Use resistant varieties, hot water treatment of seed canes',
        vulnerableStages: ['Grand Growth', 'Maturity']
      },
      {
        name: 'Smut',
        symptoms: 'Whip-like structure emerging from shoot apex',
        treatment: 'Use resistant varieties, hot water treatment',
        vulnerableStages: ['Tillering', 'Grand Growth']
      },
      {
        name: 'Wilt',
        symptoms: 'Wilting and yellowing of leaves',
        treatment: 'Use resistant varieties, remove affected plants',
        vulnerableStages: ['Grand Growth', 'Maturity']
      },
      {
        name: 'Ratoon Stunting Disease',
        symptoms: 'Stunted growth, short internodes',
        treatment: 'Use clean seed canes, hot water treatment',
        vulnerableStages: ['Germination', 'Tillering']
      },
      {
        name: 'Grassy Shoot',
        symptoms: 'Narrow grass-like leaves, stunted growth',
        treatment: 'Remove affected plants, avoid disease vector',
        vulnerableStages: ['Germination', 'Tillering']
      }
    ]
  },

  cotton: {
    name: 'Cotton',
    season: 'Kharif',
    harvest: { daysToMaturity: 180, yield: 400 },
    priceRangeINRPerQuintal: [6000, 8000],
    growthStages: [
      { name: 'Germination', days: 10 },
      { name: 'Seedling', days: 25 },
      { name: 'Squaring', days: 40 },
      { name: 'Flowering', days: 60 },
      { name: 'Boll Formation', days: 45 }
    ],
    schedule: {
      irrigation: { Germination: 5, Seedling: 7, Squaring: 10, Flowering: 15, 'Boll Formation': 20 },
      fertilizer: { Germination: 30, Squaring: 50, Flowering: 70 }
    },
    phRange: [6.0, 7.5],
    waterNeeds: 'High',
    preferredSoilTypes: ['black', 'alluvial', 'red'],
    tempRange: [25, 35],
    planting: { seedDepthCm: 3, spacingCm: 60, seedRatePerAcreKg: 5 },
    favorableIrrigation: ['drip', 'furrow', 'sprinkler'],
    soilTreatment: [
      'Deep ploughing followed by harrowing',
      'Ensure good drainage to avoid waterlogging',
      'Apply micronutrients (Zn, B, Mg) based on soil test'
    ],
    pests: [
      {
        name: 'Pink Bollworm',
        identification: 'Larvae tunnel in bolls causing premature opening',
        prevention: 'Use resistant varieties, pheromone traps, spray chlorpyrifos',
        vulnerableStages: ['Flowering', 'Boll Formation']
      },
      {
        name: 'American Bollworm',
        identification: 'Larvae feed on bolls and developing flowers',
        prevention: 'Spray carbaryl or chlorantraniliprole',
        vulnerableStages: ['Flowering', 'Boll Formation']
      },
      {
        name: 'Spotted Bollworm',
        identification: 'Larvae tunnel in bolls causing staining',
        prevention: 'Spray endosulfan or pyrethroids',
        vulnerableStages: ['Flowering', 'Boll Formation']
      },
      {
        name: 'Jassids',
        identification: 'Yellowing and curling of leaves',
        prevention: 'Spray dimethoate or imidacloprid',
        vulnerableStages: ['Seedling', 'Squaring', 'Flowering']
      },
      {
        name: 'Whiteflies',
        identification: 'White insects on leaf undersurface, leaf yellowing',
        prevention: 'Spray neem oil or imidacloprid, use yellow sticky traps',
        vulnerableStages: ['Seedling', 'Flowering']
      }
    ],
    diseases: [
      {
        name: 'Bacterial Blight',
        symptoms: 'Angular dark lesions on leaves and bolls',
        treatment: 'Spray copper fungicide, remove affected bolls',
        vulnerableStages: ['Flowering', 'Boll Formation']
      },
      {
        name: 'Verticillium Wilt',
        symptoms: 'Wilting and yellowing of leaves, vascular discoloration',
        treatment: 'Use resistant varieties, soil solarization',
        vulnerableStages: ['Flowering', 'Boll Formation']
      },
      {
        name: 'Fusarium Wilt',
        symptoms: 'Wilting, yellowing, vascular discoloration',
        treatment: 'Use resistant varieties, proper field sanitation',
        vulnerableStages: ['Flowering', 'Boll Formation']
      },
      {
        name: 'Alternaria Leaf Spot',
        symptoms: 'Circular brown spots with concentric rings on leaves',
        treatment: 'Spray mancozeb or carbendazim',
        vulnerableStages: ['Flowering', 'Boll Formation']
      },
      {
        name: 'Root Rot',
        symptoms: 'Rotting of root system causing plant death',
        treatment: 'Avoid waterlogging, use resistant varieties',
        vulnerableStages: ['Germination', 'Seedling']
      }
    ]
  },

  sunflower: {
    name: 'Sunflower',
    season: 'Kharif/Rabi',
    harvest: { daysToMaturity: 90, yield: 700 },
    priceRangeINRPerQuintal: [4500, 5500],
    growthStages: [
      { name: 'Germination', days: 7 },
      { name: 'Seedling', days: 18 },
      { name: 'Vegetative', days: 25 },
      { name: 'Flowering', days: 25 },
      { name: 'Maturity', days: 15 }
    ],
    schedule: {
      irrigation: { Germination: 5, Seedling: 7, Flowering: 10, Maturity: 15 },
      fertilizer: { Germination: 25, Vegetative: 40, Flowering: 55 }
    },
    phRange: [6.5, 7.5],
    waterNeeds: 'Medium',
    preferredSoilTypes: ['red', 'black', 'alluvial'],
    tempRange: [20, 30],
    planting: { seedDepthCm: 3, spacingCm: 60, seedRatePerAcreKg: 3 },
    favorableIrrigation: ['drip', 'sprinkler', 'furrow'],
    soilTreatment: [
      'Deep ploughing followed by harrowing',
      'Ensure good drainage',
      'Apply FYM/compost for soil health'
    ],
    pests: [
      {
        name: 'Helicoverpa',
        identification: 'Caterpillars tunnel in flower heads',
        prevention: 'Spray carbaryl or chlorantraniliprole',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Bihar Hairy Caterpillar',
        identification: 'Hairy caterpillars defoliate plants',
        prevention: 'Spray chlorpyrifos or endosulfan',
        vulnerableStages: ['Seedling', 'Vegetative']
      },
      {
        name: 'Tobacco Caterpillar',
        identification: 'Green caterpillars cause severe defoliation',
        prevention: 'Spray carbaryl or spinosad',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Whiteflies',
        identification: 'White insects on leaf undersurface',
        prevention: 'Spray neem oil or imidacloprid',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Aphids',
        identification: 'Small insects causing leaf curling',
        prevention: 'Spray neem oil or systemic insecticides',
        vulnerableStages: ['Seedling', 'Vegetative']
      }
    ],
    diseases: [
      {
        name: 'Downy Mildew',
        symptoms: 'Stunted plants, sterile capitula, white mold',
        treatment: 'Use resistant varieties, seed treatment with metalaxyl',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Alternaria Leaf Blight',
        symptoms: 'Circular brown spots on leaves',
        treatment: 'Spray mancozeb or carbendazim',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Rust',
        symptoms: 'Orange to reddish pustules on leaf undersurface',
        treatment: 'Spray sulfur or hexaconazole',
        vulnerableStages: ['Flowering']
      },
      {
        name: 'Powdery Mildew',
        symptoms: 'White powdery coating on leaves',
        treatment: 'Spray sulfur or triadimefon',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Viral Diseases',
        symptoms: 'Necrotic spots on leaves and stems, mosaic patterns',
        treatment: 'Control vector insects with insecticides',
        vulnerableStages: ['Vegetative', 'Flowering']
      }
    ]
  },

  pigeonpea: {
    name: 'Pigeon Pea',
    season: 'Kharif',
    harvest: { daysToMaturity: 150, yield: 600 },
    priceRangeINRPerQuintal: [6000, 8000],
    growthStages: [
      { name: 'Germination', days: 10 },
      { name: 'Seedling', days: 20 },
      { name: 'Vegetative', days: 50 },
      { name: 'Flowering', days: 40 },
      { name: 'Maturity', days: 30 }
    ],
    schedule: {
      irrigation: { Germination: 3, Seedling: 5, Flowering: 10, Maturity: 15 },
      fertilizer: { Germination: 25, Vegetative: 45, Flowering: 60 }
    },
    phRange: [6.5, 7.5],
    waterNeeds: 'Low',
    preferredSoilTypes: ['red', 'black', 'alluvial'],
    tempRange: [18, 30],
    planting: { seedDepthCm: 6, spacingCm: 75, seedRatePerAcreKg: 6 },
    favorableIrrigation: ['none', 'furrow', 'sprinkler'],
    soilTreatment: [
      'One ploughing followed by harrowing',
      'Ensure proper drainage',
      'Seed treatment with Rhizobium + PSB'
    ],
    pests: [
      {
        name: 'Pod Borer',
        identification: 'Larvae feed inside developing pods',
        prevention: 'Spray carbaryl or chlorantraniliprole at pod formation',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Maruca Pod Borer',
        identification: 'Webbed pods with larvae inside',
        prevention: 'Spray endosulfan or carbaryl',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Pod Fly',
        identification: 'Eggs laid in pods causing larval damage',
        prevention: 'Spray insecticides at flowering stage',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Aphids',
        identification: 'Small insects causing stunting',
        prevention: 'Spray neem oil or imidacloprid',
        vulnerableStages: ['Seedling', 'Vegetative']
      },
      {
        name: 'Blister Beetles',
        identification: 'Beetles defoliate plants and feed on flowers',
        prevention: 'Hand collection or spray carbaryl',
        vulnerableStages: ['Vegetative', 'Flowering']
      }
    ],
    diseases: [
      {
        name: 'Fusarium Wilt',
        symptoms: 'Yellowing and wilting of leaves, vascular discoloration',
        treatment: 'Use resistant varieties, soil solarization',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Sterility Mosaic Disease',
        symptoms: 'Stunted growth, sterile flowers, mosaic patterns',
        treatment: 'Use resistant varieties, control vector insects',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Phytophthora Blight',
        symptoms: 'Water-soaked lesions on stems and pods',
        treatment: 'Spray copper fungicide, improve drainage',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Cercospora Leaf Spot',
        symptoms: 'Circular brown spots with gray centers on leaves',
        treatment: 'Spray mancozeb or carbendazim',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Alternaria Leaf Spot',
        symptoms: 'Dark brown lesions on leaves',
        treatment: 'Spray carbendazim or mancozeb',
        vulnerableStages: ['Vegetative', 'Flowering']
      }
    ]
  },

  chickpea: {
    name: 'Chickpea',
    season: 'Rabi',
    harvest: { daysToMaturity: 120, yield: 500 },
    priceRangeINRPerQuintal: [5000, 6500],
    growthStages: [
      { name: 'Germination', days: 10 },
      { name: 'Seedling', days: 20 },
      { name: 'Vegetative', days: 30 },
      { name: 'Flowering', days: 35 },
      { name: 'Maturity', days: 25 }
    ],
    schedule: {
      irrigation: { Germination: 3, Seedling: 5, Flowering: 10, Maturity: 15 },
      fertilizer: { Germination: 25, Vegetative: 40, Flowering: 55 }
    },
    phRange: [6.5, 8.0],
    waterNeeds: 'Low',
    preferredSoilTypes: ['red', 'black', 'alluvial'],
    tempRange: [20, 28],
    planting: { seedDepthCm: 6, spacingCm: 30, seedRatePerAcreKg: 24 },
    favorableIrrigation: ['none', 'furrow', 'sprinkler'],
    soilTreatment: [
      'One ploughing followed by harrowing',
      'Ensure good drainage',
      'Seed treatment with fungicide + Rhizobium + PSB'
    ],
    pests: [
      {
        name: 'Pod Borer',
        identification: 'Larvae feed on developing pods causing loss',
        prevention: 'Spray carbaryl or chlorantraniliprole',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Cutworms',
        identification: 'Seedlings cut at soil level',
        prevention: 'Soil treatment with insecticides',
        vulnerableStages: ['Germination', 'Seedling']
      },
      {
        name: 'Semiloopers',
        identification: 'Green caterpillars defoliate plants',
               prevention: 'Spray carbaryl or spinosad',
        vulnerableStages: ['Seedling', 'Vegetative']
      },
      {
        name: 'Aphids',
        identification: 'Small insects causing yellowing and stunting',
        prevention: 'Spray neem oil or imidacloprid',
        vulnerableStages: ['Seedling', 'Vegetative']
      },
      {
        name: 'Leaf-eating Caterpillars',
        identification: 'Caterpillars cause severe defoliation',
        prevention: 'Spray carbaryl or endosulfan',
        vulnerableStages: ['Vegetative', 'Flowering']
      }
    ],
    diseases: [
      {
        name: 'Fusarium Wilt',
        symptoms: 'Yellowing, wilting, and plant death',
        treatment: 'Use resistant varieties, soil solarization',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Dry Root Rot',
        symptoms: 'Brown discoloration of roots, stunted growth',
        treatment: 'Use resistant varieties, crop rotation',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Ascochyta Blight',
        symptoms: 'Brown lesions on leaves, pods and stems',
        treatment: 'Spray carbendazim or mancozeb',
        vulnerableStages: ['Vegetative', 'Flowering']
      },
      {
        name: 'Botrytis Gray Mold',
        symptoms: 'Gray mold on flowers and pods',
        treatment: 'Improve ventilation, spray fungicides',
        vulnerableStages: ['Flowering', 'Maturity']
      },
      {
        name: 'Collar Rot',
        symptoms: 'Rotting at soil level causing plant death',
        treatment: 'Use resistant varieties, avoid waterlogging',
        vulnerableStages: ['Germination', 'Seedling']
      }
    ]
  }

};

export const DEFAULT_INTERVALS = { irrigation: 7, fertilizer: 30 };
export default crops;