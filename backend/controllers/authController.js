const crypto = require('crypto');
const User = require('../models/User');
const { signToken } = require('../utils/authTokens');
const { isAcademicYear } = require('../utils/academicYears');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public (student/faculty) / Protected (admin)
 */
const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role = 'student',
      department,
      year,
      studentId,
      rollNumber,
      facultySecret
    } = req.body;

    // Validate required fields
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your full name.'
      });
    }

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email format.'
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedRole = typeof role === 'string' ? role.trim().toLowerCase() : '';

    const VALID_ROLES = ['student', 'faculty', 'library_admin', 'admin'];
    if (!VALID_ROLES.includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role specified.'
      });
    }

    if (normalizedRole === 'library_admin' || normalizedRole === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Administrator accounts must be provisioned by an existing administrator.'
      });
    }

    if (normalizedRole === 'faculty') {
      // Require an explicit faculty onboarding secret configured in the server environment.
      const configuredSecret = (process.env.FACULTY_REGISTRATION_SECRET || '').trim();
      if (!configuredSecret) {
        return res.status(403).json({
          success: false,
          message: 'Faculty registration is not configured on the server. Set FACULTY_REGISTRATION_SECRET in backend environment.'
        });
      }

      const suppliedSecret = typeof facultySecret === 'string' ? facultySecret.trim() : '';
      const suppliedBuffer = Buffer.from(suppliedSecret);
      const configuredBuffer = Buffer.from(configuredSecret);
      const secretMatches =
        suppliedBuffer.length === configuredBuffer.length &&
        crypto.timingSafeEqual(suppliedBuffer, configuredBuffer);
      if (!secretMatches) {
        return res.status(403).json({
          success: false,
          message: 'Invalid or missing faculty authorization code.'
        });
      }
    }

    // Role-specific field validation (check department first to preserve existing validation order)
    if ((normalizedRole === 'student' || normalizedRole === 'faculty') &&
        (typeof department !== 'string' || !department.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Department is required for student and faculty accounts.'
      });
    }

    if (normalizedRole === 'student' && (typeof year !== 'string' || !year.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Academic year is required for student registration.'
      });
    }
    if (normalizedRole === 'student' && !isAcademicYear(year.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Academic year must be one of 1st Year, 2nd Year, 3rd Year, or 4th Year.'
      });
    }

    if (normalizedRole === 'student' && (typeof rollNumber !== 'string' || !rollNumber.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Roll number is required for student registration.'
      });
    }

    // Check for duplicate email
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    // Create user
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: normalizedRole,
      department: department ? department.trim() : '',
      year: normalizedRole === 'student' ? (year ? year.trim() : '') : 'Staff',
      studentId: typeof studentId === 'string' ? studentId.trim() : '',
      rollNumber: normalizedRole === 'student' && typeof rollNumber === 'string' ? rollNumber.trim() : ''
    });

    const token = signToken({
      id: user._id.toString(),
      role: user.role,
      email: user.email,
      name: user.name,
      department: user.department || ''
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toJSON()
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }
    next(error);
  }
};

/**
 * @desc    Authenticate user & return profile
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find user by normalized email
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect email or password. Please check your credentials.'
      });
    }

    // Verify password securely
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect email or password. Please check your credentials.'
      });
    }

    const token = signToken({
      id: user._id.toString(),
      role: user.role,
      email: user.email,
      name: user.name,
      department: user.department || ''
    });

    res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}.`,
      token,
      user: user.toJSON()
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get authenticated caller's profile
 * @route   GET /api/auth/me
 * @access  Private (Authenticated via Bearer Token)
 */
const getMe = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Invalid or missing session token.'
      });
    }

    res.status(200).json({
      success: true,
      user: typeof req.user.toJSON === 'function' ? req.user.toJSON() : req.user
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe
};
