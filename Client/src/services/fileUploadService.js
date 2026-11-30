import { fetch } from 'expo/fetch';
import { File } from 'expo-file-system';
import { CONFIG } from '../config/config';
import { storageService } from './storageService';

export const fileUploadService = {
  upload: async (file) => {
    const formData = new FormData();
    formData.append('file', new File(file.uri), file.name);

    const token = await storageService.getToken();
    const response = await fetch(CONFIG.FILE_UPLOAD_URL, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });

    const resultText = await response.text();
    if (!response.ok) {
      throw new Error(resultText || `File upload failed (Status: ${response.status})`);
    }

    try {
      return JSON.parse(resultText);
    } catch {
      return { fileName: file.name };
    }
  },
};
