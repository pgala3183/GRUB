import axios from "axios";
import { Platform } from "react-native";
import Constants from "expo-constants";

/**
 * API base for menu/order/voice. Override with EXPO_PUBLIC_API_URL (e.g. http://192.168.1.10:3001/api).
 * Web on LAN uses the same host as the page + port 3001. Android emulator uses 10.0.2.2.
 */
export function getApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv && String(fromEnv).trim().length > 0) {
    const u = String(fromEnv).trim().replace(/\/+$/, "");
    return u.endsWith("/api") ? u : `${u}/api`;
  }

  if (Platform.OS === "web" && typeof window !== "undefined") {
    const { protocol, hostname } = window.location;
    if (hostname !== "localhost" && hostname !== "127.0.0.1") {
      return `${protocol}//${hostname}:3001/api`;
    }
    return "http://localhost:3001/api";
  }

  const packagerHost = getPackagerLanHost();

  if (Platform.OS === "android") {
    if (Constants.isDevice === false) return "http://10.0.2.2:3001/api";
    if (packagerHost) return `http://${packagerHost}:3001/api`;
    return "http://localhost:3001/api";
  }

  if (Platform.OS === "ios") {
    if (packagerHost) return `http://${packagerHost}:3001/api`;
    return "http://localhost:3001/api";
  }

  return "http://localhost:3001/api";
}

function getPackagerLanHost(): string | null {
  try {
    const expoConfig = Constants.expoConfig as { hostUri?: string } | undefined;
    const manifest = Constants.manifest as { debuggerHost?: string } | undefined;
    const uri = expoConfig?.hostUri ?? manifest?.debuggerHost;
    if (!uri || typeof uri !== "string") return null;
    const host = uri.split(":")[0]?.trim();
    if (!host || host === "localhost" || host === "127.0.0.1") return null;
    return host;
  } catch {
    return null;
  }
}

export const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 90000
});
