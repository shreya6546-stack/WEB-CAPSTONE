import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Trip from '../models/Trip.js';
import ItineraryItem from '../models/ItineraryItem.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';

export async function seedInitialData() {
  console.log('Creating demo users across all three roles...');
  const adminUser = await User.create({
    name: 'Elena Vance',
    email: 'admin@tripora.com',
    password: 'Password123!',
    role: 'admin',
    bio: 'Platform Director at Tripora Curated Travel.',
    phone: '+1 415 555 0101',
    profileImage: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
  });

  const partnerOne = await User.create({
    name: 'Marco Bellini',
    email: 'partner@tripora.com',
    password: 'Password123!',
    role: 'partner',
    companyName: 'Alpine & Coast Expeditions',
    bio: 'Boutique European and Mediterranean tour operator since 2014.',
    phone: '+39 055 555 0194',
    profileImage: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80',
  });

  const partnerTwo = await User.create({
    name: 'Kenji Takahashi',
    email: 'kenji.partner@tripora.com',
    password: 'Password123!',
    role: 'partner',
    companyName: 'Kansai Heritage Trails',
    bio: 'Certified cultural guides specializing in Kyoto, Nara, and alpine Japan.',
    phone: '+81 75 555 0142',
    profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
  });

  const travellerOne = await User.create({
    name: 'Aarav Mehta',
    email: 'traveller@tripora.com',
    password: 'Password123!',
    role: 'traveller',
    phone: '+91 98201 55432',
    bio: 'Architectural photographer and slow-travel enthusiast.',
    profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    preferences: {
      travelStyle: 'Balanced',
      preferredCategories: ['Historical Places', 'Mountains', 'Cities'],
      savedTravellers: [
        { name: 'Meera Mehta', age: 29, relation: 'Spouse' },
      ],
    },
  });

  const travellerTwo = await User.create({
    name: 'Clara Lindqvist',
    email: 'clara@tripora.com',
    password: 'Password123!',
    role: 'traveller',
    phone: '+46 70 555 0188',
    bio: 'Coastal hiker and culinary explorer.',
    profileImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    preferences: {
      travelStyle: 'Relaxed',
      preferredCategories: ['Beaches', 'Nature'],
      savedTravellers: [],
    },
  });

  console.log('Seeding destinations...');
  const destinations = await Destination.insertMany([
    {
      name: 'Kyoto',
      slug: 'kyoto-japan',
      country: 'Japan',
      region: 'Kansai',
      category: 'Historical Places',
      bestSeason: 'Spring',
      bestMonths: 'March â€“ May & October â€“ November',
      averageBudget: 1850,
      featured: true,
      description:
        'Japanâ€™s imperial capital blends wooden machiya townhouses, moss-lined Zen gardens, and centuries-old cedar shrines. Walk quiet bamboo groves at dawn and savour kaiseki dining along the Kamogawa River.',
      images: [
        'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=1200&q=80',
      ],
      attractions: [
        { name: 'Fushimi Inari Taisha', description: 'Thousands of vermilion torii gates winding up Mount Inari.', category: 'Shrine' },
        { name: 'Arashiyama Bamboo Grove', description: 'Soaring emerald stalks along tranquil walking paths.', category: 'Nature' },
        { name: 'Kinkaku-ji (Golden Pavilion)', description: 'Gold-leaf Zen temple reflected in a mirror pond.', category: 'Heritage' },
        { name: 'Gion Historic District', description: 'Preserved wooden teahouses and lantern-lit alleys.', category: 'Culture' },
      ],
    },
    {
      name: 'Amalfi Coast',
      slug: 'amalfi-coast-italy',
      country: 'Italy',
      region: 'Campania',
      category: 'Beaches',
      bestSeason: 'Summer',
      bestMonths: 'May â€“ September',
      averageBudget: 2400,
      featured: true,
      description:
        'Dramatic limestone cliffs plunge into the Tyrrhenian Sea, dotted with pastel villages, terraced lemon groves, and sun-drenched coves stretching from Positano to Ravello.',
      images: [
        'https://images.unsplash.com/photo-1533104816931-20fa691ff6ca?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1534445867742-43195f401b6c?auto=format&fit=crop&w=1200&q=80',
      ],
      attractions: [
        { name: 'Sentiero degli Dei', description: 'Cliffside Path of the Gods overlooking Positano.', category: 'Hiking' },
        { name: 'Villa Cimbrone Gardens', description: 'Terraced cliff gardens with panoramic sea vistas in Ravello.', category: 'Landmark' },
        { name: 'Amalfi Cathedral', description: '9th-century Arab-Norman duomo in Piazza del Duomo.', category: 'Heritage' },
      ],
    },
    {
      name: 'Zermatt & Matterhorn',
      slug: 'zermatt-matterhorn-switzerland',
      country: 'Switzerland',
      region: 'Valais',
      category: 'Mountains',
      bestSeason: 'Winter',
      bestMonths: 'December â€“ March & July â€“ September',
      averageBudget: 2700,
      featured: true,
      description:
        'A car-free alpine village framed by the iconic pyramid peak of the Matterhorn. Experience cogwheel glacier railways, high-altitude powder trails, and timbered mountain chalets.',
      images: [
        'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
      ],
      attractions: [
        { name: 'Gornergrat Railway', description: 'Open-air cogwheel train ascending to 3,089m panoramic ridge.', category: 'Scenic Rail' },
        { name: 'Matterhorn Glacier Paradise', description: 'Highest cable car station in Europe with ice palace.', category: 'Alpine' },
        { name: 'Five Lakes Walk', description: 'Summer trail reflecting the Matterhorn across alpine tarns.', category: 'Hiking' },
      ],
    },
    {
      name: 'Lisbon',
      slug: 'lisbon-portugal',
      country: 'Portugal',
      region: 'Estremadura',
      category: 'Cities',
      bestSeason: 'Autumn',
      bestMonths: 'April â€“ June & September â€“ October',
      averageBudget: 1350,
      featured: true,
      description:
        'Built across seven sunlit hills above the Tagus River, Lisbon pairs azulejo-tiled facades and vintage yellow trams with oceanfront promenades and vibrant neighbourhood bakeries.',
      images: [
        'https://images.unsplash.com/photo-1585208798174-6cedd86e019a?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1513735492246-483525079686?auto=format&fit=crop&w=1200&q=80',
      ],
      attractions: [
        { name: 'Alfama Quarter', description: 'Labyrinthine Moorish alleys with Fado music houses.', category: 'Heritage' },
        { name: 'BelÃ©m Tower', description: '16th-century Manueline fortress guarding the river mouth.', category: 'Monument' },
        { name: 'Miradouro de Santa Luzia', description: 'Tiled terrace overlooking terracotta rooftops and the Tagus.', category: 'Viewpoint' },
      ],
    },
    {
      name: 'Banff National Park',
      slug: 'banff-national-park-canada',
      country: 'Canada',
      region: 'Alberta Rockies',
      category: 'Nature',
      bestSeason: 'Summer',
      bestMonths: 'June â€“ September',
      averageBudget: 1950,
      featured: false,
      description:
        'Glacial turquoise lakes, spruce-covered valleys, and jagged limestone summits in the heart of the Canadian Rockies. Ideal for canoeing, wildlife spotting, and scenic drives.',
      images: [
        'https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1439853949127-fa647821eba0?auto=format&fit=crop&w=1200&q=80',
      ],
      attractions: [
        { name: 'Moraine Lake', description: 'Valley of the Ten Peaks reflected in mineral-rich blue water.', category: 'Nature' },
        { name: 'Icefields Parkway', description: 'One of the worldâ€™s most dramatic mountain highway corridors.', category: 'Scenic Drive' },
        { name: 'Johnston Canyon', description: 'Suspended catwalks beside rushing waterfalls.', category: 'Hiking' },
      ],
    },
    {
      name: 'Patagonia (El ChaltÃ©n)',
      slug: 'patagonia-el-chalten-argentina',
      country: 'Argentina',
      region: 'Santa Cruz',
      category: 'Adventure',
      bestSeason: 'Summer',
      bestMonths: 'November â€“ March',
      averageBudget: 2300,
      featured: false,
      description:
        'Granite spires, windswept steppe, and vast southern ice fields make El ChaltÃ©n South Americaâ€™s premier trekking frontier.',
      images: [
        'https://images.unsplash.com/photo-1518182170546-07661fd94144?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1531761535209-180857e963b9?auto=format&fit=crop&w=1200&q=80',
      ],
      attractions: [
        { name: 'Laguna de los Tres', description: 'Iconic full-day trek to the base of Mount Fitz Roy.', category: 'Trekking' },
        { name: 'Perito Moreno Glacier', description: 'Advancing blue ice wall in nearby Los Glaciares Park.', category: 'Glacier' },
      ],
    },
    {
      name: 'Bali (Ubud & Uluwatu)',
      slug: 'bali-indonesia',
      country: 'Indonesia',
      region: 'Lesser Sunda Islands',
      category: 'Beaches',
      bestSeason: 'Year-round',
      bestMonths: 'April â€“ October',
      averageBudget: 1150,
      featured: false,
      description:
        'Emerald rice terraces in Ubud meet dramatic limestone surf cliffs in Uluwatu, offering restorative retreats, coral reefs, and Balinese temple ceremonies.',
      images: [
        'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1555400038-63f5ba517a47?auto=format&fit=crop&w=1200&q=80',
      ],
      attractions: [
        { name: 'Tegallalang Rice Terraces', description: 'Stepped green paddies irrigated by traditional subak channels.', category: 'Landscape' },
        { name: 'Uluwatu Cliff Temple', description: 'Sea temple perched 70 meters above Indian Ocean swells.', category: 'Heritage' },
      ],
    },
    {
      name: 'Petra & Wadi Rum',
      slug: 'petra-wadi-rum-jordan',
      country: 'Jordan',
      region: 'Maâ€™an',
      category: 'Historical Places',
      bestSeason: 'Spring',
      bestMonths: 'March â€“ May & September â€“ November',
      averageBudget: 1650,
      featured: false,
      description:
        'Journey from the rose-red Nabataean facades carved into sandstone canyons at Petra to star-filled desert camps beneath the granite mesas of Wadi Rum.',
      images: [
        'https://images.unsplash.com/photo-1579606032821-4e6161c81bd3?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1548786811-dd6e453ccca7?auto=format&fit=crop&w=1200&q=80',
      ],
      attractions: [
        { name: 'Al-Khazneh (The Treasury)', description: 'Monumental 40-meter temple emerging from the narrow Siq gorge.', category: 'Archaeology' },
        { name: 'Wadi Rum Protected Area', description: 'Red desert dunes and Bedouin stargazing camps.', category: 'Desert' },
      ],
    },
  ]);

  const [kyoto, amalfi, zermatt, lisbon, banff, patagonia, bali, petra] = destinations;

  // Save two destinations to travellerOne
  travellerOne.savedDestinations = [kyoto._id, zermatt._id];
  await travellerOne.save();

  console.log('Seeding packages...');
  const packages = await Package.insertMany([
    {
      providerId: partnerTwo._id,
      destinationId: kyoto._id,
      title: 'Kyoto Heritage & Tea Ceremony Immersion',
      type: 'Tour Package',
      description:
        'Five curated days exploring Kyotoâ€™s quietest Zen temples at dawn, staying in a traditional tatami ryokan, and joining a private Uji matcha tea ceremony.',
      durationDays: 5,
      price: 1680,
      capacity: 12,
      status: 'Available',
      ratingAverage: 5,
      ratingCount: 1,
      inclusions: [
        '4 nights boutique ryokan accommodation with breakfast',
        'Private guided tour of Fushimi Inari & Arashiyama',
        'Traditional Uji tea master workshop',
        'Regional IC transit pass & airport rail transfer',
      ],
      exclusions: [
        'International airfare',
        'Personal travel insurance',
        'Evening meals not specified',
      ],
      availableDates: [
        { startDate: new Date('2027-04-10'), endDate: new Date('2027-04-14'), spotsAvailable: 8 },
        { startDate: new Date('2027-05-05'), endDate: new Date('2027-05-09'), spotsAvailable: 10 },
      ],
      images: [
        'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      providerId: partnerOne._id,
      destinationId: amalfi._id,
      title: 'Amalfi Cliffside Villas & Private Boat Charter',
      type: 'Tour Package',
      description:
        'Experience Positano, Ravello, and Capri from sea and terrace. Includes cliffside boutique stays, a full-day wooden gozzo boat charter, and a family-run lemon grove lunch.',
      durationDays: 6,
      price: 2250,
      capacity: 10,
      status: 'Available',
      ratingAverage: 5,
      ratingCount: 1,
      inclusions: [
        '5 nights sea-view boutique hotel in Ravello',
        'Full-day Capri & Amalfi coast boat excursion',
        'Organic lemon farm tasting & cooking class',
        'Private transfers from Naples Centrale',
      ],
      exclusions: ['Flights to Naples', 'Port conservation fees', 'Lunches on free days'],
      availableDates: [
        { startDate: new Date('2027-06-15'), endDate: new Date('2027-06-20'), spotsAvailable: 6 },
        { startDate: new Date('2027-07-12'), endDate: new Date('2027-07-17'), spotsAvailable: 10 },
      ],
      images: [
        'https://images.unsplash.com/photo-1533104816931-20fa691ff6ca?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      providerId: partnerOne._id,
      destinationId: zermatt._id,
      title: 'Matterhorn Alpine Chalet & Glacier Rail Escape',
      type: 'Expedition',
      description:
        'Four alpine nights in Zermatt with first-class Gornergrat railway tickets, guided snowshoe or summer ridge hiking, and traditional Valais fondue dinner.',
      durationDays: 4,
      price: 2100,
      capacity: 8,
      status: 'Limited',
      inclusions: [
        '3 nights timber chalet hotel with spa access',
        'Gornergrat & Matterhorn Glacier Paradise passes',
        'Half-day certified mountain guide',
        'Swiss Transfer Ticket from Zurich/Geneva',
      ],
      exclusions: ['Equipment rental', 'International flights', 'Mid-day alpine lunches'],
      availableDates: [
        { startDate: new Date('2027-02-14'), endDate: new Date('2027-02-17'), spotsAvailable: 4 },
      ],
      images: [
        'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      providerId: partnerOne._id,
      destinationId: lisbon._id,
      title: 'Lisbon Tiles, Tramways & Sintra Coast Retreat',
      type: 'Hotel Stay',
      description:
        'Stay in a restored 19th-century townhouse in PrÃ­ncipe Real with curated neighbourhood culinary walks, evening Fado tickets, and a guided day trip to Sintraâ€™s palaces.',
      durationDays: 4,
      price: 980,
      capacity: 14,
      status: 'Available',
      inclusions: [
        '3 nights boutique heritage stay with daily breakfast',
        'Guided Alfama & Baixa culinary tasting walk',
        'Sintra & Cabo da Roca coastal day excursion',
      ],
      exclusions: ['Airfare', 'City tourist tax', 'Dinners'],
      availableDates: [
        { startDate: new Date('2027-05-18'), endDate: new Date('2027-05-21'), spotsAvailable: 12 },
      ],
      images: [
        'https://images.unsplash.com/photo-1585208798174-6cedd86e019a?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      providerId: partnerOne._id,
      destinationId: banff._id,
      title: 'Canadian Rockies Lake & Canyon Explorer',
      type: 'Tour Package',
      description:
        'Guided small-group journey across Lake Louise, Moraine Lake, and the Icefields Parkway with lakeside lodge stays and sunrise photography stops.',
      durationDays: 5,
      price: 1790,
      capacity: 10,
      status: 'Available',
      inclusions: [
        '4 nights mountain lodge stay',
        'Parks Canada discovery pass',
        'Athabasca Glacier ice explorer excursion',
        'Small-group luxury van transport from Calgary',
      ],
      exclusions: ['Flights to Calgary', 'Meals not listed'],
      availableDates: [
        { startDate: new Date('2027-07-20'), endDate: new Date('2027-07-24'), spotsAvailable: 8 },
      ],
      images: [
        'https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      providerId: partnerTwo._id,
      destinationId: bali._id,
      title: 'Ubud Rice Terraces & Uluwatu Surf Sanctuary',
      type: 'Activity',
      description:
        'A balanced 6-day retreat combining Ubudâ€™s jungle wellness pavilions, guided sunrise Mount Batur trek, and coastal cliff sunsets in Uluwatu.',
      durationDays: 6,
      price: 920,
      capacity: 16,
      status: 'Available',
      inclusions: [
        '5 nights eco-villa accommodation',
        'Sunrise Mount Batur guided trek with breakfast',
        'Traditional Balinese purification & cooking workshop',
        'Private driver transfers across Bali',
      ],
      exclusions: ['Flights to Denpasar', 'Surfboard rental', 'Spa add-ons'],
      availableDates: [
        { startDate: new Date('2027-08-03'), endDate: new Date('2027-08-08'), spotsAvailable: 14 },
      ],
      images: [
        'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      providerId: partnerOne._id,
      destinationId: patagonia._id,
      title: 'Fitz Roy & Southern Ice Field Trekking Week',
      type: 'Expedition',
      description:
        'Seven days of guided day-hikes from El ChaltÃ©n combined with Perito Moreno glacier walkways and warm estancia hospitality.',
      durationDays: 7,
      price: 2390,
      capacity: 8,
      status: 'Available',
      inclusions: [
        '6 nights mountain inn & estancia stays',
        'Certified Patagonian trekking guide',
        'National park entry & glacier ferry tickets',
        'Daily trail lunches',
      ],
      exclusions: ['Domestic flights to El Calafate', 'Technical trekking gear'],
      availableDates: [
        { startDate: new Date('2027-01-12'), endDate: new Date('2027-01-18'), spotsAvailable: 6 },
      ],
      images: [
        'https://images.unsplash.com/photo-1518182170546-07661fd94144?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      providerId: partnerTwo._id,
      destinationId: petra._id,
      title: 'Petra by Candlelight & Wadi Rum Desert Camp',
      type: 'Tour Package',
      description:
        'Traverse Jordanâ€™s ancient caravan trail from Amman to the rose-red city of Petra, followed by a 4x4 desert expedition and luxury Bedouin camp in Wadi Rum.',
      durationDays: 5,
      price: 1540,
      capacity: 12,
      status: 'Available',
      inclusions: [
        '4 nights boutique hotels & Wadi Rum dome camp',
        'Jordan Pass & Petra multi-day entry',
        '4x4 Bedouin desert tour & stargazing session',
        'Private air-conditioned transport',
      ],
      exclusions: ['International flights', 'Gratuities'],
      availableDates: [
        { startDate: new Date('2027-04-02'), endDate: new Date('2027-04-06'), spotsAvailable: 9 },
      ],
      images: [
        'https://images.unsplash.com/photo-1579606032821-4e6161c81bd3?auto=format&fit=crop&w=1200&q=80',
      ],
    },
  ]);

  const [kyotoPkg, amalfiPkg, zermattPkg, lisbonPkg] = packages;

  console.log('Seeding sample trip & day-wise itinerary...');
  const sampleTrip = await Trip.create({
    userId: travellerOne._id,
    title: 'Spring Cherry Blossom & Heritage Week',
    destinationId: kyoto._id,
    startDate: new Date('2027-04-10'),
    endDate: new Date('2027-04-13'),
    travellers: 2,
    budget: 3600,
    status: 'Upcoming',
    preferences: {
      pace: 'Balanced',
      accommodation: 'Traditional Ryokan',
      interests: ['Architecture', 'Gardens', 'Local Cuisine'],
      notes: 'Early starts for quiet shrine photography before tour buses arrive.',
    },
  });

  await ItineraryItem.insertMany([
    {
      tripId: sampleTrip._id,
      dayNumber: 1,
      time: '07:00',
      title: 'Sunrise Walk at Fushimi Inari Taisha',
      location: 'Fushimi Ward, Kyoto',
      category: 'Sightseeing',
      description: 'Hike the lower and mid-mountain vermilion torii gate trails while light filters through cedar trees.',
      notes: 'Carry comfortable walking shoes and coins for shrine offerings.',
      order: 0,
    },
    {
      tripId: sampleTrip._id,
      dayNumber: 1,
      time: '12:30',
      title: 'Nishiki Market Tasting Lunch',
      location: 'Nakagyo Ward',
      category: 'Dining',
      description: 'Sample sesame tofu, yuba skewers, and roasted hojicha sweets along the covered market arcade.',
      notes: 'Cash recommended for small stalls.',
      order: 1,
    },
    {
      tripId: sampleTrip._id,
      dayNumber: 1,
      time: '16:00',
      title: 'Check-in at Ryokan & Cedar Bath',
      location: 'Higashiyama',
      category: 'Stay',
      description: 'Settle into tatami suite overlooking the courtyard garden.',
      notes: 'Reservation ref #RYO-408.',
      order: 2,
    },
    {
      tripId: sampleTrip._id,
      dayNumber: 2,
      time: '08:00',
      title: 'Arashiyama Bamboo Grove & Tenryu-ji',
      location: 'Ukyo Ward',
      category: 'Sightseeing',
      description: 'Morning stroll through bamboo paths followed by Tenryu-ji Sogenchi Pond Garden.',
      notes: 'Book river boat ride near Togetsukyo Bridge if weather is clear.',
      order: 0,
    },
    {
      tripId: sampleTrip._id,
      dayNumber: 2,
      time: '15:00',
      title: 'Private Matcha Tea Ceremony',
      location: 'Uji District',
      category: 'Activity',
      description: 'Guided preparation of ceremonial grade Uji matcha with seasonal wagashi.',
      notes: 'Included with partner experience.',
      order: 1,
    },
  ]);

  console.log('Seeding bookings (Completed, Confirmed, Pending) & verified reviews...');
  const completedBookingOne = await Booking.create({
    userId: travellerOne._id,
    packageId: kyotoPkg._id,
    providerId: partnerTwo._id,
    startDate: new Date('2026-04-04'),
    endDate: new Date('2026-04-08'),
    travellers: 2,
    travellerDetails: [
      { name: 'Aarav Mehta', age: 31, email: 'traveller@tripora.com' },
      { name: 'Meera Mehta', age: 29, email: 'meera@example.com' },
    ],
    specialRequests: 'Vegetarian kaiseki option preferred.',
    unitPrice: kyotoPkg.price,
    total: kyotoPkg.price * 2,
    status: 'Completed',
    paymentStatus: 'Successful',
    paymentMethod: 'Mock Card',
    transactionId: 'PAY-SEED-9012A',
    bookingRef: 'TRP-2026-8410A',
    statusNote: 'Trip completed successfully.',
  });

  const completedBookingTwo = await Booking.create({
    userId: travellerTwo._id,
    packageId: amalfiPkg._id,
    providerId: partnerOne._id,
    startDate: new Date('2026-06-10'),
    endDate: new Date('2026-06-15'),
    travellers: 2,
    travellerDetails: [
      { name: 'Clara Lindqvist', age: 34, email: 'clara@tripora.com' },
      { name: 'Erik Lindqvist', age: 36, email: 'erik@example.com' },
    ],
    unitPrice: amalfiPkg.price,
    total: amalfiPkg.price * 2,
    status: 'Completed',
    paymentStatus: 'Successful',
    paymentMethod: 'Mock Card',
    transactionId: 'PAY-SEED-7721B',
    bookingRef: 'TRP-2026-5529B',
    statusNote: 'Completed summer departure.',
  });

  await Booking.create({
    userId: travellerOne._id,
    packageId: zermattPkg._id,
    providerId: partnerOne._id,
    startDate: new Date('2027-02-14'),
    endDate: new Date('2027-02-17'),
    travellers: 2,
    travellerDetails: [
      { name: 'Aarav Mehta', age: 31, email: 'traveller@tripora.com' },
      { name: 'Meera Mehta', age: 29, email: 'meera@example.com' },
    ],
    specialRequests: 'Upper floor chalet room facing the Matterhorn if available.',
    unitPrice: zermattPkg.price,
    total: zermattPkg.price * 2,
    status: 'Confirmed',
    paymentStatus: 'Successful',
    paymentMethod: 'Sandbox UPI',
    transactionId: 'PAY-SEED-3398C',
    bookingRef: 'TRP-2026-9931C',
    statusNote: 'Confirmed by Alpine & Coast Expeditions.',
  });

  await Booking.create({
    userId: travellerOne._id,
    packageId: lisbonPkg._id,
    providerId: partnerOne._id,
    startDate: new Date('2027-05-18'),
    endDate: new Date('2027-05-21'),
    travellers: 2,
    travellerDetails: [
      { name: 'Aarav Mehta', age: 31, email: 'traveller@tripora.com' },
      { name: 'Meera Mehta', age: 29, email: 'meera@example.com' },
    ],
    unitPrice: lisbonPkg.price,
    total: lisbonPkg.price * 2,
    status: 'Pending',
    paymentStatus: 'Successful',
    paymentMethod: 'Mock Card',
    transactionId: 'PAY-SEED-4410D',
    bookingRef: 'TRP-2026-4410D',
    statusNote: 'Mock payment successful. Awaiting Travel Partner confirmation.',
  });

  await Review.insertMany([
    {
      userId: travellerOne._id,
      packageId: kyotoPkg._id,
      destinationId: kyoto._id,
      bookingId: completedBookingOne._id,
      rating: 5,
      title: 'Thoughtfully paced shrines and unforgettable hospitality',
      comment:
        'Our guide timed every temple visit before the crowds arrived. The Uji tea workshop and our quiet ryokan in Higashiyama made Kyoto feel deeply personal.',
    },
    {
      userId: travellerTwo._id,
      packageId: amalfiPkg._id,
      destinationId: amalfi._id,
      bookingId: completedBookingTwo._id,
      rating: 5,
      title: 'Seamless coastal logistics and an extraordinary boat day',
      comment:
        'Travelling between Positano and Ravello was effortless with private transfers already arranged. The lemon grove lunch above the sea was the highlight of our summer.',
    },
  ]);

  console.log('Tripora database seeded successfully!');
  console.log('Demo Accounts (password for all: Password123!):');
  console.log('  Admin:     admin@tripora.com');
  console.log('  Partner:   partner@tripora.com');
  console.log('  Traveller: traveller@tripora.com');

}

const globalForSeed = globalThis;

export async function seedIfEmpty() {
  if (globalForSeed._triporaSeeded) return;
  if (!globalForSeed._triporaSeedPromise) {
    globalForSeed._triporaSeedPromise = (async () => {
      const [userCount, destCount] = await Promise.all([
        User.estimatedDocumentCount(),
        Destination.estimatedDocumentCount(),
      ]);
      if (userCount === 0 && destCount === 0) {
        try {
          await seedInitialData();
        } catch (err) {
          if (err?.code !== 11000) throw err;
        }
      }
      globalForSeed._triporaSeeded = true;
    })().catch((err) => {
      globalForSeed._triporaSeedPromise = null;
      throw err;
    });
  }
  await globalForSeed._triporaSeedPromise;
}
