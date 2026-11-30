import { CONFIG } from '../config/config';
import { storageService } from './storageService';

const postQuery = async (url, query, fileId) => {
  const token = await storageService.getToken();
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(fileId ? { query, fileId } : { query }),
  });

  const answer = await response.text();

  if (!response.ok) {
    throw new Error(answer || `AI request failed (Status: ${response.status})`);
  }

  return answer;
};

export const aiAgentService = {
  askWithContext: (query, fileId) =>
    postQuery(CONFIG.AI_AGENT_URL, query, fileId),
  askDirectly: (query) => postQuery(CONFIG.AI_AGENT_DIRECT_URL, query),
};
