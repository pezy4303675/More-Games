import { addDoc, collection, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, googleAuth, progressDb } from './firebase';

const PLAYER_ID_KEY = 'playerId';
const TIME_KEY = 'timeOnSite';
const OWNER_KEY = 'playerProgressUid';
const UPDATED_AT_KEY = 'playerProgressUpdatedAt';

export function createPlayerId() {
  return `MORE-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
}

export function getOrCreatePlayerId() {
  let playerId = localStorage.getItem(PLAYER_ID_KEY);
  if (!playerId) {
    playerId = createPlayerId();
    localStorage.setItem(PLAYER_ID_KEY, playerId);
  }
  return playerId;
}

function getStoredMinutes() {
  const minutes = Number.parseInt(localStorage.getItem(TIME_KEY) || '0', 10);
  return Number.isFinite(minutes) && minutes >= 0 ? minutes : 0;
}

function saveLocalProgress(playerId, timeOnSite, userId, updatedAt) {
  localStorage.setItem(PLAYER_ID_KEY, playerId);
  localStorage.setItem(TIME_KEY, String(timeOnSite));
  localStorage.setItem(OWNER_KEY, userId);
  localStorage.setItem(UPDATED_AT_KEY, String(updatedAt));
  window.dispatchEvent(new Event('player-progress-updated'));
}

async function writeAccountProgress(userId, playerId, timeOnSite, updatedAt) {
  await setDoc(doc(progressDb, 'playerProgress', userId), {
    playerId,
    timeOnSite,
    updatedAt
  }, { merge: true });
}

async function writePublicProfile(user, playerId) {
  await setDoc(doc(progressDb, 'publicProfiles', playerId), {
    uid: user.uid,
    playerId,
    displayName: user.displayName || 'Jogador',
    photoURL: user.photoURL || null,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

export async function loadPlayerProgress(user) {
  const storedOwner = localStorage.getItem(OWNER_KEY);
  const ownsLocalProgress = !storedOwner || storedOwner === user.uid;
  let playerId = ownsLocalProgress ? localStorage.getItem(PLAYER_ID_KEY) : null;
  let timeOnSite = ownsLocalProgress ? getStoredMinutes() : 0;
  const hasLocalTime = ownsLocalProgress && localStorage.getItem(TIME_KEY) !== null;
  const localUpdatedAt = storedOwner === user.uid
    ? Number.parseInt(localStorage.getItem(UPDATED_AT_KEY) || '0', 10)
    : 0;
  const accountRef = doc(progressDb, 'playerProgress', user.uid);
  const accountSnapshot = await getDoc(accountRef);
  const now = Date.now();

  if (accountSnapshot.exists()) {
    const accountData = accountSnapshot.data();
    const cloudTime = Number.isFinite(accountData.timeOnSite) ? accountData.timeOnSite : 0;
    const cloudUpdatedAt = Number.isFinite(accountData.updatedAt) ? accountData.updatedAt : 0;
    const useLocalProgress = storedOwner === user.uid && localUpdatedAt > cloudUpdatedAt;
    const mergeUnclaimedLocalProgress = !storedOwner && localStorage.getItem(TIME_KEY) !== null;

    playerId = accountData.playerId || playerId || createPlayerId();
    timeOnSite = useLocalProgress
      ? timeOnSite
      : mergeUnclaimedLocalProgress
        ? Math.max(cloudTime, timeOnSite)
        : cloudTime;

    const updatedAt = useLocalProgress || mergeUnclaimedLocalProgress ? now : cloudUpdatedAt || now;
    if (useLocalProgress || mergeUnclaimedLocalProgress) {
      await writeAccountProgress(user.uid, playerId, timeOnSite, updatedAt);
    }
    saveLocalProgress(playerId, timeOnSite, user.uid, updatedAt);
    await writePublicProfile(user, playerId);
    return { playerId, timeOnSite };
  }

  playerId = playerId || createPlayerId();
  if (!hasLocalTime) {
    try {
      const legacySnapshot = await getDoc(doc(db, 'playerAccounts', playerId));
      if (legacySnapshot.exists()) {
        const legacyMinutes = legacySnapshot.data().timeOnSite;
        if (Number.isFinite(legacyMinutes) && legacyMinutes >= 0) {
          timeOnSite = legacyMinutes;
        }
      }
    } catch (error) {
      console.error('Não foi possível importar o progresso antigo:', error);
    }
  }

  await writeAccountProgress(user.uid, playerId, timeOnSite, now);
  saveLocalProgress(playerId, timeOnSite, user.uid, now);
  await writePublicProfile(user, playerId);
  return { playerId, timeOnSite };
}

export async function savePlayerProgress(playerId, timeOnSite) {
  const user = googleAuth.currentUser;
  const storedOwner = localStorage.getItem(OWNER_KEY);
  if (user && storedOwner && storedOwner !== user.uid) {
    throw new Error('O progresso local pertence a outra conta Google.');
  }

  const updatedAt = Date.now();
  localStorage.setItem(PLAYER_ID_KEY, playerId);
  localStorage.setItem(TIME_KEY, String(timeOnSite));
  localStorage.setItem(UPDATED_AT_KEY, String(updatedAt));
  if (user) {
    localStorage.setItem(OWNER_KEY, user.uid);
    await writeAccountProgress(user.uid, playerId, timeOnSite, updatedAt);
  }
  window.dispatchEvent(new Event('player-progress-updated'));
}

export async function recordPlayerHistory(entry) {
  const user = googleAuth.currentUser;
  if (!user) return false;

  const { documentId, ...historyEntry } = entry;
  const historyCollection = collection(progressDb, 'playerProgress', user.uid, 'history');
  const record = { ...historyEntry, createdAt: serverTimestamp() };

  if (documentId) {
    await setDoc(doc(historyCollection, documentId), record, { merge: true });
  } else {
    await addDoc(historyCollection, record);
  }
  return true;
}
