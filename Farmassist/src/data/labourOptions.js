export const labourOptions = {
  familyOnly: {
    name: 'Family Labour Only',
    description: 'Relying on household members for farm work. Flexible scheduling with family availability.',
    labourType: 'family',
    flexibility: 'high',
    cost: 'low',
    showExplanation: true,
    explanationKey: 'onboarding.noExternalLabourExplanation',
    icon: '👨‍👩‍👧‍👦'
  },

  hiredDaily: {
    name: 'Hired Daily Workers',
    description: 'Hiring workers on a daily or weekly basis as needed. Best for seasonal or intensive labour needs.',
    labourType: 'hired',
    flexibility: 'medium',
    cost: 'medium',
    requiresHoursInput: true,
    icon: '👷'
  },

  machineryAssisted: {
    name: 'Machinery-Assisted',
    description: 'Using tractors, harvesters, and other machinery to reduce manual labour requirements.',
    labourType: 'mechanized',
    flexibility: 'high',
    cost: 'high',
    icon: '🚜'
  }
};

export default labourOptions;
