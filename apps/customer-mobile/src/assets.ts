import type { ServiceCategoryMeta, ServiceItem } from './types';

export const APP_IMAGES = {
  heroHome: require('../assets/images/hero-home.png') as number,
  heroHomeCleaning: require('../assets/images/hero-home-cleaning.png') as number,
  svcHomeCleaning: require('../assets/images/svc-home-cleaning.png') as number,
  svcKitchenCleaning: require('../assets/images/svc-kitchen-cleaning.png') as number,
  svcBathroomCleaning: require('../assets/images/svc-bathroom-cleaning.png') as number,
  svcUtensils: require('../assets/images/svc-utensils.png') as number,
  svcLaundry: require('../assets/images/svc-laundry.png') as number,
  svcFlexibleHelp: require('../assets/images/svc-flexible-help.png') as number,
  proLakshmi: require('../assets/images/pro-lakshmi.png') as number,
  emptyBookings: require('../assets/images/empty-bookings.png') as number,
  onboardingCity: require('../assets/images/onboarding-city.png') as number,
  userAvatarDefault: require('../assets/images/user-avatar-default.png') as number,
  badgeWalletCoins: require('../assets/images/badge-wallet-coins.png') as number,
};

export const SERVICE_CATEGORIES: ServiceCategoryMeta[] = [
  {
    id: 'cat_home',
    title: 'Home Cleaning',
    subtitle: 'Professional cleaning for a fresh & hygienic home',
    bgColor: '#FEF9C3',
    image: APP_IMAGES.svcHomeCleaning,
    matchCategories: ['cleaning', 'deep_clean'],
  },
  {
    id: 'cat_kitchen',
    title: 'Kitchen Cleaning',
    subtitle: 'Sparkling counters, stove degreasing & sink hygiene',
    bgColor: '#F1F5F9',
    image: APP_IMAGES.svcKitchenCleaning,
    matchCategories: ['kitchen'],
  },
  {
    id: 'cat_bathroom',
    title: 'Bathroom Cleaning',
    subtitle: 'Tiles, basin, commode & tap descaling',
    bgColor: '#E0F2FE',
    image: APP_IMAGES.svcBathroomCleaning,
    matchCategories: ['cleaning'],
  },
  {
    id: 'cat_utensils',
    title: 'Utensil Cleaning',
    subtitle: 'Dishwashing, drying & neat rack arrangement',
    bgColor: '#F8FAFC',
    image: APP_IMAGES.svcUtensils,
    matchCategories: ['kitchen'],
  },
  {
    id: 'cat_laundry',
    title: 'Laundry & Fold',
    subtitle: 'Washing machine load, drying & crisp wardrobe folding',
    bgColor: '#EEF2FF',
    image: APP_IMAGES.svcLaundry,
    matchCategories: ['laundry'],
  },
  {
    id: 'cat_hourly',
    title: 'Flexible Help',
    subtitle: 'Trained multi-chore helper booked by the hour',
    bgColor: '#FFF7ED',
    image: APP_IMAGES.svcFlexibleHelp,
    matchCategories: ['hourly'],
  },
];

export function getServiceImage(service: Pick<ServiceItem, 'id' | 'name' | 'category'>): {
  image: number;
  bgColor: string;
} {
  const id = service.id.toLowerCase();
  const name = service.name.toLowerCase();
  if (id.includes('utensil') || name.includes('utensil') || name.includes('dish')) {
    return { image: APP_IMAGES.svcUtensils, bgColor: '#F8FAFC' };
  }
  if (id.includes('bath') || name.includes('bath')) {
    return { image: APP_IMAGES.svcBathroomCleaning, bgColor: '#E0F2FE' };
  }
  if (id.includes('kitchen') || name.includes('kitchen') || service.category === 'kitchen') {
    return { image: APP_IMAGES.svcKitchenCleaning, bgColor: '#F1F5F9' };
  }
  if (id.includes('laundry') || name.includes('laundry') || name.includes('fold') || service.category === 'laundry') {
    return { image: APP_IMAGES.svcLaundry, bgColor: '#EEF2FF' };
  }
  if (id.includes('hour') || name.includes('hour') || name.includes('flexible') || service.category === 'hourly') {
    return { image: APP_IMAGES.svcFlexibleHelp, bgColor: '#FFF7ED' };
  }
  return { image: APP_IMAGES.svcHomeCleaning, bgColor: '#FEF9C3' };
}
