import Database from 'better-sqlite3';
import { MongoClient } from 'mongodb';
import nextEnv from '@next/env';
import path from 'node:path';
import fs from 'node:fs';

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
const sqlitePath = path.join(process.cwd(), 'data', 'careerready.db');
if (!fs.existsSync(sqlitePath)) throw new Error('No local SQLite database was found to migrate.');

const jsonFields = new Set(['parsed_data', 'ats_feedback', 'skills', 'job_data', 'tailored_resume', 'questions', 'answers', 'evaluations', 'strengths', 'improvements', 'recommendations']);
const collections = ['users', 'resumes', 'saved_jobs', 'interview_sessions', 'readiness_reports', 'applications'];
const sqlite = new Database(sqlitePath, { readonly: true });
const mongo = new MongoClient(process.env.MONGODB_URI);

try {
  await mongo.connect();
  const db = mongo.db(process.env.MONGODB_DB_NAME || 'careerready');
  for (const name of collections) {
    const exists = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(name);
    if (!exists) continue;
    const rows = sqlite.prepare(`SELECT * FROM ${name}`).all();
    if (!rows.length) continue;
    const documents = rows.map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => {
      if (jsonFields.has(key) && typeof value === 'string') {
        try { return [key, JSON.parse(value)]; } catch { return [key, value]; }
      }
      return [key, value];
    })));
    await db.collection(name).bulkWrite(documents.map(document => ({ replaceOne: { filter: { id: document.id }, replacement: document, upsert: true } })));
    console.log(`${name}: ${documents.length} migrated`);
  }
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('applications').createIndex({ user_id: 1, job_id: 1 }, { unique: true });
  console.log('MongoDB migration complete');
} finally {
  sqlite.close();
  await mongo.close();
}
