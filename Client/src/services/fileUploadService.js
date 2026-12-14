import { Platform } from 'react-native';
import { fetch } from 'expo/fetch';
import { File } from 'expo-file-system';
import { CONFIG } from '../config/config';
import { storageService } from './storageService';
import { clientLogger, createRequestId, getEndpointLabel } from './clientLogger';

const uploadWithNativeXhr = (url, formData, token) => new Promise((resolve, reject) => {
  const request = new XMLHttpRequest();
  request.open('POST', url);
  if (token) {
    request.setRequestHeader('Authorization', `Bearer ${token}`);
  }
  request.onload = () => resolve({
    ok: request.status >= 200 && request.status < 300,
    status: request.status,
    text: async () => request.responseText,
  });
  request.onerror = () => reject(new Error('Network request failed.'));
  request.ontimeout = () => reject(new Error('The file upload request timed out.'));
  request.send(formData);
});

export const fileUploadService = {
  upload: async (file) => {
    const requestId = createRequestId();
    const startedAt = Date.now();
    const endpoint = getEndpointLabel(CONFIG.FILE_UPLOAD_URL);
    const formData = new FormData();
    if (Platform.OS === 'web') {
      formData.append('file', file.file || new File(file.uri), file.name);
    } else {
      formData.append('file', {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || 'application/pdf',
      });
    }

    clientLogger.info('file_upload.request.started', {
      requestId,
      endpoint,
      fileSizeBytes: Number.isFinite(file.size) ? file.size : undefined,
    });

    let token;
    try {
      token = await storageService.getToken();
    } catch (error) {
      clientLogger.error('file_upload.auth_token.lookup_failed', error, {
        requestId,
        endpoint,
      });
      throw error;
    }

    let response;
    try {
      response = Platform.OS === 'web'
        ? await fetch(CONFIG.FILE_UPLOAD_URL, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData,
        })
        : await uploadWithNativeXhr(CONFIG.FILE_UPLOAD_URL, formData, token);
    } catch (error) {
      clientLogger.error(
        'file_upload.request.network_failed',
        error,
        { requestId, endpoint, durationMs: Date.now() - startedAt },
        { includeMessage: true },
      );
      throw error;
    }

    const resultText = await response.text();
    if (!response.ok) {
      const error = new Error(
        resultText || `File upload failed (Status: ${response.status})`,
      );
      error.status = response.status;
      clientLogger.error('file_upload.request.rejected', error, {
        requestId,
        endpoint,
        status: response.status,
        durationMs: Date.now() - startedAt,
      });
      throw error;
    }

    clientLogger.info('file_upload.response.received', {
      requestId,
      endpoint,
      status: response.status,
      durationMs: Date.now() - startedAt,
    });

    let result;
    try {
      result = JSON.parse(resultText);
    } catch (parseError) {
      const error = new Error('The server returned an invalid response after upload.');
      clientLogger.error('file_upload.response.invalid_json', error, {
        requestId,
        endpoint,
        status: response.status,
        durationMs: Date.now() - startedAt,
        parseErrorType: parseError instanceof Error ? parseError.name : typeof parseError,
      });
      throw error;
    }

    if (!result || typeof result.fileId !== 'string' || !result.fileId) {
      const error = new Error('The upload response did not include a file ID.');
      clientLogger.error('file_upload.response.invalid_shape', error, {
        requestId,
        endpoint,
        status: response.status,
        durationMs: Date.now() - startedAt,
      });
      throw error;
    }

    clientLogger.info('file_upload.request.succeeded', {
      requestId,
      endpoint,
      durationMs: Date.now() - startedAt,
      hasFileId: true,
    });
    return result;
  },
};
