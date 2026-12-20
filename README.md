# Mini E-Commerce Backend

[![Backend CI](https://github.com/pujanrasaili/mini-ecommerce-backend/actions/workflows/backend-ci.yml/badge.svg)](https://github.com/pujanrasaili/mini-ecommerce-backend/actions/workflows/backend-ci.yml)

An authentication and account-management REST API built with Node.js, Express and MongoDB.

The backend provides registration, login, email verification, password recovery, profile management and device-session management for e-commerce applications.

## Features

- JWT access and refresh tokens
- Refresh-token rotation and reuse detection
- Password hashing using bcrypt
- Access-token invalidation after password changes and resets
- Account locking after repeated failed login attempts
- Email verification and password recovery
- Password-confirmed email address changes
- Individual session revocation and logout from all devices
- Request validation and standardized JSON error responses
- Configurable rate limiting and reverse proxy settings
- Health and database readiness endpoints
- Graceful HTTP and database shutdown

## Technology Stack

| Component | Technology |
|---|---|
| Runtime | Node.js 24+ |
| Web framework | Express 4 |
| Database | MongoDB |
| ODM | Mongoose 9 |
| Authentication | JSON Web Tokens |
| Password hashing | bcryptjs |
| Email | Nodemailer 10 |
| Testing | Jest, Supertest, MongoDB Memory Server |
| Code quality | ESLint |
| CI | GitHub Actions |

## Installation

Clone the repository:

```bash
git clone https://github.com/pujanrasaili/mini-ecommerce-backend.git
cd mini-ecommerce-backend
npm ci
```

Create a local environment file from `.env.example`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux or macOS:

```bash
cp .env.example .env
```

Configure the MongoDB connection, email service and JWT secrets in `.env`.

Generate two separate random JWT secrets using the following command twice:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Never commit the actual `.env` file or generated secrets.

## Running the Application

```bash
npm start
```

Development mode:

```bash
npm run dev
```

The example configuration uses port 3000.

## API Endpoints

### Public Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /health | HTTP service health |
| GET | /ready | Database readiness |
| POST | /api/auth/register | Register an account |
| POST | /api/auth/login | Authenticate |
| POST | /api/auth/refresh | Rotate refresh and access tokens |
| POST | /api/auth/verify-email | Verify email address |
| POST | /api/auth/resend-verification | Request verification email |
| POST | /api/auth/forgot-password | Request password recovery |
| POST | /api/auth/reset-password | Reset password |

### Authenticated Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/logout | Revoke current refresh session |
| POST | /api/auth/logout-all | Revoke all refresh sessions |
| POST | /api/auth/change-password | Change password |
| GET | /api/auth/profile | Retrieve account profile |
| PATCH | /api/auth/profile | Update account profile |
| GET | /api/auth/sessions | List stored sessions |
| DELETE | /api/auth/sessions | Revoke an individual session |

Protected routes accept a bearer access token or an access-token cookie.

### Registration Example

```json
{
  "email": "customer@example.com",
  "password": "SecurePass123!",
  "name": "Example Customer"
}
```

Send this JSON body to `POST /api/auth/register`.

### Changing an Email Address

Send the following body to `PATCH /api/auth/profile`:

```json
{
  "email": "updated@example.com",
  "currentPassword": "SecurePass123!"
}
```

Changing an email address requires the current password and resets the email verification state.

### Revoking a Session

Retrieve the session ID from `GET /api/auth/sessions`.

Send it to `DELETE /api/auth/sessions`:

```json
{
  "sessionId": "507f1f77bcf86cd799439011"
}
```

Session listing does not expose refresh tokens.

Revoking a refresh session prevents further refresh operations. Previously issued access tokens may remain valid until expiry unless credentials are changed.

## Security Configuration

- Passwords must satisfy the application's complexity policy and must not exceed 72 UTF-8 bytes.
- JWT secrets must be different and contain at least 32 UTF-8 bytes.
- Global rate limit: 100 requests per 15 minutes by default.
- Authentication route rate limit: 5 requests per 15 minutes by default.
- Access-token lifetime: 15 minutes by default.
- Refresh-token lifetime: 7 days by default.
- Email verification token lifetime: 24 hours.
- Password recovery token lifetime: 1 hour.
- Database readiness returns HTTP 503 when MongoDB is disconnected.

The rate limiter uses in-process memory. Multi-instance deployments require a shared rate-limit store.

## Testing and Code Quality

Run the complete test suite:

```bash
npm test -- --runInBand
```

Run linting:

```bash
npm run lint
```

Audit production dependencies:

```bash
npm audit --omit=dev
```

Version 2.0.0 includes 90 automated tests.

The tests use temporary MongoDB instances, dedicated test credentials and isolated email transports. They do not require access to a production database or SMTP account.

GitHub Actions runs tests, linting and production dependency auditing on Windows and Linux.

## Upgrading from Version 1.0.0

- Upgrade Node.js to version 24 or later.
- Configure separate JWT secrets meeting the minimum length requirement.
- Users must log in again because authentication token validation has changed.
- Use session IDs instead of refresh tokens when revoking individual sessions.
- Supply the current password when changing an email address.
- Remove any previously created TTL index on `refreshTokens.createdAt` after confirming the database, inspecting its indexes and taking appropriate backups. Removing a schema declaration does not remove an existing database index.
- Configure `TRUST_PROXY_HOPS` only when the deployment has a trusted reverse proxy.

Existing MongoDB databases and live SMTP delivery should be validated in a staging environment before production deployment.

## Project Structure

```text
src/
  config/       Database, email and environment configuration
  controllers/  Authentication and account operations
  middleware/   Authentication and error handling
  models/       User schema and account methods
  routes/       REST API routes
  utils/        JWT, response and shutdown utilities
  validators/   Request validation
  app.js        Express application factory
  index.js      Server startup
tests/          Automated tests
.github/        Continuous integration workflows
```

## Release History

See [CHANGELOG.md](CHANGELOG.md).

## Credits

Original classroom project by Milan Yadav.

Extended and maintained by Pujan Rasaili.

## License

MIT
