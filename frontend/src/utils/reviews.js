const STORAGE_KEY = 'singerhire_user_reviews';

function getAllReviews() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAllReviews(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function getUserReviews(userId) {
  if (!userId) return [];
  return getAllReviews().filter((r) => r.userId === userId);
}

export function saveUserReview(userId, reviewData) {
  const all = getAllReviews();
  const existingIndex = all.findIndex(
    (r) => r.userId === userId && r.requestId === reviewData.requestId
  );

  if (existingIndex >= 0) {
    const updated = {
      ...all[existingIndex],
      rating: reviewData.rating,
      feedback: reviewData.feedback,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const next = [...all];
    next[existingIndex] = updated;
    saveAllReviews(next);
    return updated;
  }

  const created = {
    id: `rev-${Date.now()}`,
    userId,
    ...reviewData,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  saveAllReviews([created, ...all]);
  return created;
}

export function deleteUserReview(userId, reviewId) {
  const all = getAllReviews();
  const next = all.filter((r) => !(r.userId === userId && r.id === reviewId));
  saveAllReviews(next);
  return next.filter((r) => r.userId === userId);
}

export function getSingerReviews(singerProfileId) {
  if (!singerProfileId) return [];
  return getAllReviews().filter((r) => r.singerId === singerProfileId);
}
