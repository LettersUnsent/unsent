(() => {
  'use strict';

  const CAPSULE_FORMAT = 'unsent-letter';

  function bytesToBase64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function bytesToBase64Url(bytes) {
    return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    return base64ToBytes(padded);
  }

  function encodeUTF8Base64(text) {
    return bytesToBase64(new TextEncoder().encode(text));
  }

  function decodeUTF8Base64(b64) {
    return new TextDecoder().decode(base64ToBytes(b64));
  }

  async function compressBytes(bytes) {
    if (typeof CompressionStream === 'undefined') {
      return { compressed: false, bytes };
    }
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      const buf = await new Response(stream).arrayBuffer();
      const out = new Uint8Array(buf);
      return out.length < bytes.length
        ? { compressed: true, bytes: out }
        : { compressed: false, bytes };
    } catch {
      return { compressed: false, bytes };
    }
  }

  async function decompressBytes(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('NO_DECOMPRESS');
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }

  async function deriveAesKey(passphrase, salt) {
    const rawKey = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(passphrase),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
      rawKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptText(plainText, passphrase) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('NO_SUBTLE');
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(passphrase, salt);
    const cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(plainText)
    );
    return {
      alg: 'AES-GCM',
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      data: bytesToBase64(new Uint8Array(cipherBuf))
    };
  }

  async function decryptText(payload, passphrase) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('NO_SUBTLE');
    }
    const salt = base64ToBytes(payload.salt);
    const iv = base64ToBytes(payload.iv);
    const data = base64ToBytes(payload.data);
    const key = await deriveAesKey(passphrase, salt);
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      data
    );
    return new TextDecoder().decode(plainBuf);
  }

  // 构建 .unsent 文件 JSON，兼容 v1 旧文件格式
  async function buildCapsuleObject(letter, unlockDate, passphrase) {
    const inner = JSON.stringify({
      to: letter.to,
      body: letter.body,
      from: letter.from || '',
      writtenDate: letter.writtenDate,
      weather: letter.weather || '',
      paper: letter.paper || 'xuan',
      vertical: Boolean(letter.vertical),
      seal: letter.seal || null,
      postscripts: Array.isArray(letter.postscripts) ? letter.postscripts : []
    });

    const capsule = {
      format: CAPSULE_FORMAT,
      version: 2,
      to: letter.to,
      writtenDate: letter.writtenDate,
      unlockDate: unlockDate || null,
      weather: letter.weather || '',
      seal: letter.seal || null,
      createdAt: new Date().toISOString(),
      encrypted: Boolean(passphrase)
    };

    if (passphrase) {
      capsule.crypto = await encryptText(inner, passphrase);
    } else {
      capsule.payload = encodeUTF8Base64(inner);
    }
    return capsule;
  }

  async function buildCapsuleJson(letter, unlockDate, passphrase) {
    const capsule = await buildCapsuleObject(letter, unlockDate, passphrase);
    return JSON.stringify(capsule, null, 2);
  }

  // 把胶囊压缩编进 URL hash，内容留在本地锚点不经过服务器
  async function encodeLinkCapsule(letter, unlockDate, passphrase) {
    const capsule = await buildCapsuleObject(letter, unlockDate, passphrase);
    const compact = {
      v: 2,
      to: capsule.to,
      wd: capsule.writtenDate,
      ud: capsule.unlockDate,
      w: capsule.weather,
      s: capsule.seal,
      e: capsule.encrypted ? 1 : 0
    };
    if (capsule.encrypted) {
      compact.c = capsule.crypto;
    } else {
      compact.p = capsule.payload;
    }

    const rawBytes = new TextEncoder().encode(JSON.stringify(compact));
    const { compressed, bytes } = await compressBytes(rawBytes);
    const prefix = compressed ? 'z.' : 'u.';
    return prefix + bytesToBase64Url(bytes);
  }

  async function decodeLinkCapsule(token) {
    if (!token || typeof token !== 'string') {
      throw new Error('INVALID_TOKEN');
    }
    let bytes;
    if (token.startsWith('z.')) {
      bytes = await decompressBytes(base64UrlToBytes(token.slice(2)));
    } else if (token.startsWith('u.')) {
      bytes = base64UrlToBytes(token.slice(2));
    } else {
      throw new Error('INVALID_TOKEN');
    }
    const compact = JSON.parse(new TextDecoder().decode(bytes));
    if (!compact || compact.v !== 2) {
      throw new Error('INVALID_TOKEN');
    }
    return {
      format: CAPSULE_FORMAT,
      version: 2,
      to: compact.to || '未署名',
      writtenDate: compact.wd || '',
      unlockDate: compact.ud || null,
      weather: compact.w || '',
      seal: compact.s || null,
      encrypted: Boolean(compact.e),
      crypto: compact.c || null,
      payload: compact.p || null,
      fromLink: true
    };
  }

  function decodePlainCapsule(capsule) {
    const parsed = JSON.parse(decodeUTF8Base64(capsule.payload));
    return {
      to: parsed.to || capsule.to || '未署名',
      body: parsed.body || '',
      from: parsed.from || '',
      writtenDate: parsed.writtenDate || capsule.writtenDate || '',
      unlockDate: capsule.unlockDate || null,
      weather: parsed.weather || capsule.weather || '',
      paper: parsed.paper || 'xuan',
      vertical: Boolean(parsed.vertical),
      seal: parsed.seal || capsule.seal || null,
      postscripts: Array.isArray(parsed.postscripts) ? parsed.postscripts : []
    };
  }

  async function decryptCapsule(capsule, passphrase) {
    const plain = await decryptText(capsule.crypto, passphrase);
    const parsed = JSON.parse(plain);
    return {
      to: parsed.to || capsule.to || '未署名',
      body: parsed.body || '',
      from: parsed.from || '',
      writtenDate: parsed.writtenDate || capsule.writtenDate || '',
      unlockDate: capsule.unlockDate || null,
      weather: parsed.weather || capsule.weather || '',
      paper: parsed.paper || 'xuan',
      vertical: Boolean(parsed.vertical),
      seal: parsed.seal || capsule.seal || null,
      postscripts: Array.isArray(parsed.postscripts) ? parsed.postscripts : []
    };
  }

  window.UnsentCrypto = {
    CAPSULE_FORMAT,
    buildCapsuleJson,
    encodeLinkCapsule,
    decodeLinkCapsule,
    decodePlainCapsule,
    decryptCapsule
  };
})();
