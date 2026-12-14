import { CONFIG } from '../config/config';
import { clientLogger, createRequestId, getEndpointLabel } from './clientLogger';

const createHttpError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getDuration = (startedAt) => Date.now() - startedAt;

const getJwtIssuer = (token) => {
  const payloadSegment = token.split('.')[1];
  if (!payloadSegment || typeof globalThis.atob !== 'function') {
    throw new Error('JWT payload decoding is unavailable.');
  }

  const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
  const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binaryPayload = globalThis.atob(paddedBase64);
  const encodedJson = Array.from(binaryPayload, (character) =>
    `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`,
  ).join('');
  const claims = JSON.parse(decodeURIComponent(encodedJson));

  if (typeof claims.iss !== 'string') {
    throw new Error('JWT payload does not include an issuer claim.');
  }

  return claims.iss;
};

const logJwtIssuer = (token, requestId) => {
  try {
    clientLogger.info('auth.token.issuer', {
      requestId,
      issuer: getJwtIssuer(token),
    });
  } catch (error) {
    clientLogger.warn('auth.token.issuer.unavailable', {
      requestId,
      errorType: error instanceof Error ? error.name : typeof error,
    });
  }
};

export const authService = {
  loginWithPassword: async (username, password) => {
    const requestId = createRequestId();
    const startedAt = Date.now();
    const endpoint = getEndpointLabel(CONFIG.KEYCLOAK_TOKEN_URL);
    const params = new URLSearchParams();
    params.append('grant_type', 'password');
    params.append('client_id', CONFIG.CLIENT_ID);
    params.append('username', username);
    params.append('password', password);

    clientLogger.info('auth.password.request.started', { requestId, endpoint });

    try {
      const response = await fetch(CONFIG.KEYCLOAK_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      clientLogger.info('auth.password.response.received', {
        requestId,
        endpoint,
        status: response.status,
        durationMs: getDuration(startedAt),
      });

      const data = await response.json();
      if (!response.ok) {
        throw createHttpError(data.error_description || 'Authentication failed.', response.status);
      }

      if (typeof data.access_token !== 'string' || !data.access_token) {
        throw new Error('Identity provider response did not include an access token.');
      }

      clientLogger.info('auth.password.request.succeeded', {
        requestId,
        endpoint,
        durationMs: getDuration(startedAt),
      });
      logJwtIssuer(data.access_token, requestId);
      return data.access_token;
    } catch (error) {
      clientLogger.error(
        'auth.password.request.failed',
        error,
        { requestId, endpoint, durationMs: getDuration(startedAt) },
        { includeMessage: !Number.isInteger(error?.status) },
      );
      throw error;
    }
  },

  exchangeSocialCode: async (code, redirectUri) => {
    const requestId = createRequestId();
    const startedAt = Date.now();
    const endpoint = getEndpointLabel(CONFIG.KEYCLOAK_TOKEN_URL);
    const params = new URLSearchParams();
    params.append('grant_type', 'authorization_code');
    params.append('client_id', CONFIG.CLIENT_ID);
    params.append('code', code);
    params.append('redirect_uri', redirectUri);

    clientLogger.info('auth.social.exchange.started', { requestId, endpoint });

    try {
      const response = await fetch(CONFIG.KEYCLOAK_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      clientLogger.info('auth.social.exchange.response.received', {
        requestId,
        endpoint,
        status: response.status,
        durationMs: getDuration(startedAt),
      });

      const data = await response.json();
      if (!response.ok) {
        throw createHttpError(
          data.error_description || 'Failed to exchange authorization code.',
          response.status,
        );
      }

      if (typeof data.access_token !== 'string' || !data.access_token) {
        throw new Error('Identity provider response did not include an access token.');
      }

      clientLogger.info('auth.social.exchange.succeeded', {
        requestId,
        endpoint,
        durationMs: getDuration(startedAt),
      });
      logJwtIssuer(data.access_token, requestId);
      return data.access_token;
    } catch (error) {
      clientLogger.error(
        'auth.social.exchange.failed',
        error,
        { requestId, endpoint, durationMs: getDuration(startedAt) },
        { includeMessage: !Number.isInteger(error?.status) },
      );
      throw error;
    }
  },

  fetchDashboard: async (accessToken) => {
    const requestId = createRequestId();
    const startedAt = Date.now();
    const endpoint = getEndpointLabel(CONFIG.SPRING_BOOT_URL);
    clientLogger.info('auth.dashboard.request.started', { requestId, endpoint });

    let response;
    try {
      response = await fetch(CONFIG.SPRING_BOOT_URL, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });
    } catch (error) {
      clientLogger.error(
        'auth.dashboard.network.failed',
        error,
        { requestId, endpoint, durationMs: getDuration(startedAt) },
        { includeMessage: true },
      );
      throw error;
    }

    clientLogger.info('auth.dashboard.response.received', {
      requestId,
      endpoint,
      status: response.status,
      authChallenge: response.headers.get('www-authenticate') || 'not_provided',
      durationMs: getDuration(startedAt),
    });

    if (!response.ok) {
      const error = createHttpError(
        `Dashboard request failed (Status: ${response.status})`,
        response.status,
      );
      clientLogger.error('auth.dashboard.request.rejected', error, {
        requestId,
        endpoint,
        durationMs: getDuration(startedAt),
      });
      throw error;
    }

    try {
      const contentType = response.headers.get('content-type');
      const dashboard = contentType?.includes('application/json')
        ? await response.json()
        : await response.text();

      clientLogger.info('auth.dashboard.request.succeeded', {
        requestId,
        endpoint,
        durationMs: getDuration(startedAt),
        responseFormat: contentType?.includes('application/json') ? 'json' : 'text',
      });
      return dashboard;
    } catch (error) {
      clientLogger.error('auth.dashboard.response.parse_failed', error, {
        requestId,
        endpoint,
        durationMs: getDuration(startedAt),
      });
      throw error;
    }
  },
};
