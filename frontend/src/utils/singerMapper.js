export function normalizePublicSinger(s) {
  if (!s) return null;
  return {
    id: String(s.id),
    name: s.name || s.stageName || 'Singer',
    city: s.city || '',
    genres: Array.isArray(s.genres) ? s.genres : [],
    languages: Array.isArray(s.languages) ? s.languages : [],
    eventTypes: Array.isArray(s.eventTypes) ? s.eventTypes : [],
    experience: Number(s.experience ?? s.experienceYears ?? 0),
    experienceYears: Number(s.experienceYears ?? s.experience ?? 0),
    startingFee: Number(s.startingFee ?? s.startingPrice ?? 0),
    rating: Number(s.rating || 0),
    reviewCount: Number(s.reviewCount || 0),
    verified: Boolean(s.verified),
    availability: s.availability || 'Available',
    bio: s.bio || '',
    image: s.image || s.avatar || '',
    avatar: s.avatar || s.image || '',
    portfolio: Array.isArray(s.portfolio) ? s.portfolio : [],
    services: Array.isArray(s.services) ? s.services : [],
    reviews: Array.isArray(s.reviews) ? s.reviews : [],
    performanceType: s.performanceType || 'Solo',
    pricingUnit: s.pricingUnit || 'Per Event',
    serviceDescription: s.serviceDescription || '',
  };
}
