import { existsSync } from 'node:fs';
import { addresses, createDb, hubs, partnerProfiles, services, users, zones } from './index.ts';

export const SEED_ZONES = [
  {
    id: 'zone_chn_velachery',
    city: 'Chennai',
    name: 'Velachery & Taramani',
    centerLat: 12.9756,
    centerLng: 80.2207,
    radiusKm: 4.5,
    isInstantEnabled: true,
    surgeMultiplier: 1.0,
    isActive: true,
  },
  {
    id: 'zone_chn_annanagar',
    city: 'Chennai',
    name: 'Anna Nagar & Kilpauk',
    centerLat: 13.085,
    centerLng: 80.2101,
    radiusKm: 4.5,
    isInstantEnabled: true,
    surgeMultiplier: 1.0,
    isActive: true,
  },
  {
    id: 'zone_cbe_rspuram',
    city: 'Coimbatore',
    name: 'RS Puram & Race Course',
    centerLat: 11.0086,
    centerLng: 76.9502,
    radiusKm: 4.5,
    isInstantEnabled: true,
    surgeMultiplier: 1.0,
    isActive: true,
  },
];

export const SEED_HUBS = [
  { id: 'hub_velachery_1', zoneId: 'zone_chn_velachery', name: 'Velachery Bypass Hub', lat: 12.9784, lng: 80.2195 },
  { id: 'hub_annanagar_1', zoneId: 'zone_chn_annanagar', name: 'Anna Nagar Tower Hub', lat: 13.0865, lng: 80.2112 },
  { id: 'hub_cbe_1', zoneId: 'zone_cbe_rspuram', name: 'RS Puram DB Road Hub', lat: 11.0102, lng: 76.9511 },
];

export const SEED_SERVICES = [
  {
    id: 'svc_sweep_mop',
    slug: 'sweeping-mopping',
    name: 'Sweeping & Mopping',
    description: 'Thorough floor sweeping and disinfectant mopping for up to 2 rooms & hall.',
    category: 'cleaning',
    basePricePaise: 14900,
    estDurationMin: 45,
    iconName: 'sparkles',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'svc_utensils',
    slug: 'utensil-cleaning',
    name: 'Utensil Cleaning',
    description: 'Dishwashing, sink scrub, and kitchen counter wipe-down.',
    category: 'kitchen',
    basePricePaise: 9900,
    estDurationMin: 30,
    iconName: 'utensils',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'svc_bathroom',
    slug: 'bathroom-cleaning',
    name: 'Bathroom Cleaning',
    description: 'Tiles, basin, commode, mirror, and tap descaling for 1 bathroom.',
    category: 'cleaning',
    basePricePaise: 17900,
    estDurationMin: 40,
    iconName: 'droplets',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'svc_kitchen_prep',
    slug: 'kitchen-prep',
    name: 'Kitchen Prep',
    description: 'Vegetable chopping, peeling, grating, and stove platform cleanup.',
    category: 'kitchen',
    basePricePaise: 12900,
    estDurationMin: 35,
    iconName: 'chef-hat',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'svc_laundry_fold',
    slug: 'laundry-folding',
    name: 'Laundry & Wardrobe Fold',
    description: 'Washing machine load, drying, crisp folding, and cupboard neatening.',
    category: 'laundry',
    basePricePaise: 11900,
    estDurationMin: 35,
    iconName: 'shirt',
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'svc_hourly_1hr',
    slug: 'flexible-hourly-help',
    name: '1-Hour Flexible Help',
    description: 'Book a verified Pro for 60 minutes of custom everyday chores.',
    category: 'hourly',
    basePricePaise: 16900,
    estDurationMin: 60,
    iconName: 'clock',
    isActive: true,
    sortOrder: 6,
  },
  {
    id: 'svc_balcony_fan',
    slug: 'balcony-fan-dusting',
    name: 'Balcony & Fan Dusting',
    description: 'Ceiling fans, window grills, and balcony floor wash.',
    category: 'cleaning',
    basePricePaise: 14900,
    estDurationMin: 40,
    iconName: 'wind',
    isActive: true,
    sortOrder: 7,
  },
  {
    id: 'svc_fridge_clean',
    slug: 'fridge-deep-clean',
    name: 'Fridge Interior Clean',
    description: 'Tray removal, odor wipe-down, and hygienic shelf organization.',
    category: 'deep_clean',
    basePricePaise: 19900,
    estDurationMin: 45,
    iconName: 'snowflake',
    isActive: true,
    sortOrder: 8,
  },
];

async function runSeed() {
  if (!process.env.DATABASE_URL && existsSync('../../.env')) {
    process.loadEnvFile('../../.env');
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.log('DATABASE_URL not set; skipping remote Neon seed (in-memory API store uses these defaults automatically).');
    return;
  }

  const db = createDb(databaseUrl);

  await db
    .insert(users)
    .values([
      { id: 'usr_admin_1', phone: '9000000000', name: 'Ops Admin', role: 'admin' },
      { id: 'usr_cust_1', phone: '9840099999', name: 'Karthik S', role: 'customer' },
    ])
    .onConflictDoNothing();

  await db
    .insert(addresses)
    .values({
      id: 'addr_demo_1',
      userId: 'usr_cust_1',
      label: 'Home',
      fullAddress: 'Flat 3B, Ceebros Park, Velachery Main Rd, Chennai',
      landmark: 'Near Phoenix MarketCity',
      apartmentGateNote: 'Use Gate 2, tell security HomeClean',
      lat: 12.976,
      lng: 80.221,
    })
    .onConflictDoNothing();

  for (const zone of SEED_ZONES) {
    await db.insert(zones).values(zone).onConflictDoNothing();
  }
  for (const hub of SEED_HUBS) {
    await db.insert(hubs).values(hub).onConflictDoNothing();
  }
  for (const service of SEED_SERVICES) {
    await db.insert(services).values(service).onConflictDoNothing();
  }

  const demoPartners = [
    { id: 'usr_pro_1', phone: '9840011111', name: 'Lakshmi Devi', role: 'partner', hubId: 'hub_velachery_1', lat: 12.9762, lng: 80.2214 },
    { id: 'usr_pro_2', phone: '9840022222', name: 'Kavitha M', role: 'partner', hubId: 'hub_annanagar_1', lat: 13.0858, lng: 80.2108 },
    { id: 'usr_pro_3', phone: '9840033333', name: 'Selvi R', role: 'partner', hubId: 'hub_cbe_1', lat: 11.0094, lng: 76.9508 },
  ];

  for (const p of demoPartners) {
    await db.insert(users).values({ id: p.id, phone: p.phone, name: p.name, role: p.role }).onConflictDoNothing();
    await db
      .insert(partnerProfiles)
      .values({
        userId: p.id,
        hubId: p.hubId,
        kycStatus: 'verified',
        gender: 'female',
        skills: ['cleaning', 'kitchen', 'laundry', 'hourly'],
        ratingAvg: 4.9,
        completedJobs: 120,
        isOnline: true,
        currentLat: p.lat,
        currentLng: p.lng,
      })
      .onConflictDoNothing();
  }

  console.log('Seeded Tamil Nadu zones, hubs, services, and demo partners.');
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('seed.ts')) {
  runSeed().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
