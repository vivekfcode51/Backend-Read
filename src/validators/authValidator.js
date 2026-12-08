const AppError = require('../utils/AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?\d{10,15}$/;
const DOB_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;
const ALLOWED_GENDERS = ['male', 'female', 'other'];

/**
 * Checks whether a YYYY-MM-DD string represents a valid past calendar date.
 */
function isValidPastDate(dobStr) {
  if (!DOB_REGEX.test(dobStr)) return false;

  const [year, month, day] = dobStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }

  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  return parsed.getTime() < todayUtc && year >= 1900;
}

/**
 * Normalizes and validates an email field, writing any error to `errors.email`.
 */
function validateEmailField(rawEmail, errors) {
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (!email) {
    errors.email = 'Email is required';
  } else if (email.length > 150 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Please provide a valid email address';
  }
  return email;
}

/**
 * Validates and normalizes the registration request body.
 */
function validateRegistration(req, res, next) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const errors = {};

  // 1. Name
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) {
    errors.name = 'Name is required';
  } else if (name.length < 2 || name.length > 100) {
    errors.name = 'Name must be between 2 and 100 characters';
  }

  // 2. Email
  const email = validateEmailField(body.email, errors);

  // 3. Phone Number
  const rawPhone =
    typeof body.phone_number === 'string' ? body.phone_number.trim() : '';
  const phone_number = rawPhone.replace(/[\s()-]/g, '');
  if (!rawPhone) {
    errors.phone_number = 'Phone number is required';
  } else if (!PHONE_REGEX.test(phone_number)) {
    errors.phone_number =
      'Phone number must contain 10 to 15 digits (optional leading +)';
  }

  // 4. Date of Birth (YYYY-MM-DD)
  const dob = typeof body.dob === 'string' ? body.dob.trim() : '';
  if (!dob) {
    errors.dob = 'Date of birth is required';
  } else if (!isValidPastDate(dob)) {
    errors.dob = 'Date of birth must be a valid past date in YYYY-MM-DD format';
  }

  // 5. Gender
  const gender =
    typeof body.gender === 'string' ? body.gender.trim().toLowerCase() : '';
  if (!gender) {
    errors.gender = 'Gender is required';
  } else if (!ALLOWED_GENDERS.includes(gender)) {
    errors.gender = `Gender must be one of: ${ALLOWED_GENDERS.join(', ')}`;
  }

  // 6. Password
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) {
    errors.password = 'Password is required';
  } else if (password.length < 8 || password.length > 72) {
    errors.password = 'Password must be between 8 and 72 characters';
  } else if (!PASSWORD_REGEX.test(password)) {
    errors.password =
      'Password must include uppercase, lowercase, number, and special character';
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = {
    name,
    email,
    phone_number,
    dob,
    gender,
    password,
  };

  return next();
}

/**
 * Validates and normalizes the login request body.
 */
function validateLogin(req, res, next) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const errors = {};

  const email = validateEmailField(body.email, errors);

  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) {
    errors.password = 'Password is required';
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = {
    email,
    password,
  };

  return next();
}

module.exports = {
  validateRegistration,
  validateLogin,
};
