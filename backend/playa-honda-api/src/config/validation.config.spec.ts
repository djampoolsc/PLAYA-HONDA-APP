import { validateEnvironment } from './validation.config.js';

const baseEnv = {
  DB_APP_USER: 'root',
  DB_APP_NAME: 'playa_honda_app',
  DB_ORIGINAL_USER: 'root',
  DB_ORIGINAL_NAME: 'wevjwbte_playahon_data',
  JWT_ACCESS_SECRET: 'test-secret-of-at-least-thirty-two-characters-long',
};

describe('validateEnvironment', () => {
  it('aplica valores por defecto y marca las variables obligatorias', () => {
    const env = validateEnvironment(baseEnv);

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3000);
    expect(env.HOST).toBe('127.0.0.1');
    expect(env.DB_APP_PORT).toBe(3306);
    expect(env.DB_ORIGINAL_PORT).toBe(3306);
    expect(env.DB_APP_PASSWORD).toBe('');
    expect(env.FIREBASE_ENABLED).toBe(false);
    expect(env.SWAGGER_ENABLED).toBeUndefined();
    expect(env.JWT_ACCESS_TTL_SECONDS).toBe(900);
    expect(env.JWT_REFRESH_TTL_DAYS).toBe(30);
    expect(env.JWT_ISSUER).toBe('playa-honda-api');
    expect(env.JWT_AUDIENCE).toBe('playa-honda-app');
    expect(env.UPLOAD_DIR).toBe('storage/uploads');
    expect(env.UPLOAD_MAX_SIZE_BYTES).toBe(5 * 1024 * 1024);
  });

  it('convierte números y booleanos que llegan como texto', () => {
    const env = validateEnvironment({
      ...baseEnv,
      PORT: '4000',
      THROTTLE_LIMIT: '25',
      SWAGGER_ENABLED: 'false',
      FIREBASE_ENABLED: 'false',
      DB_SSL: 'true',
      JWT_ACCESS_TTL_SECONDS: '600',
      JWT_REFRESH_TTL_DAYS: '7',
    });

    expect(env.PORT).toBe(4000);
    expect(env.THROTTLE_LIMIT).toBe(25);
    expect(env.SWAGGER_ENABLED).toBe(false);
    expect(env.FIREBASE_ENABLED).toBe(false);
    expect(env.DB_SSL).toBe(true);
    expect(env.JWT_ACCESS_TTL_SECONDS).toBe(600);
    expect(env.JWT_REFRESH_TTL_DAYS).toBe(7);
  });

  it('falla si falta una variable obligatoria', () => {
    expect(() =>
      validateEnvironment({
        DB_ORIGINAL_USER: 'root',
        DB_ORIGINAL_NAME: 'wevjwbte_playahon_data',
        JWT_ACCESS_SECRET: baseEnv.JWT_ACCESS_SECRET,
      }),
    ).toThrow(/DB_APP_USER/);
  });

  it('falla si falta JWT_ACCESS_SECRET o es demasiado corto', () => {
    const withoutJwt = { ...baseEnv, JWT_ACCESS_SECRET: undefined };
    expect(() => validateEnvironment(withoutJwt)).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => validateEnvironment({ ...baseEnv, JWT_ACCESS_SECRET: 'corto' })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
  });

  it('falla con un puerto fuera de rango', () => {
    expect(() => validateEnvironment({ ...baseEnv, PORT: '99999' })).toThrow(/PORT/);
  });

  it('exige credenciales de Firebase cuando FIREBASE_ENABLED=true', () => {
    expect(() => validateEnvironment({ ...baseEnv, FIREBASE_ENABLED: 'true' })).toThrow(
      /FIREBASE_PROJECT_ID/,
    );
  });

  it('permite una cuenta de servicio Firebase en Base64', () => {
    const serviceAccount = Buffer.from(
      JSON.stringify({
        project_id: 'plh-mobil',
        client_email: 'firebase-adminsdk@example.test',
        private_key: '-----BEGIN PRIVATE KEY-----\\ntest\\n-----END PRIVATE KEY-----',
      }),
    ).toString('base64');
    const env = validateEnvironment({
      ...baseEnv,
      FIREBASE_ENABLED: 'true',
      FIREBASE_SERVICE_ACCOUNT_JSON_BASE64: serviceAccount,
    });
    expect(env.FIREBASE_ENABLED).toBe(true);
    expect(env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64).toBe(serviceAccount);
  });
});
