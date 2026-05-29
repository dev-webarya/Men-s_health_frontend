const DEFAULT_STUN_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

function splitUrls(value = '') {
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function getIceServers() {
  const turnUrls = splitUrls(import.meta.env.VITE_TURN_URLS || import.meta.env.VITE_TURN_URL || '');
  const username = import.meta.env.VITE_TURN_USERNAME || '';
  const credential = import.meta.env.VITE_TURN_CREDENTIAL || '';
  const turnServers = turnUrls.map((urls) => ({
    urls,
    ...(username ? { username } : {}),
    ...(credential ? { credential } : {}),
  }));

  return [...DEFAULT_STUN_SERVERS, ...turnServers];
}

export function createRtcConfiguration() {
  return {
    iceServers: getIceServers(),
    iceCandidatePoolSize: 10,
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
  };
}

export function logRtc(scope, message, data) {
  const prefix = `[${scope}] ${message}`;
  if (data === undefined) {
    console.info(prefix);
    return;
  }
  console.info(prefix, data);
}
