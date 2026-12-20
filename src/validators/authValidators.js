import { body, param, query, validationResult } from 'express-validator';

export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

export const registerValidator = [
  body('email')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .isLength({ max: 254 })
    .withMessage('Email address is too long')
    .bail()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 UTF-8 bytes')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  body('name')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  handleValidationErrors,
];

export const loginValidator = [
  body('email')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .isLength({ max: 254 })
    .withMessage('Email address is too long')
    .bail()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 UTF-8 bytes')
    .bail()
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors,
];

export const verifyEmailValidator = [
  body('token')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .notEmpty()
    .withMessage('Verification token is required')
    .isUUID()
    .withMessage('Invalid token format'),
  handleValidationErrors,
];

export const resendVerificationValidator = [
  body('email')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .isLength({ max: 254 })
    .withMessage('Email address is too long')
    .bail()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  handleValidationErrors,
];

export const forgotPasswordValidator = [
  body('email')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .isLength({ max: 254 })
    .withMessage('Email address is too long')
    .bail()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  handleValidationErrors,
];

export const resetPasswordValidator = [
  body('token')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .notEmpty()
    .withMessage('Reset token is required')
    .isUUID()
    .withMessage('Invalid token format'),
  body('password')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 UTF-8 bytes')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  handleValidationErrors,
];

export const refreshTokenValidator = [
  body('refreshToken')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .notEmpty()
    .withMessage('Refresh token is required'),
  handleValidationErrors,
];

export const changePasswordValidator = [
  body('currentPassword')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 UTF-8 bytes')
    .bail()
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 UTF-8 bytes')
    .bail()
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  handleValidationErrors,
];

export const updateProfileValidator = [
  body('name')
    .optional()
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .optional()
    .isString()
    .withMessage('Value must be a string')
    .bail()
    .isLength({ max: 254 })
    .withMessage('Email address is too long')
    .bail()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  handleValidationErrors,
];
