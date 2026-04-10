const auth = firebase.auth();
const db = firebase.firestore();

let currentUser = null;
let dailyQR = null;

// Redirect if not logged in or not resident/renter
auth.onAuthStateChanged(async user=>{
  if(!user){ location.href='index.html'; return; }
  currentUser = user;
  const doc = await db.collection('users').doc(user.uid).get();
  if(!doc.exists){ alert('User not found'); auth.signOut(); location.href='index.html'; return; }
  const role = doc.data().role;
  if(role!=='resident' && role!=='renter'){ alert('Unauthorized'); auth.signOut(); location.href='index.html'; return; }
  loadDashboard(doc.data());
});

async function loadDashboard(userData){
  document.getElementById('signOut').onclick = ()=>{ auth.signOut(); location.href='index.html'; };
  document.getElementById('userName').innerText = userData.name;
  
  // Daily QR generation
  const today = new Date().toISOString().slice(0,10);
  const qrDocId = `${currentUser.uid}_${today}`;
  const qrRef = db.collection('dailyQRs').doc(qrDocId);
  const qrSnap = await qrRef.get();
  if(qrSnap.exists){
    dailyQR = qrSnap.data().qrId;
  } else {
    dailyQR = generateUniqueQR();
    await qrRef.set({qrId: dailyQR, createdAt:Date.now(), unitId:userData.unitid, ownerName:userData.name});
  }
  document.getElementById('dailyQR').innerText = dailyQR;

  // Guest QR button
  const guestBtn = document.getElementById('genGuestQR');
  if(userData.canGenerateGuests===false){ guestBtn.style.display='none'; }
  else guestBtn.onclick = async ()=>{
    const guestName = prompt("Guest name:");
    if(!guestName) return;
    const guestQRId = generateUniqueQR();
    await db.collection('guestQRs').add({
      qrId: guestQRId,
      ownerId: currentUser.uid,
      ownerName: userData.name,
      guestName,
      unitId: userData.unitid,
      createdAt: Date.now(),
      expiresAt: new Date(new Date().setHours(24,0,0,0)).getTime() // expires at midnight
    });
    alert("Guest QR: "+guestQRId);
  };
}

// Simple QR generator
function generateUniqueQR(){ return 'QR'+Math.random().toString(36).substring(2,10).toUpperCase(); }
