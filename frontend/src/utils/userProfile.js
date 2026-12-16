const PROFILE_KEY = 'singerhire_user_profiles';
const SETTINGS_KEY = 'singerhire_user_settings';
const SUPPORT_KEY = 'singerhire_support_tickets';

export function getUserProfile(user) {
  if (!user?.id) return null;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return (
      map[user.id] || {
        name: user.name || '',
        email: user.email || '',
        mobile: user.mobile || '',
        city: user.city || '',
        preferredGenre: 'Bollywood',
        bio: '',
        photoUrl: '',
        photoName: '',
      }
    );
  } catch {
    return null;
  }
}

export function saveUserProfile(userId, profileData) {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[userId] = profileData;
    localStorage.setItem(PROFILE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getUserSettings(userId) {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return (
      map[userId] || {
        requestUpdates: true,
        platformAnnouncements: true,
        deactivated: false,
      }
    );
  } catch {
    return { requestUpdates: true, platformAnnouncements: true, deactivated: false };
  }
}

export function saveUserSettings(userId, settings) {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[userId] = settings;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getSupportTickets(userId) {
  try {
    const raw = localStorage.getItem(SUPPORT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return list.filter((t) => !userId || t.userId === userId);
  } catch {
    return [];
  }
}

export function getSupportTicketById(userId, ticketId) {
  return getSupportTickets(userId).find((t) => t.id === ticketId) || null;
}

export function saveSupportTicket(userId, ticket) {
  try {
    const raw = localStorage.getItem(SUPPORT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const created = {
      id: `sup-${Date.now()}`,
      reference: `SUP-${Math.floor(100 + Math.random() * 900)}`,
      status: 'Open',
      userId,
      ...ticket,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [created, ...list];
    localStorage.setItem(SUPPORT_KEY, JSON.stringify(next));
    return created;
  } catch {
    return null;
  }
}
