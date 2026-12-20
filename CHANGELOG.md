# Changelog

## [2.0.0] - 2026-12-20

### Added

- Isolated MongoDB and email testing infrastructure.
- Expanded automated test coverage to 90 tests.
- Session ID based device management.
- Startup environment validation.
- Database readiness endpoint.
- Express application factory.
- Windows and Linux continuous integration.
- Strict zero-warning linting.

### Fixed

- Conflicting MongoDB email indexes.
- Unsafe refresh-token TTL index declaration.
- Logout and refresh-session revocation.
- Token invalidation after password changes.
- Authentication input types and bcrypt password limits.
- Account recovery response privacy.
- Email change verification and recovery token invalidation.
- HTTP error response consistency.
- Database lifecycle and graceful shutdown.
- Health endpoint rate limiting.

### Changed

- Upgraded Mongoose to version 9.
- Upgraded Nodemailer to version 10.
- Updated vulnerable dependencies.
- Replaced the external UUID package with native Node.js crypto.
- Adopted Node.js 24 as the runtime baseline.
- Required current passwords for account email changes.
- Changed session revocation to use session IDs.

### Compatibility

- Existing authentication tokens require fresh login.
- Clients must adopt the updated profile and session request formats.
- Existing MongoDB TTL indexes require separate inspection and migration.

## [1.0.0]

- Initial authentication backend.
- Registration, login and JWT authentication.
- Email verification and password recovery.
- MongoDB integration and rate limiting.
