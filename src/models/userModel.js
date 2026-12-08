const { pool } = require('../config/db');

const USER_PUBLIC_COLUMNS =
  "id, name, email, phone_number, DATE_FORMAT(dob, '%Y-%m-%d') AS dob, gender, created_at, updated_at";

/**
 * Finds an existing user by email or phone number.
 */
async function findByEmailOrPhone(email, phoneNumber) {
  const sql = `
    SELECT id, email, phone_number
    FROM users
    WHERE email = ? OR phone_number = ?
    LIMIT 1
  `;
  const [rows] = await pool.query(sql, [email, phoneNumber]);
  return rows[0] || null;
}

/**
 * Inserts a new user record and returns the inserted user ID.
 */
async function createUser({ name, email, phone_number, dob, gender, password }) {
  const sql = `
    INSERT INTO users (name, email, phone_number, dob, gender, password)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  const [result] = await pool.query(sql, [
    name,
    email,
    phone_number,
    dob,
    gender,
    password,
  ]);
  return result.insertId;
}

/**
 * Finds a user by primary key ID.
 */
async function findById(id) {
  const sql = `
    SELECT ${USER_PUBLIC_COLUMNS}
    FROM users
    WHERE id = ?
    LIMIT 1
  `;
  const [rows] = await pool.query(sql, [id]);
  return rows[0] || null;
}

/**
 * Finds a user by email including password hash (for login verification only).
 */
async function findByEmailWithPassword(email) {
  const sql = `
    SELECT ${USER_PUBLIC_COLUMNS}, password
    FROM users
    WHERE email = ?
    LIMIT 1
  `;
  const [rows] = await pool.query(sql, [email]);
  return rows[0] || null;
}

module.exports = {
  findByEmailOrPhone,
  createUser,
  findById,
  findByEmailWithPassword,
};
