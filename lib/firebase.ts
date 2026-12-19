// src/lib/firebase.ts
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDi9jZ5a3q01LUqCiR6d-4OELjtpAFTLQo",
  authDomain: "praisesheet-66fe5.firebaseapp.com",
  projectId: "praisesheet-66fe5",
  storageBucket: "praisesheet-66fe5.firebasestorage.app",
  messagingSenderId: "921722710189",
  appId: "1:921722710189:web:52e992a5ce8daf5c5f3e24",
  measurementId: "G-DB4VV52N6L"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
// 모바일/홈 화면 앱에서 첫 연결이 느리거나 막히는 문제를 줄이기 위한 설정:
// - 기기에 데이터를 저장해 두었다가 다음 실행 때 즉시 보여 주고(서버 응답은 뒤따라 갱신)
// - 웹소켓 연결이 막힌 망에서는 자동으로 다른 방식(롱폴링)으로 바꿉니다.
function createDb() {
  if (typeof window === 'undefined') return getFirestore(app);
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      experimentalAutoDetectLongPolling: true,
    });
  } catch (e) {
    // 이미 초기화되었거나 저장소를 쓸 수 없는 환경이면 기본 방식으로
    return getFirestore(app);
  }
}
export const db = createDb();
