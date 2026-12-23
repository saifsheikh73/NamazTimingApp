// Firebase configuration (replace with your own project settings if needed)
window.firebaseConfig = {
  apiKey: "AIzaSyB1_YZfMV0-ock0lfiG28PL9pmdL2u6Uso",
  authDomain: "salah-timing-testing-app-e0619.firebaseapp.com",
  projectId: "salah-timing-testing-app-e0619",
  storageBucket: "salah-timing-testing-app-e0619.firebasestorage.app",
  messagingSenderId: "297260989609",
  appId: "1:297260989609:web:7b7e93f4511c59561b7db8",
  measurementId: "G-3T60C2TGER"
};

// Initialize Firebase
const app = firebase.initializeApp(window.firebaseConfig);

// Export commonly used services as globals for the pages
window.namazService = {
  // Login with email & password using Firebase Auth
  loginWithEmail: async (email, password) => {
    const auth = firebase.auth();
    return await auth.signInWithEmailAndPassword(email, password);
  },

  // Sign up with email & password plus profile data
  signupWithEmail: async (email, password, profile) => {
    const auth = firebase.auth();
    const userCred = await auth.createUserWithEmailAndPassword(email, password);
    const uid = userCred.user.uid;
    const db = firebase.firestore();
    await db.collection("masjids").doc(uid).set({
      email: profile.email,
      mobileno: profile.mobileno,
      email2: profile.email2,
      mobileno2: profile.mobileno2,
      username: profile.username,
      masjidname: profile.masjidname,
      address: profile.address,
      city: profile.city,
      zipcode: profile.zipcode,
      state: profile.state,
      addresslink: profile.addresslink,
      forladies: profile.forladies,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return userCred;
  },

  // Send password reset email using Firebase Auth
  sendPasswordReset: async (email) => {
    const auth = firebase.auth();
    return await auth.sendPasswordResetEmail(email);
  },

  // Get current authenticated user
  getCurrentUser: () => {
    return firebase.auth().currentUser;
  },

  // Observe auth state changes
  onAuthStateChanged: (callback) => {
    return firebase.auth().onAuthStateChanged(callback);
  },

  // Save masjid timings to Firestore
  saveMasjidTimings: async (uid, timings) => {
    const db = firebase.firestore();
    const ref = db.collection("masjids").doc(uid);
    return await ref.update({ ...timings, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
  },

  // Load masjid profile from Firestore
  getMasjidProfile: async (uid) => {
    const db = firebase.firestore();
    const docSnap = await db.collection("masjids").doc(uid).get();
    if (docSnap.exists) {
      return docSnap.data();
    }
    return null;
  },

  // Logout user
  logoutUser: () => {
    const auth = firebase.auth();
    return auth.signOut();
  }
  
  // Note: getAllMasjids is defined below for view-data.html usage
};

// Get all masjids from Firestore (for view-data.html)
window.getAllMasjids = async function() {
  const db = firebase.firestore();
  const snapshot = await db.collection("masjids").get();
  const tableBody = document.getElementById('masjidTableBody');
  
  if (!tableBody) return;
  
  // Clear existing rows
  tableBody.innerHTML = '';
  
  snapshot.forEach(doc => {
    const data = doc.data();
    const id = doc.id;
    
    const row = document.createElement('tr');
    row.innerHTML = `
      <td class="text-center">${id}</td>
      <td class="text-center">${data.username || ''}</td>
      <td class="text-center">${data.email || ''}</td>
      <td class="text-center">${data.masjidname || ''}</td>
      <td class="text-center">${data.city || ''}</td>
      <td class="text-center">${data.fajr || ''}</td>
      <td class="text-center">${data.zohar || ''}</td>
      <td class="text-center">${data.asr || ''}</td>
      <td class="text-center">${data.maghrib || ''}</td>
      <td class="text-center">${data.isha || ''}</td>
      <td class="text-center">${data.juma || ''}</td>
      <td class="text-center">
        ${data.createdAt 
          ? new Date(data.createdAt.seconds * 1000).toLocaleDateString() 
          : ''}
      </td>
    `;
    tableBody.appendChild(row);
  });
};

// Wait for DOM to load
document.addEventListener('DOMContentLoaded', function() {
  
  // Check auth state on page load
  namazService.onAuthStateChanged(function(user) {
    if (user) {
      // User is logged in, show username and load profile
      const usernameDisplay = document.getElementById('usernameDisplay');
      const masjidNameDisplay = document.getElementById('masjidNameDisplay');
      const masjidAddressDisplay = document.getElementById('masjidAddressDisplay');
      const fajrTime = document.getElementById('fajrTime');
      const zoharTime = document.getElementById('zoharTime');
      const asrTime = document.getElementById('asrTime');
      const maghribTime = document.getElementById('maghribTime');
      const ishaTime = document.getElementById('ishaTime');
      const jumaTime = document.getElementById('jumaTime');
      const fajrInput = document.getElementById('fajrInput');
      const zoharInput = document.getElementById('zoharInput');
      const asrInput = document.getElementById('asrInput');
      const maghribInput = document.getElementById('maghribInput');
      const ishaInput = document.getElementById('ishaInput');
      const jumaInput = document.getElementById('jumaInput');
      const updateTimingsBtn = document.getElementById('updateTimingsBtn');
      const editTimingsBtn = document.getElementById('editTimingsBtn');
      const cancelBtn = document.getElementById('cancelBtn');
      const lockIcon = document.getElementById('lockIcon');
      
      if (usernameDisplay) {
        usernameDisplay.textContent = user.displayName || user.email || 'Masjid';
      }
      
      // Load masjid profile
      const uid = user.uid;
      namazService.getMasjidProfile(uid).then(profile => {
        if (profile) {
          // Display masjid info
          if (masjidNameDisplay) masjidNameDisplay.textContent = profile.masjidname || 'Masjid Name';
          if (masjidAddressDisplay) masjidAddressDisplay.textContent = profile.address || profile.city || 'Address';
          
          // Display prayer timings
          if (profile.fajr && fajrTime) {
            fajrTime.textContent = profile.fajr;
            if (fajrInput) fajrInput.value = profile.fajr;
          }
          if (profile.zohar && zoharTime) {
            zoharTime.textContent = profile.zohar;
            if (zoharInput) zoharInput.value = profile.zohar;
          }
          if (profile.asr && asrTime) {
            asrTime.textContent = profile.asr;
            if (asrInput) asrInput.value = profile.asr;
          }
          if (profile.maghrib && maghribTime) {
            maghribTime.textContent = profile.maghrib;
            if (maghribInput) maghribInput.value = profile.maghrib;
          }
          if (profile.isha && ishaTime) {
            ishaTime.textContent = profile.isha;
            if (ishaInput) ishaInput.value = profile.isha;
          }
          if (profile.juma && jumaTime) {
            jumaTime.textContent = profile.juma;
            if (jumaInput) jumaInput.value = profile.juma;
          }
        }
      });
      
      // Initialize timing edit toggle
      toggleTimingEdit(false); // Start with locked state
      
      // Update timings form handling
      const timingForm = document.getElementById('timingForm');
      if (timingForm) {
        timingForm.addEventListener('submit', async function(e) {
          e.preventDefault();
          
          const uid = user.uid;
          const timings = {
            fajr: fajrInput.value,
            zohar: zoharInput.value,
            asr: asrInput.value,
            maghrib: maghribInput.value,
            isha: ishaInput.value,
            juma: jumaInput.value
          };
          
          try {
            await namazService.saveMasjidTimings(uid, timings);
            // Refresh the displayed timings
            if (fajrTime) fajrTime.textContent = timings.fajr;
            if (zoharTime) zoharTime.textContent = timings.zohar;
            if (asrTime) asrTime.textContent = timings.asr;
            if (maghribTime) maghribTime.textContent = timings.maghrib;
            if (ishaTime) ishaTime.textContent = timings.isha;
            if (jumaTime) jumaTime.textContent = timings.juma;
            alert('Timings updated successfully!');
            
            // Return to locked state
            toggleTimingEdit(false);
          } catch (error) {
            alert('Error updating timings: ' + error.message);
          }
        });
      }
      
      // Edit/ Cancel button handlers
      if (editTimingsBtn) {
        editTimingsBtn.addEventListener('click', function() {
          toggleTimingEdit(true);
        });
      }
      
      if (cancelBtn) {
        cancelBtn.addEventListener('click', function() {
          toggleTimingEdit(false);
        });
      }
      
    } else {
      // User is not logged in, redirect to login
      window.location.href = 'login.html';
    }
  });

});

// Toggle timing edit mode (lock/unlock functionality similar to "ac lock")
function toggleTimingEdit(enable) {
  const fajrInput = document.getElementById('fajrInput');
  const zoharInput = document.getElementById('zoharInput');
  const asrInput = document.getElementById('asrInput');
  const maghribInput = document.getElementById('maghribInput');
  const ishaInput = document.getElementById('ishaInput');
  const jumaInput = document.getElementById('jumaInput');
  const updateTimingsBtn = document.getElementById('updateTimingsBtn');
  const cancelBtn = document.getElementById('cancelBtn');
  const editTimingsBtn = document.getElementById('editTimingsBtn');
  const lockIcon = document.getElementById('lockIcon');
  const fajrTime = document.getElementById('fajrTime');
  const zoharTime = document.getElementById('zoharTime');
  const asrTime = document.getElementById('asrTime');
  const maghribTime = document.getElementById('maghribTime');
  const ishaTime = document.getElementById('ishaTime');
  const jumaTime = document.getElementById('jumaTime');
  
  if (enable) {
    // Enable editing - unlock
    if (fajrInput) {
      fajrInput.disabled = false;
      fajrInput.style.opacity = '1';
      fajrInput.style.cursor = 'pointer';
    }
    if (zoharInput) {
      zoharInput.disabled = false;
      zoharInput.style.opacity = '1';
      zoharInput.style.cursor = 'pointer';
    }
    if (asrInput) {
      asrInput.disabled = false;
      asrInput.style.opacity = '1';
      asrInput.style.cursor = 'pointer';
    }
    if (maghribInput) {
      maghribInput.disabled = false;
      maghribInput.style.opacity = '1';
      maghribInput.style.cursor = 'pointer';
    }
    if (ishaInput) {
      ishaInput.disabled = false;
      ishaInput.style.opacity = '1';
      ishaInput.style.cursor = 'pointer';
    }
    if (jumaInput) {
      jumaInput.disabled = false;
      jumaInput.style.opacity = '1';
      jumaInput.style.cursor = 'pointer';
    }
    
    // Show update/cancel buttons, hide edit button
    if (updateTimingsBtn) updateTimingsBtn.style.display = 'inline-block';
    if (cancelBtn) cancelBtn.style.display = 'inline-block';
    if (editTimingsBtn) editTimingsBtn.style.display = 'none';
    
    // Change lock icon to unlocked
    if (lockIcon) {
      lockIcon.removeAttribute('class');
      lockIcon.className = 'fa fa-unlock';
    }
    
    // Update displayed times to show they can be edited (keep current values)
    if (fajrTime) fajrTime.textContent = fajrInput.value;
    if (zoharTime) zoharTime.textContent = zoharInput.value;
    if (asrTime) asrTime.textContent = asrInput.value;
    if (maghribTime) maghribTime.textContent = maghribInput.value;
    if (ishaTime) ishaTime.textContent = ishaInput.value;
    if (jumaTime) jumaTime.textContent = jumaInput.value;
  } else {
    // Disable editing - lock
    if (fajrInput) {
      fajrInput.disabled = true;
      fajrInput.style.opacity = '0.5';
      fajrInput.style.cursor = 'not-allowed';
    }
    if (zoharInput) {
      zoharInput.disabled = true;
      zoharInput.style.opacity = '0.5';
      zoharInput.style.cursor = 'not-allowed';
    }
    if (asrInput) {
      asrInput.disabled = true;
      asrInput.style.opacity = '0.5';
      asrInput.style.cursor = 'not-allowed';
    }
    if (maghribInput) {
      maghribInput.disabled = true;
      maghribInput.style.opacity = '0.5';
      maghribInput.style.cursor = 'not-allowed';
    }
    if (ishaInput) {
      ishaInput.disabled = true;
      ishaInput.style.opacity = '0.5';
      ishaInput.style.cursor = 'not-allowed';
    }
    if (jumaInput) {
      jumaInput.disabled = true;
      jumaInput.style.opacity = '0.5';
      jumaInput.style.cursor = 'not-allowed';
    }
    
    // Show edit button, hide update/cancel buttons
    if (updateTimingsBtn) updateTimingsBtn.style.display = 'none';
    if (cancelBtn) cancelBtn.style.display = 'none';
    if (editTimingsBtn) editTimingsBtn.style.display = 'inline-block';
    
    // Change lock icon to locked
    if (lockIcon) {
      lockIcon.removeAttribute('class');
      lockIcon.className = 'fa fa-lock';
    }
    
    // Reload the profile data to show current stored timings
    // This is important so that if timings were saved elsewhere, they show up
    const uid = firebase.auth().currentUser?.uid;
    if (uid) {
      namazService.getMasjidProfile(uid).then(profile => {
        if (profile) {
          if (fajrTime) fajrTime.textContent = profile.fajr || '--:-- AM/PM';
          if (zoharTime) zoharTime.textContent = profile.zohar || '--:-- AM/PM';
          if (asrTime) asrTime.textContent = profile.asr || '--:-- AM/PM';
          if (maghribTime) maghribTime.textContent = profile.maghrib || '--:-- AM/PM';
          if (ishaTime) ishaTime.textContent = profile.isha || '--:-- AM/PM';
          if (jumaTime) jumaTime.textContent = profile.juma || '--:-- AM/PM';
          
          // Also update input values
          if (fajrInput) fajrInput.value = profile.fajr || '';
          if (zoharInput) zoharInput.value = profile.zohar || '';
          if (asrInput) asrInput.value = profile.asr || '';
          if (maghribInput) maghribInput.value = profile.maghrib || '';
          if (ishaInput) ishaInput.value = profile.isha || '';
          if (jumaInput) jumaInput.value = profile.juma || '';
        }
      });
    }
  }
}