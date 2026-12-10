import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { googleAuth, progressDb } from './firebase';

function friendshipId(firstUid, secondUid) {
  return [firstUid, secondUid].sort().join('_');
}

function friendRequestId(fromUid, toUid) {
  return `${fromUid}_${toUid}`;
}

function requireCurrentUser() {
  const user = googleAuth.currentUser;
  if (!user) throw new Error('É necessário iniciar sessão com Google.');
  return user;
}

export async function loadSocialData(user) {
  const friendsQuery = query(
    collection(progressDb, 'friendships'),
    where('memberIds', 'array-contains', user.uid),
    limit(100)
  );
  const requestsQuery = query(
    collection(progressDb, 'friendRequests'),
    where('toUid', '==', user.uid),
    limit(50)
  );
  const blockedQuery = query(
    collection(progressDb, 'playerProgress', user.uid, 'blocked'),
    limit(100)
  );

  const [friendsSnapshot, requestsSnapshot, blockedSnapshot] = await Promise.all([
    getDocs(friendsQuery),
    getDocs(requestsQuery),
    getDocs(blockedQuery)
  ]);
  const blocked = blockedSnapshot.docs.map((blockedDoc) => ({
    uid: blockedDoc.id,
    ...blockedDoc.data()
  }));
  const blockedUids = new Set(blocked.map((entry) => entry.uid));

  return {
    friends: friendsSnapshot.docs.map((friendDoc) => ({
      id: friendDoc.id,
      ...friendDoc.data()
    })),
    incomingRequests: requestsSnapshot.docs
      .map((requestDoc) => ({ id: requestDoc.id, ...requestDoc.data() }))
      .filter((request) => request.status === 'pending' && !blockedUids.has(request.fromUid)),
    blocked
  };
}

export async function sendFriendRequest(playerIdInput) {
  const user = requireCurrentUser();
  const playerId = playerIdInput.trim().toUpperCase();
  if (!playerId) throw new Error('Escreve o ID de jogador da pessoa.');

  const targetSnapshot = await getDoc(doc(progressDb, 'publicProfiles', playerId));
  if (!targetSnapshot.exists()) {
    throw new Error('ID não encontrado. A pessoa precisa entrar no site com Google primeiro.');
  }

  const target = targetSnapshot.data();
  if (!target.uid || target.uid === user.uid) {
    throw new Error('Não podes enviar um pedido para a tua própria conta.');
  }

  const existingFriendship = await getDoc(doc(progressDb, 'friendships', friendshipId(user.uid, target.uid)));
  if (existingFriendship.exists()) throw new Error('Essa pessoa já está na tua lista de amigos.');

  const outgoingRef = doc(progressDb, 'friendRequests', friendRequestId(user.uid, target.uid));
  const incomingRef = doc(progressDb, 'friendRequests', friendRequestId(target.uid, user.uid));
  const ownBlockRef = doc(progressDb, 'playerProgress', user.uid, 'blocked', target.uid);
  const [outgoing, incoming, ownBlock] = await Promise.all([
    getDoc(outgoingRef),
    getDoc(incomingRef),
    getDoc(ownBlockRef)
  ]);

  if (ownBlock.exists()) throw new Error('Desbloqueia essa pessoa antes de enviar um pedido.');
  if (incoming.exists() && incoming.data().status === 'pending') {
    throw new Error('Essa pessoa já te enviou um pedido. Podes aceitá-lo abaixo.');
  }
  if (outgoing.exists() && outgoing.data().status === 'pending') {
    throw new Error('Já enviaste um pedido para essa pessoa.');
  }
  if (outgoing.exists() && outgoing.data().status === 'accepted') {
    await updateDoc(outgoingRef, {
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return;
  }
  if (outgoing.exists()) {
    await deleteDoc(outgoingRef);
  }

  await setDoc(outgoingRef, {
    fromUid: user.uid,
    toUid: target.uid,
    fromPlayerId: localStorage.getItem('playerId') || '',
    toPlayerId: target.playerId,
    status: 'pending',
    createdAt: serverTimestamp()
  });
}

export async function acceptFriendRequest(friendRequest) {
  const user = requireCurrentUser();
  if (friendRequest.toUid !== user.uid || friendRequest.status !== 'pending') {
    throw new Error('Este pedido já não está disponível.');
  }

  const requestRef = doc(progressDb, 'friendRequests', friendRequest.id);
  const requesterRef = doc(progressDb, 'publicProfiles', friendRequest.fromPlayerId);
  const ownProgressRef = doc(progressDb, 'playerProgress', user.uid);
  const [requestSnapshot, requesterSnapshot, ownProgressSnapshot] = await Promise.all([
    getDoc(requestRef),
    getDoc(requesterRef),
    getDoc(ownProgressRef)
  ]);

  if (!requestSnapshot.exists() || requestSnapshot.data().status !== 'pending') {
    throw new Error('Este pedido já foi respondido.');
  }
  if (!requesterSnapshot.exists() || requesterSnapshot.data().uid !== friendRequest.fromUid) {
    throw new Error('Não foi possível confirmar o perfil de quem enviou o pedido.');
  }

  const requester = requesterSnapshot.data();
  const ownProgress = ownProgressSnapshot.exists() ? ownProgressSnapshot.data() : {};
  const members = [
    {
      uid: requester.uid,
      playerId: requester.playerId,
      displayName: requester.displayName || 'Jogador',
      photoURL: requester.photoURL || null
    },
    {
      uid: user.uid,
      playerId: ownProgress.playerId || localStorage.getItem('playerId') || '',
      displayName: user.displayName || 'Jogador',
      photoURL: user.photoURL || null
    }
  ].sort((first, second) => first.uid.localeCompare(second.uid));

  const batch = writeBatch(progressDb);
  batch.update(requestRef, { status: 'accepted', updatedAt: serverTimestamp() });
  batch.set(doc(progressDb, 'friendships', friendshipId(user.uid, requester.uid)), {
    requestId: friendRequest.id,
    memberIds: members.map((member) => member.uid),
    members,
    createdAt: serverTimestamp()
  });
  await batch.commit();
}

export async function declineFriendRequest(friendRequest) {
  const user = requireCurrentUser();
  if (friendRequest.toUid !== user.uid || friendRequest.status !== 'pending') {
    throw new Error('Este pedido já não está disponível.');
  }
  await updateDoc(doc(progressDb, 'friendRequests', friendRequest.id), {
    status: 'rejected',
    updatedAt: serverTimestamp()
  });
}

export async function removeFriend(friendUid) {
  const user = requireCurrentUser();
  await deleteDoc(doc(progressDb, 'friendships', friendshipId(user.uid, friendUid)));
}

export async function blockPlayer(player) {
  const user = requireCurrentUser();
  if (!player.uid || player.uid === user.uid) throw new Error('Não podes bloquear a tua própria conta.');

  const incomingRef = doc(progressDb, 'friendRequests', friendRequestId(player.uid, user.uid));
  const outgoingRef = doc(progressDb, 'friendRequests', friendRequestId(user.uid, player.uid));
  const friendshipRef = doc(progressDb, 'friendships', friendshipId(user.uid, player.uid));
  const [incoming, outgoing, friendship] = await Promise.all([
    getDoc(incomingRef),
    getDoc(outgoingRef),
    getDoc(friendshipRef)
  ]);

  const batch = writeBatch(progressDb);
  batch.set(doc(progressDb, 'playerProgress', user.uid, 'blocked', player.uid), {
    playerId: player.playerId || '',
    createdAt: serverTimestamp()
  });
  if (incoming.exists() && incoming.data().status === 'pending') {
    batch.update(incomingRef, { status: 'rejected', updatedAt: serverTimestamp() });
  }
  if (outgoing.exists() && outgoing.data().status === 'pending') batch.delete(outgoingRef);
  if (friendship.exists()) batch.delete(friendshipRef);
  await batch.commit();
}

export async function unblockPlayer(blockedUid) {
  const user = requireCurrentUser();
  await deleteDoc(doc(progressDb, 'playerProgress', user.uid, 'blocked', blockedUid));
}
