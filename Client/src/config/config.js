import { Platform } from 'react-native';

const DEFAULT_HOST = Platform.OS === 'android' ? 'http://10.0.2.2' : 'http://localhost';
const HOST = (process.env.EXPO_PUBLIC_API_HOST || DEFAULT_HOST).replace(/\/+$/, '');
const REALM = 'forma_realm';

export const CONFIG = {
  KEYCLOAK_TOKEN_URL: `${HOST}:9090/realms/${REALM}/protocol/openid-connect/token`,
  KEYCLOAK_AUTH_URL: `${HOST}:9090/realms/${REALM}/protocol/openid-connect/auth`,
  SPRING_BOOT_URL: `${HOST}:8080/common-user-login/common/user/login/dashboard`,
  AI_AGENT_URL: `${HOST}:8080/common-ai-agent/add/user/context`,
  AI_AGENT_DIRECT_URL: `${HOST}:8080/common-ai-agent/ask`,
  FILE_UPLOAD_URL: `${HOST}:8080/common-utility/file/upload`,
  CLIENT_ID: 'forma_client',
};