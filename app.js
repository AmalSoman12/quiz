import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { getFirestore, collection, addDoc, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { QUESTIONS, QUIZ_CONFIG } from "./questions.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

const $ = id => document.getElementById(id);
const loginScreen=$('loginScreen'), quizScreen=$('quizScreen'), resultScreen=$('resultScreen');
const googleBtn=$('googleBtn'), nextBtn=$('nextBtn'), signOutBtn=$('signOutBtn');
let user=null, quiz=[], index=0, score=0, selected=null, timerId=null, remaining=QUIZ_CONFIG.secondsPerQuestion;
let suspiciousEvents=0, startedAt=null, answered=[];
let allowVisibilityEvent=false;

function shuffle(arr){ return [...arr].sort(()=>Math.random()-.5); }
function startQuiz(){
  quiz=shuffle(QUESTIONS).slice(0,QUIZ_CONFIG.questionCount);
  index=0; score=0; suspiciousEvents=0; answered=[]; startedAt=Date.now();
  $('score').textContent='0'; $('playerName').textContent=user.displayName || user.email;
  loginScreen.classList.add('hidden'); resultScreen.classList.add('hidden'); quizScreen.classList.remove('hidden');
  enterFullscreen(); renderQuestion();
}
async function enterFullscreen(){ try{ if(!document.fullscreenElement) await document.documentElement.requestFullscreen(); }catch{} }
function renderQuestion(){
  clearInterval(timerId); selected=null; nextBtn.disabled=true; remaining=QUIZ_CONFIG.secondsPerQuestion;
  const item=quiz[index];
  $('questionCount').textContent=`Question ${index+1} / ${quiz.length}`;
  $('question').textContent=item.q;
  $('progressBar').style.width=`${(index/quiz.length)*100}%`;
  const options=shuffle(item.o.map((text,i)=>({text,i})));
  $('options').innerHTML='';
  options.forEach(({text,i})=>{
    const b=document.createElement('button'); b.className='option'; b.textContent=text;
    b.onclick=()=>selectOption(b,i); $('options').appendChild(b);
  });
  tick(); timerId=setInterval(tick,1000);
}
function tick(){
  $('timer').textContent=remaining;
  $('timerBar').style.width=`${(remaining/QUIZ_CONFIG.secondsPerQuestion)*100}%`;
  if(remaining<=0){ clearInterval(timerId); submitAnswer(true); } else remaining--;
}
function selectOption(btn,i){
  document.querySelectorAll('.option').forEach(x=>x.classList.remove('selected'));
  btn.classList.add('selected'); selected=i; nextBtn.disabled=false;
}
function submitAnswer(timedOut=false){
  if(timerId) clearInterval(timerId);
  const correct=selected===quiz[index].a;
  if(correct) score++;
  answered.push({q:index, selected, correct, timedOut});
  $('score').textContent=score;
  if(index===quiz.length-1) finishQuiz(); else { index++; renderQuestion(); }
}
async function finishQuiz(){
  $('progressBar').style.width='100%';
  if(document.fullscreenElement) { try{ await document.exitFullscreen(); }catch{} }
  quizScreen.classList.add('hidden'); resultScreen.classList.remove('hidden');
  $('finalScore').textContent=score;
  $('activitySummary').textContent=`${suspiciousEvents} focus-change event${suspiciousEvents===1?' was':'s were'} recorded during your attempt.`;
  const duration=Math.round((Date.now()-startedAt)/1000);
  try{
    await addDoc(collection(db,'quizResults'),{uid:user.uid,name:user.displayName||'Participant',email:user.email,score,total:quiz.length,duration,suspiciousEvents,createdAt:Date.now()});
  }catch(e){ console.error(e); }
  loadLeaderboard();
}
async function loadLeaderboard(){
  $('leaderboardRows').innerHTML='<p>Loading…</p>';
  try{
    const q=query(collection(db,'quizResults'),orderBy('score','desc'),limit(10));
    const snap=await getDocs(q); $('leaderboardRows').innerHTML='';
    let rank=1; snap.forEach(d=>{ const x=d.data(); const row=document.createElement('div'); row.className='row'; row.innerHTML=`<span class="rank">#${rank++}</span><span>${escapeHtml(x.name||'Participant')}</span><span class="pts">${x.score}/${x.total}</span>`; $('leaderboardRows').appendChild(row); });
  }catch(e){ $('leaderboardRows').innerHTML='<p>Leaderboard is unavailable until Firestore is configured.</p>'; }
}
function escapeHtml(s){return String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));}

googleBtn.onclick=async()=>{ try{ await signInWithPopup(auth,provider); }catch(e){ alert('Google sign-in failed: '+e.message); } };
nextBtn.onclick=()=>{ if(selected!==null) submitAnswer(false); };
signOutBtn.onclick=()=>signOut(auth);

document.addEventListener('visibilitychange',()=>{
  if(document.hidden && !quizScreen.classList.contains('hidden') && !allowVisibilityEvent){ suspiciousEvents++; $('warning').textContent='⚠️ Focus changed. This attempt has been recorded.'; $('warning').classList.remove('hidden'); }
});
window.addEventListener('blur',()=>{
  if(!quizScreen.classList.contains('hidden')) { suspiciousEvents++; $('warning').textContent='⚠️ Browser focus changed. This attempt has been recorded.'; $('warning').classList.remove('hidden'); }
});
['copy','cut','contextmenu','selectstart'].forEach(ev=>document.addEventListener(ev,e=>{ if(!quizScreen.classList.contains('hidden')) e.preventDefault(); }));
document.addEventListener('keydown',e=>{ if(!quizScreen.classList.contains('hidden')){
  const blocked=(e.ctrlKey||e.metaKey)&&['c','v','x','a','s','p','u'].includes(e.key.toLowerCase());
  if(blocked||e.key==='F12'||(e.ctrlKey&&e.shiftKey&&['I','J','C'].includes(e.key))) e.preventDefault();
}});

onAuthStateChanged(auth,u=>{ user=u; if(u && quizScreen.classList.contains('hidden') && resultScreen.classList.contains('hidden')) startQuiz(); });
