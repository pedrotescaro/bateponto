const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// O expo-sqlite na web usa wasm e SharedArrayBuffer, que exige estes dois cabeçalhos.
config.resolver.assetExts.push('wasm');
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  // O túnel pode encadear proxies. O Metro espera um único protocolo na URL.
  const forwarded = req.headers['x-forwarded-proto'];
  if (forwarded) {
    const protocols = String(forwarded).toLowerCase().split(',').map((part) => part.trim());
    const protocol = protocols.at(-1);
    if (protocol === 'http' || protocol === 'https') req.headers['x-forwarded-proto'] = protocol;
    else delete req.headers['x-forwarded-proto'];
  }
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;
