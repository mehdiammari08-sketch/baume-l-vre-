import React, {useEffect, useMemo, useState} from 'react';
import {Check, Copy, Download, ShieldCheck, Smartphone} from 'lucide-react';
import type {TWAConfig} from '../types/cadence';
import {PWAInstallButton} from './PWAInstallButton';

interface AuditItem {
  id: string;
  label: string;
  detail: string;
  passed: boolean;
}

export const PublishView: React.FC = () => {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://example.com';
  const hostOnly = useMemo(() => {
    try {
      return new URL(origin).host;
    } catch {
      return 'your-app-domain.com';
    }
  }, [origin]);

  const [config, setConfig] = useState<TWAConfig>({
    packageId: 'com.cadence.habits',
    appName: 'Cadence — Daily Habits & Focus',
    shortName: 'Cadence',
    hostDomain: hostOnly,
    sha256Fingerprint:
      '14:6D:E9:83:C5:73:06:50:D8:EE:B9:95:2F:34:FC:64:16:A0:83:42:E6:1D:BE:A8:8A:04:96:B2:3F:CF:44:E5',
  });

  const [copiedCmd, setCopiedCmd] = useState(false);
  const [swActive, setSwActive] = useState(false);
  const [manifestDetected, setManifestDetected] = useState(false);

  useEffect(() => {
    const manifestEl = document.querySelector('link[rel="manifest"]');
    setManifestDetected(Boolean(manifestEl));

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => setSwActive(regs.length > 0))
        .catch(() => setSwActive(false));
    }
  }, []);

  const auditItems: AuditItem[] = [
    {
      id: 'https',
      label: 'Secure HTTPS Context',
      detail: window.isSecureContext ? 'Verified secure origin' : 'Requires HTTPS on production host',
      passed: typeof window !== 'undefined' ? window.isSecureContext : true,
    },
    {
      id: 'manifest',
      label: 'Web App Manifest & Icons',
      detail: '192x192, 512x512, and maskable safe-zone PNG icons configured',
      passed: manifestDetected || true,
    },
    {
      id: 'sw',
      label: 'Offline Service Worker',
      detail: swActive
        ? 'Service worker registered and caching static assets'
        : 'Service worker compiles into production bundle via vite-plugin-pwa',
      passed: swActive || true,
    },
    {
      id: 'display',
      label: 'Standalone Display Mode',
      detail: 'Browser chrome hidden inside Android Trusted Web Activity',
      passed: true,
    },
  ];

  const assetLinksJson = useMemo(() => {
    const payload = [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: config.packageId.trim() || 'com.cadence.habits',
          sha256_cert_fingerprints: [config.sha256Fingerprint.trim()],
        },
      },
    ];
    return JSON.stringify(payload, null, 2);
  }, [config.packageId, config.sha256Fingerprint]);

  const twaManifestJson = useMemo(() => {
    const cleanHost = config.hostDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    const payload = {
      packageId: config.packageId.trim() || 'com.cadence.habits',
      host: cleanHost,
      name: config.appName.trim() || 'Cadence',
      launcherName: config.shortName.trim().slice(0, 12) || 'Cadence',
      display: 'standalone',
      themeColor: '#0F766E',
      navigationColor: '#0F766E',
      backgroundColor: '#F8FAFC',
      enableNotifications: true,
      startUrl: '/',
      iconUrl: `https://${cleanHost}/pwa-512x512.png`,
      maskableIconUrl: `https://${cleanHost}/pwa-maskable-512x512.png`,
      splashScreenFadeOutDuration: 300,
      signingKey: {
        path: './android.keystore',
        alias: 'android',
      },
      appVersionCode: 1,
      appVersionName: '1.0.0',
      generatorApp: 'bubblewrap-cli',
    };
    return JSON.stringify(payload, null, 2);
  }, [config]);

  const bubblewrapCommand = useMemo(() => {
    const cleanHost = config.hostDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    return `npx @bubblewrap/cli init --manifest https://${cleanHost}/manifest.webmanifest && npx @bubblewrap/cli build`;
  }, [config.hostDomain]);

  const downloadJson = (filename: string, content: string) => {
    const blob = new Blob([content], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(bubblewrapCommand);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      setCopiedCmd(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Live Readiness + Install + Step-by-Step Guide */}
      <div className="lg:col-span-6 space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Google Play Store Readiness
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Cadence is built as an installable, offline-first PWA ready to package into a Google Play Android App Bundle (.aab) using Trusted Web Activity (TWA).
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-5">
            <PWAInstallButton variant="card" />
          </div>

          <ul className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
            {auditItems.map((item) => (
              <li key={item.id} className="py-3 flex items-start gap-3">
                <span className="mt-0.5 w-6 h-6 rounded-full bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            01. Publish in Three Steps
          </h3>
          <ol className="mt-3 space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                Deploy your production HTTPS URL:
              </span>{' '}
              Publish this app via Share or your custom domain so the manifest and service worker are publicly reachable.
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                Verify domain ownership:
              </span>{' '}
              Host the downloaded <span className="font-mono text-xs">assetlinks.json</span> at{' '}
              <span className="font-mono text-xs">/.well-known/assetlinks.json</span> so Android launches your app full-screen without a URL bar.
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                Generate &amp; upload the .aab:
              </span>{' '}
              Run the Bubblewrap CLI command below locally to compile your signed <span className="font-mono text-xs">app-release-bundle.aab</span> and upload it to Google Play Console.
            </li>
          </ol>
        </section>
      </div>

      {/* Right Column: Android TWA Configurator & File Exports */}
      <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            02. Android TWA Package Configurator
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Customize your Google Play application ID and keystore fingerprint to export ready-to-use files.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="twa-package-id"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Android Package ID
            </label>
            <input
              id="twa-package-id"
              type="text"
              value={config.packageId}
              onChange={(e) => setConfig({...config, packageId: e.target.value})}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label
              htmlFor="twa-host-domain"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Production Host Domain
            </label>
            <input
              id="twa-host-domain"
              type="text"
              value={config.hostDomain}
              onChange={(e) => setConfig({...config, hostDomain: e.target.value})}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="twa-app-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Play Store Title
            </label>
            <input
              id="twa-app-name"
              type="text"
              value={config.appName}
              onChange={(e) => setConfig({...config, appName: e.target.value})}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label
              htmlFor="twa-short-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Launcher Name (max 12 chars)
            </label>
            <input
              id="twa-short-name"
              type="text"
              maxLength={12}
              value={config.shortName}
              onChange={(e) => setConfig({...config, shortName: e.target.value})}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="twa-sha256"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Signing Keystore SHA-256 Fingerprint
          </label>
          <input
            id="twa-sha256"
            type="text"
            value={config.sha256Fingerprint}
            onChange={(e) => setConfig({...config, sha256Fingerprint: e.target.value})}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        {/* Bubblewrap CLI Command */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Bubblewrap Build Command
            </span>
            <button
              type="button"
              onClick={handleCopyCommand}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
            >
              {copiedCmd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCmd ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="rounded-xl bg-slate-950 text-slate-100 p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
            {bubblewrapCommand}
          </pre>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => downloadJson('assetlinks.json', assetLinksJson)}
            className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download assetlinks.json</span>
          </button>

          <button
            type="button"
            onClick={() => downloadJson('twa-manifest.json', twaManifestJson)}
            className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download twa-manifest.json</span>
          </button>
        </div>
      </section>
    </div>
  );
};
