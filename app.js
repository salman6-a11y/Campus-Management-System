/* app.js */
'use strict';
/* =========================================================================
   CAMPUSCONNECT — APPLICATION STATE & PERSISTENCE
   ========================================================================= */
const DB_KEY = 'campusconnect-db-v1';
let DB = null;
let SESSION = null; // {userId, role}
let notifPanelOpen = false;

function uid(prefix){ return prefix + '-' + Math.random().toString(36).slice(2,9); }
function nowISO(){ return new Date().toISOString(); }
function fmtDate(iso){ const d = new Date(iso); return d.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}); }
function fmtDateTime(iso){ const d = new Date(iso); return d.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}) + ' · ' + d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function initials(name){ return (name||'?').split(' ').map(p=>p[0]).slice(0,2).join('').toUpperCase(); }

function seedDB(){
  const departments = [
    {id:'dep-it', name:'IT Support', description:'Network, Wi-Fi and computing support.', email:'it@campusconnect.edu', phone:'021-111-000-1'},
    {id:'dep-maint', name:'Maintenance', description:'Electrical, plumbing and facility upkeep.', email:'maintenance@campusconnect.edu', phone:'021-111-000-2'},
    {id:'dep-affairs', name:'Student Affairs', description:'General student services and welfare.', email:'affairs@campusconnect.edu', phone:'021-111-000-3'},
    {id:'dep-security', name:'Security', description:'Campus safety and security concerns.', email:'security@campusconnect.edu', phone:'021-111-000-4'},
    {id:'dep-library', name:'Library', description:'Library resources and facilities.', email:'library@campusconnect.edu', phone:'021-111-000-5'},
  ];
  const users = [
    {id:'u-ahmed', name:'Ahmed Khan', studentId:'ST-2026-001', email:'ahmed@student.edu', phone:'0301-1234567', department:'Software Engineering', semester:'2', password:'demo1234', role:'student', status:'active', createdAt:nowISO()},
    {id:'u-sara', name:'Sara Malik', studentId:'ST-2026-014', email:'sara@student.edu', phone:'0302-7654321', department:'Computer Science', semester:'4', password:'demo1234', role:'student', status:'active', createdAt:nowISO()},
    {id:'u-officer', name:'Bilal Ahmed', studentId:null, email:'staff@campusconnect.edu', phone:'0300-0000001', department:'dep-maint', semester:null, password:'demo1234', role:'staff', status:'active', createdAt:nowISO()},
    {id:'u-itofficer', name:'Nadia Iqbal', studentId:null, email:'it.staff@campusconnect.edu', phone:'0300-0000002', department:'dep-it', semester:null, password:'demo1234', role:'staff', status:'active', createdAt:nowISO()},
    {id:'u-admin', name:'Dr. Sajida Soomro', studentId:null, email:'admin@campusconnect.edu', phone:'0300-0000000', department:null, semester:null, password:'demo1234', role:'admin', status:'active', createdAt:nowISO()},
  ];
  const facilities = [
    {id:'fac-lab1', name:'Computer Lab 1', description:'40-seat computing lab with dual-monitor workstations.', location:'Block A, Floor 2', capacity:40, equipment:['40 Computers','Projector','Air Conditioning','Wi-Fi'], icon:'💻', openTime:'08:00', closeTime:'20:00', status:'active'},
    {id:'fac-seminar', name:'Seminar Hall', description:'Tiered seating hall for lectures and seminars.', location:'Block B, Ground Floor', capacity:120, equipment:['Podium','Projector','PA System','Air Conditioning'], icon:'🎓', openTime:'08:00', closeTime:'21:00', status:'active'},
    {id:'fac-conf', name:'Conference Room', description:'Executive room for meetings and presentations.', location:'Admin Block, Floor 3', capacity:16, equipment:['Smart TV','Whiteboard','Video Conferencing'], icon:'🗂️', openTime:'09:00', closeTime:'18:00', status:'active'},
    {id:'fac-study', name:'Study Room', description:'Quiet group study space near the library.', location:'Library, Floor 1', capacity:8, equipment:['Whiteboard','Wi-Fi'], icon:'📚', openTime:'08:00', closeTime:'22:00', status:'active'},
    {id:'fac-sports', name:'Sports Hall', description:'Indoor multi-purpose sports hall.', location:'Sports Complex', capacity:200, equipment:['Basketball Court','Sound System','Lockers'], icon:'🏐', openTime:'07:00', closeTime:'21:00', status:'active'},
  ];
  const requests = [
    mkRequest({userId:'u-ahmed', departmentId:'dep-maint', category:'Classroom Problem', title:'Projector not working', description:'The projector is turning on but no display is appearing from the connected computer in Computer Lab 2.', location:'Computer Lab 2', priority:'high', contactMethod:'email', status:'progress',
      updates:[
        {status:'submitted', comment:'Request submitted successfully.', by:'u-ahmed', at:offsetHours(-30)},
        {status:'review', comment:'Received by Maintenance Department, awaiting review.', by:'u-officer', at:offsetHours(-27)},
        {status:'assigned', comment:'Assigned to Maintenance Officer.', by:'u-officer', at:offsetHours(-24)},
        {status:'progress', comment:'Technician has been assigned and will inspect the projector.', by:'u-officer', at:offsetHours(-2)},
      ]}),
    mkRequest({userId:'u-ahmed', departmentId:'dep-it', category:'Internet/Wi-Fi Problem', title:'Wi-Fi connection drops in Library', description:'Wi-Fi keeps disconnecting every few minutes on the second floor of the library.', location:'Library, Floor 2', priority:'medium', contactMethod:'email', status:'submitted',
      updates:[{status:'submitted', comment:'Request submitted successfully.', by:'u-ahmed', at:offsetHours(-4)}]}),
    mkRequest({userId:'u-sara', departmentId:'dep-maint', category:'Furniture Problem', title:'Broken classroom chair', description:'Two chairs in Room 204 have broken legs and are unsafe to use.', location:'Room 204', priority:'low', contactMethod:'phone', status:'resolved',
      updates:[
        {status:'submitted', comment:'Request submitted successfully.', by:'u-sara', at:offsetHours(-96)},
        {status:'assigned', comment:'Assigned to Maintenance Officer.', by:'u-officer', at:offsetHours(-90)},
        {status:'progress', comment:'Replacement chairs ordered.', by:'u-officer', at:offsetHours(-60)},
        {status:'resolved', comment:'Chairs replaced and room inspected.', by:'u-officer', at:offsetHours(-20)},
      ]}),
  ];
  const bookings = [
    {id:uid('bk'), facilityId:'fac-conf', userId:'u-sara', date: addDays(3), startTime:'14:00', endTime:'15:30', purpose:'Project supervisory meeting', participants:5, status:'approved', createdAt:offsetHours(-40)},
  ];
  const lostFound = [
    {id:uid('lf'), userId:'u-sara', type:'lost', itemName:'Black Wallet', category:'Wallet/Purse', description:'Black leather wallet with student card inside.', location:'Cafeteria', date: addDays(-2), image:'👛', status:'open', claims:[]},
    {id:uid('lf'), userId:'u-officer', type:'found', itemName:'USB Flash Drive', category:'Electronics', description:'16GB grey flash drive found near Lab 1.', location:'Computer Lab 1', date: addDays(-1), image:'💾', status:'open', claims:[]},
  ];
  const announcements = [
    {id:uid('an'), title:'Mid-Term Examination Schedule Released', category:'Examination', description:'Mid-term exam datesheet for all departments is now available.', fullDetails:'The mid-term examination schedule has been published on the notice board and student portal. Students are advised to check their respective slots and report any clashes to the examination office within three working days.', publishedBy:'Dr. Sajida Soomro', publishDate: addDays(-3), expiryDate: addDays(20), status:'active'},
    {id:uid('an'), title:'Scheduled Wi-Fi Maintenance — Block A', category:'Maintenance', description:'Network maintenance will cause brief Wi-Fi outages in Block A.', fullDetails:'IT Support will perform scheduled network maintenance in Block A between 10 PM and 2 AM. Intermittent Wi-Fi disruptions are expected. No action is required from students.', publishedBy:'Nadia Iqbal', publishDate: addDays(-1), expiryDate: addDays(5), status:'active'},
    {id:uid('an'), title:'Annual Sports Gala — Registrations Open', category:'Event', description:'Register your team for the inter-department sports gala.', fullDetails:'The Sports Department invites students to register for the Annual Sports Gala. Events include football, basketball, table tennis and athletics. Registration closes two weeks before the event.', publishedBy:'Dr. Sajida Soomro', publishDate: addDays(-6), expiryDate: addDays(14), status:'active'},
  ];
  const notifications = [
    {id:uid('nt'), userId:'u-ahmed', title:'Request Updated', message:'Your request '+requests[0].requestNumber+' has been assigned to the Maintenance Department.', type:'request', isRead:false, createdAt:offsetHours(-24), link:'#/student/requests/'+requests[0].id},
    {id:uid('nt'), userId:'u-ahmed', title:'Technician Assigned', message:'A technician is now working on your request '+requests[0].requestNumber+'.', type:'request', isRead:false, createdAt:offsetHours(-2), link:'#/student/requests/'+requests[0].id},
    {id:uid('nt'), userId:'u-sara', title:'Request Resolved', message:'Your request '+requests[2].requestNumber+' has been marked as resolved.', type:'request', isRead:true, createdAt:offsetHours(-20), link:'#/student/requests/'+requests[2].id},
    {id:uid('nt'), userId:'u-sara', title:'Booking Approved', message:'Your Conference Room booking has been approved.', type:'booking', isRead:false, createdAt:offsetHours(-38), link:'#/student/bookings'},
  ];
  return {users, departments, facilities, requests, bookings, lostFound, announcements, notifications, requestSeq: 126};
}
function offsetHours(h){ const d = new Date(); d.setHours(d.getHours()+h); return d.toISOString(); }
function addDays(n){ const d = new Date(); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); }
function mkRequest(o){
  return {
    id: uid('req'),
    requestNumber: 'CR-2026-00' + (124 + Math.floor(Math.random()*90)),
    userId:o.userId, departmentId:o.departmentId, category:o.category, title:o.title, description:o.description,
    location:o.location, priority:o.priority, contactMethod:o.contactMethod, status:o.status, assignedTo:o.assignedTo||null,
    createdAt: o.updates[0].at, updates:o.updates
  };
}

async function loadDB(){
  try{
    const res = await window.storage.get('db', true);
    if(res && res.value){ DB = JSON.parse(res.value); return; }
  }catch(e){ /* not found */ }
  DB = seedDB();
  await saveDB();
}
async function saveDB(){
  try{ await window.storage.set('db', JSON.stringify(DB), true); }
  catch(e){ console.error('Storage save failed', e); toast('Could not save data. Changes may not persist.', 'error'); }
}

/* =========================================================================
   TOAST + MODAL
   ========================================================================= */
function toast(msg, type){
  const stack = document.getElementById('toastStack');
  const el = document.createElement('div');
  el.className = 'toast ' + (type||'info');
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(()=>{ el.style.transition='opacity .3s'; el.style.opacity='0'; setTimeout(()=>el.remove(),300); }, 3800);
}
function openModal(html){
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modalOverlay').classList.remove('hidden');
}
function closeModal(){ document.getElementById('modalOverlay').classList.add('hidden'); document.getElementById('modalBody').innerHTML=''; }
document.getElementById('modalOverlay').addEventListener('click', e=>{ if(e.target.id==='modalOverlay') closeModal(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ closeModal(); closeNotifPanel(); } });

/* =========================================================================
   ROUTER
   ========================================================================= */
const routes = [];
function route(pattern, handler, opts){ routes.push({pattern, handler, opts:opts||{}}); }
function matchRoute(path){
  for(const r of routes){
    const paramNames = [];
    const regex = new RegExp('^' + r.pattern.replace(/:[^/]+/g, m=>{ paramNames.push(m.slice(1)); return '([^/]+)'; }) + '$');
    const m = path.match(regex);
    if(m){
      const params = {};
      paramNames.forEach((n,i)=>params[n]=decodeURIComponent(m[i+1]));
      return {route:r, params};
    }
  }
  return null;
}
function navigate(hash){ location.hash = hash; }
async function render(){
  const path = (location.hash || '#/').slice(1) || '/';
  const matched = matchRoute(path);
  const app = document.getElementById('app');
  updateNavActive(path);
  updateHeaderActions();
  if(!matched){ app.innerHTML = notFoundView(); return; }
  const {route:r, params} = matched;
  if(r.opts.requiresAuth && !SESSION){ toast('Please log in to continue.', 'error'); navigate('#/login'); return; }
  if(r.opts.role && SESSION && SESSION.role !== r.opts.role){ app.innerHTML = accessDeniedView(); return; }
  document.getElementById('mobileNav').classList.remove('open');
  window.scrollTo(0,0);
  app.innerHTML = await r.handler(params);
  attachPageHandlers(path, params);
}
window.addEventListener('hashchange', render);

function updateNavActive(path){
  document.querySelectorAll('#primaryNav a, #mobileNav a').forEach(a=>{
    const href = a.getAttribute('href').slice(1);
    a.classList.toggle('active', href===path || (href!=='/' && path.startsWith(href)));
  });
}
function notFoundView(){
  return `<div class="container" style="padding:80px 24px;text-align:center;">
    <h1 style="font-size:60px;margin:0;color:var(--border);">404</h1>
    <h2>Page not found</h2>
    <p style="color:var(--text-muted);">The page you're looking for doesn't exist.</p>
    <a href="#/" class="btn btn-primary">Back to Home</a>
  </div>`;
}
function accessDeniedView(){
  return `<div class="container" style="padding:80px 24px;text-align:center;">
    <div style="font-size:44px;">🚫</div>
    <h2>You do not have permission to access this page.</h2>
    <p style="color:var(--text-muted);">This area is restricted to a different user role.</p>
    <a href="#/" class="btn btn-primary">Back to Home</a>
  </div>`;
}

/* =========================================================================
   HEADER ACTIONS / SESSION
   ========================================================================= */
function currentUser(){ return SESSION ? DB.users.find(u=>u.id===SESSION.userId) : null; }
function userNotifs(){ const u = currentUser(); if(!u) return []; return DB.notifications.filter(n=>n.userId===u.id).sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt)); }
function unreadCount(){ return userNotifs().filter(n=>!n.isRead).length; }

function updateHeaderActions(){
  const actions = document.getElementById('headerActions');
  const mobileActions = document.getElementById('mobileAuthActions');
  const u = currentUser();
  if(!u){
    actions.innerHTML = `<a href="#/login" class="btn btn-ghost btn-sm desktop-only">Login</a><a href="#/register" class="btn btn-primary btn-sm desktop-only">Register</a>`;
    mobileActions.innerHTML = `<a href="#/login" class="btn btn-outline btn-sm">Login</a><a href="#/register" class="btn btn-primary btn-sm">Register</a>`;
    return;
  }
  const dashHome = u.role==='student' ? '#/student/dashboard' : u.role==='staff' ? '#/staff/dashboard' : '#/admin/dashboard';
  actions.innerHTML = `
    <div class="notif-wrap">
      <button class="notif-btn" id="notifBtn" aria-label="Notifications, ${unreadCount()} unread">🔔${unreadCount()>0?`<span class="notif-dot">${unreadCount()}</span>`:''}</button>
      <div class="notif-panel hidden" id="notifPanel">${notifPanelHTML()}</div>
    </div>
    <a href="${dashHome}" class="btn btn-outline btn-sm desktop-only">Dashboard</a>
    <button class="user-menu-btn" id="logoutBtn" title="Log out"><span class="avatar" style="width:26px;height:26px;font-size:11px;">${initials(u.name)}</span> ${esc(u.name.split(' ')[0])} ⏏</button>
  `;
  mobileActions.innerHTML = `<a href="${dashHome}" class="btn btn-primary btn-sm">Dashboard</a><button class="btn btn-outline btn-sm" id="logoutBtnMobile">Log out</button>`;
}
function notifPanelHTML(){
  const items = userNotifs();
  if(items.length===0) return `<div class="empty-state" style="padding:26px;"><div class="es-icon">🔕</div>No notifications yet.</div>`;
  return items.slice(0,10).map(n=>`
    <div class="notif-item ${n.isRead?'':'unread'}" data-notif-id="${n.id}" data-notif-link="${esc(n.link||'')}">
      <div class="n-title">${esc(n.title)}</div>
      <div>${esc(n.message)}</div>
      <div class="n-meta">${fmtDateTime(n.createdAt)}</div>
    </div>`).join('');
}
function closeNotifPanel(){ const p=document.getElementById('notifPanel'); if(p){ p.classList.add('hidden'); notifPanelOpen=false; } }

document.addEventListener('click', async (e)=>{
  if(e.target.id==='notifBtn'){
    notifPanelOpen = !notifPanelOpen;
    document.getElementById('notifPanel').classList.toggle('hidden', !notifPanelOpen);
    return;
  }
  const nItem = e.target.closest('.notif-item');
  if(nItem){
    const id = nItem.dataset.notifId;
    const n = DB.notifications.find(x=>x.id===id);
    if(n){ n.isRead = true; await saveDB(); }
    closeNotifPanel();
    if(nItem.dataset.notifLink) navigate(nItem.dataset.notifLink);
    else render();
    return;
  }
  if(e.target.id==='logoutBtn' || e.target.id==='logoutBtnMobile'){
    SESSION = null; toast('Logged out successfully.', 'info'); navigate('#/'); render();
    return;
  }
  if(e.target.id==='hamburgerBtn' || e.target.closest('#hamburgerBtn')){
    const nav = document.getElementById('mobileNav');
    nav.classList.toggle('open');
    document.getElementById('hamburgerBtn').setAttribute('aria-expanded', nav.classList.contains('open'));
    return;
  }
  if(!e.target.closest('.notif-wrap')){ closeNotifPanel(); }
  if(e.target.matches('.modal-close') || e.target.closest('.modal-close')){ closeModal(); }
});

/* =========================================================================
   VALIDATION HELPERS
   ========================================================================= */
function showFieldError(inputEl, message){
  inputEl.classList.add('invalid');
  const err = document.getElementById(inputEl.id + 'Error');
  if(err){ err.textContent = message; err.classList.add('show'); }
}
function clearFieldError(inputEl){
  inputEl.classList.remove('invalid');
  const err = document.getElementById(inputEl.id + 'Error');
  if(err){ err.textContent=''; err.classList.remove('show'); }
}
function validateEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function validatePhone(v){ return /^[0-9+\-\s()]{7,15}$/.test(v); }
function validateStudentId(v){ return /^ST-\d{4}-\d{3,}$/i.test(v); }

/* =========================================================================
   PAGE VIEWS — PUBLIC
   ========================================================================= */
function landingView(){
  const activeReqs = DB.requests.filter(r=>!['resolved','closed','rejected'].includes(r.status)).length;
  const resolved = DB.requests.filter(r=>r.status==='resolved'||r.status==='closed').length;
  return `
  <section class="hero">
    <div class="hero-rail"></div>
    <div class="hero-inner">
      <div>
        <span class="hero-eyebrow">● CampusConnect · Live Portal</span>
        <h1>Your Campus.<br>One Digital Portal.</h1>
        <p class="lead">Report problems, book facilities, track lost items, and stay connected with every department — from your phone, tablet, or desktop.</p>
        <div class="hero-cta">
          <a href="#/register" class="btn btn-accent">Get Started</a>
          <a href="#/services" class="btn btn-outline">Explore Services</a>
        </div>
      </div>
      <div class="hero-panel">
        <div class="hero-panel-header"><span>REQUEST CR-2026-00125</span><span>LIVE</span></div>
        <div class="rail-track">
          <div class="rail-stop"><div class="rs-title">Submitted</div><div class="rs-sub">10:30 AM</div></div>
          <div class="rail-stop"><div class="rs-title">Assigned to Maintenance</div><div class="rs-sub">11:15 AM</div></div>
          <div class="rail-stop"><div class="rs-title">Technician en route</div><div class="rs-sub">01:00 PM</div></div>
        </div>
      </div>
    </div>
  </section>

  <section class="pad container">
    <div class="section-head">
      <p class="eyebrow">What you can do</p>
      <h2>Every campus service, in one place</h2>
      <p>CampusConnect replaces phone calls and paper forms with a transparent, trackable digital workflow.</p>
    </div>
    <div class="grid grid-3">
      ${serviceCard('📋','Report a Problem','Log electrical, plumbing, classroom or IT issues and track them to resolution.','#/services')}
      ${serviceCard('🗓️','Facility Booking','Reserve labs, halls and rooms with automatic conflict detection.','#/facilities')}
      ${serviceCard('🔎','Lost & Found','Search reported items or file a lost/found report in minutes.','#/lost-found')}
      ${serviceCard('🎫','Student Requests','Submit and track any request, from a single dashboard.', SESSION?'#/student/requests':'#/register')}
      ${serviceCard('📣','Announcements','Stay current with exams, maintenance notices and campus events.','#/announcements')}
      ${serviceCard('🏫','Campus Information','Browse departments, contacts and facility details.','#/facilities')}
    </div>
  </section>

  <section class="pad container">
    <div class="stats-bar">
      <div class="stat-item"><div class="num">${1250+resolved}+</div><div class="lbl">Requests Resolved</div></div>
      <div class="stat-item"><div class="num">${DB.facilities.length*17}+</div><div class="lbl">Facilities</div></div>
      <div class="stat-item"><div class="num">24/7</div><div class="lbl">Online Access</div></div>
      <div class="stat-item"><div class="num">95%</div><div class="lbl">Response Rate</div></div>
    </div>
  </section>

  <section class="pad container">
    <div class="section-head">
      <p class="eyebrow">The workflow</p>
      <h2>How CampusConnect works</h2>
    </div>
    <div class="step-rail">
      <div class="step-item"><div class="step-num">1</div><h4>Choose a Service</h4><p>Pick from problem reporting, bookings, or lost &amp; found.</p></div>
      <div class="step-item"><div class="step-num">2</div><h4>Submit Your Request</h4><p>Fill a short validated form — get an instant tracking ID.</p></div>
      <div class="step-item"><div class="step-num">3</div><h4>Track Progress</h4><p>Follow your request through every status update in real time.</p></div>
      <div class="step-item"><div class="step-num">4</div><h4>Receive Resolution</h4><p>Get notified the moment your issue is resolved.</p></div>
    </div>
  </section>
  `;
}
function serviceCard(icon,title,desc,link){
  return `<div class="card service-card"><div class="service-icon">${icon}</div><h3>${title}</h3><p>${desc}</p><a href="${link}" class="btn btn-outline btn-sm">Open →</a></div>`;
}

function aboutView(){
  return `<section class="pad container" style="max-width:820px;">
    <p class="eyebrow">About</p>
    <h1 class="font-display">Built to remove friction from campus life</h1>
    <p style="color:var(--text-muted);line-height:1.7;font-size:15.5px;">CampusConnect is a centralized campus utility and student services platform. It exists to replace disconnected, manual processes — phone calls, in-person visits and paper forms — with a transparent digital workflow that any student, staff member or administrator can use from a phone, tablet or desktop.</p>
    <div class="grid grid-2" style="margin-top:30px;">
      <div class="card"><h3>For Students</h3><p style="color:var(--text-muted);font-size:14px;">Report problems, book facilities, search lost &amp; found items, and track every request from submission to resolution.</p></div>
      <div class="card"><h3>For Staff</h3><p style="color:var(--text-muted);font-size:14px;">Manage assigned requests, update statuses, and communicate with students without leaving the dashboard.</p></div>
      <div class="card"><h3>For Administrators</h3><p style="color:var(--text-muted);font-size:14px;">Oversee users, departments and facilities, and monitor system-wide analytics from one place.</p></div>
      <div class="card"><h3>Built for Every Device</h3><p style="color:var(--text-muted);font-size:14px;">A fully responsive, accessible interface that works identically on mobile, tablet and desktop.</p></div>
    </div>
  </section>`;
}

/* --------- SERVICES (public info page) --------- */
function servicesView(){
  const cats = ['Electrical Problem','Plumbing Problem','Classroom Problem','Laboratory Problem','Internet/Wi-Fi Problem','Cleaning Problem','Security Concern','Furniture Problem','Other'];
  return `<section class="pad container">
    <div class="section-head"><p class="eyebrow">Services</p><h2>Report any campus problem</h2><p>Choose a category below — you'll be asked to log in before submitting so we can track your request.</p></div>
    <div class="grid grid-3">
      ${cats.map(c=>`<div class="card" style="cursor:pointer;" data-goto="${SESSION&&SESSION.role==='student'?'#/student/requests/new':'#/login'}"><h3 style="font-size:15px;margin:0 0 6px;">${c}</h3><p style="color:var(--text-muted);font-size:13px;margin:0;">Submit and track a ${c.toLowerCase()} report.</p></div>`).join('')}
    </div>
    <div class="divider"></div>
    <div class="section-head"><p class="eyebrow">Departments</p><h2>Who handles what</h2></div>
    <div class="grid grid-3">
      ${DB.departments.map(d=>`<div class="card"><h3 style="font-size:15.5px;">${esc(d.name)}</h3><p style="color:var(--text-muted);font-size:13.5px;">${esc(d.description)}</p><p class="mono" style="font-size:12px;color:var(--text-muted);">${esc(d.email)} · ${esc(d.phone)}</p></div>`).join('')}
    </div>
  </section>`;
}

/* --------- FACILITIES (public listing) --------- */
function facilitiesView(){
  return `<section class="pad container">
    <div class="section-head"><p class="eyebrow">Facilities</p><h2>Book a campus space</h2><p>Browse available facilities. Log in as a student to submit a booking request.</p></div>
    <div class="grid grid-3">
      ${DB.facilities.map(f=>`
      <div class="card service-card">
        <div style="font-size:32px;">${f.icon}</div>
        <h3>${esc(f.name)}</h3>
        <p>${esc(f.description)}</p>
        <p style="font-size:12.5px;color:var(--text-muted);margin:0;">📍 ${esc(f.location)} · 👥 Capacity ${f.capacity}</p>
        <p style="font-size:12.5px;color:var(--text-muted);margin:0;">🕐 ${f.openTime} – ${f.closeTime}</p>
        <div class="chip-row" style="margin:0;">${f.equipment.map(e=>`<span class="chip" style="padding:4px 9px;font-size:11.5px;">${esc(e)}</span>`).join('')}</div>
        <a href="${SESSION&&SESSION.role==='student'?'#/student/bookings/new?facility='+f.id:'#/login'}" class="btn btn-primary btn-sm">Book this facility</a>
      </div>`).join('')}
    </div>
  </section>`;
}

/* --------- LOST & FOUND (public browse + search) --------- */
function lostFoundView(){
  return `<section class="pad container">
    <div class="dash-header">
      <div><p class="eyebrow">Lost &amp; Found</p><h2 style="margin:0;">Search reported items</h2></div>
      <div style="display:flex;gap:8px;">
        <a href="${SESSION?'#/student/lost-found/new?type=lost':'#/login'}" class="btn btn-outline btn-sm">Report Lost Item</a>
        <a href="${SESSION?'#/student/lost-found/new?type=found':'#/login'}" class="btn btn-primary btn-sm">Report Found Item</a>
      </div>
    </div>
    <div class="toolbar">
      <input type="text" class="search-input" id="lfSearch" placeholder="Search by keyword, item name, or location…">
      <select id="lfCategory"><option value="">All Categories</option>${['Electronics','Documents','Books','Wallet/Purse','Keys','Clothing','Accessories','Other'].map(c=>`<option>${c}</option>`).join('')}</select>
      <select id="lfType"><option value="">Lost &amp; Found</option><option value="lost">Lost Items</option><option value="found">Found Items</option></select>
    </div>
    <div id="lfResults"></div>
  </section>`;
}
function renderLFResults(){
  const kw = (document.getElementById('lfSearch')?.value||'').toLowerCase();
  const cat = document.getElementById('lfCategory')?.value||'';
  const type = document.getElementById('lfType')?.value||'';
  let items = DB.lostFound.filter(i=>{
    if(cat && i.category!==cat) return false;
    if(type && i.type!==type) return false;
    if(kw && !(i.itemName.toLowerCase().includes(kw)||i.description.toLowerCase().includes(kw)||i.location.toLowerCase().includes(kw))) return false;
    return true;
  }).sort((a,b)=> new Date(b.date)-new Date(a.date));
  const el = document.getElementById('lfResults');
  if(!el) return;
  if(items.length===0){ el.innerHTML = `<div class="empty-state"><div class="es-icon">🔍</div>No matching results found.</div>`; return; }
  el.innerHTML = `<div class="grid grid-3">${items.map(i=>`
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;"><div style="font-size:30px;">${i.image}</div><span class="badge ${i.type==='lost'?'badge-rejected':'badge-approved'}">${i.type==='lost'?'Lost':'Found'}</span></div>
      <h3 style="margin:10px 0 4px;font-size:15.5px;">${esc(i.itemName)}</h3>
      <p style="font-size:13px;color:var(--text-muted);margin:0 0 8px;">${esc(i.description)}</p>
      <p style="font-size:12px;color:var(--text-muted);margin:0;">📍 ${esc(i.location)} · ${fmtDate(i.date)}</p>
      <p style="font-size:11.5px;color:var(--text-muted);margin:4px 0 12px;">Category: ${esc(i.category)}</p>
      <button class="btn btn-outline btn-sm btn-block" data-claim="${i.id}">${SESSION? "I think this is my item":"Log in to claim"}</button>
    </div>`).join('')}</div>`;
}

/* --------- ANNOUNCEMENTS (public) --------- */
function announcementsView(){
  return `<section class="pad container">
    <div class="section-head"><p class="eyebrow">Announcements</p><h2>Campus news &amp; notices</h2></div>
    <div class="chip-row" id="annFilters">
      <button class="chip active" data-cat="">All</button>
      ${[...new Set(DB.announcements.map(a=>a.category))].map(c=>`<button class="chip" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
    </div>
    <div id="annResults"></div>
  </section>`;
}
function renderAnnouncements(activeCat){
  const el = document.getElementById('annResults'); if(!el) return;
  let items = DB.announcements.filter(a=>!activeCat || a.category===activeCat).sort((a,b)=>new Date(b.publishDate)-new Date(a.publishDate));
  el.innerHTML = `<div class="grid grid-2">${items.map(a=>`
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><span class="chip" style="padding:3px 10px;font-size:11.5px;">${esc(a.category)}</span><span style="font-size:12px;color:var(--text-muted);font-family:var(--font-mono);">${fmtDate(a.publishDate)}</span></div>
      <h3 style="margin:0 0 8px;font-size:16px;">${esc(a.title)}</h3>
      <p style="font-size:13.5px;color:var(--text-muted);margin:0 0 10px;">${esc(a.description)}</p>
      <button class="btn btn-outline btn-sm" data-ann-detail="${a.id}">Read more</button>
    </div>`).join('')}</div>`;
}

/* --------- AUTH: LOGIN / REGISTER --------- */
function loginView(){
  return `<section class="pad container" style="max-width:460px;">
    <div class="card" style="padding:32px;">
      <h2 style="margin-top:0;">Welcome back</h2>
      <p style="color:var(--text-muted);font-size:14px;margin-top:-8px;">Log in to access your CampusConnect dashboard.</p>
      <div id="loginAlert"></div>
      <form id="loginForm" novalidate>
        <div class="form-group">
          <label for="loginEmail">Email or Student ID <span class="req">*</span></label>
          <input type="text" id="loginEmail" autocomplete="username">
          <div class="field-error" id="loginEmailError"></div>
        </div>
        <div class="form-group">
          <label for="loginPassword">Password <span class="req">*</span></label>
          <input type="password" id="loginPassword" autocomplete="current-password">
          <div class="field-error" id="loginPasswordError"></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;font-size:13.5px;">
          <label style="display:flex;align-items:center;gap:6px;font-weight:400;margin:0;"><input type="checkbox" id="rememberMe" style="width:auto;"> Remember me</label>
          <a href="#" id="forgotPwLink" style="color:var(--primary);">Forgot password?</a>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Login</button>
      </form>
      <div class="divider"></div>
      <p style="font-size:13px;color:var(--text-muted);">Demo accounts (password: <code>demo1234</code>):</p>
      <p style="font-size:12.5px;font-family:var(--font-mono);color:var(--text-muted);line-height:1.8;">
        Student → ahmed@student.edu<br>
        Staff → staff@campusconnect.edu<br>
        Admin → admin@campusconnect.edu
      </p>
      <p style="font-size:13.5px;">New here? <a href="#/register" style="color:var(--primary);font-weight:600;">Create an account</a></p>
    </div>
  </section>`;
}
function registerView(){
  return `<section class="pad container" style="max-width:560px;">
    <div class="card" style="padding:32px;">
      <h2 style="margin-top:0;">Create your account</h2>
      <p style="color:var(--text-muted);font-size:14px;margin-top:-8px;">Register as a student to submit and track requests.</p>
      <div id="regAlert"></div>
      <form id="registerForm" novalidate>
        <div class="form-row">
          <div class="form-group"><label for="regName">Full Name <span class="req">*</span></label><input type="text" id="regName"><div class="field-error" id="regNameError"></div></div>
          <div class="form-group"><label for="regStudentId">Student ID <span class="req">*</span></label><input type="text" id="regStudentId" placeholder="ST-2026-000"><div class="field-error" id="regStudentIdError"></div></div>
        </div>
        <div class="form-group"><label for="regEmail">Email <span class="req">*</span></label><input type="email" id="regEmail"><div class="field-error" id="regEmailError"></div></div>
        <div class="form-row">
          <div class="form-group"><label for="regDepartment">Department <span class="req">*</span></label>
            <select id="regDepartment"><option value="">Select department</option><option>Software Engineering</option><option>Computer Science</option><option>Electrical Engineering</option><option>Business Administration</option><option>Civil Engineering</option></select>
            <div class="field-error" id="regDepartmentError"></div>
          </div>
          <div class="form-group"><label for="regSemester">Semester <span class="req">*</span></label>
            <select id="regSemester"><option value="">Select semester</option>${Array.from({length:8},(_,i)=>`<option>${i+1}</option>`).join('')}</select>
            <div class="field-error" id="regSemesterError"></div>
          </div>
        </div>
        <div class="form-group"><label for="regPhone">Phone Number <span class="req">*</span></label><input type="tel" id="regPhone" placeholder="0300-1234567"><div class="field-error" id="regPhoneError"></div></div>
        <div class="form-row">
          <div class="form-group"><label for="regPassword">Password <span class="req">*</span></label><input type="password" id="regPassword"><div class="field-error" id="regPasswordError"></div></div>
          <div class="form-group"><label for="regConfirmPassword">Confirm Password <span class="req">*</span></label><input type="password" id="regConfirmPassword"><div class="field-error" id="regConfirmPasswordError"></div></div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Create Account</button>
      </form>
      <p style="font-size:13.5px;margin-top:14px;">Already registered? <a href="#/login" style="color:var(--primary);font-weight:600;">Log in</a></p>
    </div>
  </section>`;
}

/* =========================================================================
   STATUS / PRIORITY BADGE HELPERS
   ========================================================================= */
const STATUS_LABELS = {submitted:'Submitted', review:'Under Review', assigned:'Assigned', progress:'In Progress', resolved:'Resolved', closed:'Closed', rejected:'Rejected',
  pending:'Pending', approved:'Approved', cancelled:'Cancelled', completed:'Completed', open:'Open', returned:'Returned'};
function statusBadge(status){ return `<span class="badge badge-${status}">${STATUS_LABELS[status]||status}</span>`; }
function priorityPill(p){ return `<span class="priority-pill priority-${p}">${p.charAt(0).toUpperCase()+p.slice(1)}</span>`; }
const REQUEST_FLOW = ['submitted','review','assigned','progress','resolved','closed'];

/* =========================================================================
   STUDENT PORTAL
   ========================================================================= */
function studentSidebar(active){
  const items = [['dashboard','🏠','Dashboard'],['requests','🎫','My Requests'],['bookings','🗓️','My Bookings'],['lost-found','🔎','Lost & Found'],['profile','👤','Profile']];
  return `<div class="sidebar"><div class="role-tag">Student Portal</div>
    ${items.map(([k,i,l])=>`<a href="#/student/${k}" class="${active===k?'active':''}">${i} ${l}</a>`).join('')}
  </div>`;
}
function studentRequests(userId){ return DB.requests.filter(r=>r.userId===userId).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)); }
function studentBookings(userId){ return DB.bookings.filter(b=>b.userId===userId).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)); }

function studentDashboardView(){
  const u = currentUser();
  const reqs = studentRequests(u.id);
  const active = reqs.filter(r=>!['resolved','closed','rejected'].includes(r.status)).length;
  const resolved = reqs.filter(r=>['resolved','closed'].includes(r.status)).length;
  const bookings = studentBookings(u.id);
  const upcoming = bookings.filter(b=>b.status==='approved'||b.status==='pending').length;
  const unread = DB.notifications.filter(n=>n.userId===u.id && !n.isRead).length;
  return `<div class="dash-shell">${studentSidebar('dashboard')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Welcome back, ${esc(u.name.split(' ')[0])}!</h1><p>Here's an overview of your campus activities.</p></div>
      <a href="#/student/requests/new" class="btn btn-accent">+ New Request</a></div>
    <div class="grid grid-4" style="margin-bottom:26px;">
      ${summaryCard('🎫','var(--info-bg)','var(--info)',active,'Active Requests')}
      ${summaryCard('✅','var(--success-bg)','var(--success)',resolved,'Resolved Requests')}
      ${summaryCard('🗓️','var(--purple-bg)','var(--purple)',upcoming,'Upcoming Bookings')}
      ${summaryCard('🔔','var(--warning-bg)','var(--warning)',unread,'Notifications')}
    </div>
    <div class="panel">
      <div class="panel-head"><h2>Recent Requests</h2><a href="#/student/requests" class="btn btn-ghost btn-sm">View all →</a></div>
      ${requestsTable(reqs.slice(0,5), 'student')}
    </div>
  </div></div>`;
}
function summaryCard(icon,bg,color,val,lbl){
  return `<div class="summary-card"><div class="sc-top"><span class="sc-icon" style="background:${bg};color:${color};">${icon}</span></div><div class="sc-val">${val}</div><div class="sc-lbl">${lbl}</div></div>`;
}
function requestsTable(reqs, ctx){
  if(reqs.length===0) return `<div class="empty-state"><div class="es-icon">📭</div>No requests yet.${ctx==='student'?' <br><a href="#/student/requests/new" class="btn btn-primary btn-sm" style="margin-top:12px;">Submit your first request</a>':''}</div>`;
  const dept = id => (DB.departments.find(d=>d.id===id)||{}).name || '—';
  return `<div class="table-wrap"><table>
    <thead><tr><th>Request ID</th><th>Service</th><th>Date</th><th>Department</th><th>Priority</th><th>Status</th><th></th></tr></thead>
    <tbody>${reqs.map(r=>`<tr>
      <td class="mono">${r.requestNumber}</td>
      <td>${esc(r.title)}</td>
      <td>${fmtDate(r.createdAt)}</td>
      <td>${esc(dept(r.departmentId))}</td>
      <td>${priorityPill(r.priority)}</td>
      <td>${statusBadge(r.status)}</td>
      <td><a href="#/${ctx}/requests/${r.id}" class="btn btn-outline btn-sm">View</a></td>
    </tr>`).join('')}</tbody>
  </table></div>
  <div class="cards-mobile">${reqs.map(r=>`<div class="card">
    <div style="display:flex;justify-content:space-between;"><span class="mono" style="font-size:12px;">${r.requestNumber}</span>${statusBadge(r.status)}</div>
    <h3 style="font-size:15px;margin:8px 0 4px;">${esc(r.title)}</h3>
    <p style="font-size:12.5px;color:var(--text-muted);margin:0 0 10px;">${esc(dept(r.departmentId))} · ${fmtDate(r.createdAt)} · ${priorityPill(r.priority)}</p>
    <a href="#/${ctx}/requests/${r.id}" class="btn btn-outline btn-sm btn-block">View Details</a>
  </div>`).join('')}</div>`;
}

function studentRequestsListView(){
  const u = currentUser();
  return `<div class="dash-shell">${studentSidebar('requests')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>My Requests</h1><p>Submit and track your service requests.</p></div><a href="#/student/requests/new" class="btn btn-accent">+ New Request</a></div>
    <div class="toolbar">
      <input type="text" class="search-input" id="reqSearch" placeholder="Search by title or request ID…">
      <select id="reqStatusFilter"><option value="">All Statuses</option>${REQUEST_FLOW.concat('rejected').map(s=>`<option value="${s}">${STATUS_LABELS[s]}</option>`).join('')}</select>
      <select id="reqPriorityFilter"><option value="">All Priorities</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select>
    </div>
    <div id="reqListResults"></div>
  </div></div>`;
}
function renderStudentRequestsList(){
  const u = currentUser(); if(!u) return;
  const kw=(document.getElementById('reqSearch')?.value||'').toLowerCase();
  const st=document.getElementById('reqStatusFilter')?.value||'';
  const pr=document.getElementById('reqPriorityFilter')?.value||'';
  let reqs = studentRequests(u.id).filter(r=>{
    if(st && r.status!==st) return false;
    if(pr && r.priority!==pr) return false;
    if(kw && !(r.title.toLowerCase().includes(kw)||r.requestNumber.toLowerCase().includes(kw))) return false;
    return true;
  });
  const el = document.getElementById('reqListResults'); if(el) el.innerHTML = requestsTable(reqs,'student');
}

function requestFormView(prefill){
  return `<div class="dash-shell">${studentSidebar('requests')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Report a Problem</h1><p>Submit a new campus service request.</p></div></div>
    <div class="panel" style="max-width:680px;">
      <div id="reqFormAlert"></div>
      <form id="requestForm" novalidate>
        <div class="form-row">
          <div class="form-group"><label for="reqType">Request Type <span class="req">*</span></label>
            <select id="reqType">
              <option value="">Select a type</option>
              ${['Electrical Problem','Plumbing Problem','Classroom Problem','Laboratory Problem','Internet/Wi-Fi Problem','Cleaning Problem','Security Concern','Furniture Problem','Other'].map(t=>`<option>${t}</option>`).join('')}
            </select>
            <div class="field-error" id="reqTypeError"></div>
          </div>
          <div class="form-group"><label for="reqDept">Department <span class="req">*</span></label>
            <select id="reqDept">${DB.departments.map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select>
          </div>
        </div>
        <div class="form-group"><label for="reqSubject">Subject <span class="req">*</span></label><input type="text" id="reqSubject" placeholder="e.g. Projector not working"><div class="field-error" id="reqSubjectError"></div></div>
        <div class="form-group"><label for="reqDescription">Description <span class="req">*</span></label><textarea id="reqDescription" placeholder="Describe the problem in detail…" oninput="document.getElementById('reqDescCount').textContent=this.value.length"></textarea>
          <div class="char-count"><span id="reqDescCount">0</span> / 20 minimum characters</div>
          <div class="field-error" id="reqDescriptionError"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label for="reqLocation">Location <span class="req">*</span></label><input type="text" id="reqLocation" placeholder="e.g. Computer Lab 2"><div class="field-error" id="reqLocationError"></div></div>
          <div class="form-group"><label for="reqPriority">Priority <span class="req">*</span></label>
            <select id="reqPriority"><option value="low">Low</option><option value="medium" selected>Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select>
          </div>
        </div>
        <div class="form-group"><label for="reqContact">Preferred Contact Method</label>
          <select id="reqContact"><option value="email">Email</option><option value="phone">Phone</option><option value="app">In-App Notification</option></select>
        </div>
        <div class="form-group"><label for="reqAttachment">Attachment (optional)</label><input type="text" id="reqAttachment" placeholder="e.g. photo-evidence.jpg (demo only, not uploaded)"></div>
        <div style="display:flex;gap:10px;"><button type="submit" class="btn btn-primary">Submit Request</button><a href="#/student/requests" class="btn btn-outline">Cancel</a></div>
      </form>
    </div>
  </div></div>`;
}

function requestDetailView(id, ctx){
  const r = DB.requests.find(x=>x.id===id);
  if(!r) return notFoundView();
  const u = currentUser();
  if(ctx==='student' && r.userId!==u.id) return accessDeniedView();
  const student = DB.users.find(x=>x.id===r.userId);
  const dept = DB.departments.find(d=>d.id===r.departmentId);
  const currentIdx = REQUEST_FLOW.indexOf(r.status);
  const sidebar = ctx==='student' ? studentSidebar('requests') : staffSidebar('requests');
  const flowSteps = r.status==='rejected' ? ['submitted','rejected'] : REQUEST_FLOW;
  return `<div class="dash-shell">${sidebar}
  <div class="dash-main">
    <div class="dash-header">
      <div><a href="#/${ctx}/requests" style="font-size:13px;color:var(--primary);">← Back to requests</a>
        <h1 style="margin-top:8px;">${esc(r.title)}</h1>
        <p class="mono">${r.requestNumber} · Submitted ${fmtDate(r.createdAt)}</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">${priorityPill(r.priority)}${statusBadge(r.status)}</div>
    </div>
    <div class="grid" style="grid-template-columns:1.4fr 1fr;gap:22px;align-items:flex-start;">
      <div>
        <div class="panel">
          <h2 style="margin-top:0;font-size:16px;">Request Details</h2>
          <p style="color:var(--text-muted);font-size:14px;line-height:1.6;">${esc(r.description)}</p>
          <div class="grid grid-2" style="margin-top:16px;">
            <div><div style="font-size:12px;color:var(--text-muted);">STUDENT</div><div style="font-weight:600;">${esc(student?student.name:'—')}</div></div>
            <div><div style="font-size:12px;color:var(--text-muted);">DEPARTMENT</div><div style="font-weight:600;">${esc(dept?dept.name:'—')}</div></div>
            <div><div style="font-size:12px;color:var(--text-muted);">LOCATION</div><div style="font-weight:600;">${esc(r.location)}</div></div>
            <div><div style="font-size:12px;color:var(--text-muted);">CONTACT METHOD</div><div style="font-weight:600;">${esc(r.contactMethod||'email')}</div></div>
          </div>
        </div>
        ${ctx==='staff' ? staffUpdatePanel(r) : ''}
      </div>
      <div class="panel">
        <h2 style="margin-top:0;font-size:16px;">Tracking Timeline</h2>
        <div class="timeline">
          ${flowSteps.map((s,i)=>{
            const upd = r.updates.find(u2=>u2.status===s);
            const done = upd != null;
            const isCurrent = s===r.status;
            return `<div class="tl-item ${done?'done':''} ${isCurrent?'current':''}">
              <div class="tl-dot">${done?'✓':''}</div>
              <div class="tl-title">${STATUS_LABELS[s]}</div>
              ${upd?`<div class="tl-meta">${fmtDateTime(upd.at)}</div>${upd.comment?`<div class="tl-comment">${esc(upd.comment)}</div>`:''}`:`<div class="tl-meta">Pending</div>`}
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  </div></div>`;
}
function staffUpdatePanel(r){
  const staffUsers = DB.users.filter(u=>u.role==='staff');
  return `<div class="panel">
    <h2 style="margin-top:0;font-size:16px;">Update Request</h2>
    <div id="staffUpdateAlert"></div>
    <form id="staffUpdateForm" data-request-id="${r.id}">
      <div class="form-row">
        <div class="form-group"><label for="assignTo">Assign To</label>
          <select id="assignTo"><option value="">Unassigned</option>${staffUsers.map(s=>`<option value="${s.id}" ${r.assignedTo===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select>
        </div>
        <div class="form-group"><label for="newStatus">Status</label>
          <select id="newStatus">${REQUEST_FLOW.concat('rejected').map(s=>`<option value="${s}" ${r.status===s?'selected':''}>${STATUS_LABELS[s]}</option>`).join('')}</select>
        </div>
      </div>
      <div class="form-group"><label for="staffComment">Comment (visible to student)</label><textarea id="staffComment" placeholder="e.g. Technician has been assigned and will inspect the projector."></textarea></div>
      <button type="submit" class="btn btn-primary">Update Request</button>
    </form>
  </div>`;
}

function studentBookingsView(){
  const u = currentUser();
  const bookings = studentBookings(u.id);
  return `<div class="dash-shell">${studentSidebar('bookings')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>My Bookings</h1><p>View and manage your facility bookings.</p></div><a href="#/student/bookings/new" class="btn btn-accent">+ New Booking</a></div>
    ${bookings.length===0? `<div class="empty-state"><div class="es-icon">🗓️</div>No bookings yet. <br><a href="#/student/bookings/new" class="btn btn-primary btn-sm" style="margin-top:12px;">Book a facility</a></div>` : `
    <div class="table-wrap"><table>
      <thead><tr><th>Facility</th><th>Date</th><th>Time</th><th>Purpose</th><th>Status</th></tr></thead>
      <tbody>${bookings.map(b=>{const f=DB.facilities.find(x=>x.id===b.facilityId);return `<tr><td>${esc(f?f.name:'—')}</td><td>${fmtDate(b.date)}</td><td>${b.startTime}–${b.endTime}</td><td>${esc(b.purpose)}</td><td>${statusBadge(b.status)}</td></tr>`;}).join('')}</tbody>
    </table></div>
    <div class="cards-mobile">${bookings.map(b=>{const f=DB.facilities.find(x=>x.id===b.facilityId);return `<div class="card">
      <div style="display:flex;justify-content:space-between;"><h3 style="font-size:15px;margin:0;">${esc(f?f.name:'—')}</h3>${statusBadge(b.status)}</div>
      <p style="font-size:12.5px;color:var(--text-muted);">${fmtDate(b.date)} · ${b.startTime}–${b.endTime}</p>
      <p style="font-size:13px;">${esc(b.purpose)}</p>
    </div>`;}).join('')}</div>`}
  </div></div>`;
}
function bookingFormView(prefillFacility){
  return `<div class="dash-shell">${studentSidebar('bookings')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Book a Facility</h1><p>Reserve a campus space. Conflicting bookings are detected automatically.</p></div></div>
    <div class="panel" style="max-width:640px;">
      <div id="bookingAlert"></div>
      <form id="bookingForm" novalidate>
        <div class="form-group"><label for="bkFacility">Facility <span class="req">*</span></label>
          <select id="bkFacility">${DB.facilities.map(f=>`<option value="${f.id}" ${prefillFacility===f.id?'selected':''}>${esc(f.name)} (capacity ${f.capacity})</option>`).join('')}</select>
        </div>
        <div class="form-row">
          <div class="form-group"><label for="bkDate">Date <span class="req">*</span></label><input type="date" id="bkDate"><div class="field-error" id="bkDateError"></div></div>
          <div class="form-group"><label for="bkParticipants">Number of Participants <span class="req">*</span></label><input type="number" id="bkParticipants" min="1"><div class="field-error" id="bkParticipantsError"></div></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label for="bkStart">Start Time <span class="req">*</span></label><input type="time" id="bkStart"><div class="field-error" id="bkStartError"></div></div>
          <div class="form-group"><label for="bkEnd">End Time <span class="req">*</span></label><input type="time" id="bkEnd"><div class="field-error" id="bkEndError"></div></div>
        </div>
        <div class="form-group"><label for="bkPurpose">Purpose <span class="req">*</span></label><textarea id="bkPurpose" placeholder="e.g. Software Engineering project presentation"></textarea><div class="field-error" id="bkPurposeError"></div></div>
        <div class="form-group"><label for="bkRequirements">Additional Requirements</label><input type="text" id="bkRequirements" placeholder="Optional"></div>
        <div style="display:flex;gap:10px;"><button type="submit" class="btn btn-primary">Submit Booking Request</button><a href="#/student/bookings" class="btn btn-outline">Cancel</a></div>
      </form>
    </div>
  </div></div>`;
}

function studentLostFoundView(){
  const u = currentUser();
  const myItems = DB.lostFound.filter(i=>i.userId===u.id);
  return `<div class="dash-shell">${studentSidebar('lost-found')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Lost &amp; Found</h1><p>Search items, or report something you lost or found.</p></div>
      <div style="display:flex;gap:8px;"><a href="#/student/lost-found/new?type=lost" class="btn btn-outline">Report Lost</a><a href="#/student/lost-found/new?type=found" class="btn btn-accent">Report Found</a></div></div>
    <div class="toolbar">
      <input type="text" class="search-input" id="lfSearch2" placeholder="Search by keyword…">
      <select id="lfType2"><option value="">All Items</option><option value="lost">Lost</option><option value="found">Found</option></select>
    </div>
    <div id="lfResults2"></div>
    <div class="divider"></div>
    <h2 style="font-size:16px;">My Reports</h2>
    ${myItems.length===0? `<p style="color:var(--text-muted);font-size:14px;">You haven't reported any items yet.</p>` : `<div class="grid grid-3">${myItems.map(i=>`<div class="card"><div style="display:flex;justify-content:space-between;"><span style="font-size:24px;">${i.image}</span><span class="badge ${i.type==='lost'?'badge-rejected':'badge-approved'}">${i.type}</span></div><h3 style="font-size:14.5px;margin:8px 0 4px;">${esc(i.itemName)}</h3><p style="font-size:12.5px;color:var(--text-muted);">${statusBadge(i.status)} · ${i.claims.length} claim(s)</p></div>`).join('')}</div>`}
  </div></div>`;
}
function lostFoundFormView(type){
  return `<div class="dash-shell">${studentSidebar('lost-found')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Report ${type==='found'?'a Found':'a Lost'} Item</h1><p>Fill in as much detail as possible to help with matching.</p></div></div>
    <div class="panel" style="max-width:620px;">
      <div id="lfFormAlert"></div>
      <form id="lfForm" novalidate data-type="${type}">
        <div class="form-row">
          <div class="form-group"><label for="lfItemName">Item Name <span class="req">*</span></label><input type="text" id="lfItemName"><div class="field-error" id="lfItemNameError"></div></div>
          <div class="form-group"><label for="lfCategoryF">Category <span class="req">*</span></label>
            <select id="lfCategoryF">${['Electronics','Documents','Books','Wallet/Purse','Keys','Clothing','Accessories','Other'].map(c=>`<option>${c}</option>`).join('')}</select>
          </div>
        </div>
        <div class="form-group"><label for="lfDescription">Description <span class="req">*</span></label><textarea id="lfDescription"></textarea><div class="field-error" id="lfDescriptionError"></div></div>
        <div class="form-row">
          <div class="form-group"><label for="lfLocation">Location ${type==='found'?'Found':'Lost'} <span class="req">*</span></label><input type="text" id="lfLocation"><div class="field-error" id="lfLocationError"></div></div>
          <div class="form-group"><label for="lfDate">Date ${type==='found'?'Found':'Lost'} <span class="req">*</span></label><input type="date" id="lfDate"><div class="field-error" id="lfDateError"></div></div>
        </div>
        ${type==='lost' ? `<div class="form-group"><label for="lfIdDetails">Identification Details</label><input type="text" id="lfIdDetails" placeholder="e.g. sticker on cover, initials engraved"></div>` : `<div class="form-group"><label for="lfStorage">Current Storage Location</label><input type="text" id="lfStorage" placeholder="e.g. Security Office"></div>`}
        <div class="form-group"><label for="lfContact">Contact Information <span class="req">*</span></label><input type="text" id="lfContact" placeholder="Email or phone"><div class="field-error" id="lfContactError"></div></div>
        <div style="display:flex;gap:10px;"><button type="submit" class="btn btn-primary">Submit Report</button><a href="#/student/lost-found" class="btn btn-outline">Cancel</a></div>
      </form>
    </div>
  </div></div>`;
}

function profileView(ctx){
  const u = currentUser();
  const dept = u.role==='student' ? u.department : (DB.departments.find(d=>d.id===u.department)||{}).name;
  const sidebar = ctx==='student' ? studentSidebar('profile') : ctx==='staff' ? staffSidebar('profile') : adminSidebar('profile');
  return `<div class="dash-shell">${sidebar}
  <div class="dash-main">
    <div class="dash-header"><div><h1>My Profile</h1><p>Your account information.</p></div></div>
    <div class="panel" style="max-width:520px;">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:20px;"><span class="avatar" style="width:56px;height:56px;font-size:20px;">${initials(u.name)}</span><div><div style="font-weight:700;font-size:17px;">${esc(u.name)}</div><div style="color:var(--text-muted);font-size:13px;text-transform:capitalize;">${u.role}</div></div></div>
      <div class="grid grid-2">
        <div><div style="font-size:12px;color:var(--text-muted);">EMAIL</div><div style="font-weight:600;">${esc(u.email)}</div></div>
        <div><div style="font-size:12px;color:var(--text-muted);">PHONE</div><div style="font-weight:600;">${esc(u.phone||'—')}</div></div>
        ${u.studentId?`<div><div style="font-size:12px;color:var(--text-muted);">STUDENT ID</div><div style="font-weight:600;">${esc(u.studentId)}</div></div>`:''}
        ${dept?`<div><div style="font-size:12px;color:var(--text-muted);">DEPARTMENT</div><div style="font-weight:600;">${esc(dept)}</div></div>`:''}
        ${u.semester?`<div><div style="font-size:12px;color:var(--text-muted);">SEMESTER</div><div style="font-weight:600;">${esc(u.semester)}</div></div>`:''}
        <div><div style="font-size:12px;color:var(--text-muted);">STATUS</div><div style="font-weight:600;text-transform:capitalize;">${u.status}</div></div>
      </div>
    </div>
  </div></div>`;
}

/* =========================================================================
   STAFF PORTAL
   ========================================================================= */
function staffSidebar(active){
  const items = [['dashboard','🏠','Dashboard'],['requests','🎫','Requests'],['bookings','🗓️','Bookings'],['lost-found','🔎','Lost & Found'],['profile','👤','Profile']];
  return `<div class="sidebar"><div class="role-tag">Staff Portal</div>${items.map(([k,i,l])=>`<a href="#/staff/${k}" class="${active===k?'active':''}">${i} ${l}</a>`).join('')}</div>`;
}
function staffDashboardView(){
  const total = DB.requests.length;
  const pending = DB.requests.filter(r=>['submitted','review'].includes(r.status)).length;
  const inProgress = DB.requests.filter(r=>r.status==='progress'||r.status==='assigned').length;
  const resolved = DB.requests.filter(r=>['resolved','closed'].includes(r.status)).length;
  const highPriority = DB.requests.filter(r=>['high','urgent'].includes(r.priority) && !['resolved','closed','rejected'].includes(r.status)).length;
  return `<div class="dash-shell">${staffSidebar('dashboard')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Staff Dashboard</h1><p>Manage and resolve incoming service requests.</p></div></div>
    <div class="grid grid-4" style="margin-bottom:24px;">
      ${summaryCard('📋','var(--info-bg)','var(--info)',total,'Total Requests')}
      ${summaryCard('🕐','var(--warning-bg)','var(--warning)',pending,'Pending Requests')}
      ${summaryCard('⚙️','var(--purple-bg)','var(--purple)',inProgress,'In Progress')}
      ${summaryCard('🔥','var(--danger-bg)','var(--danger)',highPriority,'High Priority')}
    </div>
    <div class="panel"><div class="panel-head"><h2>Latest Requests</h2><a href="#/staff/requests" class="btn btn-ghost btn-sm">Manage all →</a></div>
      ${requestsTable(DB.requests.slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,6),'staff')}
    </div>
  </div></div>`;
}
function staffRequestsView(){
  return `<div class="dash-shell">${staffSidebar('requests')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Request Management</h1><p>Search, filter, assign and update student requests.</p></div></div>
    <div class="toolbar">
      <input type="text" class="search-input" id="staffReqSearch" placeholder="Search title or request ID…">
      <select id="staffDeptFilter"><option value="">All Departments</option>${DB.departments.map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select>
      <select id="staffStatusFilter"><option value="">All Statuses</option>${REQUEST_FLOW.concat('rejected').map(s=>`<option value="${s}">${STATUS_LABELS[s]}</option>`).join('')}</select>
      <select id="staffPriorityFilter"><option value="">All Priorities</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select>
      <select id="staffSort"><option value="new">Newest First</option><option value="old">Oldest First</option></select>
    </div>
    <div id="staffReqResults"></div>
  </div></div>`;
}
function renderStaffRequests(){
  const kw=(document.getElementById('staffReqSearch')?.value||'').toLowerCase();
  const dep=document.getElementById('staffDeptFilter')?.value||'';
  const st=document.getElementById('staffStatusFilter')?.value||'';
  const pr=document.getElementById('staffPriorityFilter')?.value||'';
  const sort=document.getElementById('staffSort')?.value||'new';
  let reqs = DB.requests.filter(r=>{
    if(dep && r.departmentId!==dep) return false;
    if(st && r.status!==st) return false;
    if(pr && r.priority!==pr) return false;
    if(kw && !(r.title.toLowerCase().includes(kw)||r.requestNumber.toLowerCase().includes(kw))) return false;
    return true;
  });
  reqs.sort((a,b)=> sort==='new' ? new Date(b.createdAt)-new Date(a.createdAt) : new Date(a.createdAt)-new Date(b.createdAt));
  const el=document.getElementById('staffReqResults'); if(el) el.innerHTML = requestsTable(reqs,'staff');
}
function staffBookingsView(){
  return `<div class="dash-shell">${staffSidebar('bookings')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Facility Bookings</h1><p>Review and approve booking requests.</p></div></div>
    ${bookingManagementTable()}
  </div></div>`;
}
function bookingManagementTable(){
  const bookings = DB.bookings.slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  if(bookings.length===0) return `<div class="empty-state"><div class="es-icon">🗓️</div>No bookings yet.</div>`;
  return `<div class="table-wrap"><table><thead><tr><th>Facility</th><th>Student</th><th>Date</th><th>Time</th><th>Purpose</th><th>Status</th><th></th></tr></thead>
  <tbody>${bookings.map(b=>{
    const f=DB.facilities.find(x=>x.id===b.facilityId); const s=DB.users.find(x=>x.id===b.userId);
    return `<tr><td>${esc(f?f.name:'—')}</td><td>${esc(s?s.name:'—')}</td><td>${fmtDate(b.date)}</td><td>${b.startTime}–${b.endTime}</td><td>${esc(b.purpose)}</td><td>${statusBadge(b.status)}</td>
    <td>${b.status==='pending'?`<div style="display:flex;gap:6px;"><button class="btn btn-sm btn-primary" data-booking-approve="${b.id}">Approve</button><button class="btn btn-sm btn-danger" data-booking-reject="${b.id}">Reject</button></div>`:'—'}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function staffLostFoundView(){
  const items = DB.lostFound.slice().sort((a,b)=>new Date(b.date)-new Date(a.date));
  return `<div class="dash-shell">${staffSidebar('lost-found')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Lost &amp; Found — Claims</h1><p>Review claims submitted for lost/found items.</p></div></div>
    <div class="grid grid-2">
      ${items.map(i=>`<div class="card">
        <div style="display:flex;justify-content:space-between;"><h3 style="font-size:15px;margin:0;">${i.image} ${esc(i.itemName)}</h3><span class="badge ${i.type==='lost'?'badge-rejected':'badge-approved'}">${i.type}</span></div>
        <p style="font-size:13px;color:var(--text-muted);">${esc(i.description)} — ${esc(i.location)}, ${fmtDate(i.date)}</p>
        <div class="divider"></div>
        <div style="font-size:12.5px;font-weight:600;margin-bottom:8px;">Claims (${i.claims.length})</div>
        ${i.claims.length===0? `<p style="font-size:12.5px;color:var(--text-muted);">No claims yet.</p>` : i.claims.map(c=>{
          const claimant = DB.users.find(u=>u.id===c.claimantId);
          return `<div style="background:var(--bg);border-radius:8px;padding:10px 12px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;"><strong style="font-size:13px;">${esc(claimant?claimant.name:'Unknown')}</strong>${statusBadge(c.status)}</div>
            <p style="font-size:12.5px;margin:6px 0;">${esc(c.description)}</p>
            ${c.status==='pending'?`<div style="display:flex;gap:6px;"><button class="btn btn-sm btn-primary" data-claim-approve="${i.id}|${c.id}">Approve</button><button class="btn btn-sm btn-danger" data-claim-reject="${i.id}|${c.id}">Reject</button></div>`:''}
          </div>`;
        }).join('')}
      </div>`).join('')}
    </div>
  </div></div>`;
}

/* =========================================================================
   ADMIN PORTAL
   ========================================================================= */
function adminSidebar(active){
  const items = [['dashboard','📊','Dashboard'],['users','👥','Users'],['departments','🏢','Departments'],['facilities','🏫','Facilities'],['requests','🎫','Requests'],['announcements','📣','Announcements'],['profile','👤','Profile']];
  return `<div class="sidebar"><div class="role-tag">Admin Portal</div>${items.map(([k,i,l])=>`<a href="#/admin/${k}" class="${active===k?'active':''}">${i} ${l}</a>`).join('')}</div>`;
}
function adminDashboardView(){
  const totalStudents = DB.users.filter(u=>u.role==='student').length;
  const totalStaff = DB.users.filter(u=>u.role==='staff').length;
  const totalRequests = DB.requests.length;
  const openReqs = DB.requests.filter(r=>!['resolved','closed','rejected'].includes(r.status)).length;
  const resolvedReqs = DB.requests.filter(r=>['resolved','closed'].includes(r.status)).length;
  const totalBookings = DB.bookings.length;
  const lostItems = DB.lostFound.filter(i=>i.type==='lost').length;
  const foundItems = DB.lostFound.filter(i=>i.type==='found').length;

  const byCat = {};
  DB.requests.forEach(r=>{ byCat[r.category]=(byCat[r.category]||0)+1; });
  const catEntries = Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
  const catMax = Math.max(1,...catEntries.map(e=>e[1]));
  const colors=['var(--primary)','var(--accent)','var(--purple)','var(--info)','var(--success)','var(--warning)','var(--danger)'];

  const monthCounts = {};
  DB.requests.forEach(r=>{ const d=new Date(r.createdAt); const key=d.toLocaleString(undefined,{month:'short'}); monthCounts[key]=(monthCounts[key]||0)+1; });
  const monthMax = Math.max(1,...Object.values(monthCounts));

  const avgResPct = totalRequests? Math.round(resolvedReqs/totalRequests*100):0;

  return `<div class="dash-shell">${adminSidebar('dashboard')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Admin Dashboard</h1><p>System-wide overview and analytics.</p></div></div>
    <div class="grid grid-4" style="margin-bottom:24px;">
      ${summaryCard('🎓','var(--info-bg)','var(--info)',totalStudents,'Total Students')}
      ${summaryCard('🧑‍💼','var(--purple-bg)','var(--purple)',totalStaff,'Total Staff')}
      ${summaryCard('🎫','var(--primary-light)','var(--primary)',totalRequests,'Total Requests')}
      ${summaryCard('🔥','var(--warning-bg)','var(--warning)',openReqs,'Open Requests')}
    </div>
    <div class="grid grid-4" style="margin-bottom:24px;">
      ${summaryCard('✅','var(--success-bg)','var(--success)',resolvedReqs,'Resolved Requests')}
      ${summaryCard('🗓️','var(--info-bg)','var(--info)',totalBookings,'Facility Bookings')}
      ${summaryCard('📕','var(--danger-bg)','var(--danger)',lostItems,'Lost Items')}
      ${summaryCard('📗','var(--success-bg)','var(--success)',foundItems,'Found Items')}
    </div>
    <div class="grid grid-2">
      <div class="panel">
        <h2 style="margin-top:0;font-size:16px;">Requests by Category</h2>
        <div class="hbar">${catEntries.map(([c,v],i)=>`<div class="hbar-row"><span style="font-size:12.5px;color:var(--text-muted);">${esc(c)}</span><div class="hbar-track"><div class="hbar-fill" style="width:${v/catMax*100}%;background:${colors[i%colors.length]};"></div></div><span style="text-align:right;font-weight:600;">${v}</span></div>`).join('')}</div>
      </div>
      <div class="panel">
        <h2 style="margin-top:0;font-size:16px;">Monthly Request Volume</h2>
        <div class="bar-chart">${Object.entries(monthCounts).map(([m,v])=>`<div class="bc-col"><div class="bc-bar" style="height:${v/monthMax*100}%;"></div><div class="bc-lbl">${m}</div></div>`).join('')}</div>
      </div>
    </div>
    <div class="panel">
      <h2 style="margin-top:0;font-size:16px;">Resolution Performance</h2>
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px;"><span>${avgResPct}% Resolved</span><span>${openReqs} Pending</span></div>
      <div class="progress-bar"><div class="progress-bar-fill" style="width:${avgResPct}%;"></div></div>
    </div>
  </div></div>`;
}
function adminUsersView(){
  return `<div class="dash-shell">${adminSidebar('users')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>User Management</h1><p>Manage students, staff and their access.</p></div><button class="btn btn-accent" id="newStaffBtn">+ Add Staff Account</button></div>
    <div class="toolbar">
      <input type="text" class="search-input" id="userSearch" placeholder="Search by name or email…">
      <select id="userRoleFilter"><option value="">All Roles</option><option value="student">Student</option><option value="staff">Staff</option><option value="admin">Admin</option></select>
    </div>
    <div id="userResults"></div>
  </div></div>`;
}
function renderAdminUsers(){
  const kw=(document.getElementById('userSearch')?.value||'').toLowerCase();
  const role=document.getElementById('userRoleFilter')?.value||'';
  let users = DB.users.filter(u=>{
    if(role && u.role!==role) return false;
    if(kw && !(u.name.toLowerCase().includes(kw)||u.email.toLowerCase().includes(kw))) return false;
    return true;
  });
  const el=document.getElementById('userResults'); if(!el) return;
  el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead>
  <tbody>${users.map(u=>`<tr>
    <td style="display:flex;align-items:center;gap:8px;"><span class="avatar" style="width:28px;height:28px;font-size:11px;">${initials(u.name)}</span>${esc(u.name)}</td>
    <td>${esc(u.email)}</td><td style="text-transform:capitalize;">${u.role}</td>
    <td>${u.status==='active'?'<span class="badge badge-approved">Active</span>':'<span class="badge badge-rejected">Inactive</span>'}</td>
    <td><button class="btn btn-sm btn-outline" data-toggle-user="${u.id}">${u.status==='active'?'Deactivate':'Activate'}</button></td>
  </tr>`).join('')}</tbody></table></div>`;
}
function adminDepartmentsView(){
  return `<div class="dash-shell">${adminSidebar('departments')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Department Management</h1><p>Manage campus departments and their contacts.</p></div></div>
    <div class="grid grid-3">${DB.departments.map(d=>{
      const staffCount = DB.users.filter(u=>u.role==='staff'&&u.department===d.id).length;
      const reqCount = DB.requests.filter(r=>r.departmentId===d.id).length;
      return `<div class="card"><h3 style="font-size:15.5px;">${esc(d.name)}</h3><p style="font-size:13px;color:var(--text-muted);">${esc(d.description)}</p>
      <p class="mono" style="font-size:12px;color:var(--text-muted);">${esc(d.email)}<br>${esc(d.phone)}</p>
      <div style="display:flex;gap:10px;font-size:12.5px;color:var(--text-muted);margin-top:8px;"><span>👥 ${staffCount} staff</span><span>🎫 ${reqCount} requests</span></div></div>`;
    }).join('')}</div>
  </div></div>`;
}
function adminFacilitiesView(){
  return `<div class="dash-shell">${adminSidebar('facilities')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Facility Management</h1><p>Manage bookable campus facilities.</p></div></div>
    <div class="grid grid-3">${DB.facilities.map(f=>{
      const bkCount = DB.bookings.filter(b=>b.facilityId===f.id).length;
      return `<div class="card"><div style="font-size:28px;">${f.icon}</div><h3 style="font-size:15px;margin:8px 0 4px;">${esc(f.name)}</h3>
      <p style="font-size:12.5px;color:var(--text-muted);">📍 ${esc(f.location)} · Capacity ${f.capacity}</p>
      <p style="font-size:12.5px;color:var(--text-muted);">🕐 ${f.openTime}–${f.closeTime}</p>
      <p style="font-size:12.5px;color:var(--text-muted);">🗓️ ${bkCount} booking(s)</p>
      <span class="badge ${f.status==='active'?'badge-approved':'badge-rejected'}">${f.status}</span></div>`;
    }).join('')}</div>
  </div></div>`;
}
function adminRequestsView(){
  return `<div class="dash-shell">${adminSidebar('requests')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>All Requests</h1><p>System-wide view of every service request.</p></div></div>
    <div class="toolbar">
      <input type="text" class="search-input" id="adminReqSearch" placeholder="Search…">
      <select id="adminReqStatus"><option value="">All Statuses</option>${REQUEST_FLOW.concat('rejected').map(s=>`<option value="${s}">${STATUS_LABELS[s]}</option>`).join('')}</select>
    </div>
    <div id="adminReqResults"></div>
  </div></div>`;
}
function renderAdminRequests(){
  const kw=(document.getElementById('adminReqSearch')?.value||'').toLowerCase();
  const st=document.getElementById('adminReqStatus')?.value||'';
  let reqs = DB.requests.filter(r=> (!st||r.status===st) && (!kw || r.title.toLowerCase().includes(kw)||r.requestNumber.toLowerCase().includes(kw)));
  const el = document.getElementById('adminReqResults'); if(el) el.innerHTML = requestsTable(reqs.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)),'staff');
}
function adminAnnouncementsView(){
  return `<div class="dash-shell">${adminSidebar('announcements')}
  <div class="dash-main">
    <div class="dash-header"><div><h1>Announcements</h1><p>Publish and manage campus-wide announcements.</p></div><button class="btn btn-accent" id="newAnnBtn">+ New Announcement</button></div>
    <div class="grid grid-2">${DB.announcements.slice().sort((a,b)=>new Date(b.publishDate)-new Date(a.publishDate)).map(a=>`<div class="card">
      <div style="display:flex;justify-content:space-between;"><span class="chip" style="padding:3px 10px;font-size:11.5px;">${esc(a.category)}</span><button class="btn btn-sm btn-outline" data-delete-ann="${a.id}">Remove</button></div>
      <h3 style="font-size:15.5px;margin:8px 0 4px;">${esc(a.title)}</h3>
      <p style="font-size:13px;color:var(--text-muted);">${esc(a.description)}</p>
      <p style="font-size:11.5px;color:var(--text-muted);">Published ${fmtDate(a.publishDate)} · Expires ${fmtDate(a.expiryDate)}</p>
    </div>`).join('')}</div>
  </div></div>`;
}

/* =========================================================================
   ROUTE REGISTRATION
   ========================================================================= */
route('/', landingView);
route('/about', aboutView);
route('/services', servicesView);
route('/facilities', facilitiesView);
route('/lost-found', lostFoundView);
route('/announcements', announcementsView);
route('/login', loginView);
route('/register', registerView);

route('/student/dashboard', studentDashboardView, {requiresAuth:true, role:'student'});
route('/student/requests', studentRequestsListView, {requiresAuth:true, role:'student'});
route('/student/requests/new', ()=>requestFormView(), {requiresAuth:true, role:'student'});
route('/student/requests/:id', p=>requestDetailView(p.id,'student'), {requiresAuth:true, role:'student'});
route('/student/bookings', studentBookingsView, {requiresAuth:true, role:'student'});
route('/student/bookings/new', ()=>bookingFormView(getQueryParam('facility')), {requiresAuth:true, role:'student'});
route('/student/lost-found', studentLostFoundView, {requiresAuth:true, role:'student'});
route('/student/lost-found/new', ()=>lostFoundFormView(getQueryParam('type')||'lost'), {requiresAuth:true, role:'student'});
route('/student/profile', ()=>profileView('student'), {requiresAuth:true, role:'student'});

route('/staff/dashboard', staffDashboardView, {requiresAuth:true, role:'staff'});
route('/staff/requests', staffRequestsView, {requiresAuth:true, role:'staff'});
route('/staff/requests/:id', p=>requestDetailView(p.id,'staff'), {requiresAuth:true, role:'staff'});
route('/staff/bookings', staffBookingsView, {requiresAuth:true, role:'staff'});
route('/staff/lost-found', staffLostFoundView, {requiresAuth:true, role:'staff'});
route('/staff/profile', ()=>profileView('staff'), {requiresAuth:true, role:'staff'});

route('/admin/dashboard', adminDashboardView, {requiresAuth:true, role:'admin'});
route('/admin/users', adminUsersView, {requiresAuth:true, role:'admin'});
route('/admin/departments', adminDepartmentsView, {requiresAuth:true, role:'admin'});
route('/admin/facilities', adminFacilitiesView, {requiresAuth:true, role:'admin'});
route('/admin/requests', adminRequestsView, {requiresAuth:true, role:'admin'});
route('/admin/announcements', adminAnnouncementsView, {requiresAuth:true, role:'admin'});
route('/admin/profile', ()=>profileView('admin'), {requiresAuth:true, role:'admin'});

function getQueryParam(name){
  const hash = location.hash;
  const qIdx = hash.indexOf('?');
  if(qIdx===-1) return null;
  const params = new URLSearchParams(hash.slice(qIdx+1));
  return params.get(name);
}

/* =========================================================================
   PAGE-LEVEL EVENT WIRING (runs after every render)
   ========================================================================= */
function attachPageHandlers(path, params){
  // service card / grid "click to navigate"
  document.querySelectorAll('[data-goto]').forEach(el=>{
    el.addEventListener('click', ()=> navigate(el.dataset.goto));
  });

  /* ---------- LOGIN ---------- */
  const loginForm = document.getElementById('loginForm');
  if(loginForm){
    loginForm.addEventListener('submit', async e=>{
      e.preventDefault();
      const emailEl = document.getElementById('loginEmail'), pwEl = document.getElementById('loginPassword');
      [emailEl,pwEl].forEach(clearFieldError);
      let ok = true;
      if(!emailEl.value.trim()){ showFieldError(emailEl,'Please enter your email or student ID.'); ok=false; }
      if(!pwEl.value){ showFieldError(pwEl,'Please enter your password.'); ok=false; }
      if(!ok) return;
      const val = emailEl.value.trim().toLowerCase();
      const user = DB.users.find(u=> u.email.toLowerCase()===val || (u.studentId&&u.studentId.toLowerCase()===val));
      const alertEl = document.getElementById('loginAlert');
      if(!user || user.password !== pwEl.value){
        alertEl.innerHTML = `<div class="alert alert-error">Invalid email or password.</div>`;
        return;
      }
      if(user.status !== 'active'){
        alertEl.innerHTML = `<div class="alert alert-error">This account has been deactivated. Contact the administrator.</div>`;
        return;
      }
      SESSION = {userId:user.id, role:user.role};
      toast('Welcome back, '+user.name.split(' ')[0]+'!', 'success');
      navigate(user.role==='student'?'#/student/dashboard':user.role==='staff'?'#/staff/dashboard':'#/admin/dashboard');
      render();
    });
  }
  const forgotLink = document.getElementById('forgotPwLink');
  if(forgotLink) forgotLink.addEventListener('click', e=>{ e.preventDefault(); toast('Password reset link sent (demo only).','info'); });

  /* ---------- REGISTER ---------- */
  const regForm = document.getElementById('registerForm');
  if(regForm){
    regForm.addEventListener('submit', async e=>{
      e.preventDefault();
      const f = {
        name: document.getElementById('regName'),
        studentId: document.getElementById('regStudentId'),
        email: document.getElementById('regEmail'),
        department: document.getElementById('regDepartment'),
        semester: document.getElementById('regSemester'),
        phone: document.getElementById('regPhone'),
        password: document.getElementById('regPassword'),
        confirmPassword: document.getElementById('regConfirmPassword'),
      };
      Object.values(f).forEach(clearFieldError);
      let ok = true;
      if(!f.name.value.trim()){ showFieldError(f.name,'Please enter your full name.'); ok=false; }
      if(!validateStudentId(f.studentId.value.trim())){ showFieldError(f.studentId,'Use format ST-YYYY-000.'); ok=false; }
      if(DB.users.some(u=>u.studentId && u.studentId.toLowerCase()===f.studentId.value.trim().toLowerCase())){ showFieldError(f.studentId,'This student ID is already registered.'); ok=false; }
      if(!validateEmail(f.email.value.trim())){ showFieldError(f.email,'Please enter a valid email address.'); ok=false; }
      if(DB.users.some(u=>u.email.toLowerCase()===f.email.value.trim().toLowerCase())){ showFieldError(f.email,'This email is already registered.'); ok=false; }
      if(!f.department.value){ showFieldError(f.department,'Please select your department.'); ok=false; }
      if(!f.semester.value){ showFieldError(f.semester,'Please select your semester.'); ok=false; }
      if(!validatePhone(f.phone.value.trim())){ showFieldError(f.phone,'Please enter a valid phone number.'); ok=false; }
      if(f.password.value.length < 8){ showFieldError(f.password,'Password must be at least 8 characters.'); ok=false; }
      if(f.confirmPassword.value !== f.password.value){ showFieldError(f.confirmPassword,'Passwords do not match.'); ok=false; }
      if(!ok) return;
      const newUser = {id:uid('u'), name:f.name.value.trim(), studentId:f.studentId.value.trim(), email:f.email.value.trim(),
        phone:f.phone.value.trim(), department:f.department.value, semester:f.semester.value, password:f.password.value, role:'student', status:'active', createdAt:nowISO()};
      DB.users.push(newUser);
      await saveDB();
      SESSION = {userId:newUser.id, role:'student'};
      toast('Account created! Welcome to CampusConnect.', 'success');
      navigate('#/student/dashboard');
      render();
    });
  }

  /* ---------- SERVICES page click-through cards ---------- */
  document.querySelectorAll('#app .card[data-goto]').forEach(c=>{});

  /* ---------- LOST & FOUND (public) ---------- */
  if(document.getElementById('lfResults')){
    renderLFResults();
    ['lfSearch','lfCategory','lfType'].forEach(id=>{
      const el = document.getElementById(id);
      el.addEventListener('input', renderLFResults);
      el.addEventListener('change', renderLFResults);
    });
  }
  document.querySelectorAll('[data-claim]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      if(!SESSION){ toast('Please log in to claim an item.','error'); navigate('#/login'); return; }
      openClaimModal(btn.dataset.claim);
    });
  });

  /* ---------- ANNOUNCEMENTS ---------- */
  if(document.getElementById('annResults')){
    renderAnnouncements('');
    document.querySelectorAll('#annFilters .chip').forEach(chip=>{
      chip.addEventListener('click', ()=>{
        document.querySelectorAll('#annFilters .chip').forEach(c=>c.classList.remove('active'));
        chip.classList.add('active');
        renderAnnouncements(chip.dataset.cat);
      });
    });
  }
  document.querySelectorAll('[data-ann-detail]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const a = DB.announcements.find(x=>x.id===btn.dataset.annDetail);
      if(!a) return;
      openModal(`<div class="modal-head"><h2>${esc(a.title)}</h2><button class="modal-close">✕</button></div>
        <span class="chip" style="padding:3px 10px;font-size:11.5px;">${esc(a.category)}</span>
        <p style="font-size:13px;color:var(--text-muted);margin:10px 0;">Published ${fmtDate(a.publishDate)} by ${esc(a.publishedBy)} · Expires ${fmtDate(a.expiryDate)}</p>
        <p style="font-size:14.5px;line-height:1.7;">${esc(a.fullDetails)}</p>`);
    });
  });

  /* ---------- STUDENT: request list filters ---------- */
  if(document.getElementById('reqListResults')){
    renderStudentRequestsList();
    ['reqSearch','reqStatusFilter','reqPriorityFilter'].forEach(id=>{
      const el = document.getElementById(id);
      el.addEventListener('input', renderStudentRequestsList);
      el.addEventListener('change', renderStudentRequestsList);
    });
  }

  /* ---------- STUDENT: new request form ---------- */
  const requestForm = document.getElementById('requestForm');
  if(requestForm){
    requestForm.addEventListener('submit', async e=>{
      e.preventDefault();
      const f = {
        type: document.getElementById('reqType'),
        subject: document.getElementById('reqSubject'),
        description: document.getElementById('reqDescription'),
        location: document.getElementById('reqLocation'),
      };
      Object.values(f).forEach(clearFieldError);
      let ok = true;
      if(!f.type.value){ showFieldError(f.type,'Please select a request type.'); ok=false; }
      if(!f.subject.value.trim()){ showFieldError(f.subject,'Please enter a request title.'); ok=false; }
      if(f.description.value.trim().length < 20){ showFieldError(f.description,'Please provide at least 20 characters describing the problem.'); ok=false; }
      if(!f.location.value.trim()){ showFieldError(f.location,'Please enter a location.'); ok=false; }
      if(!ok) return;
      const u = currentUser();
      DB.requestSeq = (DB.requestSeq||126)+1;
      const newReq = {
        id: uid('req'), requestNumber: 'CR-2026-00'+DB.requestSeq, userId:u.id,
        departmentId: document.getElementById('reqDept').value, category: f.type.value,
        title: f.subject.value.trim(), description: f.description.value.trim(), location: f.location.value.trim(),
        priority: document.getElementById('reqPriority').value, contactMethod: document.getElementById('reqContact').value,
        status:'submitted', assignedTo:null, createdAt: nowISO(),
        updates:[{status:'submitted', comment:'Request submitted successfully.', by:u.id, at:nowISO()}]
      };
      DB.requests.push(newReq);
      DB.notifications.push({id:uid('nt'), userId:u.id, title:'Request Submitted', message:'Your request '+newReq.requestNumber+' has been submitted successfully.', type:'request', isRead:false, createdAt:nowISO(), link:'#/student/requests/'+newReq.id});
      await saveDB();
      toast('Request submitted — ID '+newReq.requestNumber, 'success');
      navigate('#/student/requests/'+newReq.id);
      render();
    });
  }

  /* ---------- STAFF: update request ---------- */
  const staffUpdateForm = document.getElementById('staffUpdateForm');
  if(staffUpdateForm){
    staffUpdateForm.addEventListener('submit', async e=>{
      e.preventDefault();
      const reqId = staffUpdateForm.dataset.requestId;
      const r = DB.requests.find(x=>x.id===reqId);
      const staffUser = currentUser();
      const status = document.getElementById('newStatus').value;
      const assignTo = document.getElementById('assignTo').value;
      const comment = document.getElementById('staffComment').value.trim();
      r.status = status;
      r.assignedTo = assignTo || null;
      r.updates = r.updates.filter(u2=>u2.status!==status);
      r.updates.push({status, comment: comment || ('Status updated to '+STATUS_LABELS[status]+'.'), by: staffUser.id, at: nowISO()});
      DB.notifications.push({id:uid('nt'), userId:r.userId, title:'Request Updated', message:'Your request '+r.requestNumber+' is now "'+STATUS_LABELS[status]+'".'+(comment?(' Note: '+comment):''), type:'request', isRead:false, createdAt:nowISO(), link:'#/student/requests/'+r.id});
      await saveDB();
      toast('Request updated. Student notified.', 'success');
      render();
    });
  }

  /* ---------- STAFF: requests list filters ---------- */
  if(document.getElementById('staffReqResults')){
    renderStaffRequests();
    ['staffReqSearch','staffDeptFilter','staffStatusFilter','staffPriorityFilter','staffSort'].forEach(id=>{
      const el=document.getElementById(id);
      el.addEventListener('input', renderStaffRequests);
      el.addEventListener('change', renderStaffRequests);
    });
  }

  /* ---------- STAFF: booking approve/reject ---------- */
  document.querySelectorAll('[data-booking-approve]').forEach(b=>b.addEventListener('click', async ()=>{
    const bk = DB.bookings.find(x=>x.id===b.dataset.bookingApprove); bk.status='approved';
    DB.notifications.push({id:uid('nt'), userId:bk.userId, title:'Booking Approved', message:'Your booking for '+fmtDate(bk.date)+' has been approved.', type:'booking', isRead:false, createdAt:nowISO(), link:'#/student/bookings'});
    await saveDB(); toast('Booking approved.','success'); render();
  }));
  document.querySelectorAll('[data-booking-reject]').forEach(b=>b.addEventListener('click', async ()=>{
    const bk = DB.bookings.find(x=>x.id===b.dataset.bookingReject); bk.status='rejected';
    DB.notifications.push({id:uid('nt'), userId:bk.userId, title:'Booking Rejected', message:'Your booking request for '+fmtDate(bk.date)+' was not approved.', type:'booking', isRead:false, createdAt:nowISO(), link:'#/student/bookings'});
    await saveDB(); toast('Booking rejected.','info'); render();
  }));

  /* ---------- STAFF: claims ---------- */
  document.querySelectorAll('[data-claim-approve]').forEach(b=>b.addEventListener('click', ()=>resolveClaim(b.dataset.claimApprove,'approved')));
  document.querySelectorAll('[data-claim-reject]').forEach(b=>b.addEventListener('click', ()=>resolveClaim(b.dataset.claimReject,'rejected')));

  /* ---------- STUDENT: bookings ---------- */
  const bookingForm = document.getElementById('bookingForm');
  if(bookingForm){
    bookingForm.addEventListener('submit', async e=>{
      e.preventDefault();
      const dateEl=document.getElementById('bkDate'), startEl=document.getElementById('bkStart'), endEl=document.getElementById('bkEnd'),
            purposeEl=document.getElementById('bkPurpose'), partEl=document.getElementById('bkParticipants');
      [dateEl,startEl,endEl,purposeEl,partEl].forEach(clearFieldError);
      let ok = true;
      const alertEl = document.getElementById('bookingAlert'); alertEl.innerHTML='';
      const todayStr = new Date().toISOString().slice(0,10);
      if(!dateEl.value){ showFieldError(dateEl,'Please select a date.'); ok=false; }
      else if(dateEl.value < todayStr){ showFieldError(dateEl,'Booking date cannot be in the past.'); ok=false; }
      if(!startEl.value){ showFieldError(startEl,'Please select a start time.'); ok=false; }
      if(!endEl.value){ showFieldError(endEl,'Please select an end time.'); ok=false; }
      if(startEl.value && endEl.value && endEl.value <= startEl.value){ showFieldError(endEl,'End time must be after start time.'); ok=false; }
      if(!purposeEl.value.trim()){ showFieldError(purposeEl,'Please describe the purpose of your booking.'); ok=false; }
      if(!partEl.value || Number(partEl.value) < 1){ showFieldError(partEl,'Please enter the number of participants.'); ok=false; }
      if(!ok) return;
      const facilityId = document.getElementById('bkFacility').value;
      const facility = DB.facilities.find(f=>f.id===facilityId);
      if(Number(partEl.value) > facility.capacity){ showFieldError(partEl, 'Exceeds facility capacity of '+facility.capacity+'.'); return; }
      // conflict detection
      const conflict = DB.bookings.some(b=> b.facilityId===facilityId && b.date===dateEl.value && b.status!=='rejected' && b.status!=='cancelled'
        && (startEl.value < b.endTime && endEl.value > b.startTime));
      if(conflict){
        alertEl.innerHTML = `<div class="alert alert-error">This facility is already booked during the selected time. Please choose another time.</div>`;
        return;
      }
      const u = currentUser();
      const newBooking = {id:uid('bk'), facilityId, userId:u.id, date:dateEl.value, startTime:startEl.value, endTime:endEl.value,
        purpose:purposeEl.value.trim(), participants:Number(partEl.value), status:'pending', createdAt:nowISO()};
      DB.bookings.push(newBooking);
      await saveDB();
      toast('Booking request submitted successfully.', 'success');
      navigate('#/student/bookings');
      render();
    });
  }

  /* ---------- STUDENT: lost & found list ---------- */
  if(document.getElementById('lfResults2')){
    renderLFResults2();
    ['lfSearch2','lfType2'].forEach(id=>{
      const el=document.getElementById(id); el.addEventListener('input',renderLFResults2); el.addEventListener('change',renderLFResults2);
    });
  }
  document.querySelectorAll('[data-claim]').forEach(()=>{}); // already bound above generically

  /* ---------- STUDENT: lost&found new report ---------- */
  const lfForm = document.getElementById('lfForm');
  if(lfForm){
    lfForm.addEventListener('submit', async e=>{
      e.preventDefault();
      const type = lfForm.dataset.type;
      const nameEl=document.getElementById('lfItemName'), descEl=document.getElementById('lfDescription'),
            locEl=document.getElementById('lfLocation'), dateEl=document.getElementById('lfDate'), contactEl=document.getElementById('lfContact');
      [nameEl,descEl,locEl,dateEl,contactEl].forEach(clearFieldError);
      let ok=true;
      if(!nameEl.value.trim()){ showFieldError(nameEl,'Please enter the item name.'); ok=false; }
      if(!descEl.value.trim()){ showFieldError(descEl,'Please add a short description.'); ok=false; }
      if(!locEl.value.trim()){ showFieldError(locEl,'Please enter a location.'); ok=false; }
      if(!dateEl.value){ showFieldError(dateEl,'Please select a date.'); ok=false; }
      if(!contactEl.value.trim()){ showFieldError(contactEl,'Please provide contact information.'); ok=false; }
      if(!ok) return;
      const u = currentUser();
      const iconMap = {Electronics:'💾',Documents:'📄',Books:'📚',['Wallet/Purse']:'👛',Keys:'🔑',Clothing:'🧥',Accessories:'🎒',Other:'📦'};
      const item = {id:uid('lf'), userId:u.id, type, itemName:nameEl.value.trim(), category:document.getElementById('lfCategoryF').value,
        description:descEl.value.trim(), location:locEl.value.trim(), date:dateEl.value, image: iconMap[document.getElementById('lfCategoryF').value]||'📦',
        status:'open', claims:[]};
      DB.lostFound.push(item);
      await saveDB();
      toast('Report submitted. Thank you!', 'success');
      navigate('#/student/lost-found');
      render();
    });
  }

  /* ---------- ADMIN: users ---------- */
  if(document.getElementById('userResults')){
    renderAdminUsers();
    ['userSearch','userRoleFilter'].forEach(id=>{
      const el=document.getElementById(id); el.addEventListener('input',renderAdminUsers); el.addEventListener('change',renderAdminUsers);
    });
  }
  document.querySelectorAll('[data-toggle-user]').forEach(btn=>btn.addEventListener('click', async ()=>{
    const u = DB.users.find(x=>x.id===btn.dataset.toggleUser);
    u.status = u.status==='active' ? 'inactive':'active';
    await saveDB(); toast('User '+(u.status==='active'?'activated':'deactivated')+'.','success'); renderAdminUsers();
  }));
  const newStaffBtn = document.getElementById('newStaffBtn');
  if(newStaffBtn) newStaffBtn.addEventListener('click', ()=>openNewStaffModal());

  /* ---------- ADMIN: requests ---------- */
  if(document.getElementById('adminReqResults')){
    renderAdminRequests();
    ['adminReqSearch','adminReqStatus'].forEach(id=>{
      const el=document.getElementById(id); el.addEventListener('input',renderAdminRequests); el.addEventListener('change',renderAdminRequests);
    });
  }

  /* ---------- ADMIN: announcements ---------- */
  document.querySelectorAll('[data-delete-ann]').forEach(btn=>btn.addEventListener('click', async ()=>{
    DB.announcements = DB.announcements.filter(a=>a.id!==btn.dataset.deleteAnn);
    await saveDB(); toast('Announcement removed.','info'); render();
  }));
  const newAnnBtn = document.getElementById('newAnnBtn');
  if(newAnnBtn) newAnnBtn.addEventListener('click', ()=>openNewAnnouncementModal());
}

function renderLFResults2(){
  const u = currentUser();
  const kw=(document.getElementById('lfSearch2')?.value||'').toLowerCase();
  const type=document.getElementById('lfType2')?.value||'';
  let items = DB.lostFound.filter(i=>{
    if(type && i.type!==type) return false;
    if(kw && !(i.itemName.toLowerCase().includes(kw)||i.description.toLowerCase().includes(kw))) return false;
    return true;
  });
  const el = document.getElementById('lfResults2'); if(!el) return;
  if(items.length===0){ el.innerHTML=`<div class="empty-state"><div class="es-icon">🔍</div>No matching results found.</div>`; return; }
  el.innerHTML = `<div class="grid grid-3">${items.map(i=>`
    <div class="card"><div style="display:flex;justify-content:space-between;"><span style="font-size:26px;">${i.image}</span><span class="badge ${i.type==='lost'?'badge-rejected':'badge-approved'}">${i.type}</span></div>
    <h3 style="font-size:14.5px;margin:8px 0 4px;">${esc(i.itemName)}</h3><p style="font-size:12.5px;color:var(--text-muted);">${esc(i.description)}</p>
    <p style="font-size:11.5px;color:var(--text-muted);">📍 ${esc(i.location)} · ${fmtDate(i.date)}</p>
    <button class="btn btn-outline btn-sm btn-block" data-claim="${i.id}">I think this is my item</button></div>`).join('')}</div>`;
}

function openClaimModal(itemId){
  const item = DB.lostFound.find(i=>i.id===itemId);
  if(!item) return;
  openModal(`<div class="modal-head"><h2>Claim: ${esc(item.itemName)}</h2><button class="modal-close">✕</button></div>
    <p style="font-size:13.5px;color:var(--text-muted);">Provide identifying details so staff can verify this is your item.</p>
    <div id="claimAlert"></div>
    <form id="claimForm">
      <div class="form-group"><label for="claimDesc">Identifying Details <span class="req">*</span></label><textarea id="claimDesc" placeholder="Describe unique details only the owner would know…"></textarea><div class="field-error" id="claimDescError"></div></div>
      <button type="submit" class="btn btn-primary btn-block">Submit Claim</button>
    </form>`);
  document.getElementById('claimForm').addEventListener('submit', async e=>{
    e.preventDefault();
    const descEl = document.getElementById('claimDesc');
    clearFieldError(descEl);
    if(!descEl.value.trim() || descEl.value.trim().length<10){ showFieldError(descEl,'Please provide at least 10 characters of identifying detail.'); return; }
    const u = currentUser();
    item.claims.push({id:uid('cl'), claimantId:u.id, description:descEl.value.trim(), status:'pending', createdAt:nowISO()});
    await saveDB();
    closeModal();
    toast('Claim submitted. Staff will review it shortly.','success');
    render();
  });
}
async function resolveClaim(compositeId, decision){
  const [itemId, claimId] = compositeId.split('|');
  const item = DB.lostFound.find(i=>i.id===itemId);
  const claim = item.claims.find(c=>c.id===claimId);
  claim.status = decision;
  if(decision==='approved') item.status='returned';
  DB.notifications.push({id:uid('nt'), userId:claim.claimantId, title:'Lost Item Claim Updated', message:'Your claim for "'+item.itemName+'" has been '+decision+'.', type:'lostfound', isRead:false, createdAt:nowISO(), link:'#/student/lost-found'});
  await saveDB();
  toast('Claim '+decision+'.','success');
  render();
}

function openNewStaffModal(){
  openModal(`<div class="modal-head"><h2>Add Staff Account</h2><button class="modal-close">✕</button></div>
    <div id="newStaffAlert"></div>
    <form id="newStaffForm">
      <div class="form-group"><label for="nsName">Full Name <span class="req">*</span></label><input type="text" id="nsName"><div class="field-error" id="nsNameError"></div></div>
      <div class="form-group"><label for="nsEmail">Email <span class="req">*</span></label><input type="email" id="nsEmail"><div class="field-error" id="nsEmailError"></div></div>
      <div class="form-group"><label for="nsDept">Department <span class="req">*</span></label><select id="nsDept">${DB.departments.map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></div>
      <button type="submit" class="btn btn-primary btn-block">Create Staff Account</button>
    </form>`);
  document.getElementById('newStaffForm').addEventListener('submit', async e=>{
    e.preventDefault();
    const nameEl=document.getElementById('nsName'), emailEl=document.getElementById('nsEmail');
    clearFieldError(nameEl); clearFieldError(emailEl);
    let ok=true;
    if(!nameEl.value.trim()){ showFieldError(nameEl,'Please enter a name.'); ok=false; }
    if(!validateEmail(emailEl.value.trim())){ showFieldError(emailEl,'Please enter a valid email.'); ok=false; }
    if(!ok) return;
    DB.users.push({id:uid('u'), name:nameEl.value.trim(), studentId:null, email:emailEl.value.trim(), phone:'', department:document.getElementById('nsDept').value, semester:null, password:'demo1234', role:'staff', status:'active', createdAt:nowISO()});
    await saveDB();
    closeModal();
    toast('Staff account created.','success');
    render();
  });
}
function openNewAnnouncementModal(){
  openModal(`<div class="modal-head"><h2>New Announcement</h2><button class="modal-close">✕</button></div>
    <form id="newAnnForm">
      <div class="form-group"><label for="naTitle">Title <span class="req">*</span></label><input type="text" id="naTitle"><div class="field-error" id="naTitleError"></div></div>
      <div class="form-group"><label for="naCategory">Category</label><select id="naCategory"><option>Examination</option><option>Maintenance</option><option>Event</option><option>Holiday</option><option>Emergency</option><option>Workshop</option></select></div>
      <div class="form-group"><label for="naDesc">Short Description <span class="req">*</span></label><textarea id="naDesc"></textarea><div class="field-error" id="naDescError"></div></div>
      <div class="form-group"><label for="naFull">Full Details</label><textarea id="naFull"></textarea></div>
      <button type="submit" class="btn btn-primary btn-block">Publish Announcement</button>
    </form>`);
  document.getElementById('newAnnForm').addEventListener('submit', async e=>{
    e.preventDefault();
    const titleEl=document.getElementById('naTitle'), descEl=document.getElementById('naDesc');
    clearFieldError(titleEl); clearFieldError(descEl);
    let ok=true;
    if(!titleEl.value.trim()){ showFieldError(titleEl,'Please enter a title.'); ok=false; }
    if(!descEl.value.trim()){ showFieldError(descEl,'Please enter a short description.'); ok=false; }
    if(!ok) return;
    const u = currentUser();
    DB.announcements.push({id:uid('an'), title:titleEl.value.trim(), category:document.getElementById('naCategory').value, description:descEl.value.trim(),
      fullDetails: document.getElementById('naFull').value.trim() || descEl.value.trim(), publishedBy:u.name, publishDate:new Date().toISOString().slice(0,10), expiryDate: addDays(30), status:'active'});
    await saveDB();
    closeModal();
    toast('Announcement published.','success');
    render();
  });
}

/* =========================================================================
   BOOT
   ========================================================================= */
(async function boot(){
  document.getElementById('app').innerHTML = `<div class="container" style="padding:100px 24px;text-align:center;color:var(--text-muted);">Loading CampusConnect…</div>`;
  await loadDB();
  if(!location.hash) location.hash = '#/';
  render();
})();