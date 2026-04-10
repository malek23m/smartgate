const auth = firebase.auth();
const db = firebase.firestore();

// Sign out
document.getElementById('signOut').onclick = () => { auth.signOut(); location.href='index.html'; };

// Modal helper
function showModal(html){
  const root=document.getElementById('modalRoot');
  root.innerHTML='<div class="modal-backdrop" onclick="closeModal(event)"><div class="modal" onclick="event.stopPropagation()">'+html+'</div></div>';
  root.style.display='block';
}
function closeModal(e){ if(e) e.stopPropagation(); const root=document.getElementById('modalRoot'); root.style.display='none'; root.innerHTML=''; }

// Auth & role check
auth.onAuthStateChanged(async user=>{
  if(!user){ location.href='index.html'; return; }
  const doc = await db.collection('users').doc(user.uid).get();
  if(!doc.exists || doc.data().role!=='admin'){ alert('Not authorized'); auth.signOut(); location.href='index.html'; return; }
  loadAll();
});

async function loadAll(){ loadUsers(); loadRequests(); loadLogs(); }

// --- Users ---
async function loadUsers(){
  const tbody=document.querySelector('#usersTable tbody');
  tbody.innerHTML='';
  const snap = await db.collection('users').orderBy('name').get();
  const rows = [];
  snap.forEach(d=>rows.push({id:d.id,...d.data()}));
  const q=(document.getElementById('userSearch').value||'').toLowerCase();
  rows.filter(r=>!q || r.name?.toLowerCase().includes(q) || r.email?.toLowerCase().includes(q) || r.unitid?.toLowerCase().includes(q))
      .forEach(r=>{
        const tr=document.createElement('tr');
        tr.innerHTML=`<td>${r.name||''}</td><td>${r.email||''}</td><td>${r.unitid||''}</td><td>${r.role||''}</td><td>${r.status||'active'}</td><td>${r.canGenerateGuests===false?'No':'Yes'}</td>
        <td>
          <button class="button" onclick="openManage('${r.id}')">Manage</button>
          <button class="button" onclick="deleteUser('${r.id}')">Delete</button>
        </td>`;
        tbody.appendChild(tr);
      });
}
document.getElementById('userSearch').addEventListener('input',()=>loadUsers());

// --- Manage user modal ---
window.openManage = async uid=>{
  const snap = await db.collection('users').doc(uid).get();
  const d = snap.exists?snap.data():{};
  const html=`<h3>Manage User</h3>
    <label>Name</label><input id="mname" class="input" value="${d.name||''}"/>
    <label>Email</label><input id="memail" class="input" value="${d.email||''}"/>
    <label>Unit ID</label><input id="munit" class="input" value="${d.unitid||''}"/>
    <label>Role</label><select id="mrole" class="input">
      <option value="resident">resident</option>
      <option value="security">security</option>
      <option value="admin">admin</option>
    </select>
    <label>Status</label><select id="mstatus" class="input">
      <option value="active">active</option>
      <option value="banned">banned</option>
      <option value="timeout">timeout</option>
    </select>
    <label>Timeout until (ms)</label><input id="mtimeout" class="input" value="${d.timeoutUntil||''}"/>
    <label>Can Generate Guests</label><select id="mcan" class="input">
      <option value="true">Yes</option>
      <option value="false">No</option>
    </select>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button id="msave" class="button">Save</button>
      <button id="mclose" class="button">Cancel</button>
    </div>`;
  showModal(html);
  document.getElementById('mrole').value=d.role||'resident';
  document.getElementById('mstatus').value=d.status||'active';
  document.getElementById('mcan').value=d.canGenerateGuests===false?'false':'true';
  document.getElementById('msave').onclick=async()=>{
    const update={
      name: document.getElementById('mname').value,
      email: document.getElementById('memail').value,
      unitid: document.getElementById('munit').value,
      role: document.getElementById('mrole').value,
      status: document.getElementById('mstatus').value,
      timeoutUntil: document.getElementById('mtimeout').value?parseInt(document.getElementById('mtimeout').value):null,
      canGenerateGuests: document.getElementById('mcan').value==='true'
    };
    await db.collection('users').doc(uid).set(update,{merge:true});
    closeModal();
    loadUsers();
  };
  document.getElementById('mclose').onclick=()=>closeModal();
};

// --- Delete user ---
window.deleteUser=async uid=>{
  if(confirm('Delete this user?')){ await db.collection('users').doc(uid).delete(); loadUsers(); }
};

// --- Add user ---
document.getElementById('addUserBtn').onclick=()=>{
  const html=`<h3>Add User</h3>
    <label>UID (from Firebase Auth)</label><input id="auid" class="input"/>
    <label>Name</label><input id="aname" class="input"/>
    <label>Email</label><input id="aemail" class="input"/>
    <label>Unit ID</label><input id="aunit" class="input"/>
    <label>Role</label><select id="arole" class="input">
      <option value="resident">resident</option>
      <option value="security">security</option>
      <option value="admin">admin</option>
    </select>
    <label>Can Generate Guests</label><select id="acan" class="input">
      <option value="true">Yes</option>
      <option value="false">No</option>
    </select>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button id="acreate" class="button">Create</button>
      <button id="acancel" class="button">Cancel</button>
    </div>`;
  showModal(html);
  document.getElementById('acancel').onclick=()=>closeModal();
  document.getElementById('acreate').onclick=async()=>{
    const uid=document.getElementById('auid').value.trim();
    if(!uid){ alert('UID required'); return; }
    const doc={ 
      name: document.getElementById('aname').value,
      email: document.getElementById('aemail').value,
      unitid: document.getElementById('aunit').value,
      role: document.getElementById('arole').value,
      status:'active',
      canGenerateGuests: document.getElementById('acan').value==='true'
    };
    await db.collection('users').doc(uid).set(doc);
    closeModal();
    loadUsers();
  };
};

// --- Refresh ---
document.getElementById('refreshBtn').onclick=()=>loadAll();

// --- Renter Requests ---
async function loadRequests(){
  const snap = await db.collection('renterRequests').where('status','==','pending').orderBy('createdAt','desc').get();
  const el=document.getElementById('reqList'); el.innerHTML=''; let count=0;
  snap.forEach(d=>{
    count++;
    const r=d.data();
    const div=document.createElement('div'); div.className='small';
    div.innerHTML=`<b>${r.name}</b> — ${r.email} — lease end ${r.endDate} 
      <button class="button" onclick="approveReq('${d.id}')">Approve</button> 
      <button class="button" onclick="denyReq('${d.id}')">Deny</button>`;
    el.appendChild(div);
  });
  document.getElementById('reqBadge').innerHTML = count?'<span class="badge">'+count+'</span>':'';
}
window.approveReq=async id=>{
  await db.collection('renterRequests').doc(id).update({status:'approved',reviewedAt:Date.now()});
  loadRequests();
  alert('Approved. Create Firebase Auth user and paste UID in Add User.');
};
window.denyReq=async id=>{
  await db.collection('renterRequests').doc(id).update({status:'rejected',reviewedAt:Date.now()});
  loadRequests();
};

// --- Access Logs ---
async function loadLogs(){
  const tbody=document.querySelector('#logsTable tbody'); tbody.innerHTML='';
  const snap = await db.collection('accessLogs').orderBy('time','desc').limit(200).get();
  for(const d of snap.docs){
    const o=d.data();
    const t=new Date(o.time).toLocaleString();
    let uname='';
    if(o.validatedBy){
      const ud=await db.collection('users').doc(o.validatedBy).get();
      uname=ud.exists?ud.data().name:'';
    }
    const tr=document.createElement('tr');
    tr.innerHTML=`<td>${t}</td><td>${uname}</td><td>${o.unitId||''}</td><td>${o.result||''}</td><td>${o.qrId||''}</td>`;
    tbody.appendChild(tr);
  }
}

// --- Scroll to requests ---
document.getElementById('openReqs').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
