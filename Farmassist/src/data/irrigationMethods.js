export const irrigationMethods = {
  drip: {
    name: 'Drip Irrigation',
    description: 'Drip irrigation delivers water slowly and directly to the root zone of plants through a network of valves, pipes, and emitters. Water is applied drop by drop, reducing wastage and ensuring efficient water use.',
    videoUrl: 'https://www.youtube.com/embed/Xej22GsLLQA',
    pros: [
      'Water efficient - saves up to 50% water',
      'Reduces weed growth',
      'Minimizes disease spread',
      'Can be automated',
      'Uniform water distribution',
      'Works on sloped terrain'
    ],
    cons: [
      'High initial setup cost',
      'Requires regular maintenance',
      'Emitters can clog with sediment',
      'Needs filtration system',
      'Complex installation'
    ],
    suitableCrops: ['Tomato', 'Cucumber', 'Pepper', 'Cabbage', 'Carrot', 'Potato', 'Onion'],
    waterEfficiency: 'high',
    costLevel: 'high',
    maintenanceLevel: 'high'
  },
  
  dripSubsurface: {
    name: 'Drip Irrigation (Subsurface)',
    description: 'Subsurface drip irrigation places drip lines 6-24 inches below the soil surface. Water is delivered directly to the root zone below ground level, minimizing evaporation and surface water loss. This is an example of advanced irrigation technique.',
    videoUrl: 'https://www.youtube.com/embed/Xej22GsLLQA',
    pros: [
      'Maximum water efficiency',
      'No surface runoff',
      'Minimal evaporation',
      'Better disease control',
      'Suitable for orchards and vineyards',
      'Reduced weed growth'
    ],
    cons: [
      'Very high setup cost',
      'Difficult to install and maintain',
      'Risk of root intrusion',
      'Hard to modify after installation',
      'Requires skilled technicians'
    ],
    suitableCrops: ['Apple', 'Mango', 'Grape', 'Sugarcane', 'Cotton'],
    waterEfficiency: 'high',
    costLevel: 'high',
    maintenanceLevel: 'high'
  },
  
  sprinkler: {
    name: 'Sprinkler Irrigation',
    description: 'Sprinkler systems spray water into the air in a controlled pattern, mimicking rainfall. Water falls onto the foliage and soil surface, covering a wider area than drip systems. This is an example video of sprinkler irrigation setup.',
    videoUrl: 'https://www.youtube.com/embed/mzD6eH4fmIw',
    pros: [
      'Covers large areas quickly',
      'Moderate water efficiency',
      'Can be semi-automated',
      'Suitable for various crops',
      'Can be moved between fields',
      'Lower initial cost than drip'
    ],
    cons: [
      'Higher evaporation loss',
      'Leaves crops wet (disease risk)',
      'Wind can affect water distribution',
      'Not suitable on windy days',
      'Requires good water pressure'
    ],
    suitableCrops: ['Wheat', 'Maize', 'Rice', 'Sugarcane', 'Pulses', 'Groundnut'],
    waterEfficiency: 'medium',
    costLevel: 'medium',
    maintenanceLevel: 'medium'
  },
  
  canal: {
    name: 'Canal/Channel Irrigation',
    description: 'Water is diverted from rivers or reservoirs through canals and channels to reach fields. Water flows by gravity and is distributed through furrows or basins in the fields. This is an example of traditional canal irrigation system.',
    videoUrl: 'https://www.youtube.com/embed/jG0O9tVnURM',
    pros: [
      'Low operational cost',
      'Suitable for large areas',
      'Can supply multiple villages',
      'Leverages natural water flow',
      'Traditional and proven method',
      'Works for various soil types'
    ],
    cons: [
      'High water loss through evaporation and seepage',
      'Cannot reach high-lying areas',
      'Requires water source proximity',
      'Seasonal availability issues',
      'No water precision'
    ],
    suitableCrops: ['Rice', 'Sugarcane', 'Wheat', 'Cotton', 'Maize'],
    waterEfficiency: 'low',
    costLevel: 'low',
    maintenanceLevel: 'medium'
  },
  
  tanka: {
    name: 'Tanka (Rainwater Harvesting Tank)',
    description: 'Tanka is a traditional rainwater harvesting structure common in Rajasthan and western India. It is an underground tank that collects and stores rainwater for use during dry seasons. This is an example of traditional tanka structure.',
    videoUrl: 'https://www.youtube.com/embed/lWRRyP4jnis',
    pros: [
      'Utilizes seasonal rainfall',
      'Low cost construction',
      'Reduces groundwater depletion',
      'Traditional and culturally relevant',
      'Can provide year-round water',
      'Minimal maintenance in good conditions'
    ],
    cons: [
      'Dependent on rainfall patterns',
      'Limited storage capacity',
      'Water quality issues (algae growth)',
      'Evaporation losses',
      'Seasonal reliability'
    ],
    suitableCrops: ['Bajra', 'Jowar', 'Gram', 'Mustard', 'Vegetables'],
    waterEfficiency: 'medium',
    costLevel: 'low',
    maintenanceLevel: 'medium'
  },
  
  johad: {
    name: 'Johad (Traditional Pond)',
    description: 'Johad is a traditional water harvesting structure from Rajasthan. It is an earthen pond constructed in natural water flow areas to collect runoff water, recharge groundwater, and provide irrigation. This is an example of traditional johad structure.',
    videoUrl: 'https://www.youtube.com/embed/F-E6YfrKPX0',
    pros: [
      'Collects large water volumes',
      'Recharges groundwater',
      'Traditional and low-cost',
      'Supports multiple farms',
      'Creates local water availability',
      'Supports agriculture and livestock'
    ],
    cons: [
      'High evaporation from large surface',
      'Siltation over time',
      'Water quality concerns',
      'Maintenance intensive',
      'Seasonal effectiveness'
    ],
    suitableCrops: ['Sugarcane', 'Cotton', 'Bajra', 'Jowar', 'Pulses'],
    waterEfficiency: 'low',
    costLevel: 'low',
    maintenanceLevel: 'high'
  },
  
  floodBasin: {
    name: 'Flood/Basin Irrigation',
    description: 'Water is allowed to flood the entire field or basin area. The field is divided into basins or plots, and water is supplied until the entire basin is saturated. This is an example of basin irrigation used primarily for rice and other flooded crops.',
    videoUrl: 'https://www.youtube.com/embed/7ouS7Ye5Jzc',
    pros: [
      'Simple and traditional method',
      'Minimal equipment needed',
      'Low initial investment',
      'Suitable for rice cultivation',
      'Easy to implement',
      'No specialized skills required'
    ],
    cons: [
      'Very high water loss',
      'Inefficient water use',
      'Causes soil waterlogging',
      'Not suitable for undulating terrain',
      'Labor intensive'
    ],
    suitableCrops: ['Rice', 'Taro', 'Lotus'],
    waterEfficiency: 'low',
    costLevel: 'low',
    maintenanceLevel: 'low'
  },
  
  furrow: {
    name: 'Furrow Irrigation',
    description: 'Water is supplied to small furrows (shallow channels) made between crop rows. Water flows along the furrows by gravity, allowing lateral infiltration into the soil along the crop rows. This is an example of furrow irrigation method.',
    videoUrl: 'https://www.youtube.com/embed/CEQjuc0gpmM',
    pros: [
      'Moderate water efficiency',
      'Low equipment cost',
      'Works with gravity flow',
      'Suitable for row crops',
      'Easy to operate',
      'Traditional and proven'
    ],
    cons: [
      'Uneven water distribution',
      'Runoff and surface loss',
      'Requires precise land leveling',
      'Labor intensive',
      'Not suitable on slopes'
    ],
    suitableCrops: ['Sugarcane', 'Maize', 'Cotton', 'Groundnut', 'Pulses'],
    waterEfficiency: 'medium',
    costLevel: 'low',
    maintenanceLevel: 'medium'
  },
  
  well: {
    name: 'Well/Bore Irrigation',
    description: 'Water is extracted from underground sources using wells or bore wells with pumps. This method provides independent water access regardless of canal availability or rainfall patterns. This is an example of well irrigation system.',
    videoUrl: 'https://www.youtube.com/embed/j9GQbylwm18',
    pros: [
      'Independent water supply',
      'Available year-round',
      'Can combine with any surface irrigation',
      'Provides water security',
      'Suitable for all crops',
      'No seasonal limitations'
    ],
    cons: [
      'High drilling and setup cost',
      'Electricity cost for pumping',
      'Groundwater depletion risk',
      'Maintenance of pump system',
      'Water quality testing needed'
    ],
    suitableCrops: ['All crops'],
    waterEfficiency: 'medium',
    costLevel: 'high',
    maintenanceLevel: 'high'
  },
  
  mhote: {
    name: 'Mhote (Step Well)',
    description: 'Mhote is a traditional step well structure found in western India, particularly Maharashtra. Water is accessed by stepping down into the well as water level changes seasonally, allowing irrigation throughout the year. This is an example of traditional mhote structure.',
    videoUrl: 'https://www.youtube.com/embed/Mfrd8woXlsY',
    pros: [
      'Access to groundwater',
      'Low operational cost',
      'Traditional design',
      'Multiple water access points',
      'Cultural heritage preservation',
      'Year-round water availability'
    ],
    cons: [
      'Limited capacity',
      'Labor intensive to use',
      'Groundwater depletion over time',
      'Water quality issues',
      'Seasonal variation',
      'Requires maintenance'
    ],
    suitableCrops: ['Sugarcane', 'Vegetables', 'Wheat', 'Pulses'],
    waterEfficiency: 'medium',
    costLevel: 'low',
    maintenanceLevel: 'medium'
  },
  
  none: {
    name: 'No Irrigation (Rainfed)',
    description: 'Farming dependent entirely on natural rainfall without any artificial irrigation. Crops are selected based on rainfall patterns and water availability in the region. This is an example of rainfed farming practices.',
    videoUrl: 'https://www.youtube.com/embed/Fm9EuNMbKaU',
    pros: [
      'Zero irrigation cost',
      'No equipment needed',
      'No labor for irrigation',
      'Environmentally sustainable',
      'Suitable for drought-resistant crops',
      'Traditional farming method'
    ],
    cons: [
      'Dependent on rainfall',
      'Crop failure risk in dry years',
      'Limited crop choices',
      'Lower yields generally',
      'No control over water supply',
      'Cannot expand to off-season'
    ],
    suitableCrops: ['Bajra', 'Jowar', 'Pulses', 'Oilseeds', 'Maize'],
    waterEfficiency: 'na',
    costLevel: 'low',
    maintenanceLevel: 'low'
  }
};

export default irrigationMethods;
