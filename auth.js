const auth = firebase.auth();
const db = firebase.firestore();

let currentUser = null;
let currentUserData = null;

async function initUser(allowedRoles=['resident','renter','security','admin'], onLoad=null){
  auth.onAuthStateChanged(async user=>{
    if(!user){
      location.href='index.html';
      return;
    }
    currentUser = user;
    const doc = await db.collection('users').doc(user.uid).get();
    if(!doc.exists){
      alert('User not found'); auth.signOut(); location.href='index.html'; return;
    }
    currentUserData = doc.data();
    const role = currentUserData.role;
    if(!allowedRoles.includes(role)){
      alert('Unauthorized for this page'); auth.signOut(); location.href='index.html'; return;
    }
    if(onLoad) onLoad(currentUserData);
  });
}

function signOut(){
  auth.signOut().then(()=> location.href='index.html');
}
