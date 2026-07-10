import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const basePort = Number(process.env.PORT || 3001);
const dbPath = path.join(__dirname, 'calendario_familia.db');
const sqlWasmPath = path.join(__dirname, 'node_modules', 'sql.js', 'dist');
const htmlPath = path.join(__dirname, 'calendario_familia.html');

const seedMembers = [
  { id: 's1', name: 'Pai Manuel', day: 9, month: 7, year: 1972, photo: null, color: 'mustard' },
  { id: 's2', name: 'Mãe Teresa', day: 22, month: 7, year: 1975, photo: null, color: 'rose' },
  { id: 's3', name: 'Avó Isabel', day: 15, month: 3, year: 1948, photo: null, color: 'plum' },
  { id: 's4', name: 'Irmã Sofia', day: 30, month: 11, year: 2001, photo: null, color: 'sage' },
  { id: 's5', name: 'Tio Ricardo', day: 3, month: 1, year: null, photo: null, color: 'slate' }
];

function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      day INTEGER NOT NULL,
      month INTEGER NOT NULL,
      year INTEGER,
      photo TEXT,
      color TEXT NOT NULL
    );
  `);

  const countResult = db.exec('SELECT COUNT(*) AS count FROM members');
  const count = countResult.length ? countResult[0].values[0][0] : 0;
  if (count === 0) {
    db.run('BEGIN TRANSACTION');
    for (const row of seedMembers) {
      db.run(
        `INSERT INTO members (id, name, day, month, year, photo, color)
         VALUES ($id, $name, $day, $month, $year, $photo, $color)`,
        {
          $id: row.id,
          $name: row.name,
          $day: row.day,
          $month: row.month,
          $year: row.year,
          $photo: row.photo,
          $color: row.color
        }
      );
    }
    db.run('COMMIT');
    persistDatabase();
  }
}

function readMembers() {
  const result = db.exec('SELECT id, name, day, month, year, photo, color FROM members ORDER BY name COLLATE NOCASE');
  if (!result.length) {
    return [];
  }
  const [columns] = [result[0].columns];
  return result[0].values.map((row) => Object.fromEntries(columns.map((column, index) => [column, row[index]])));
}

function replaceMembers(members) {
  db.run('BEGIN TRANSACTION');
  db.run('DELETE FROM members');
  for (const member of members) {
    db.run(
      `INSERT INTO members (id, name, day, month, year, photo, color)
       VALUES ($id, $name, $day, $month, $year, $photo, $color)`,
      {
        $id: String(member.id),
        $name: String(member.name || '').trim(),
        $day: Number(member.day),
        $month: Number(member.month),
        $year: member.year === null || member.year === undefined || member.year === '' ? null : Number(member.year),
        $photo: member.photo || null,
        $color: member.color || 'slate'
      }
    );
  }
  db.run('COMMIT');
  persistDatabase();
}

function persistDatabase() {
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
}

app.use(cors({ origin: true }));
app.use(express.json({ limit: '10mb' }));

app.get('/', (_req, res) => {
  res.sendFile(htmlPath);
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/members', (_req, res) => {
  res.json(readMembers());
});

app.put('/api/members', (req, res) => {
  const members = Array.isArray(req.body) ? req.body : Array.isArray(req.body?.members) ? req.body.members : null;
  if (!members) {
    return res.status(400).json({ error: 'Campo members inválido.' });
  }

  const normalized = members.map((member) => ({
    id: String(member.id),
    name: String(member.name || '').trim(),
    day: Number(member.day),
    month: Number(member.month),
    year: member.year === null || member.year === undefined || member.year === '' ? null : Number(member.year),
    photo: member.photo || null,
    color: member.color || 'slate'
  })).filter((member) => member.id && member.name && Number.isInteger(member.day) && Number.isInteger(member.month));

  replaceMembers(normalized);
  res.json(readMembers());
});

async function start() {
  const SQL = await initSqlJs({
    locateFile: (file) => path.join(sqlWasmPath, file)
  });

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(new Uint8Array(fileBuffer));
  } else {
    db = new SQL.Database();
  }

  initializeDatabase();

  await listenWithFallback(basePort);
}

function listenWithFallback(startPort, attempts = 10) {
  return new Promise((resolve, reject) => {
    const tryListen = (port, remainingAttempts) => {
      const server = app.listen(port, () => {
        console.log(`Calendário da Família API a correr em http://localhost:${port}`);
        resolve(server);
      });

      server.on('error', (error) => {
        if (error.code === 'EADDRINUSE' && remainingAttempts > 1) {
          server.close(() => tryListen(port + 1, remainingAttempts - 1));
          return;
        }

        reject(error);
      });
    };

    tryListen(startPort, attempts);
  });
}

let db;

start().catch((error) => {
  console.error('Falha ao iniciar o servidor', error);
  process.exit(1);
});
