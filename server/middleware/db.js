/**
 * Database Helper — Vercel va Local muhit uchun moslashtirilgan
 * 
 * Vercel'da JSON faylga yozish mumkin emas (read-only filesystem).
 * Shu sababli in-memory cache ishlatiladi:
 *   - O'qish: JSON fayldan
 *   - Yozish: xotirada saqlaydi (server qayta ishga tushguncha)
 * 
 * Mahalliy muhitda (local dev): oddiy JSON fayl read/write ishlaydi.
 */

const fs = require('fs');
const path = require('path');

const isVercel = !!process.env.VERCEL;
const DB_DIR = path.join(__dirname, '../../database');

// In-memory store (Vercel uchun)
const memoryStore = {};

function readDB(file) {
  const filePath = path.join(DB_DIR, file);
  
  // Agar xotirada mavjud bo'lsa, shuni qaytaramiz
  if (isVercel && memoryStore[file] !== undefined) {
    return memoryStore[file];
  }
  
  try {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    // Xotiraga yuklaymiz
    if (isVercel) memoryStore[file] = data;
    return data;
  } catch {
    return [];
  }
}

function writeDB(file, data) {
  // Har doim xotiraga saqlaymiz
  memoryStore[file] = data;
  
  // Mahalliy muhitda faylga ham yozamiz
  if (!isVercel) {
    const filePath = path.join(DB_DIR, file);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  }
}

module.exports = { readDB, writeDB };
