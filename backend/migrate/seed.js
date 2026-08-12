// Seeds demo users, categories, meetups, and RSVPs. Idempotent: looks up
// existing rows by their natural unique key (email / category name / meetup
// title) instead of assuming fresh auto-increment ids, so re-running this on
// a `docker compose down && docker compose up` cycle never duplicates data.
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const dbConfig = {
  host: process.env.DB_HOST || 'mysql',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'localmeet',
  password: process.env.DB_PASSWORD || 'localmeet',
  database: process.env.DB_NAME || 'localmeet',
};

const CATEGORIES = [
  'Technology', 'Programming', 'AI & Machine Learning', 'Business',
  'Gaming', 'Sports', 'Photography', 'Music', 'Education', 'Networking', 'Other',
];

// Demo accounts only — documented in README, never real credentials.
const USERS = [
  { name: 'Admin User', email: 'admin@localmeet.test', password: 'AdminPass123!', role: 'ADMIN' },
  { name: 'Alice Menon', email: 'alice@localmeet.test', password: 'DemoPass123!', role: 'USER' },
  { name: 'Bob Varghese', email: 'bob@localmeet.test', password: 'DemoPass123!', role: 'USER' },
  { name: 'Asbir Kallada', email: 'asbir@localmeet.test', password: 'DemoPass123!', role: 'USER' },
  { name: 'Riya Nair', email: 'riya@localmeet.test', password: 'DemoPass123!', role: 'USER' },
  { name: 'Vishnu Prasad', email: 'vishnu@localmeet.test', password: 'DemoPass123!', role: 'USER' },
];

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

async function upsertCategory(conn, name) {
  await conn.query('INSERT IGNORE INTO categories (name) VALUES (?)', [name]);
  const [rows] = await conn.query('SELECT id FROM categories WHERE name = ?', [name]);
  return rows[0].id;
}

async function upsertUser(conn, user) {
  const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [user.email]);
  if (existing.length) return existing[0].id;
  const hash = await bcrypt.hash(user.password, 10);
  const [result] = await conn.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [user.name, user.email, hash, user.role]
  );
  return result.insertId;
}

async function upsertMeetup(conn, m) {
  const [existing] = await conn.query('SELECT id FROM meetups WHERE title = ? AND created_by = ?', [m.title, m.createdBy]);
  if (existing.length) return existing[0].id;
  const [result] = await conn.query(
    `INSERT INTO meetups
      (title, description, category_id, created_by, event_date, start_time, end_time, location_name, address, capacity, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [m.title, m.description, m.categoryId, m.createdBy, m.eventDate, m.startTime, m.endTime, m.locationName, m.address, m.capacity, m.status || 'PUBLISHED']
  );
  return result.insertId;
}

async function upsertRsvp(conn, meetupId, userId, status) {
  await conn.query(
    `INSERT INTO rsvps (meetup_id, user_id, status) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE status = VALUES(status)`,
    [meetupId, userId, status]
  );
}

async function run() {
  const conn = await mysql.createConnection(dbConfig);

  const catIds = {};
  for (const name of CATEGORIES) catIds[name] = await upsertCategory(conn, name);

  const userIds = {};
  for (const u of USERS) userIds[u.email] = await upsertUser(conn, u);

  const alice = userIds['alice@localmeet.test'];
  const bob = userIds['bob@localmeet.test'];
  const asbir = userIds['asbir@localmeet.test'];
  const riya = userIds['riya@localmeet.test'];
  const vishnu = userIds['vishnu@localmeet.test'];

  const meetups = [
    { title: 'Kochi React Developers Meetup', description: 'Monthly meetup for React and frontend developers in Kochi. Talks, demos, and networking.', categoryId: catIds['Programming'], createdBy: alice, eventDate: daysFromNow(7), startTime: '18:00', endTime: '20:00', locationName: 'Startup Village', address: 'Kalamassery, Kochi', capacity: 40 },
    { title: 'AI Builders Kerala', description: 'A gathering for people building with LLMs and applied AI in Kerala.', categoryId: catIds['AI & Machine Learning'], createdBy: asbir, eventDate: daysFromNow(14), startTime: '17:30', endTime: '19:30', locationName: 'Infopark Campus', address: 'Kakkanad, Kochi', capacity: 30 },
    { title: 'Kakkanad Startup Networking Night', description: 'Informal networking evening for founders, engineers, and early-stage startup folks.', categoryId: catIds['Networking'], createdBy: bob, eventDate: daysFromNow(10), startTime: '19:00', endTime: '21:00', locationName: 'Marriott Kochi', address: 'Kakkanad, Kochi', capacity: 60 },
    { title: 'Python Automation Workshop', description: 'Hands-on workshop covering Python scripting for everyday automation tasks.', categoryId: catIds['Education'], createdBy: riya, eventDate: daysFromNow(21), startTime: '10:00', endTime: '13:00', locationName: 'Calicut Tech Park', address: 'Calicut', capacity: 25 },
    { title: 'Photography Walk — Fort Kochi', description: 'A relaxed morning photo walk through the streets of Fort Kochi.', categoryId: catIds['Photography'], createdBy: vishnu, eventDate: daysFromNow(4), startTime: '07:00', endTime: '09:30', locationName: 'Fort Kochi Beach', address: 'Fort Kochi', capacity: 15 },
    { title: 'Weekend Board Game Meetup', description: 'Casual board games and strategy games every other Saturday.', categoryId: catIds['Gaming'], createdBy: alice, eventDate: daysFromNow(3), startTime: '15:00', endTime: '18:00', locationName: 'Community Hall', address: 'Edappally, Kochi', capacity: 20 },
    { title: 'Kochi Product Managers Circle', description: 'Discussion group for PMs working at Kerala-based and remote companies.', categoryId: catIds['Business'], createdBy: bob, eventDate: daysFromNow(18), startTime: '18:30', endTime: '20:00', locationName: 'WeWork Forum Mall', address: 'MG Road, Kochi', capacity: 35 },
    { title: 'Open Mic & Acoustic Night', description: 'Community open mic night — bring an instrument or just come listen.', categoryId: catIds['Music'], createdBy: riya, eventDate: daysFromNow(9), startTime: '19:00', endTime: '22:00', locationName: 'The Yard Cafe', address: 'Kaloor, Kochi', capacity: 50 },
    { title: 'Beginner Badminton Meetup', description: 'Friendly weekly badminton sessions for beginners and intermediate players.', categoryId: catIds['Sports'], createdBy: vishnu, eventDate: daysFromNow(2), startTime: '06:30', endTime: '08:00', locationName: 'Sports Complex', address: 'Kadavanthra, Kochi', capacity: 12 },
    { title: 'DevOps & Cloud Kochi', description: 'Talks and discussion on Kubernetes, CI/CD, and cloud infra practices.', categoryId: catIds['Technology'], createdBy: asbir, eventDate: daysFromNow(28), startTime: '17:00', endTime: '19:00', locationName: 'Infopark Campus', address: 'Kakkanad, Kochi', capacity: 45 },
    { title: 'Past Meetup: React Native Bootcamp', description: 'A past hands-on bootcamp on React Native fundamentals.', categoryId: catIds['Programming'], createdBy: alice, eventDate: daysFromNow(-14), startTime: '10:00', endTime: '16:00', locationName: 'Infopark Campus', address: 'Kakkanad, Kochi', capacity: 30, status: 'COMPLETED' },
    { title: 'Past Meetup: Startup Pitch Night', description: 'A past pitch night for early-stage founders.', categoryId: catIds['Business'], createdBy: bob, eventDate: daysFromNow(-7), startTime: '18:00', endTime: '20:30', locationName: 'Startup Village', address: 'Kalamassery, Kochi', capacity: 50, status: 'COMPLETED' },
  ];

  const meetupIds = {};
  for (const m of meetups) meetupIds[m.title] = await upsertMeetup(conn, m);

  const rsvps = [
    ['Kochi React Developers Meetup', bob, 'GOING'],
    ['Kochi React Developers Meetup', asbir, 'GOING'],
    ['Kochi React Developers Meetup', riya, 'MAYBE'],
    ['AI Builders Kerala', alice, 'GOING'],
    ['AI Builders Kerala', bob, 'GOING'],
    ['AI Builders Kerala', vishnu, 'DECLINED'],
    ['Kakkanad Startup Networking Night', alice, 'GOING'],
    ['Kakkanad Startup Networking Night', asbir, 'MAYBE'],
    ['Beginner Badminton Meetup', alice, 'GOING'],
    ['Beginner Badminton Meetup', bob, 'GOING'],
    ['Beginner Badminton Meetup', asbir, 'GOING'],
    ['Beginner Badminton Meetup', riya, 'GOING'],
    ['Photography Walk — Fort Kochi', bob, 'GOING'],
    ['Weekend Board Game Meetup', riya, 'MAYBE'],
    ['Weekend Board Game Meetup', vishnu, 'GOING'],
  ];

  for (const [title, userId, status] of rsvps) {
    await upsertRsvp(conn, meetupIds[title], userId, status);
  }

  await conn.end();
  console.log('Seeding complete.');
}

run().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
