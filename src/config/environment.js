export function validateEnvironment(env = process.env) {
  const port = Number(env.PORT || 8000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  if (
    !env.MONGODB_URI ||
    !/^mongodb(\+srv)?:\/\//.test(env.MONGODB_URI)
  ) {
    throw new Error('A valid MONGODB_URI is required');
  }

  for (const key of ['JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    const value = env[key];

    if (!value || Buffer.byteLength(value.trim(), 'utf8') < 32) {
      throw new Error(`${key} must contain at least 32 UTF-8 bytes`);
    }
  }

  if (env.JWT_SECRET === env.JWT_REFRESH_SECRET) {
    throw new Error('Access and refresh token secrets must be different');
  }

  return { port };
}
