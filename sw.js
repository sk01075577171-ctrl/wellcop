/* ============================================================================
   WELLCOP LAB · 서비스 워커 (PWA 오프라인 셸)
   - 정적 셸(index.html·manifest·앱 아이콘·핵심 스크립트)을 미리 캐시
   - 화면 이동은 네트워크 우선 → 실패하면 캐시된 index.html 로 폴백
   - 그 밖의 같은 출처 GET 은 캐시 우선 + 백그라운드 갱신
   - 새 버전을 올릴 때 CACHE_NAME 의 v 값을 함께 올립니다.
   ============================================================================ */
'use strict';

var CACHE_NAME = 'wellcop-lab-v2.3.5';
var APP_VERSION = '2.3.5';
/* BUILD 는 셸 자산이 바뀔 때마다 갱신합니다 — 값이 바뀌면 새 워커가 설치되며
   CORE_ASSETS 를 다시 받아 옵니다(캐시 이름은 버전 그대로). */
var BUILD = '2026-12-13T22:35';
var CACHE_PREFIX = 'wellcop-lab-';
var BASE_URL = new URL('./', self.location.href);
var OFFLINE_URL = new URL('index.html', BASE_URL).href;
var MAX_RUNTIME_ENTRIES = 90;

var CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/data.js',
  './assets/backnav.js',
  './assets/cyworld.js',
  './assets/bots-voice.js',
  './assets/quote-room.js',
  './assets/quote-room.css',
  './assets/renewal-room.js',
  './assets/renewal-room.css',
  './assets/submit-room.js',
  './assets/submit-room.css',
  './assets/assoc-room.js',
  './assets/assoc-room.css',
  './assets/bid-room.js',
  './assets/bid-room.css',
  './assets/rodix-room.js',
  './assets/rodix-room.css',
  './assets/rooms.js',
  './assets/rooms.css',
  './assets/strategy.css',
  './assets/book-prompts.js',
  './assets/book-prompts.css',
  './assets/world3d.js',
  './assets/pwa.js',
  './assets/wellcop-octagon.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-192.png',
  './assets/icon-maskable-512.png',
  './assets/apple-touch-icon.png',
  './assets/secretary-avatar.png',
  './assets/secretary-smile.png',
  './assets/secretary-cheer.png',
  './assets/wellcop-logo.png',
  './assets/wellcop-seal.png',
  './assets/sample-plan.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      // 하나가 없어도 설치 전체가 깨지지 않게 개별로 담습니다.
      return Promise.all(CORE_ASSETS.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME) return caches.delete(key);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  var data = event.data || {};
  if (data.type === 'GET_VERSION' && event.source) {
    event.source.postMessage({ type: 'VERSION', version: APP_VERSION, cache: CACHE_NAME });
  }
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'CLEAR_CACHE') {
    event.waitUntil(caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k.indexOf(CACHE_PREFIX) === 0 ? caches.delete(k) : null;
      }));
    }));
  }
});

function isCacheable(resp) {
  return !!resp && resp.ok && (resp.type === 'basic' || resp.type === 'default');
}

/* 캐시가 무한정 커지지 않도록 오래된 항목부터 정리 */
function trimCache(cacheName, maxEntries) {
  caches.open(cacheName).then(function (cache) {
    cache.keys().then(function (keys) {
      if (keys.length <= maxEntries) return;
      var extra = keys.length - maxEntries;
      for (var i = 0; i < extra; i++) cache.delete(keys[i]);
    });
  });
}

function putInCache(request, response) {
  if (!isCacheable(response)) return;
  caches.open(CACHE_NAME).then(function (cache) {
    try {
      cache.put(request, response.clone()).then(function () {
        trimCache(CACHE_NAME, MAX_RUNTIME_ENTRIES);
      }).catch(function () {});
    } catch (e) { /* 리다이렉트 응답 등은 담지 않습니다 */ }
  });
}

/* 화면 이동: 네트워크 우선, 오프라인이면 캐시된 셸로 폴백
   - GitHub Pages CDN 이 예전 index.html 을 잠시 돌려주는 경우가 있어
     캐시를 건너뛰고(cache: 'no-store') 항상 새 문서를 받아 옵니다. */
function networkFirstNavigation(request) {
  var fresh;
  try { fresh = new Request(request, { cache: 'no-store' }); } catch (e) { fresh = request; }
  return fetch(fresh).then(function (resp) {
    putInCache(new Request(OFFLINE_URL), resp);
    return resp;
  }).catch(function () {
    return caches.match(request, { ignoreSearch: true }).then(function (cached) {
      return cached || caches.match(OFFLINE_URL, { ignoreSearch: true });
    }).then(function (cached) {
      if (cached) return cached;
      return new Response(
        '<!doctype html><html lang="ko"><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>WELLCOP LAB · 오프라인</title>' +
        '<body style="margin:0;min-height:100vh;display:grid;place-items:center;' +
        'background:#04201a;color:#f6efe1;font-family:system-ui,-apple-system,\'Malgun Gothic\',sans-serif;text-align:center;padding:24px">' +
        '<div><div style="font-size:40px">📡</div>' +
        '<h1 style="font-size:18px;letter-spacing:.06em;color:#efd9a7">WELLCOP LAB</h1>' +
        '<p style="font-size:13px;line-height:1.7;color:#c9c0ad">지금은 오프라인입니다.<br>' +
        '한 번이라도 열어 둔 화면이라면 연결 후 다시 열면 바로 보입니다.</p>' +
        '<button onclick="location.reload()" style="margin-top:8px;padding:9px 16px;border-radius:10px;' +
        'border:1px solid #d9b26a;background:rgba(217,178,106,.15);color:#f6efe1;font-size:13px">다시 시도</button></div>' +
        '</body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    });
  });
}

/* 정적 자원: 캐시 우선 + 백그라운드 갱신 */
function staleWhileRevalidate(request) {
  return caches.match(request).then(function (cached) {
    var fresh = request;
    try { fresh = new Request(request, { cache: 'no-cache' }); } catch (e) { /* 그대로 */ }
    var network = fetch(fresh).then(function (resp) {
      putInCache(request, resp);
      return resp;
    }).catch(function () { return null; });
    if (cached) return cached;
    return network.then(function (resp) {
      return resp || new Response('', { status: 504, statusText: 'Offline' });
    });
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  // 같은 출처(앱 범위)의 정적 파일만 다룹니다. 외부 API·프록시는 그대로 통과.
  if (url.origin !== self.location.origin) return;

  event.respondWith(staleWhileRevalidate(request));
});
