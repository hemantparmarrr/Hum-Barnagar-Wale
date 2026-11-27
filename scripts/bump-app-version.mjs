import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const VERSION_FILE = path.join(DATA_DIR, 'app_release_version.json');
const MANIFEST_FILE = path.join(ROOT_DIR, 'public', 'manifest.webmanifest');

export function formatAppVersion(versionCode) {
  const safeCode = Math.max(1, Math.floor(Number(versionCode) || 1));
  const totalThousandths = 100000 + safeCode; // 1 => 100001 => 1.00.001
  const major = Math.floor(totalThousandths / 100000);
  const minor = Math.floor((totalThousandths % 100000) / 1000);
  const patch = totalThousandths % 1000;
  return `${major}.${String(minor).padStart(2, '0')}.${String(patch).padStart(3, '0')}`;
}

function collectFilesRecursive(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFilesRecursive(full, acc);
    } else if (entry.isFile()) {
      acc.push(full);
    }
  }
  return acc;
}

function computeWebsiteFingerprint() {
  const hash = crypto.createHash('sha256');
  const staticTargets = [
    path.join(ROOT_DIR, 'index.html'),
    path.join(ROOT_DIR, 'package.json'),
    path.join(ROOT_DIR, 'server.ts'),
    path.join(ROOT_DIR, 'public', 'sw.js'),
  ];
  const srcFiles = collectFilesRecursive(path.join(ROOT_DIR, 'src'));
  const allTargets = [...staticTargets, ...srcFiles];

  for (const file of allTargets) {
    if (!fs.existsSync(file)) continue;
    const rel = path.relative(ROOT_DIR, file);
    const content = fs.readFileSync(file);
    hash.update(rel);
    hash.update('\0');
    hash.update(content);
    hash.update('\0');
  }
  return hash.digest('hex');
}

function syncManifestVersion(versionName) {
  try {
    if (!fs.existsSync(MANIFEST_FILE)) return;
    const raw = fs.readFileSync(MANIFEST_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed.version !== versionName) {
      parsed.version = versionName;
      fs.writeFileSync(MANIFEST_FILE, JSON.stringify(parsed, null, 2) + '\n', 'utf-8');
    }
  } catch (err) {
    console.warn('[AppVersion] Could not sync manifest.webmanifest version:', err?.message || err);
  }
}

function run() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const currentHash = computeWebsiteFingerprint();
  const nowIso = new Date().toISOString();

  let state = null;
  if (fs.existsSync(VERSION_FILE)) {
    try {
      state = JSON.parse(fs.readFileSync(VERSION_FILE, 'utf-8'));
    } catch {
      state = null;
    }
  }

  if (!state || typeof state !== 'object' || !Number.isFinite(Number(state.versionCode))) {
    const initialVersion = formatAppVersion(1);
    state = {
      packageId: 'in.humbarnagarwale.app',
      appName: 'हम बड़नगर वाले',
      launcherName: 'बड़नगर वाले',
      liveSiteUrl: 'https://humbarnagarwale.ai.studio',
      versionCode: 1,
      versionName: initialVersion,
      contentHash: currentHash,
      sha256CertFingerprints: [],
      lastUpdatedAt: nowIso,
      lastUpdatedReason: 'प्रारंभिक Play Store वर्जन v1.00.001 सेटअप',
      releaseHistory: [
        {
          versionCode: 1,
          versionName: initialVersion,
          trigger: 'INIT',
          note: 'प्रारंभिक Play Store वर्जन 1.00.001',
          at: nowIso,
        },
      ],
    };
    fs.writeFileSync(VERSION_FILE, JSON.stringify(state, null, 2), 'utf-8');
    syncManifestVersion(initialVersion);
    console.log(`[AppVersion] Initialized Play Store release version at v${initialVersion} (versionCode: 1)`);
    return;
  }

  if (state.contentHash !== currentHash) {
    const nextCode = Math.max(1, Math.floor(Number(state.versionCode))) + 1;
    const nextVersion = formatAppVersion(nextCode);
    const history = Array.isArray(state.releaseHistory) ? state.releaseHistory.slice(0, 49) : [];
    history.unshift({
      versionCode: nextCode,
      versionName: nextVersion,
      trigger: 'AUTO_BUILD_PUBLISH',
      note: 'वेबसाइट अपडेट / पब्लिश पर स्वतः +0.00.001 वर्जन वृद्धि',
      at: nowIso,
    });
    state = {
      ...state,
      versionCode: nextCode,
      versionName: nextVersion,
      contentHash: currentHash,
      lastUpdatedAt: nowIso,
      lastUpdatedReason: 'वेबसाइट अपडेट / पब्लिश पर स्वतः +0.00.001 वर्जन वृद्धि',
      releaseHistory: history,
    };
    fs.writeFileSync(VERSION_FILE, JSON.stringify(state, null, 2), 'utf-8');
    syncManifestVersion(nextVersion);
    console.log(`[AppVersion] Auto-bumped Play Store release version to v${nextVersion} (versionCode: ${nextCode})`);
  } else {
    const vName = formatAppVersion(state.versionCode);
    syncManifestVersion(vName);
    console.log(`[AppVersion] Play Store release version unchanged at v${vName} (versionCode: ${state.versionCode})`);
  }
}

run();
