import bcrypt from 'bcrypt';
import { getPool } from '../config/db.js';
import { getConfig } from '../config/env.js';

const TEST_PASSWORD = 'Test@12345';

const CLIENTS = [
  { name: 'Aarav Sharma', email: 'client01@singerhire.test', mobile: '9800000101', city: 'Mumbai', genre: 'Bollywood', bio: 'Wedding & family celebration planner based in Mumbai.', photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80' },
  { name: 'Priya Patel', email: 'client02@singerhire.test', mobile: '9800000102', city: 'Ahmedabad', genre: 'Garba / Folk', bio: 'Event coordinator organizing Navratri and cultural nights.', photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=80' },
  { name: 'Rohan Mehta', email: 'client03@singerhire.test', mobile: '9800000103', city: 'Delhi', genre: 'Sufi', bio: 'Corporate events manager hosting annual galas and retreats.', photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600&q=80' },
  { name: 'Ananya Nair', email: 'client04@singerhire.test', mobile: '9800000104', city: 'Bengaluru', genre: 'Indie Pop', bio: 'Product manager who loves acoustic rooftop parties.', photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=600&q=80' },
  { name: 'Vikram Joshi', email: 'client05@singerhire.test', mobile: '9800000105', city: 'Pune', genre: 'Classical', bio: 'Cultural society secretary booking classical evenings.', photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=600&q=80' },
  { name: 'Sneha Reddy', email: 'client06@singerhire.test', mobile: '9800000106', city: 'Hyderabad', genre: 'Playback', bio: 'Hospitality lead curating live music weekends.', photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&q=80' },
  { name: 'Karan Singh', email: 'client07@singerhire.test', mobile: '9800000107', city: 'Jaipur', genre: 'Folk', bio: 'Destination wedding host in Rajasthan.', photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=600&q=80' },
  { name: 'Meera Iyer', email: 'client08@singerhire.test', mobile: '9800000108', city: 'Chennai', genre: 'Devotional', bio: 'Community organizer for festive and devotional events.', photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&q=80' },
  { name: 'Siddharth Rao', email: 'client09@singerhire.test', mobile: '9800000109', city: 'Kolkata', genre: 'Ghazal', bio: 'Art gallery curator hosting intimate ghazal nights.', photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&q=80' },
  { name: 'Neha Kulkarni', email: 'client10@singerhire.test', mobile: '9800000110', city: 'Surat', genre: 'Live Band', bio: 'College festival committee head booking headliners.', photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&q=80' },
];

const SINGERS = [
  { name: 'Raghav Verma', stageName: 'Raghav Live', email: 'singer01@singerhire.test', mobile: '9800000201', city: 'Mumbai', primaryGenre: 'Bollywood', additionalGenres: ['Playback', 'Indie Pop'], languages: ['Hindi', 'English'], type: 'Solo', exp: 9, price: 35000, events: ['Wedding', 'Corporate', 'Private Party'], bio: 'High-energy Bollywood vocalist known for unforgettable sangeet and corporate nights.', photo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&q=80', cover: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&q=80' },
  { name: 'Neha Kapoor', stageName: 'Neha Sufi Collective', email: 'singer02@singerhire.test', mobile: '9800000202', city: 'Delhi', primaryGenre: 'Sufi', additionalGenres: ['Ghazal', 'Devotional'], languages: ['Hindi', 'Urdu', 'Punjabi'], type: 'Band', exp: 11, price: 45000, events: ['Wedding', 'Concert', 'Corporate'], bio: 'Soulful Sufi ensemble blending classical ragas with modern acoustic arrangements.', photo: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=600&q=80', cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&q=80' },
  { name: 'Devansh Mishra', stageName: 'Devansh Classical', email: 'singer03@singerhire.test', mobile: '9800000203', city: 'Jaipur', primaryGenre: 'Classical', additionalGenres: ['Folk', 'Devotional'], languages: ['Hindi', 'Rajasthani'], type: 'Solo', exp: 14, price: 28000, events: ['Concert', 'Wedding', 'Private Party'], bio: 'Hindustani classical vocalist with over a decade of stage and festival performances.', photo: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=600&q=80', cover: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1200&q=80' },
  { name: 'Tara Menon', stageName: 'Tara & The Echoes', email: 'singer04@singerhire.test', mobile: '9800000204', city: 'Bengaluru', primaryGenre: 'Indie Pop', additionalGenres: ['Live Band', 'Playback'], languages: ['English', 'Hindi', 'Malayalam'], type: 'Band', exp: 7, price: 40000, events: ['Corporate', 'Concert', 'Private Party'], bio: 'Contemporary indie-pop live band performing crowd-favorite originals and covers.', photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&q=80', cover: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=1200&q=80' },
  { name: 'Harshdeep Gill', stageName: 'Harshdeep Folk', email: 'singer05@singerhire.test', mobile: '9800000205', city: 'Chandigarh', primaryGenre: 'Folk', additionalGenres: ['Sufi', 'Bollywood'], languages: ['Punjabi', 'Hindi'], type: 'Solo', exp: 10, price: 32000, events: ['Wedding', 'Concert', 'Private Party'], bio: 'Vibrant Punjabi folk and bhangra performer guaranteed to fill the dance floor.', photo: 'https://images.unsplash.com/photo-1504593811423-6dd665756598?w=600&q=80', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&q=80' },
  { name: 'Ishaan Deshmukh', stageName: 'Ishaan Acoustic', email: 'singer06@singerhire.test', mobile: '9800000206', city: 'Pune', primaryGenre: 'Acoustic', additionalGenres: ['Indie Pop', 'Bollywood'], languages: ['Hindi', 'Marathi', 'English'], type: 'Solo', exp: 5, price: 18000, events: ['Private Party', 'Corporate', 'Wedding'], bio: 'Intimate acoustic guitarist and vocalist ideal for cocktails, cafes, and receptions.', photo: 'https://images.unsplash.com/photo-1463453091185-61582044d556?w=600&q=80', cover: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&q=80' },
  { name: 'Lakshmi Sundaram', stageName: 'Lakshmi Devotional', email: 'singer07@singerhire.test', mobile: '9800000207', city: 'Chennai', primaryGenre: 'Devotional', additionalGenres: ['Classical'], languages: ['Tamil', 'Sanskrit', 'Hindi'], type: 'Solo', exp: 15, price: 24000, events: ['Wedding', 'Concert', 'Private Party'], bio: 'Accomplished Carnatic and devotional singer for sacred ceremonies and festivals.', photo: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=600&q=80', cover: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=1200&q=80' },
  { name: 'Zoya Qureshi', stageName: 'Zoya Ghazal Studio', email: 'singer08@singerhire.test', mobile: '9800000208', city: 'Mumbai', primaryGenre: 'Ghazal', additionalGenres: ['Sufi', 'Classical'], languages: ['Urdu', 'Hindi'], type: 'Duo', exp: 12, price: 38000, events: ['Corporate', 'Wedding', 'Concert'], bio: 'Velvet-voiced ghazal artist delivering timeless evenings with tabla accompaniment.', photo: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=600&q=80', cover: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=1200&q=80' },
  { name: 'Karanvir Singh', stageName: 'Karanvir Live', email: 'singer09@singerhire.test', mobile: '9800000209', city: 'Ahmedabad', primaryGenre: 'Live Band', additionalGenres: ['Bollywood', 'Folk'], languages: ['Gujarati', 'Hindi', 'English'], type: 'Band', exp: 8, price: 50000, events: ['Wedding', 'Concert', 'Corporate'], bio: 'Full-scale live wedding and concert band specializing in Bollywood and Garba fusion.', photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&q=80', cover: 'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=1200&q=80' },
  { name: 'Anjali Bose', stageName: 'Anjali Melodies', email: 'singer10@singerhire.test', mobile: '9800000210', city: 'Kolkata', primaryGenre: 'Playback', additionalGenres: ['Classical', 'Ghazal'], languages: ['Bengali', 'Hindi', 'English'], type: 'Solo', exp: 6, price: 22000, events: ['Wedding', 'Private Party', 'Concert'], bio: 'Versatile playback vocalist performing Rabindra Sangeet, retro classics, and pop hits.', photo: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=600&q=80', cover: 'https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=1200&q=80' },
];

async function run() {
  const { db, bcryptRounds } = getConfig();
  if (!['127.0.0.1', 'localhost'].includes(String(db.host).toLowerCase()) || Number(db.port) !== 3306) {
    throw new Error(`ABORT: Refusing to seed non-local DB (${db.host}:${db.port})`);
  }

  const pool = getPool();
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, bcryptRounds);

  let usersCreated = 0;
  for (const c of CLIENTS) {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [c.email]);
    let userId;
    if (existing.length > 0) {
      userId = existing[0].id;
    } else {
      const [res] = await pool.query(
        `INSERT INTO users (name, email, mobile, password_hash, role, city, account_status)
         VALUES (?, ?, ?, ?, 'user', ?, 'Active')`,
        [c.name, c.email, c.mobile, passwordHash, c.city]
      );
      userId = res.insertId;
      usersCreated += 1;
    }
    await pool.query(
      `INSERT INTO user_settings (user_id, preferred_genre, bio, photo_url, email_notifications, sms_notifications, marketing_opt_in)
       VALUES (?, ?, ?, ?, 1, 1, 0)
       ON DUPLICATE KEY UPDATE preferred_genre = VALUES(preferred_genre), bio = VALUES(bio), photo_url = VALUES(photo_url)`,
      [userId, c.genre, c.bio, c.photo]
    );
  }

  let singersCreated = 0;
  for (const s of SINGERS) {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [s.email]);
    let userId;
    if (existing.length > 0) {
      userId = existing[0].id;
    } else {
      const [res] = await pool.query(
        `INSERT INTO users (name, email, mobile, password_hash, role, city, account_status)
         VALUES (?, ?, ?, ?, 'singer', ?, 'Active')`,
        [s.name, s.email, s.mobile, passwordHash, s.city]
      );
      userId = res.insertId;
      singersCreated += 1;
    }

    await pool.query(
      `INSERT INTO user_settings (user_id, preferred_genre, bio, photo_url, email_notifications, sms_notifications, marketing_opt_in)
       VALUES (?, ?, ?, ?, 1, 1, 0)
       ON DUPLICATE KEY UPDATE preferred_genre = VALUES(preferred_genre), bio = VALUES(bio), photo_url = VALUES(photo_url)`,
      [userId, s.primaryGenre, s.bio, s.photo]
    );

    const [profEx] = await pool.query('SELECT id FROM singer_profiles WHERE user_id = ? LIMIT 1', [userId]);
    if (profEx.length === 0) {
      await pool.query(
        `INSERT INTO singer_profiles (
          user_id, stage_name, primary_genre, additional_genres, languages,
          performance_type, experience_years, bio, location, social_link,
          event_types, starting_price, pricing_unit, service_description,
          approval_status, review_reason, reviewed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Per Event', ?, 'Approved', 'Local dev seed approved', NOW())`,
        [
          userId,
          s.stageName,
          s.primaryGenre,
          JSON.stringify(s.additionalGenres),
          JSON.stringify(s.languages),
          s.type,
          s.exp,
          s.bio,
          `${s.city}, India`,
          `https://instagram.com/${s.stageName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
          JSON.stringify(s.events),
          s.price,
          `Professional ${s.primaryGenre} live performance packages for ${s.events.join(', ')}.`,
        ]
      );
    }

    const [svcEx] = await pool.query('SELECT id FROM singer_services WHERE singer_user_id = ? LIMIT 1', [userId]);
    if (svcEx.length === 0) {
      await pool.query(
        `INSERT INTO singer_services (singer_user_id, title, description, price, duration, pricing_unit, included_gear)
         VALUES (?, ?, ?, ?, '2 hours', 'Per Event', 'Vocal mic, mixer & monitor'),
                (?, ?, ?, ?, '3 hours', 'Per Event', 'Full sound setup & live band support')`,
        [
          userId, `${s.primaryGenre} Signature Set`, `Curated 2-hour live performance by ${s.stageName}.`, s.price,
          userId, 'Grand Event Package', `Extended 3-hour showcase ideal for weddings & galas.`, s.price + 15000,
        ]
      );
    }

    const [portEx] = await pool.query('SELECT id FROM singer_portfolio WHERE singer_user_id = ? LIMIT 1', [userId]);
    if (portEx.length === 0) {
      await pool.query(
        `INSERT INTO singer_portfolio (singer_user_id, title, category, media_type, media_url, image_url, description, is_featured, display_order)
         VALUES (?, ?, ?, 'image', ?, ?, ?, 1, 1),
                (?, ?, ?, 'image', ?, ?, ?, 0, 2)`,
        [
          userId, `${s.stageName} — Live Stage`, s.events[0], s.cover, s.cover, `Live stage highlight in ${s.city}.`,
          userId, `${s.stageName} — Portrait`, s.primaryGenre, s.photo, s.photo, `Official artist portrait.`,
        ]
      );
    }

    await pool.query(
      `INSERT INTO singer_availability (singer_user_id, event_date, status, note)
       VALUES (?, '2026-12-28', 'Available', 'Open for bookings'),
              (?, '2026-12-31', 'Blocked', 'New Year Eve booked')
       ON DUPLICATE KEY UPDATE status = VALUES(status), note = VALUES(note)`,
      [userId, userId]
    );
  }

  const [[userCount]] = await pool.query("SELECT COUNT(*) AS c FROM users WHERE role = 'user'");
  const [[singerCount]] = await pool.query("SELECT COUNT(*) AS c FROM users WHERE role = 'singer'");
  const [[profCount]] = await pool.query('SELECT COUNT(*) AS c FROM singer_profiles');
  const [[svcCount]] = await pool.query('SELECT COUNT(*) AS c FROM singer_services');
  const [[portCount]] = await pool.query('SELECT COUNT(*) AS c FROM singer_portfolio');
  const [[availCount]] = await pool.query('SELECT COUNT(*) AS c FROM singer_availability');

  console.log(JSON.stringify({
    usersCreatedNow: usersCreated,
    singersCreatedNow: singersCreated,
    totals: {
      normalUsers: Number(userCount.c),
      singerUsers: Number(singerCount.c),
      singerProfiles: Number(profCount.c),
      singerServices: Number(svcCount.c),
      singerPortfolio: Number(portCount.c),
      singerAvailability: Number(availCount.c),
    },
  }, null, 2));

  await pool.end();
}

run().catch((err) => {
  console.error('SEED FAILED:', err.message);
  process.exit(1);
});
