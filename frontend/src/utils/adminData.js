import { AUTH_KEYS, getStoredUsers } from './auth';
import { SINGERS } from '../data/singers';

const KEYS = {
  CATEGORIES: 'singerhire_categories',
  CMS: 'singerhire_cms',
  PLATFORM_SETTINGS: 'singerhire_platform_settings',
  REVIEW_MODERATION: 'singerhire_review_moderation',
  ADMIN_PROFILES: 'singerhire_admin_profiles',
};

const DEFAULT_CATEGORIES = [
  { id: 'cat-1', name: 'Playback', type: 'Genre', active: true },
  { id: 'cat-2', name: 'Sufi', type: 'Genre', active: true },
  { id: 'cat-3', name: 'Classical', type: 'Genre', active: true },
  { id: 'cat-4', name: 'Wedding', type: 'Event Type', active: true },
  { id: 'cat-5', name: 'Corporate', type: 'Event Type', active: true },
  { id: 'cat-6', name: 'Mumbai', type: 'City', active: true },
  { id: 'cat-7', name: 'Delhi', type: 'City', active: true },
  { id: 'cat-8', name: 'Hindi', type: 'Language', active: true },
];

const DEFAULT_CMS = {
  heroHeadline: 'Book Verified Live Singers for Unforgettable Events',
  aboutIntro: 'Connecting event hosts with verified live singers across India.',
  contactEmail: 'hello@singerhire.com',
  contactPhone: '+91 98765 43210',
  featuredSingerIds: ['aarav-mehta', 'neha-sharma', 'rohan-verma', 'kavya-nair'],
};

const DEFAULT_PLATFORM_SETTINGS = {
  platformName: 'SingerHire',
  supportEmail: 'support@singerhire.com',
  instagram: 'https://instagram.com/singerhire',
  youtube: 'https://youtube.com/@singerhire',
};

export function getAllUsersForAdmin() {
  return getStoredUsers().map((u) => ({
    ...u,
    status: u.accountStatus || 'Active',
    registeredAt: u.registeredAt || '2026-11-15',
  }));
}

export function toggleUserAccountStatus(userId) {
  const users = getStoredUsers();
  const next = users.map((u) =>
    u.id === userId
      ? {
          ...u,
          accountStatus:
            (u.accountStatus || 'Active') === 'Active' ? 'Inactive' : 'Active',
        }
      : u
  );
  try {
    localStorage.setItem(AUTH_KEYS.USERS, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function getAllRequestsForAdmin() {
  try {
    const raw = localStorage.getItem('singerhire_requests');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function updateRequestByAdmin(requestId, status, reason) {
  const all = getAllRequestsForAdmin();
  const next = all.map((r) =>
    r.id === requestId
      ? {
          ...r,
          status,
          adminReason: reason,
          auditLog: [
            ...(r.auditLog || []),
            {
              action: `Status changed to ${status}`,
              reason,
              at: new Date().toISOString().slice(0, 10),
            },
          ],
        }
      : r
  );
  try {
    localStorage.setItem('singerhire_requests', JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function getAllSingersForAdmin() {
  let profileMap = {};
  try {
    const raw = localStorage.getItem('singerhire_singer_profiles_map');
    profileMap = raw ? JSON.parse(raw) : {};
  } catch {
    profileMap = {};
  }

  return SINGERS.map((s) => {
    const key = s.id === 'aarav-mehta' ? 's-1' : s.id;
    const saved = profileMap[key] || profileMap[s.id];
    return {
      ...s,
      status: saved?.status || (s.verified ? 'Approved' : 'Pending'),
      adminReason: saved?.adminReason || '',
      registeredAt: '2026-10-12',
    };
  });
}

export function updateSingerStatusByAdmin(singerId, status, reason = '') {
  const key = singerId === 'aarav-mehta' ? 's-1' : singerId;
  try {
    const raw = localStorage.getItem('singerhire_singer_profiles_map');
    const map = raw ? JSON.parse(raw) : {};
    map[key] = { ...(map[key] || {}), status, adminReason: reason };
    localStorage.setItem('singerhire_singer_profiles_map', JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getCategories() {
  try {
    const raw = localStorage.getItem(KEYS.CATEGORIES);
    if (raw) return JSON.parse(raw);
    localStorage.setItem(KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
    return DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export function saveCategories(list) {
  try {
    localStorage.setItem(KEYS.CATEGORIES, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function getAllReviewsForAdmin() {
  let userReviews = [];
  let modMap = {};
  try {
    userReviews = JSON.parse(localStorage.getItem('singerhire_user_reviews') || '[]');
    modMap = JSON.parse(localStorage.getItem(KEYS.REVIEW_MODERATION) || '{}');
  } catch {
    userReviews = [];
  }
  return userReviews.map((r) => ({
    ...r,
    moderationStatus: modMap[r.id]?.status || 'Approved',
    moderationReason: modMap[r.id]?.reason || '',
  }));
}

export function moderateReview(reviewId, status, reason = '') {
  try {
    const modMap = JSON.parse(localStorage.getItem(KEYS.REVIEW_MODERATION) || '{}');
    modMap[reviewId] = { status, reason };
    localStorage.setItem(KEYS.REVIEW_MODERATION, JSON.stringify(modMap));
  } catch {
    // ignore storage errors
  }
}

export function getCmsData() {
  try {
    const raw = localStorage.getItem(KEYS.CMS);
    return raw ? JSON.parse(raw) : DEFAULT_CMS;
  } catch {
    return DEFAULT_CMS;
  }
}

export function saveCmsData(data) {
  try {
    localStorage.setItem(KEYS.CMS, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function getPlatformSettings() {
  try {
    const raw = localStorage.getItem(KEYS.PLATFORM_SETTINGS);
    return raw ? JSON.parse(raw) : DEFAULT_PLATFORM_SETTINGS;
  } catch {
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export function savePlatformSettings(data) {
  try {
    localStorage.setItem(KEYS.PLATFORM_SETTINGS, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function getAdminProfile(user) {
  if (!user?.id) return null;
  try {
    const raw = localStorage.getItem(KEYS.ADMIN_PROFILES);
    const map = raw ? JSON.parse(raw) : {};
    return (
      map[user.id] || {
        name: user.name || 'Admin User',
        email: user.email || 'admin@singerhire.com',
        mobile: user.mobile || '9876543212',
        department: 'Platform Operations',
        photoUrl: '',
        photoName: '',
      }
    );
  } catch {
    return null;
  }
}

export function saveAdminProfile(adminId, data) {
  try {
    const raw = localStorage.getItem(KEYS.ADMIN_PROFILES);
    const map = raw ? JSON.parse(raw) : {};
    map[adminId] = data;
    localStorage.setItem(KEYS.ADMIN_PROFILES, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}
