import { Router } from 'express';
import { getPool } from '../config/db.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import { compressImageOrPassthrough } from '../services/imageCompressionService.js';

function parseJsonArr(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatDateOnly(val) {
  if (!val) return '';
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

export function createPublicSingersRouter(dbPoolGetter = getPool) {
  const router = Router();

  // List approved MySQL singers with live aggregate ratings
  router.get('/', async (_req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        `SELECT u.id AS user_id, u.name AS full_name, u.city,
                us.photo_url,
                sp.id AS profile_id, sp.stage_name, sp.primary_genre,
                sp.additional_genres, sp.languages, sp.performance_type,
                sp.experience_years, sp.bio, sp.location, sp.social_link,
                sp.event_types, sp.starting_price, sp.pricing_unit,
                sp.service_description, sp.cover_url, sp.approval_status,
                COALESCE(AVG(r.rating), 0) AS avg_rating,
                COUNT(r.id) AS review_count
         FROM users u
         INNER JOIN singer_profiles sp ON sp.user_id = u.id
         LEFT JOIN user_settings us ON us.user_id = u.id
         LEFT JOIN reviews r
           ON (r.singer_user_id = u.id OR r.singer_key = CAST(u.id AS CHAR))
           AND r.moderation_status = 'Visible'
         WHERE u.role = 'singer' AND u.account_status = 'Active' AND sp.approval_status = 'Approved'
         GROUP BY u.id, sp.id, us.photo_url
         ORDER BY u.created_at DESC`
      );
      const singers = rows.map((row) => ({
        id: String(row.user_id),
        userId: row.user_id,
        name: row.stage_name || row.full_name,
        stageName: row.stage_name || row.full_name,
        city: row.city,
        genres: [row.primary_genre, ...parseJsonArr(row.additional_genres)].filter(Boolean),
        languages: parseJsonArr(row.languages),
        performanceType: row.performance_type || 'Solo',
        experience: Number(row.experience_years || 0),
        bio: row.bio || '',
        location: row.location || '',
        socialLink: row.social_link || '',
        eventTypes: parseJsonArr(row.event_types),
        startingPrice: Number(row.starting_price || 0),
        pricingUnit: row.pricing_unit || 'Per Event',
        serviceDescription: row.service_description || '',
        photoUrl: row.photo_url || '',
        avatar: row.photo_url || '',
        image: row.photo_url || '',
        coverUrl: row.cover_url || '',
        verified: true,
        rating: Number(Number(row.avg_rating || 0).toFixed(1)),
        reviewCount: Number(row.review_count || 0),
      }));
      return res.status(200).json({ ok: true, singers });
    } catch (err) {
      return next(err);
    }
  });

  // Public singer detail (portfolio, services, visible reviews, blocked dates)
  router.get('/:singerKey', async (req, res, next) => {
    try {
      const singerKey = String(req.params.singerKey || '').trim();
      const pool = dbPoolGetter();
      const numericId = Number(singerKey);

      let profile = null;
      if (Number.isInteger(numericId) && numericId > 0) {
        const [rows] = await pool.query(
          `SELECT u.id AS user_id, u.name AS full_name, u.city,
                  us.photo_url,
                  sp.stage_name, sp.primary_genre, sp.additional_genres,
                  sp.languages, sp.performance_type, sp.experience_years,
                  sp.bio, sp.location, sp.social_link, sp.event_types,
                  sp.starting_price, sp.pricing_unit, sp.service_description,
                  sp.cover_url, sp.approval_status
           FROM users u
           INNER JOIN singer_profiles sp ON sp.user_id = u.id
           LEFT JOIN user_settings us ON us.user_id = u.id
           WHERE u.id = ? AND u.role = 'singer' AND u.account_status = 'Active' AND sp.approval_status = 'Approved'
           LIMIT 1`,
          [numericId]
        );
        if (rows.length > 0) profile = rows[0];
      }

      const [reviews] = await pool.query(
        `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS reviewer_name, rus.photo_url AS reviewer_photo_url
         FROM reviews r
         INNER JOIN users u ON u.id = r.user_id
         LEFT JOIN user_settings rus ON rus.user_id = u.id
         WHERE (r.singer_key = ? OR (? IS NOT NULL AND r.singer_user_id = ?))
           AND r.moderation_status = 'Visible'
         ORDER BY r.created_at DESC`,
        [singerKey, profile ? profile.user_id : null, profile ? profile.user_id : null]
      );

      let portfolio = [];
      let services = [];
      let blockedDates = [];
      if (profile) {
        const [pRows] = await pool.query(
          'SELECT id, title, category, media_type, media_url, image_url, description, display_order FROM singer_portfolio WHERE singer_user_id = ? ORDER BY display_order ASC, id DESC',
          [profile.user_id]
        );
        const [sRows] = await pool.query(
          'SELECT id, title, description, price, duration, pricing_unit, included_gear FROM singer_services WHERE singer_user_id = ? ORDER BY id DESC',
          [profile.user_id]
        );
        const [aRows] = await pool.query(
          "SELECT event_date FROM singer_availability WHERE singer_user_id = ? AND status = 'Blocked'",
          [profile.user_id]
        );
        portfolio = pRows;
        services = sRows;
        blockedDates = aRows.map((a) => formatDateOnly(a.event_date));
      }

      const reviewCount = reviews.length;
      const avgRating =
        reviewCount > 0
          ? Number(
              (
                reviews.reduce((sum, r) => sum + Number(r.rating), 0) /
                reviewCount
              ).toFixed(1)
            )
          : 0;

      return res.status(200).json({
        ok: true,
        singer: profile
          ? {
              id: String(profile.user_id),
              name: profile.stage_name || profile.full_name,
              city: profile.city,
              genres: [
                profile.primary_genre,
                ...parseJsonArr(profile.additional_genres),
              ].filter(Boolean),
              languages: parseJsonArr(profile.languages),
              performanceType: profile.performance_type || 'Solo',
              experience: Number(profile.experience_years || 0),
              bio: profile.bio || '',
              location: profile.location || '',
              socialLink: profile.social_link || '',
              eventTypes: parseJsonArr(profile.event_types),
              startingPrice: Number(profile.starting_price || 0),
              pricingUnit: profile.pricing_unit || 'Per Event',
              serviceDescription: profile.service_description || '',
              photoUrl: profile.photo_url || '',
              avatar: profile.photo_url || '',
              image: profile.photo_url || '',
              coverUrl: profile.cover_url || '',
              coverImage: profile.cover_url || '',
              verified: true,
              rating: avgRating,
              reviewCount,
            }
          : null,
        portfolio,
        services,
        blockedDates,
        reviews: reviews.map((r) => ({
          id: r.id,
          rating: Number(r.rating),
          comment: r.comment,
          reviewerName: r.reviewer_name,
          reviewerPhotoUrl: r.reviewer_photo_url || '',
          createdAt: r.created_at,
        })),
        ratingSummary: { avgRating, reviewCount },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/settings', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        'SELECT email_notifications, sms_notifications, marketing_opt_in FROM user_settings WHERE user_id = ? LIMIT 1',
        [req.auth.user.id]
      );
      const r = rows[0] || {};
      return res.status(200).json({
        ok: true,
        settings: {
          emailAlerts: r.email_notifications !== 0,
          smsAlerts: r.sms_notifications !== 0,
          publicListing: r.marketing_opt_in !== 0,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/settings', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const b = req.body || {};
      await pool.query(
        `INSERT INTO user_settings (user_id, email_notifications, sms_notifications, marketing_opt_in)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           email_notifications = VALUES(email_notifications),
           sms_notifications = VALUES(sms_notifications),
           marketing_opt_in = VALUES(marketing_opt_in)`,
        [
          req.auth.user.id,
          b.emailAlerts === false ? 0 : 1,
          b.smsAlerts === false ? 0 : 1,
          b.publicListing === false ? 0 : 1,
        ]
      );
      return res.status(200).json({ ok: true, message: 'Singer settings saved.' });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

export function createSingerPanelRouter(dbPoolGetter = getPool) {
  const router = Router();
  const { authenticateJwt, requireActiveAccount, authorizeRoles } =
    createAuthMiddleware(dbPoolGetter);

  router.use(authenticateJwt, requireActiveAccount, authorizeRoles('singer'));

  // Own profile read/update (never allows changing approval_status)
  router.get('/profile', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        `SELECT u.id, u.name AS full_name, u.email, u.mobile, u.city,
                us.photo_url,
                sp.stage_name, sp.primary_genre, sp.additional_genres,
                sp.languages, sp.performance_type, sp.experience_years,
                sp.bio, sp.location, sp.social_link, sp.event_types,
                sp.starting_price, sp.pricing_unit, sp.service_description,
                sp.cover_url, sp.instruments, sp.performance_styles,
                sp.special_skills, sp.music_link, sp.video_link,
                sp.approval_status, sp.review_reason, sp.reviewed_at
         FROM users u
         INNER JOIN singer_profiles sp ON sp.user_id = u.id
         LEFT JOIN user_settings us ON us.user_id = u.id
         WHERE u.id = ? LIMIT 1`,
        [req.auth.user.id]
      );
      if (rows.length === 0) {
        return next(new AppError('Singer profile not found.', 404));
      }
      const r = rows[0];
      return res.status(200).json({
        ok: true,
        profile: {
          id: r.id,
          fullName: r.full_name,
          stageName: r.stage_name,
          email: r.email,
          mobile: r.mobile,
          city: r.city,
          primaryGenre: r.primary_genre,
          additionalGenres: parseJsonArr(r.additional_genres),
          languages: parseJsonArr(r.languages),
          performanceType: r.performance_type,
          experienceYears: Number(r.experience_years || 0),
          bio: r.bio || '',
          location: r.location || '',
          socialLink: r.social_link || '',
          eventTypes: parseJsonArr(r.event_types),
          startingPrice: Number(r.starting_price || 0),
          pricingUnit: r.pricing_unit || 'Per Event',
          serviceDescription: r.service_description || '',
          photoUrl: r.photo_url || '',
          coverUrl: r.cover_url || '',
          instruments: r.instruments || '',
          performanceStyles: r.performance_styles || '',
          specialSkills: r.special_skills || '',
          musicLink: r.music_link || '',
          videoLink: r.video_link || '',
          status: r.approval_status,
          reviewReason: r.review_reason || '',
          reviewedAt: r.reviewed_at || null,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/profile', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [existingRows] = await pool.query(
        `SELECT u.id, u.name AS full_name, u.email, u.mobile, u.city,
                us.photo_url,
                sp.stage_name, sp.primary_genre, sp.additional_genres,
                sp.languages, sp.performance_type, sp.experience_years,
                sp.bio, sp.location, sp.social_link, sp.event_types,
                sp.starting_price, sp.pricing_unit, sp.service_description,
                sp.cover_url, sp.instruments, sp.performance_styles,
                sp.special_skills, sp.music_link, sp.video_link,
                sp.approval_status, sp.review_reason, sp.reviewed_at
         FROM users u
         INNER JOIN singer_profiles sp ON sp.user_id = u.id
         LEFT JOIN user_settings us ON us.user_id = u.id
         WHERE u.id = ? LIMIT 1`,
        [req.auth.user.id]
      );
      if (existingRows.length === 0) {
        return next(new AppError('Singer profile not found.', 404));
      }
      const ex = existingRows[0];
      const b = req.body || {};

      const stageName =
        b.stageName !== undefined
          ? String(b.stageName || '').trim()
          : ex.stage_name || req.auth.user.name;
      const city =
        b.city !== undefined
          ? String(b.city || '').trim()
          : ex.city || req.auth.user.city;
      const primaryGenre =
        b.primaryGenre !== undefined
          ? String(b.primaryGenre || '').trim() || ex.primary_genre || 'Bollywood'
          : ex.primary_genre || 'Bollywood';
      const additionalGenres =
        b.additionalGenres !== undefined && Array.isArray(b.additionalGenres)
          ? b.additionalGenres
          : parseJsonArr(ex.additional_genres);
      const languages =
        b.languages !== undefined && Array.isArray(b.languages)
          ? b.languages
          : parseJsonArr(ex.languages);
      const performanceType =
        b.performanceType !== undefined
          ? String(b.performanceType || '').trim() || ex.performance_type || 'Solo'
          : ex.performance_type || 'Solo';
      const experienceYears =
        b.experienceYears !== undefined
          ? Math.max(0, Number(b.experienceYears || 0) || 0)
          : Number(ex.experience_years || 0);
      const bio =
        b.bio !== undefined ? String(b.bio || '').trim() : ex.bio || '';
      const location =
        b.location !== undefined
          ? String(b.location || '').trim()
          : ex.location || '';
      const socialLink =
        b.socialLink !== undefined
          ? String(b.socialLink || '').trim()
          : ex.social_link || '';
      const eventTypes =
        b.eventTypes !== undefined && Array.isArray(b.eventTypes)
          ? b.eventTypes
          : parseJsonArr(ex.event_types);
      const startingPrice =
        b.startingPrice !== undefined
          ? Math.max(0, Number(b.startingPrice || 0) || 0)
          : Number(ex.starting_price || 0);
      const pricingUnit =
        b.pricingUnit !== undefined
          ? String(b.pricingUnit || '').trim() || ex.pricing_unit || 'Per Event'
          : ex.pricing_unit || 'Per Event';
      const serviceDescription =
        b.serviceDescription !== undefined
          ? String(b.serviceDescription || '').trim()
          : ex.service_description || '';
      const coverUrl =
        b.coverUrl !== undefined
          ? await compressImageOrPassthrough(b.coverUrl, 'cover')
          : ex.cover_url || null;
      const instruments =
        b.instruments !== undefined
          ? String(b.instruments || '').trim()
          : ex.instruments || '';
      const performanceStyles =
        b.performanceStyles !== undefined
          ? String(b.performanceStyles || '').trim()
          : ex.performance_styles || '';
      const specialSkills =
        b.specialSkills !== undefined
          ? String(b.specialSkills || '').trim()
          : ex.special_skills || '';
      const musicLink =
        b.musicLink !== undefined
          ? String(b.musicLink || '').trim()
          : ex.music_link || '';
      const videoLink =
        b.videoLink !== undefined
          ? String(b.videoLink || '').trim()
          : ex.video_link || '';

      if (!stageName || !city) {
        return next(new AppError('Stage name and city are required.', 400));
      }

      await pool.query('UPDATE users SET city = ? WHERE id = ?', [
        city,
        req.auth.user.id,
      ]);

      if (b.photoUrl !== undefined) {
        const optimizedPhotoUrl = await compressImageOrPassthrough(b.photoUrl, 'profile');
        await pool.query(
          `INSERT INTO user_settings (user_id, photo_url)
           VALUES (?, ?)
           ON DUPLICATE KEY UPDATE photo_url = VALUES(photo_url)`,
          [req.auth.user.id, optimizedPhotoUrl]
        );
      }
      // Deliberately NEVER updates approval_status from client payload
      await pool.query(
        `UPDATE singer_profiles
         SET stage_name = ?, primary_genre = ?, additional_genres = ?,
             languages = ?, performance_type = ?, experience_years = ?,
             bio = ?, location = ?, social_link = ?, event_types = ?,
             starting_price = ?, pricing_unit = ?, service_description = ?,
             cover_url = ?, instruments = ?, performance_styles = ?,
             special_skills = ?, music_link = ?, video_link = ?
         WHERE user_id = ?`,
        [
          stageName,
          primaryGenre,
          JSON.stringify(additionalGenres),
          JSON.stringify(languages),
          performanceType,
          experienceYears,
          bio,
          location,
          socialLink,
          JSON.stringify(eventTypes),
          startingPrice,
          pricingUnit,
          serviceDescription,
          coverUrl,
          instruments,
          performanceStyles,
          specialSkills,
          musicLink,
          videoLink,
          req.auth.user.id,
        ]
      );

      const [updatedRows] = await pool.query(
        `SELECT u.id, u.name AS full_name, u.email, u.mobile, u.city,
                us.photo_url,
                sp.stage_name, sp.primary_genre, sp.additional_genres,
                sp.languages, sp.performance_type, sp.experience_years,
                sp.bio, sp.location, sp.social_link, sp.event_types,
                sp.starting_price, sp.pricing_unit, sp.service_description,
                sp.cover_url, sp.instruments, sp.performance_styles,
                sp.special_skills, sp.music_link, sp.video_link,
                sp.approval_status, sp.review_reason, sp.reviewed_at
         FROM users u
         INNER JOIN singer_profiles sp ON sp.user_id = u.id
         LEFT JOIN user_settings us ON us.user_id = u.id
         WHERE u.id = ? LIMIT 1`,
        [req.auth.user.id]
      );
      const ur = updatedRows[0];
      return res.status(200).json({
        ok: true,
        message: 'Singer profile updated.',
        profile: ur
          ? {
              id: ur.id,
              fullName: ur.full_name,
              stageName: ur.stage_name,
              email: ur.email,
              mobile: ur.mobile,
              city: ur.city,
              primaryGenre: ur.primary_genre,
              additionalGenres: parseJsonArr(ur.additional_genres),
              languages: parseJsonArr(ur.languages),
              performanceType: ur.performance_type,
              experienceYears: Number(ur.experience_years || 0),
              bio: ur.bio || '',
              location: ur.location || '',
              socialLink: ur.social_link || '',
              eventTypes: parseJsonArr(ur.event_types),
              startingPrice: Number(ur.starting_price || 0),
              pricingUnit: ur.pricing_unit || 'Per Event',
              serviceDescription: ur.service_description || '',
              photoUrl: ur.photo_url || '',
              coverUrl: ur.cover_url || '',
              instruments: ur.instruments || '',
              performanceStyles: ur.performance_styles || '',
              specialSkills: ur.special_skills || '',
              musicLink: ur.music_link || '',
              videoLink: ur.video_link || '',
              status: ur.approval_status,
              reviewReason: ur.review_reason || '',
              reviewedAt: ur.reviewed_at || null,
            }
          : null,
      });
    } catch (err) {
      return next(err);
    }
  });

  // Portfolio CRUD (ownership scoped)
  router.get('/portfolio', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [items] = await pool.query(
        'SELECT * FROM singer_portfolio WHERE singer_user_id = ? ORDER BY display_order ASC, id DESC',
        [req.auth.user.id]
      );
      return res.status(200).json({ ok: true, items });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/portfolio', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const title = String(req.body?.title || '').trim();
      if (!title) return next(new AppError('Portfolio title is required.', 400));
      const optimizedMediaUrl = await compressImageOrPassthrough(req.body?.mediaUrl, 'portfolio');
      const optimizedImageUrl = await compressImageOrPassthrough(req.body?.imageUrl, 'portfolio');
      const [result] = await pool.query(
        `INSERT INTO singer_portfolio (singer_user_id, title, category, media_type, media_url, image_url, description, is_featured, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.auth.user.id,
          title,
          String(req.body?.category || 'Live Performance').trim(),
          String(req.body?.mediaType || 'Video').trim(),
          optimizedMediaUrl,
          optimizedImageUrl,
          String(req.body?.description || '').trim() || null,
          req.body?.isFeatured ? 1 : 0,
          Number(req.body?.displayOrder || 0) || 0,
        ]
      );
      const [rows] = await pool.query(
        'SELECT * FROM singer_portfolio WHERE id = ? LIMIT 1',
        [result.insertId]
      );
      return res.status(201).json({ ok: true, item: rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/portfolio/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return next(new AppError('Invalid portfolio item ID.', 400));
      }
      const title = String(req.body?.title || '').trim();
      if (!title) return next(new AppError('Portfolio title is required.', 400));
      const pool = dbPoolGetter();
      const optimizedMediaUrl = await compressImageOrPassthrough(req.body?.mediaUrl, 'portfolio');
      const optimizedImageUrl = await compressImageOrPassthrough(req.body?.imageUrl, 'portfolio');
      const [upd] = await pool.query(
        `UPDATE singer_portfolio
         SET title = ?, category = ?, media_type = ?, media_url = ?, image_url = ?, description = ?, is_featured = ?, display_order = ?
         WHERE id = ? AND singer_user_id = ?`,
        [
          title,
          String(req.body?.category || 'Live Performance').trim(),
          String(req.body?.mediaType || 'Video').trim(),
          optimizedMediaUrl,
          optimizedImageUrl,
          String(req.body?.description || '').trim() || null,
          req.body?.isFeatured ? 1 : 0,
          Number(req.body?.displayOrder || 0) || 0,
          id,
          req.auth.user.id,
        ]
      );
      if (upd.affectedRows === 0) {
        return next(new AppError('Portfolio item not found.', 404));
      }
      const [rows] = await pool.query(
        'SELECT * FROM singer_portfolio WHERE id = ? LIMIT 1',
        [id]
      );
      return res.status(200).json({ ok: true, item: rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/portfolio/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return next(new AppError('Invalid portfolio item ID.', 400));
      }
      const pool = dbPoolGetter();
      const [resDel] = await pool.query(
        'DELETE FROM singer_portfolio WHERE id = ? AND singer_user_id = ?',
        [id, req.auth.user.id]
      );
      if (resDel.affectedRows === 0) {
        return next(new AppError('Portfolio item not found.', 404));
      }
      return res.status(200).json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  // Services & Pricing CRUD (ownership scoped)
  router.get('/services', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [services] = await pool.query(
        'SELECT * FROM singer_services WHERE singer_user_id = ? ORDER BY id DESC',
        [req.auth.user.id]
      );
      return res.status(200).json({ ok: true, services });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/services', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const title = String(req.body?.title || '').trim();
      const price = Number(req.body?.price || 0);
      if (!title || price <= 0) {
        return next(new AppError('Service title and valid price are required.', 400));
      }
      const [result] = await pool.query(
        `INSERT INTO singer_services (singer_user_id, title, description, price, duration, pricing_unit, included_gear)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          req.auth.user.id,
          title,
          String(req.body?.description || '').trim() || null,
          price,
          String(req.body?.duration || '2 hours').trim(),
          String(req.body?.pricingUnit || 'Per Event').trim(),
          String(req.body?.includedGear || '').trim() || null,
        ]
      );
      const [rows] = await pool.query(
        'SELECT * FROM singer_services WHERE id = ? LIMIT 1',
        [result.insertId]
      );
      return res.status(201).json({ ok: true, service: rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/services/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return next(new AppError('Invalid service ID.', 400));
      }
      const title = String(req.body?.title || '').trim();
      const price = Number(req.body?.price || 0);
      if (!title || price <= 0) {
        return next(new AppError('Service title and valid price are required.', 400));
      }
      const pool = dbPoolGetter();
      const [upd] = await pool.query(
        `UPDATE singer_services
         SET title = ?, description = ?, price = ?, duration = ?, pricing_unit = ?, included_gear = ?
         WHERE id = ? AND singer_user_id = ?`,
        [
          title,
          String(req.body?.description || '').trim() || null,
          price,
          String(req.body?.duration || '2 hours').trim(),
          String(req.body?.pricingUnit || 'Per Event').trim(),
          String(req.body?.includedGear || '').trim() || null,
          id,
          req.auth.user.id,
        ]
      );
      if (upd.affectedRows === 0) {
        return next(new AppError('Service package not found.', 404));
      }
      const [rows] = await pool.query(
        'SELECT * FROM singer_services WHERE id = ? LIMIT 1',
        [id]
      );
      return res.status(200).json({ ok: true, service: rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/services/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return next(new AppError('Invalid service ID.', 400));
      }
      const pool = dbPoolGetter();
      const [resDel] = await pool.query(
        'DELETE FROM singer_services WHERE id = ? AND singer_user_id = ?',
        [id, req.auth.user.id]
      );
      if (resDel.affectedRows === 0) {
        return next(new AppError('Service package not found.', 404));
      }
      return res.status(200).json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  // Availability + real Pending & Accepted booking dates
  router.get('/availability', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [avail] = await pool.query(
        'SELECT event_date, status, note FROM singer_availability WHERE singer_user_id = ? ORDER BY event_date ASC',
        [req.auth.user.id]
      );
      const [bookings] = await pool.query(
        `SELECT id, reference, event_type, event_date, start_time, venue_name, city, status
         FROM hiring_requests
         WHERE (singer_user_id = ? OR singer_key = ?)
           AND status IN ('Pending', 'Accepted', 'Completed')
         ORDER BY event_date ASC`,
        [req.auth.user.id, String(req.auth.user.id)]
      );
      return res.status(200).json({
        ok: true,
        dates: avail.map((d) => ({
          eventDate: formatDateOnly(d.event_date),
          status: d.status,
          note: d.note || '',
        })),
        bookings: bookings.map((b) => ({
          id: b.id,
          reference: b.reference,
          eventType: b.event_type,
          eventDate: formatDateOnly(b.event_date),
          startTime: b.start_time || '',
          venueName: b.venue_name,
          city: b.city,
          status: b.status,
        })),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/availability', async (req, res, next) => {
    try {
      const eventDate = String(req.body?.eventDate || '').trim();
      const status = String(req.body?.status || 'Blocked').trim();
      const note = String(req.body?.note || '').trim();

      if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
        return next(new AppError('Valid eventDate (YYYY-MM-DD) is required.', 400));
      }
      if (!['Available', 'Blocked'].includes(status)) {
        return next(new AppError('Status must be Available or Blocked.', 400));
      }

      const pool = dbPoolGetter();
      await pool.query(
        `INSERT INTO singer_availability (singer_user_id, event_date, status, note)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), note = VALUES(note)`,
        [req.auth.user.id, eventDate, status, note || null]
      );
      return res.status(200).json({ ok: true, eventDate, status, note });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/settings', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        'SELECT email_notifications, sms_notifications, marketing_opt_in FROM user_settings WHERE user_id = ? LIMIT 1',
        [req.auth.user.id]
      );
      const r = rows[0] || {};
      return res.status(200).json({
        ok: true,
        settings: {
          emailAlerts: r.email_notifications !== 0,
          smsAlerts: r.sms_notifications !== 0,
          publicListing: r.marketing_opt_in !== 0,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/settings', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const b = req.body || {};
      await pool.query(
        `INSERT INTO user_settings (user_id, email_notifications, sms_notifications, marketing_opt_in)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           email_notifications = VALUES(email_notifications),
           sms_notifications = VALUES(sms_notifications),
           marketing_opt_in = VALUES(marketing_opt_in)`,
        [
          req.auth.user.id,
          b.emailAlerts === false ? 0 : 1,
          b.smsAlerts === false ? 0 : 1,
          b.publicListing === false ? 0 : 1,
        ]
      );
      return res.status(200).json({ ok: true, message: 'Singer settings saved.' });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
