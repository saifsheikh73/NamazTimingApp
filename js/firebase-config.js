// Firebase configuration for salah-timing-testing-app-e0619
window.firebaseConfig = {
  apiKey: "AIzaSyB1_YZfMV0-ock0lfiG28PL9pmdL2u6Uso",
  authDomain: "salah-timing-testing-app-e0619.firebaseapp.com",
  projectId: "salah-timing-testing-app-e0619",
  storageBucket: "salah-timing-testing-app-e0619.firebasestorage.app",
  messagingSenderId: "297260989609",
  appId: "1:297260989609:web:7b7e93f4511c59561b7db8",
  measurementId: "G-3T60C2TGER"
};

// Initialize Firebase using compat SDK
if (!firebase.apps.length) {
  firebase.initializeApp(window.firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();
const MASJIDS_COLLECTION = "masjids";
const USERS_COLLECTION = "users";
const SUPER_ADMIN_EMAIL = "superadmin@jamaattimings.app";

function buildProfilePayload(profile) {
  return {
    mobileno: (profile.mobileno || "").trim(),
    email2: (profile.email2 || "").trim(),
    mobileno2: (profile.mobileno2 || "").trim(),
    username: (profile.username || "").trim(),
    masjidname: (profile.masjidname || "").trim(),
    address: (profile.address || "").trim(),
    city: (profile.city || "").trim(),
    zipcode: (profile.zipcode || "").trim(),
    state: (profile.state || "").trim(),
    addresslink: (profile.addresslink || "").trim(),
    forladies: profile.forladies || "No",
    category: (profile.category || "").trim()
  };
}

window.namazService = {
  SUPER_ADMIN_EMAIL,
  isSuperAdmin: (user) =>
    Boolean(user && user.email && user.email.toLowerCase() === SUPER_ADMIN_EMAIL),
  // Check if a username is available (excluding optional current uid)
  checkUsernameAvailable: async (username, excludeUid = null) => {
    const clean = (username || "").trim();
    if (!clean) return false;
    const snap = await db
      .collection(MASJIDS_COLLECTION)
      .where("username", "==", clean)
      .limit(2)
      .get();
    if (snap.empty) return true;
    if (!excludeUid) return false;
    return snap.docs.every((doc) => doc.id === excludeUid);
  },

  // Resolve username or email to email address
  resolveEmailFromIdentifier: async (identifier) => {
    const clean = (identifier || "").trim();
    if (!clean) {
      throw new Error("Please enter your username or email.");
    }
    if (clean.includes("@")) {
      return clean;
    }
    const snap = await db
      .collection(MASJIDS_COLLECTION)
      .where("username", "==", clean)
      .limit(1)
      .get();
    if (snap.empty) {
      throw new Error("No masjid account found with that username.");
    }
    const data = snap.docs[0].data();
    if (!data.email) {
      throw new Error("This masjid account does not have an email configured.");
    }
    return data.email;
  },

  // Login with username or email & password
  loginWithIdentifier: async (identifier, password, remember = true) => {
    const persistence = remember
      ? firebase.auth.Auth.Persistence.LOCAL
      : firebase.auth.Auth.Persistence.SESSION;
    await auth.setPersistence(persistence);
    const email = await window.namazService.resolveEmailFromIdentifier(identifier);
    return await auth.signInWithEmailAndPassword(email, password);
  },

  // Backward-compatible alias
  loginWithEmail: async (email, password) => {
    return await auth.signInWithEmailAndPassword(email, password);
  },

  // Sign up with email & password plus full masjid profile
  signupWithEmail: async (email, password, profile) => {
    const isAvailable = await window.namazService.checkUsernameAvailable(profile.username);
    if (!isAvailable) {
      throw new Error("Username is already taken. Please choose another one.");
    }

    const userCred = await auth.createUserWithEmailAndPassword(email, password);
    const uid = userCred.user.uid;

    try {
      await userCred.user.updateProfile({ displayName: profile.username });
      await db.collection(MASJIDS_COLLECTION).doc(uid).set({
        userId: uid, // Required by firestore.rules
        email: profile.email.trim(),
        mobileno: (profile.mobileno || "").trim(),
        email2: (profile.email2 || "").trim(),
        mobileno2: (profile.mobileno2 || "").trim(),
        username: profile.username.trim(),
        masjidname: profile.masjidname.trim(),
        address: profile.address.trim(),
        city: profile.city.trim(),
        zipcode: profile.zipcode.trim(),
        state: profile.state.trim(),
        addresslink: profile.addresslink.trim(),
        forladies: profile.forladies || "No",
        category: (profile.category || "").trim(),
        announcement: (profile.announcement || "").trim(),
        announcementUntil: (profile.announcementUntil || "").trim(),
        fajr: "",
        zohar: "",
        asr: "",
        maghrib: "",
        isha: "",
        juma: "",
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (err) {
      // Roll back auth user if Firestore write fails
      try {
        await userCred.user.delete();
      } catch (_) {
        // Ignore rollback failure
      }
      throw err;
    }

    return userCred;
  },

  // Send password reset email (supports email or username)
  sendPasswordReset: async (identifier) => {
    const email = await window.namazService.resolveEmailFromIdentifier(identifier);
    return await auth.sendPasswordResetEmail(email);
  },

  // Get current authenticated user
  getCurrentUser: () => auth.currentUser,

  // Observe auth state changes
  onAuthStateChanged: (callback) => auth.onAuthStateChanged(callback),

  // Load masjid profile
  getMasjidProfile: async (uid) => {
    const docSnap = await db.collection(MASJIDS_COLLECTION).doc(uid).get();
    if (docSnap.exists) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  },

  // Save masjid prayer timings and announcement
  saveMasjidTimings: async (uid, timings) => {
    const ref = db.collection(MASJIDS_COLLECTION).doc(uid);
    return await ref.update({
      fajr: timings.fajr || "",
      zohar: timings.zohar || "",
      asr: timings.asr || "",
      maghrib: timings.maghrib || "",
      isha: timings.isha || "",
      juma: timings.juma || "",
      announcement: (timings.announcement || "").trim(),
      announcementUntil: (timings.announcementUntil || "").trim(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  },

  // Update masjid profile details
  updateMasjidProfile: async (uid, profile) => {
    const isAvailable = await window.namazService.checkUsernameAvailable(profile.username, uid);
    if (!isAvailable) {
      throw new Error("Username is already taken. Please choose another one.");
    }

    const user = auth.currentUser;
    if (user && user.uid === uid && profile.username) {
      await user.updateProfile({ displayName: profile.username.trim() });
    }

    const ref = db.collection(MASJIDS_COLLECTION).doc(uid);
    return await ref.update({
      ...buildProfilePayload(profile),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  },

  // Super Admin: update any masjid's profile and prayer timings
  adminUpdateMasjid: async (masjidId, data) => {
    const user = auth.currentUser;
    if (!window.namazService.isSuperAdmin(user)) {
      throw new Error("Super Admin access required.");
    }
    const isAvailable = await window.namazService.checkUsernameAvailable(data.username, masjidId);
    if (!isAvailable) {
      throw new Error("Username is already taken by another masjid.");
    }
    const ref = db.collection(MASJIDS_COLLECTION).doc(masjidId);
    return await ref.update({
      ...buildProfilePayload(data),
      announcement: (data.announcement || "").trim(),
      announcementUntil: (data.announcementUntil || "").trim(),
      email: (data.email || "").trim(),
      fajr: data.fajr || "",
      zohar: data.zohar || "",
      asr: data.asr || "",
      maghrib: data.maghrib || "",
      isha: data.isha || "",
      juma: data.juma || "",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  },

  // Super Admin: delete any masjid entry from Firestore
  adminDeleteMasjid: async (masjidId) => {
    const user = auth.currentUser;
    if (!window.namazService.isSuperAdmin(user)) {
      throw new Error("Super Admin access required.");
    }
    return await db.collection(MASJIDS_COLLECTION).doc(masjidId).delete();
  },

  // Fetch all masjids for public directory
  getAllMasjids: async () => {
    const snap = await db.collection(MASJIDS_COLLECTION).get();
    const list = [];
    snap.forEach((doc) => {
      list.push({ id: doc.id, ...doc.data() });
    });
    list.sort((a, b) => (a.masjidname || "").localeCompare(b.masjidname || ""));
    return list;
  },

  // Real-time listener for masjid changes (used for favorite masjid notifications)
  listenMasjidsChanges: (callback) => {
    return db.collection(MASJIDS_COLLECTION).onSnapshot((snap) => {
      const list = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      list.sort((a, b) => (a.masjidname || "").localeCompare(b.masjidname || ""));
      callback(list);
    });
  },

  // Build comparable snapshot of a masjid's timings and announcement
  buildMasjidSnapshot: (m) => ({
    fajr: m.fajr || "",
    zohar: m.zohar || "",
    asr: m.asr || "",
    maghrib: m.maghrib || "",
    isha: m.isha || "",
    juma: m.juma || "",
    announcement: (m.announcement || "").trim(),
    announcementUntil: (m.announcementUntil || "").trim()
  }),

  // Toggle a masjid in the user's favorites and store its baseline snapshot
  toggleFavoriteMasjid: async (uid, masjidObj, makeFavorite) => {
    const ref = db.collection(USERS_COLLECTION).doc(uid);
    if (makeFavorite) {
      return await ref.update({
        favoriteMasjids: firebase.firestore.FieldValue.arrayUnion(masjidObj.id),
        [`favoriteSnapshots.${masjidObj.id}`]: window.namazService.buildMasjidSnapshot(masjidObj),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
    return await ref.update({
      favoriteMasjids: firebase.firestore.FieldValue.arrayRemove(masjidObj.id),
      [`favoriteSnapshots.${masjidObj.id}`]: firebase.firestore.FieldValue.delete(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  },

  // Acknowledge / update stored snapshots for favorite masjids
  updateFavoriteSnapshots: async (uid, snapshots) => {
    return await db.collection(USERS_COLLECTION).doc(uid).update({
      favoriteSnapshots: snapshots,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  },

  // Regular user signup (users collection)
  signupRegularUser: async (email, password, profile) => {
    const userCred = await auth.createUserWithEmailAndPassword(email, password);
    const uid = userCred.user.uid;
    try {
      await userCred.user.updateProfile({ displayName: (profile.name || "").trim() });
      await db.collection(USERS_COLLECTION).doc(uid).set({
        userId: uid,
        role: "user",
        name: (profile.name || "").trim(),
        email: email.trim(),
        mobileno: (profile.mobileno || "").trim(),
        city: (profile.city || "").trim(),
        zipcode: (profile.zipcode || "").trim(),
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (err) {
      try {
        await userCred.user.delete();
      } catch (_) {}
      throw err;
    }
    return userCred;
  },

  // Load regular user profile
  getRegularUserProfile: async (uid) => {
    const docSnap = await db.collection(USERS_COLLECTION).doc(uid).get();
    if (docSnap.exists) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  },

  // Update regular user profile
  updateRegularUserProfile: async (uid, profile) => {
    const user = auth.currentUser;
    if (user && user.uid === uid && profile.name) {
      await user.updateProfile({ displayName: profile.name.trim() });
    }
    return await db.collection(USERS_COLLECTION).doc(uid).update({
      name: (profile.name || "").trim(),
      mobileno: (profile.mobileno || "").trim(),
      city: (profile.city || "").trim(),
      zipcode: (profile.zipcode || "").trim(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  },

  // Super Admin: fetch all regular users
  adminGetAllUsers: async () => {
    const user = auth.currentUser;
    if (!window.namazService.isSuperAdmin(user)) {
      throw new Error("Super Admin access required.");
    }
    const snap = await db.collection(USERS_COLLECTION).get();
    const list = [];
    snap.forEach((doc) => {
      list.push({ id: doc.id, ...doc.data() });
    });
    list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    return list;
  },

  // Super Admin: update any regular user's details
  adminUpdateRegularUser: async (userId, data) => {
    const user = auth.currentUser;
    if (!window.namazService.isSuperAdmin(user)) {
      throw new Error("Super Admin access required.");
    }
    return await db.collection(USERS_COLLECTION).doc(userId).update({
      name: (data.name || "").trim(),
      email: (data.email || "").trim(),
      mobileno: (data.mobileno || "").trim(),
      city: (data.city || "").trim(),
      zipcode: (data.zipcode || "").trim(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  },

  // Super Admin: delete any regular user entry from Firestore
  adminDeleteRegularUser: async (userId) => {
    const user = auth.currentUser;
    if (!window.namazService.isSuperAdmin(user)) {
      throw new Error("Super Admin access required.");
    }
    return await db.collection(USERS_COLLECTION).doc(userId).delete();
  },

  // Resolve authenticated user's role and display name
  getCurrentAccountInfo: async (user) => {
    if (!user) return null;
    if (window.namazService.isSuperAdmin(user)) {
      return {
        role: "super_admin",
        displayName: "Super Admin",
        profile: null
      };
    }
    const masjidProfile = await window.namazService.getMasjidProfile(user.uid);
    if (masjidProfile) {
      return {
        role: "masjid",
        displayName: masjidProfile.masjidname || masjidProfile.username || user.displayName || user.email,
        profile: masjidProfile
      };
    }
    const userProfile = await window.namazService.getRegularUserProfile(user.uid);
    if (userProfile) {
      return {
        role: "user",
        displayName: userProfile.name || user.displayName || user.email,
        profile: userProfile
      };
    }
    return {
      role: "unknown",
      displayName: user.displayName || user.email || "Account",
      profile: null
    };
  },

  // Logout
  logoutUser: () => auth.signOut()
};
