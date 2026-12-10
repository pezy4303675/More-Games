import { addDoc, collection, deleteField, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, googleAuth, progressDb } from './firebase';

const PLAYER_ID_KEY = 'playerId';
const TIME_KEY = 'timeOnSite';
const OWNER_KEY = 'playerProgressUid';
const UPDATED_AT_KEY = 'playerProgressUpdatedAt';
const LEADERBOARD_OPT_IN_KEY = 'leaderboardOptIn';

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

function saveLocalProgress(playerId, timeOnSite, userId, updatedAt, leaderboardOptIn) {
  localStorage.setItem(PLAYER_ID_KEY, playerId);
  localStorage.setItem(TIME_KEY, String(timeOnSite));
  localStorage.setItem(OWNER_KEY, userId);
  localStorage.setItem(UPDATED_AT_KEY, String(updatedAt));
  localStorage.setItem(LEADERBOARD_OPT_IN_KEY, String(leaderboardOptIn));
  window.dispatchEvent(new Event('player-progress-updated'));
}

async function writeAccountProgress(userId, playerId, timeOnSite, updatedAt, leaderboardOptIn) {
  await setDoc(doc(progressDb, 'playerProgress', userId), {
    playerId,
    timeOnSite,
    updatedAt,
    leaderboardOptIn
  }, { merge: true });
}

async function writePublicProfile(user, playerId, timeOnSite, leaderboardOptIn) {
  const publicData = {
    uid: user.uid,
    playerId,
    displayName: user.displayName || 'Jogador',
    photoURL: user.photoURL || null,
    leaderboardOptIn,
    updatedAt: serverTimestamp(),
    timeOnSite: leaderboardOptIn ? timeOnSite : deleteField()
  };
  await setDoc(doc(progressDb, 'publicProfiles', playerId), {
    ...publicData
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
    const leaderboardOptIn = accountData.leaderboardOptIn === true;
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
      await writeAccountProgress(user.uid, playerId, timeOnSite, updatedAt, leaderboardOptIn);
    }
    saveLocalProgress(playerId, timeOnSite, user.uid, updatedAt, leaderboardOptIn);
    await writePublicProfile(user, playerId, timeOnSite, leaderboardOptIn);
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

  const leaderboardOptIn = false;
  await writeAccountProgress(user.uid, playerId, timeOnSite, now, leaderboardOptIn);
  saveLocalProgress(playerId, timeOnSite, user.uid, now, leaderboardOptIn);
  await writePublicProfile(user, playerId, timeOnSite, leaderboardOptIn);
  return { playerId, timeOnSite };
}

export async function savePlayerProgress(playerId, timeOnSite) {
  const user = googleAuth.currentUser;
  const storedOwner = localStorage.getItem(OWNER_KEY);
  if (user && storedOwner && storedOwner !== user.uid) {
    throw new Error('O progresso local pertence a outra conta Google.');
  }

  const updatedAt = Date.now();
  const leaderboardOptIn = localStorage.getItem(LEADERBOARD_OPT_IN_KEY) === 'true';
  localStorage.setItem(PLAYER_ID_KEY, playerId);
  localStorage.setItem(TIME_KEY, String(timeOnSite));
  localStorage.setItem(UPDATED_AT_KEY, String(updatedAt));
  if (user) {
    localStorage.setItem(OWNER_KEY, user.uid);
    await writeAccountProgress(user.uid, playerId, timeOnSite, updatedAt, leaderboardOptIn);
    if (leaderboardOptIn) {
      await writePublicProfile(user, playerId, timeOnSite, leaderboardOptIn);
    }
  }
  window.dispatchEvent(new Event('player-progress-updated'));
}

export async function saveLeaderboardPreference(leaderboardOptIn) {
  const user = googleAuth.currentUser;
  if (!user) throw new Error('Entra com Google para alterar a participação no ranking.');

  const playerId = getOrCreatePlayerId();
  const timeOnSite = getStoredMinutes();
  const updatedAt = Date.now();
  localStorage.setItem(OWNER_KEY, user.uid);
  localStorage.setItem(UPDATED_AT_KEY, String(updatedAt));
  await writeAccountProgress(user.uid, playerId, timeOnSite, updatedAt, leaderboardOptIn);
  await writePublicProfile(user, playerId, timeOnSite, leaderboardOptIn);
  localStorage.setItem(LEADERBOARD_OPT_IN_KEY, String(leaderboardOptIn));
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
