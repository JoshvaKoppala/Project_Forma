import { CONFIG } from '../config/config';
import { storageService } from './storageService';
import { clientLogger, createRequestId, getEndpointLabel } from './clientLogger';

const postQuery = async (url, query, fileId, mode) => {
  const requestId = createRequestId();
  const startedAt = Date.now();
  const endpoint = getEndpointLabel(url);
  clientLogger.info('ai.request.started', {
    requestId,
    endpoint,
    mode,
    hasFileContext: Boolean(fileId),
  });

  let token;
  try {
    token = await storageService.getToken();
  } catch (error) {
    clientLogger.error('ai.auth_token.lookup_failed', error, { requestId, endpoint });
    throw error;
  }

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(fileId ? { query, fileId } : { query }),
    });
  } catch (error) {
    clientLogger.error(
      'ai.request.network_failed',
      error,
      { requestId, endpoint, mode, durationMs: Date.now() - startedAt },
      { includeMessage: true },
    );
    throw error;
  }

  clientLogger.info('ai.response.received', {
    requestId,
    endpoint,
    mode,
    status: response.status,
    authChallenge: response.headers.get('www-authenticate') || 'not_provided',
    hasAccessToken: Boolean(token),
    durationMs: Date.now() - startedAt,
  });

  const answer = await response.text();
  if (!response.ok) {
    const error = new Error(answer || `AI request failed (Status: ${response.status})`);
    error.status = response.status;
    clientLogger.error('ai.request.rejected', error, {
      requestId,
      endpoint,
      mode,
      status: response.status,
      durationMs: Date.now() - startedAt,
    });
    throw error;
  }

  clientLogger.info('ai.request.succeeded', {
    requestId,
    endpoint,
    mode,
    durationMs: Date.now() - startedAt,
  });
  return answer;
};

export const aiAgentService = {
  askWithContext: (query, fileId) =>
    postQuery(CONFIG.AI_AGENT_URL, query, fileId, 'context'),
  askDirectly: (query) => postQuery(CONFIG.AI_AGENT_DIRECT_URL, query, null, 'direct'),
};
