const KEYS = {
  PROFILES: 'singerhire_singer_profiles_map',
  PORTFOLIO: 'singerhire_singer_portfolios',
  SERVICES: 'singerhire_singer_services',
  AVAILABILITY: 'singerhire_singer_availability',
  SETTINGS: 'singerhire_singer_settings',
};

function readMap(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeMap(key, map) {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getSingerProfileData(user) {
  if (!user?.id) return null;
  const map = readMap(KEYS.PROFILES);
  return (
    map[user.id] || {
      stageName: user.name || 'Aarav Mehta',
      city: user.city || 'Mumbai',
      bio: 'Versatile live & playback vocalist performing at weddings, corporate events, and concerts.',
      genres: ['Playback', 'Bollywood'],
      languages: ['Hindi', 'English'],
      experience: '8',
      instruments: 'Acoustic Guitar, Harmonium',
      performanceStyles: 'Live Band, Unplugged',
      format: 'Solo & Band',
      specialSkills: 'Crowd engagement, Multilingual medleys',
      socialLink: 'https://instagram.com/aaravmehta',
      musicLink: '',
      videoLink: '',
      photoUrl: '',
      coverUrl: '',
      photoName: '',
      coverName: '',
      profileViews: 1840,
      status: user.status || 'Approved',
    }
  );
}

export function saveSingerProfileData(singerId, data) {
  const map = readMap(KEYS.PROFILES);
  map[singerId] = data;
  writeMap(KEYS.PROFILES, map);
}

export function getPublicSingerOverrides(profileId) {
  if (!profileId) return null;
  const map = readMap(KEYS.PROFILES);
  const key = profileId === 'aarav-mehta' ? 's-1' : profileId;
  const saved = map[key] || map[profileId];
  if (!saved) return null;
  return {
    name: saved.stageName || undefined,
    city: saved.city || undefined,
    bio: saved.bio || undefined,
    genres: Array.isArray(saved.genres) && saved.genres.length > 0 ? saved.genres : undefined,
    languages: Array.isArray(saved.languages) && saved.languages.length > 0 ? saved.languages : undefined,
    experienceYears: saved.experience ? Number(saved.experience) : undefined,
    avatar: saved.photoUrl || undefined,
    coverImage: saved.coverUrl || undefined,
  };
}

export function getSingerPortfolio(singerId) {
  const map = readMap(KEYS.PORTFOLIO);
  return (
    map[singerId] || [
      {
        id: 'pf-1',
        type: 'Video',
        title: 'Sangeet Live Medley',
        description: 'High-energy Bollywood wedding performance.',
        url: 'https://example.com/sangeet-medley',
        featured: true,
      },
      {
        id: 'pf-2',
        type: 'Audio',
        title: 'Unplugged Sufi Session',
        description: 'Acoustic studio recording.',
        url: 'https://example.com/sufi-session',
        featured: false,
      },
    ]
  );
}

export function saveSingerPortfolio(singerId, items) {
  const map = readMap(KEYS.PORTFOLIO);
  map[singerId] = items;
  writeMap(KEYS.PORTFOLIO, map);
}

export function getSingerServices(singerId) {
  const map = readMap(KEYS.SERVICES);
  return (
    map[singerId] || [
      {
        id: 'srv-1',
        title: 'Acoustic Solo Set',
        category: 'Private Party',
        description: '90-minute unplugged acoustic performance.',
        duration: '90 mins',
        format: 'Solo',
        price: 25000,
        unit: 'Per Event',
      },
      {
        id: 'srv-2',
        title: 'Grand Wedding Live Band',
        category: 'Wedding',
        description: 'Full 4-piece live band for Sangeet or Reception.',
        duration: '2.5 hours',
        format: 'Band',
        price: 65000,
        unit: 'Per Event',
      },
    ]
  );
}

export function saveSingerServices(singerId, services) {
  const map = readMap(KEYS.SERVICES);
  map[singerId] = services;
  writeMap(KEYS.SERVICES, map);
}

export function getSingerAvailability(singerId) {
  const map = readMap(KEYS.AVAILABILITY);
  return map[singerId] || {};
}

export function saveSingerAvailability(singerId, datesMap) {
  const map = readMap(KEYS.AVAILABILITY);
  map[singerId] = datesMap;
  writeMap(KEYS.AVAILABILITY, map);
}

export function getSingerSettings(singerId) {
  const map = readMap(KEYS.SETTINGS);
  return (
    map[singerId] || {
      enquiryAlerts: true,
      bookingReminders: true,
      platformUpdates: false,
    }
  );
}

export function saveSingerSettings(singerId, settings) {
  const map = readMap(KEYS.SETTINGS);
  map[singerId] = settings;
  writeMap(KEYS.SETTINGS, map);
}

export function calculateProfileCompletion(profile) {
  if (!profile) return { percentage: 0, completed: 0, total: 12 };
  const checks = [
    Boolean(profile.stageName?.trim()),
    Boolean(profile.city?.trim()),
    Boolean(profile.bio?.trim()),
    Array.isArray(profile.genres) && profile.genres.length > 0,
    Array.isArray(profile.languages) && profile.languages.length > 0,
    Boolean(String(profile.experience || '').trim()),
    Boolean(profile.instruments?.trim()),
    Boolean(profile.performanceStyles?.trim()),
    Boolean(profile.specialSkills?.trim()),
    Boolean(profile.socialLink?.trim()),
    Boolean(profile.photoUrl?.trim() || profile.photoName?.trim()),
    Boolean(profile.coverUrl?.trim() || profile.coverName?.trim()),
  ];
  const completed = checks.filter(Boolean).length;
  const total = checks.length;
  return {
    percentage: Math.round((completed / total) * 100),
    completed,
    total,
  };
}
