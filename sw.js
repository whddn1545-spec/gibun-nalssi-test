// 기분날씨는 https://moodweather.pages.dev/ 로 이사했다 (2026-12-02).
// 이 서비스 워커는 옛 앱의 오프라인 사본을 지우고 스스로 해제한 뒤, 열려 있는 화면을 새로 고쳐 '이사 안내'(index.html)를 보이게 한다.
// (기록 localStorage는 건드리지 않는다 — 이사 안내가 그 기록을 새 주소로 옮긴다)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('kibun-weather-')).map((k) => caches.delete(k)));
    const home = new URL('./', self.registration.scope).href;
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    await self.registration.unregister();
    await Promise.all(wins.map((c) => c.navigate(home).catch(() => null)));
  })());
});
