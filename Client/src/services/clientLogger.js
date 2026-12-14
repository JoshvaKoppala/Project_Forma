let requestSequence = 0;

const formatError = (error, includeMessage) => {
  const summary = {
    errorType: error instanceof Error ? error.name : typeof error,
  };
  const status = Number(error?.status);

  if (Number.isInteger(status)) summary.status = status;
  if (includeMessage && error instanceof Error) {
    summary.message = error.message
      .replace(/\bBearer\s+[^\s]+/gi, 'Bearer [REDACTED]')
      .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g, '[REDACTED_JWT]');
  }

  return summary;
};

const writeLog = (level, event, details) => {
  const prefix = `[Forma][${new Date().toISOString()}][${level.toUpperCase()}] ${event}`;
  console[level](prefix, details);
};

export const clientLogger = {
  info: (event, details = {}) => writeLog('info', event, details),
  warn: (event, details = {}) => writeLog('warn', event, details),
  error: (event, error, details = {}, { includeMessage = false } = {}) =>
    writeLog('error', event, { ...details, ...formatError(error, includeMessage) }),
};

export const createRequestId = () => {
  requestSequence += 1;
  return `req-${Date.now().toString(36)}-${requestSequence.toString(36)}`;
};

export const getEndpointLabel = (url) => {
  try {
    const parsedUrl = new URL(url);
    return `${parsedUrl.host}${parsedUrl.pathname}`;
  } catch {
    return 'unknown-endpoint';
  }
};
