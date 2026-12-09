const STORAGE_KEY = 'singerhire_requests';

const SEED_REQUESTS = [
  {
    id: 'req-1001',
    reference: 'SH-2026-1001',
    userId: 'u-1',
    singerId: 'aarav-mehta',
    singerName: 'Aarav Mehta',
    singerCity: 'Mumbai',
    eventType: 'Wedding',
    eventDate: '2026-12-22',
    startTime: '19:30',
    duration: '3 hours',
    venueName: 'Taj Lands End',
    city: 'Mumbai',
    venueAddress: 'Bandstand, Bandra West, Mumbai',
    expectedAudience: '250',
    budgetRange: '₹50,000 - ₹75,000',
    requiredLanguage: 'Hindi, Punjabi',
    specialRequirements: 'Acoustic + Sangeet medley',
    contactDetails: 'Priya Patel • 9876543210',
    status: 'Accepted',
    submittedAt: '2026-12-05',
  },
  {
    id: 'req-1002',
    reference: 'SH-2026-1002',
    userId: 'u-1',
    singerId: 'neha-sharma',
    singerName: 'Neha Sharma',
    singerCity: 'Delhi',
    eventType: 'Private Party',
    eventDate: '2026-11-20',
    startTime: '20:00',
    duration: '2 hours',
    venueName: 'The Imperial',
    city: 'Delhi',
    venueAddress: 'Janpath, Connaught Place, New Delhi',
    expectedAudience: '80',
    budgetRange: '₹25,000 - ₹40,000',
    requiredLanguage: 'Hindi, Urdu',
    specialRequirements: 'Sufi Mehfil setup',
    contactDetails: 'Priya Patel • 9876543210',
    status: 'Completed',
    submittedAt: '2026-11-01',
  },
];

function getAllRequests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_REQUESTS));
    return SEED_REQUESTS;
  } catch {
    return SEED_REQUESTS;
  }
}

function saveAllRequests(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function getUserRequests(userId) {
  if (!userId) return [];
  return getAllRequests().filter((r) => r.userId === userId);
}

export function getUserRequestById(userId, requestId) {
  return getUserRequests(userId).find((r) => r.id === requestId) || null;
}

export function createHiringRequest(userId, payload) {
  const all = getAllRequests();
  const num = 1000 + all.length + 1;
  const newReq = {
    id: `req-${Date.now()}`,
    reference: `SH-2026-${num}`,
    userId,
    ...payload,
    status: 'Pending',
    submittedAt: new Date().toISOString().slice(0, 10),
  };
  saveAllRequests([newReq, ...all]);
  return newReq;
}

export function cancelUserRequest(userId, requestId, reason) {
  const all = getAllRequests();
  const next = all.map((r) =>
    r.id === requestId && r.userId === userId
      ? { ...r, status: 'Cancelled', cancellationReason: reason }
      : r
  );
  saveAllRequests(next);
  return next.find((r) => r.id === requestId) || null;
}

export function resolveSingerProfileId(user) {
  if (!user) return '';
  if (user.id === 's-1' || user.email === 'singer@singerhire.com') {
    return 'aarav-mehta';
  }
  return user.id;
}

export function getSingerRequests(singerProfileId) {
  if (!singerProfileId) return [];
  return getAllRequests().filter((r) => r.singerId === singerProfileId);
}

export function updateRequestBySinger(singerProfileId, requestId, updates) {
  const all = getAllRequests();
  const next = all.map((r) =>
    r.id === requestId && r.singerId === singerProfileId
      ? { ...r, ...updates }
      : r
  );
  saveAllRequests(next);
  return next.find((r) => r.id === requestId) || null;
}
