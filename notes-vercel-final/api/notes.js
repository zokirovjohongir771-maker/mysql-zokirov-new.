// GET  /api/notes  -> oxirgi 50 ta yozuv
// POST /api/notes  -> { "name": "Ali" } yangi yozuv qo'shadi
const mysql = require('mysql2/promise');

const connect = () => {
  const { DB_HOST, DB_PORT, DB_USER, DB_PASS, DB_NAME } = process.env;
  if (!DB_HOST || !DB_USER || !DB_PASS) throw new Error('ENV_MISSING');
  return mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT || 4000),
    user: DB_USER,
    password: DB_PASS,
    database: DB_NAME || 'test',
    ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true }, // TiDB Cloud uchun shart
    connectTimeout: 8000,
    dateStrings: true,
  });
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat GET va POST' });
  }

  let conn;
  try {
    conn = await connect();

    if (req.method === 'GET') {
      const [rows] = await conn.query(
        'SELECT id, name, created_at FROM notes ORDER BY id DESC LIMIT 50'
      );
      return res.status(200).json(rows);
    }

    const name = String((req.body && req.body.name) || '').trim().slice(0, 100);
    if (!name) return res.status(400).json({ error: "Ism bo'sh bo'lmasin" });
    await conn.execute('INSERT INTO notes (name) VALUES (?)', [name]);
    return res.status(201).json({ ok: true });
  } catch (err) {
    const message = err.message === 'ENV_MISSING'
      ? "Env o'zgaruvchilar kiritilmagan. Vercel'da kiriting va qayta Deploy qiling."
      : err.sqlMessage || err.message;
    return res.status(500).json({ error: message });
  } finally {
    if (conn) conn.end().catch(() => {});
  }
};
