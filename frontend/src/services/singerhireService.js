import { SINGERS } from '../data/singers';
import {
  getStoredSession,
  getStoredUsers,
  saveStoredUser,
  setStoredSession,
} from '../utils/auth';
import { getFavouriteIds, toggleFavouriteId } from '../utils/favourites';
import {
  cancelUserRequest,
  createHiringRequest,
  getSingerRequests,
  getUserRequests,
  updateRequestBySinger,
} from '../utils/hiringRequests';
import {
  getSingerReviews,
  getUserReviews,
  saveUserReview,
} from '../utils/reviews';
import {
  getAllRequestsForAdmin,
  getAllSingersForAdmin,
  getAllUsersForAdmin,
  getCategories,
  moderateReview,
  saveCategories,
  toggleUserAccountStatus,
  updateRequestByAdmin,
  updateSingerStatusByAdmin,
} from '../utils/adminData';
import { getPublicSingerOverrides } from '../utils/singerData';

const DEMO_DATA_KEYS = [
  'singerhire_users',
  'singerhire_singer_profile',
  'singerhire_singer_profiles_map',
  'singerhire_singer_portfolios',
  'singerhire_singer_services',
  'singerhire_singer_availability',
  'singerhire_singer_settings',
  'singerhire_requests',
  'singerhire_user_reviews',
  'singerhire_user_profiles',
  'singerhire_user_settings',
  'singerhire_support_tickets',
  'singerhire_favourites',
  'singerhire_categories',
  'singerhire_cms',
  'singerhire_platform_settings',
  'singerhire_review_moderation',
];

export const singerhireService = {
  auth: {
    getSession: getStoredSession,
    setSession: setStoredSession,
    getUsers: getStoredUsers,
    saveUser: saveStoredUser,
  },
  singers: {
    getAll: () =>
      SINGERS.map((s) => {
        const overrides = getPublicSingerOverrides(s.id);
        return overrides
          ? {
              ...s,
              ...Object.fromEntries(
                Object.entries(overrides).filter(([, v]) => v !== undefined)
              ),
            }
          : s;
      }),
    getById: (id) => {
      const base = SINGERS.find((s) => s.id === id);
      if (!base) return null;
      const overrides = getPublicSingerOverrides(id);
      return {
        ...base,
        ...Object.fromEntries(
          Object.entries(overrides || {}).filter(([, v]) => v !== undefined)
        ),
      };
    },
  },
  favourites: {
    getAll: getFavouriteIds,
    toggle: toggleFavouriteId,
  },
  hiring: {
    createRequest: createHiringRequest,
    getUserRequests,
    getSingerRequests,
    cancelUserRequest,
    updateBySinger: updateRequestBySinger,
  },
  reviews: {
    getUserReviews,
    getSingerReviews,
    submitReview: saveUserReview,
  },
  categories: {
    getAll: getCategories,
    saveAll: saveCategories,
  },
  admin: {
    getUsers: getAllUsersForAdmin,
    toggleUserStatus: toggleUserAccountStatus,
    getSingers: getAllSingersForAdmin,
    updateSingerStatus: updateSingerStatusByAdmin,
    getRequests: getAllRequestsForAdmin,
    updateRequestStatus: updateRequestByAdmin,
    moderateReview,
  },
  resetDemoData: () => {
    try {
      DEMO_DATA_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch {
      // ignore storage errors
    }
  },
};
