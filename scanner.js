const auth = firebase.auth();
const db = firebase.firestore();

let currentUser = null;
let assignedGate = null;

// Auth & role check
auth.onAuthStateChanged(async user=>{
  if(!user){ location.href='index.html'; return; }
  currentUser = user;
  const doc = await db.collection('users').doc(user.uid).get();
  if(!doc.exists){ alert('User not found'); auth.signOut(); location.href='index.html'; return; }
  const role = doc.data().role;
  if(role!=='security'){ alert('Unauthorized'); auth.signOut(); location.href='index.html'; return; }
  assignedGate = doc.data().gate || 'Unknown';
  document.getElementById('gateInfo').innerText = 'Gate: '+assignedGate;
  document.getElementById('signOut').onclick = ()=>{ auth.signOut(); location.href='index.html'; };
});

// QR scanning simulation
document.getElementById('scanBtn').onclick = async ()=>{
  const qrId = prompt("Scan or enter QR code:");
  if(!qrId) return;

  // Check dailyQRs
  let valid = false;
  let userName = '', unitId='';
  const dailySnap = await db.collection('dailyQRs').where('qrId','==',qrId).get();
  if(!dailySnap.empty){
    valid = true;
    const data = dailySnap.docs[0].data();
    userName = data.ownerName;
    unitId = data.unitId;
  } else {
    const guestSnap = await db.collection('guestQRs').where('qrId','==',qrId).get();
    if(!guestSnap.empty){
      const data = guestSnap.docs[0].data();
      const now = Date.now();
      if(data.expiresAt>now) valid=true;
      userName = data.guestName;
      unitId = data.unitId;
    }
  }

  const result = valid?'Access Granted':'Denied';
  alert(result);

  await db.collection('accessLogs').add({
    qrId,
    result,
    time:Date.now(),
    unitId,
    validatedBy:currentUser.uid
  });
};
