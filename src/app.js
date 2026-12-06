
class Component extends DCLogic {
  /*__LISTS__*/
  data = this.LISTS.hie;
  sarnatDef = [
          { k:'seizure', label:'Seizure activity', opts:[['No',0],['Yes',1]] },
          { k:'spont', label:'Spontaneous activity', opts:[['Normal',0],['Decreased',1],['No Activity',2]] },
          { k:'loc', label:'Level of consciousness', opts:[['Alert',0],['Hyper Alert',1],['Lethargic',1],['Stupor or Coma',2]] },
          { k:'posture', label:'Posture', opts:[['Normal',0],['Distal Flexion / Complete Extension',1],['Decerebrate',2]] },
          { k:'extone', label:'Extremity tone', opts:[['Normal',0],['Hypertonic',1],['Hypotonic',1],['Flaccid',2]] },
          { k:'trunk', label:'Truncal tone', opts:[['Normal',0],['Hypertonic',1],['Hypotonic',1]] },
          { k:'moro', label:'Moro', opts:[['Normal',0],['Exaggerated',1],['Incomplete',1],['Absent',2]] },
          { k:'suck', label:'Suck', opts:[['Active',0],['Weak',1],['Absent',2]] },
          { k:'pupils', label:'Pupils', opts:[['Reactive',0],['Constricted',1],['Deviated, Dilated, Non-Reactive',2]] },
          { k:'hr', label:'Heart rate', opts:[['Normal',0],['Bradycardic',1],['Variable',2]] },
          { k:'resp', label:'Respirations', opts:[['Breathing Regularly',0],['Periodic',1],['Apneic',2]] }
        ];
  phoneList = [
    { name:'KROS',  number:'916-474-7460' },
    { name:'KOAK',  number:'510-752-8772' },
    { name:'KSCL',  number:'408-851-7100' },
    { name:'KWCR Neo', number:'925-295-6606' },
    { name:'KPNC Transport Hub', number:'855-327-0509' },
    { name:'UCSF Transport Intake', number:'415-353-1611' },
    { name:'LPCH Stanford Transport', number:'650-497-8000' }
  ];

  CENTERS = ['SLN','OAK','ROS','SF','SCL','WCR','LVL2','STAN'];
  centerIds(){ const s=this.state&&this.state.authStatus; return (s&&Array.isArray(s.centers)&&s.centers.length)?s.centers.map(c=>c.center):this.CENTERS; }
  centerName(c){ const s=this.state&&this.state.authStatus; const r=s&&Array.isArray(s.centers)?s.centers.find(x=>x.center===c):null; return r&&r.name?r.name:''; }
  DOCKEYS = ['path','listId','vals','snaps','center','birth','checked','expanded','tray','dismissed','bw','sarnat','apgar','apgarDone','detail','sarnatLog','sarnatHol','nextSarnat','cordArt','cordVen','babyGases','gasTouched','perinatal','sigResus','dataOpen','order','ga','custom','listSnap','coolDecs'];
  blank(){ return {path:'hie',listId:'hie',vals:{},snaps:{},center:'',birth:Date.now(),checked:{},expanded:{s1:true},tray:{},dismissed:{},bw:'',sarnat:{},apgar:{},apgarDone:false,detail:{},sarnatLog:[],sarnatHol:'',nextSarnat:0,cordArt:{},cordVen:{},babyGases:[],gasTouched:false,perinatal:{},sigResus:{},dataOpen:false,order:this.data.map(x=>x.id),ga:{w:'',d:''},custom:{},listSnap:null,coolDecs:[]}; }
  admitBlank(){ return {admitPath:'',ed:null,vd:{},vdErr:{},switchArm:false,fbOpen:false,resetOpen:false,admitCenter:this.myCenter(),admitErr:'',resetText:'',handoffOpen:false,admitTime:'',admitBw:'',admitGa:'',admitG:{cordArt:{},cordVen:{},baby:[]},agf:null,gf:null,hd:{},hdErr:{},admitSar:{},admitSarOpen:false,admitApgar:{},admitApgarOpen:false,editSec:null,addDraft:{},itemDraft:{},titleDraft:{},newCard:'',resetSec:null,delCard:null}; }
  fromDoc(d){ const b=this.blank(), o={}; this.DOCKEYS.forEach(k=>{ o[k]=(d&&d[k]!==undefined)?d[k]:b[k]; });
    o.cordArt=(o.cordArt&&o.cordArt.t)?o.cordArt:{}; o.cordVen=(o.cordVen&&o.cordVen.t)?o.cordVen:{};
    o.babyGases=(Array.isArray(o.babyGases)?o.babyGases:[]).filter(g=>g&&g.t);
    if(o.checked&&o.checked.s4k) delete o.checked.s4k;
    if(o.path!=='gh') o.path='hie'; if(!o.listId||!this.LISTS[o.listId]) o.listId=o.path==='gh'?'gh':'hie';
    o.vals=(o.vals&&typeof o.vals==='object')?o.vals:{}; o.snaps=(o.snaps&&typeof o.snaps==='object')?o.snaps:{};
    o.coolDecs=(Array.isArray(o.coolDecs)?o.coolDecs:[]).filter(e=>e&&(e.d==='cool'||e.d==='nocool')&&typeof e.t==='number'&&isFinite(e.t))
      .map(e=>({d:e.d,t:e.t,at:typeof e.at==='number'?e.at:e.t,checks:(e.checks&&typeof e.checks==='object')?e.checks:{}})).sort((a,b)=>a.t-b.t);
    return o; }
  pickDoc(s){ const o={occupied:true}; this.DOCKEYS.forEach(k=>{ o[k]=s[k]; }); if(this._cuNew&&s.custom===this._cuFrom) o.custom=this._cuNew; o.summary=this._summary||null; return o; }

  loadState(){
    let d=null; this.slot=null; this.auth=this.readAuth();
    try{ this.slot=localStorage.getItem('hactt_slot_v2')||null; }catch(e){}
    if(this.slot&&this.auth){ try{ d=JSON.parse(localStorage.getItem('hactt_doc_'+this.slot)); }catch(e){} if(d&&this.myCenter()&&d.center!==this.myCenter()) d=null; }
    try{ this.pending=new Map(Object.entries(JSON.parse(localStorage.getItem('hactt_queue_v2'))||{})); }catch(e){ this.pending=new Map(); }
    try{ this.editQ=JSON.parse(localStorage.getItem('hactt_editq_v1'))||[]; }catch(e){ this.editQ=[]; }
    let lc=''; try{ lc=localStorage.getItem('hactt_last_center')||''; }catch(e){}
    let rf=''; try{ rf=localStorage.getItem('hactt_role_v1')||''; }catch(e){}
    const ncl=this.ncLocal();
    return { now:Date.now(), sync:'local', authed:!!this.auth, loginMode:'team', loginCenter:lc, loginCode:'', loginErr:'', authStatus:null, admitted:!!d, listOpen:!!this.auth&&!d, patients:[], listLoaded:false, roleF:rf, ncHide:ncl.hide||{}, ncAck:ncl.ack||{}, ...this.admitBlank(), ...(d?this.fromDoc(d):this.blank()) };
  }
  state = this.loadState();

  componentDidMount(){
    this._t=setInterval(()=>{ this.setState({now:Date.now()+(this.tOff||0)}); this.maybeReload(); },1000);
    this.checkVersion(); this._v=setInterval(()=>{ this.checkVersion(); this.loadSiteInfo(); },60000);
    this.loadAuthStatus();
    this.poll(); this._p=setInterval(()=>this.poll(),5000);
    this._on=()=>{ this.flush(); this.flushEdits(); }; window.addEventListener('online',this._on);
    this._scr=()=>{ if(this.state.tip) this.setState({tip:null}); }; window.addEventListener('scroll',this._scr,{passive:true});
    this._clk=(e)=>{ const inEv=!!(e.target&&e.target.closest&&e.target.closest('.hactt-ev')), inEd=!!(e.target&&e.target.closest&&e.target.closest('.hactt-ed'));
      if(this.state.tip&&!inEv) this.setState({tip:null}); if(this.state.ed&&!inEv&&!inEd) this.setState({ed:null}); }; document.addEventListener('click',this._clk);
    this._esc=(e)=>{ if(e.key==='Escape'&&this.state.ed) this.setState({ed:null}); }; document.addEventListener('keydown',this._esc);
  }
  componentWillUnmount(){ clearInterval(this._t); clearInterval(this._p); clearInterval(this._v); window.removeEventListener('online',this._on); window.removeEventListener('scroll',this._scr); document.removeEventListener('click',this._clk); document.removeEventListener('keydown',this._esc); }
  showTip(k,ev,pin){ try{ const tg=ev&&ev.currentTarget; if(!tg) return; const d=(tg.firstChild&&tg.firstChild.getBoundingClientRect?tg.firstChild:tg).getBoundingClientRect(); this.setState({tip:{k,x:d.left+d.width/2,y:d.bottom,top:d.top,pin:!!pin}}); }catch(_){} }
  hideTip(k){ setTimeout(()=>{ let still=false; try{ still=!!document.querySelector('.hactt-ev:hover'); }catch(_){} const tp=this.state.tip; if(!still&&tp&&tp.k===k&&!tp.pin) this.setState({tip:null}); },90); }

  // ---- Sign-in: one shared code per center team; admin sees every center ----
  readAuth(){ try{ const a=JSON.parse(localStorage.getItem('hactt_auth_v1')); if(a&&a.token&&a.exp>Date.now()) return a; }catch(e){} return null; }
  myCenter(){ const a=this.auth; return a&&a.role==='center'?a.center:''; }
  isAdmin(){ return !!(this.auth&&this.auth.role==='admin'); }
  async api(url,opts){ const o=opts||{}; const h={...(o.headers||{})}; if(this.auth) h.Authorization='Bearer '+this.auth.token;
    const r=await fetch(url,{cache:'no-store',...o,headers:h}); if(r.status===401&&this.auth) this.authLost(); return r; }
  async loadAuthStatus(){ try{ const r=await fetch('/api/auth',{cache:'no-store'}); if(!r.ok) throw 0; this.setState({authStatus:await r.json()}); }catch(e){ this.setState({authStatus:{offline:true}}); } }
  authLost(){ this.auth=null; try{ localStorage.removeItem('hactt_auth_v1'); }catch(e){}
    this.setState({...this.blank(),...this.admitBlank(),authed:false,admitted:false,listOpen:false,patients:[],loginErr:'Your sign-in has expired or the team code was changed. Sign in again.'}); this.loadAuthStatus(); }
  async signIn(){
    const st=this.state, admin=st.loginMode==='admin', code=String(st.loginCode||'').trim();
    if(!admin&&!st.loginCenter){ this.setState({loginErr:'Choose your center first.'}); return; }
    if(!code){ this.setState({loginErr:admin?'Enter the admin key.':'Enter your team code.'}); return; }
    this.setState({loginBusy:true,loginErr:''});
    try{ const r=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(admin?{admin:true,code}:{center:st.loginCenter,code})});
      let j={}; try{ j=await r.json(); }catch(_){}
      if(!r.ok){ this.setState({loginBusy:false,loginErr:j.error||'Sign-in failed — try again.'}); return; }
      this.auth={token:j.token,role:j.role,center:j.center||'',lead:!!j.lead,exp:j.exp};
      try{ localStorage.setItem('hactt_auth_v1',JSON.stringify(this.auth)); if(!admin) localStorage.setItem('hactt_last_center',st.loginCenter); }catch(_){}
      this.setState({authed:true,loginBusy:false,loginCode:'',loginErr:'',admitCenter:this.myCenter()}); this.goList(); this.flushEdits(); this.flush();
    }catch(e){ this.setState({loginBusy:false,loginErr:'Can’t reach the server — check the connection and try again.'}); }
  }
  async signOut(){
    try{ await this.flush(); await this.flushEdits(); }catch(_){}
    this.auth=null; this.slot=null; this.pending=new Map(); this.editQ=[];
    try{ Object.keys(localStorage).filter(k=>/^hactt_(doc_|slot_v2|queue_v2|editq_v1|auth_v1|nc_v1)/.test(k)).forEach(k=>localStorage.removeItem(k)); }catch(_){}
    this.seenRev=null; this.setState({...this.blank(),...this.admitBlank(),authed:false,admitted:false,listOpen:false,patients:[],loginCode:'',loginErr:'',sync:'local',ncHide:{},ncAck:{}}); this.loadAuthStatus(); try{ window.scrollTo(0,0); }catch(_){}
  }

  persistLocal(doc,slot){ const id=slot||this.slot; if(!id) return; try{ if(doc) localStorage.setItem('hactt_doc_'+id, JSON.stringify(doc)); else localStorage.removeItem('hactt_doc_'+id); }catch(e){} }
  persistQueue(){ try{ localStorage.setItem('hactt_queue_v2', JSON.stringify(Object.fromEntries(this.pending||new Map()))); }catch(e){} }
  setSlot(id){ this.slot=id?String(id):null; try{ if(this.slot) localStorage.setItem('hactt_slot_v2',this.slot); else localStorage.removeItem('hactt_slot_v2'); }catch(e){} }
  async pollList(){
    if(!this.auth) throw 0; const r=await this.api('/api/beds'); if(!r.ok) throw 0; const j=await r.json();
    this.tOff=(j.serverTime||Date.now())-Date.now(); this.remote=true;
    // merge in this device's not-yet-synced writes so a new admit appears immediately
    const list=(j.patients||[]).slice(); (this.pending||new Map()).forEach((doc,id)=>{ const i=list.findIndex(p=>p.id===id); if(doc===null){ if(i>=0) list.splice(i,1); } else { const p={id,center:doc.center||'',birth:doc.birth,ga:doc.ga,bw:doc.bw,updatedAt:Date.now(),summary:doc.summary||null}; if(i>=0) list[i]=p; else list.push(p); } });
    this.setState({patients:list,listLoaded:true,sync:'live'});
  }
  goList(){ this.loadSiteInfo(); this.loadAuthStatus(); this.setSlot(null); this.seenRev=null; this.setState({...this.blank(),...this.admitBlank(),admitted:false,listOpen:true}); this.pollList().catch(()=>this.setState({listLoaded:true})); }
  closeList(){ this.setState({listOpen:false}); }
  async openPatient(id){
    this.setState({opening:id});
    try{ const r=await this.api('/api/bed/'+id); if(!r.ok) throw 0; const j=await r.json();
      if(j.doc){ this.setSlot(id); this.seenRev=j.doc.updatedAt; this.persistLocal(j.doc); this.setState({...this.admitBlank(),...this.fromDoc(j.doc),admitted:true,listOpen:false,opening:null}); window.scrollTo(0,0); return; }
    }catch(e){}
    const cached=(()=>{ try{ return JSON.parse(localStorage.getItem('hactt_doc_'+id)); }catch(e){ return null; } })();
    if(cached){ this.setSlot(id); this.setState({...this.admitBlank(),...this.fromDoc(cached),admitted:true,listOpen:false,opening:null}); return; }
    this.setState({opening:null});
  }
  setCenter(c){ if(this.myCenter()&&c!==this.myCenter()) return; const ns={...this.state,center:c}; this.setState({center:c}); this.save(ns); }

  async poll(){
    if(!this.auth) return;
    try{
      if(!this.slot || this.state.listOpen){ await this.pollList(); if(!this.slot) return; }
      const r=await this.api('/api/bed/'+this.slot);
      if(!r.ok) throw 0;
      const j=await r.json();
      this.tOff=(j.serverTime||Date.now())-Date.now(); this.remote=true; this.flushEdits();
      if(this.pending && this.pending.size){ this.flush(); return; }
      if(this.dirtyUntil>Date.now()){ this.setState({sync:'live'}); return; }
      const d=j.doc;
      if(!d){
        if(this.state.admitted){ this.seenRev=null; this.persistLocal(null); this.setSlot(null); this.setState({...this.blank(),...this.admitBlank(),admitted:false,listOpen:true,sync:'live'}); }
        else this.setState({sync:'live'});
      } else if(!this.state.admitted || JSON.stringify(d.updatedAt)!==JSON.stringify(this.seenRev)){
        this.seenRev=d.updatedAt; this.persistLocal(d); this.setState({...this.fromDoc(d),admitted:true,sync:'live'});
      } else this.setState({sync:'live'});
    }catch(e){ if(this.state.sync!=='offline') this.setState({sync: this.remote?'offline':'local'}); }
  }
  async flush(){
    if(!this.pending || !this.pending.size) return;
    for(const id of [...this.pending.keys()]){
      const doc=this.pending.get(id);
      try{
        if(!this.auth) throw 0; const r=await this.api('/api/bed/'+id,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({doc})});
        if(!r.ok) throw 0;
        this.pending.delete(id);
      }catch(e){ this.persistQueue(); if(this.remote) this.setState({sync:'offline'}); return; }
    }
    this.persistQueue(); if(this.remote) this.setState({sync:'live'});
  }
  writeDoc(doc){
    this.dirtyUntil=Date.now()+3000;
    if(!this.pending) this.pending=new Map();
    if(!this.slot) return; this.pending.set(this.slot, doc||null); this.persistQueue(); this.persistLocal(doc); this.flush();
  }
  save(x){ const s=x||this.state; if(!s.admitted) return; this.writeDoc(this.pickDoc(s)); }

  parseClock(v){ const p=v.split(':').map(Number); const d=new Date(); d.setHours(p[0],p[1],0,0); let b=d.getTime(); if(b>Date.now()+60000)b-=86400000; return b; }
  admit(){
    const st=this.myCenter()?{...this.state,admitCenter:this.myCenter()}:this.state, b=this.blank(), now=Date.now();
    if(!st.admitCenter){ this.setState({admitErr:'Choose the center of birth first.'}); try{ const el=document.getElementById('hactt-centers'); if(el) el.scrollIntoView({behavior:'smooth',block:'center'}); }catch(_){} return; }
    this.setSlot(String(now)+String(Math.floor(Math.random()*90)+10));
    const birth=st.admitTime?this.parseClock(st.admitTime):now; const bwP=this.parseBW(st.admitBw); const bw=(bwP&&!bwP.err)?bwP.kg:'';
    const checked={}; if(bw!=='') checked.s1g=now;
    const ag=this.gasStore('admit');
    const cordArt=this.gasHasVals(ag.cordArt)?{...ag.cordArt,t:true}:b.cordArt;
    const cordVen=this.gasHasVals(ag.cordVen)?{...ag.cordVen,t:true}:b.cordVen;
    const babyGases=ag.baby.filter(g=>this.gasHasVals(g)).map(g=>({...g,t:true}));
    const caOn=this.gasHasVals(ag.cordArt), cvOn=this.gasHasVals(ag.cordVen), bgOn=babyGases.length>0;
    if(caOn||cvOn) checked.s1d=now;
    const sar=st.admitSar||{}, n=this.sarnatDef.filter(r=>sar[r.k]!=null).length;
    let sarnat={}, sarnatLog=[], nextSarnat=0;
    if(n===this.sarnatDef.length){ const score=this.sarnatDef.reduce((a,r)=>a+r.opts[sar[r.k]][1],0); sarnatLog=[{score,hol:Math.max(0,Math.round((now-birth)/360000)/10),t:now,sel:{...sar}}]; nextSarnat=now+this.reminderInterval(); }
    else if(n>0) sarnat={...sar};
    const gaP=this.parseGA(st.admitGa); const ga=(gaP&&!gaP.err)?gaP:{w:'',d:''};
    const apgar={...(st.admitApgar||{})}, sigResus={};
    const AK=['appearance','pulse','grimace','activity','resp'];
    if(AK.every(k=>apgar[k+'.2']!=null) && AK.reduce((a,k)=>a+apgar[k+'.2'],0)<=5) sigResus['Apgar ≤ 5 at 10 min of life']=true;
    const apgarDone=AK.every(k=>apgar[k+'.2']!=null); if(apgarDone) checked.s1e=now;
    const path=this._pathFor||'hie', listId=this._listFor||path, base=(this._snapFor&&this._snapFor.length)?this._snapFor:(this.LISTS[listId]||this.data);
    const expanded=path==='gh'?{}:b.expanded; if(path==='gh') base.filter(x=>!x.before&&!x.after).slice(0,2).forEach(x=>{ expanded[x.id]=true; });
    if(path==='gh') delete checked.s1g;
    const ns={...st,...b,...this.admitBlank(),roleF:st.roleF,path,listId,expanded,order:base.map(x=>x.id),center:st.admitCenter,listSnap:this._snapFor||null,listOpen:false,birth,bw,ga,checked,apgar,apgarDone,sigResus,cordArt,cordVen,babyGases,gasTouched:caOn||cvOn||bgOn,sarnat,sarnatLog,nextSarnat,admitted:true};
    this.seenRev=null; this.setState(ns); this.save(ns); try{ window.scrollTo(0,0); }catch(_){}
  }
  setAdmit(g,k,v){ this.setState(s=>({[g]:{...(s[g]||{}),[k]:v}})); }
  selectAdmitApgar(rk,c,v){ const a={...(this.state.admitApgar||{})}, key=rk+'.'+c; if(a[key]===v)delete a[key]; else a[key]=v; this.setState({admitApgar:a}); }
  selectAdmitSar(k,i){ const s={...(this.state.admitSar||{})}; if(s[k]===i)delete s[k]; else s[k]=i; this.setState({admitSar:s}); }
  onGa(f,e){ const ga={...(this.state.ga||{}),[f]:e.target.value}; const ns={...this.state,ga}; this.setState({ga}); this.save(ns); }
  resetData(){ this.setState({resetOpen:true,resetText:''}); }
  cancelReset(){ this.setState({resetOpen:false,resetText:''}); }
  confirmReset(){
    if(String(this.state.resetText||'').trim().toUpperCase()!=='RESET') return;
    this.seenRev=null; this.writeDoc(null); this.persistLocal(null); this.goList();
  }
  sarnatProse(l){
    const d=new Date(l.t), tm=this.pad(d.getHours())+':'+this.pad(d.getMinutes());
    const max=this.sarnatDef.reduce((a,r)=>a+Math.max.apply(null,r.opts.map(o=>o[1])),0);
    let s='Modified Sarnat evaluation at '+tm+' ('+l.hol+' h of life): total encephalopathy score '+l.score+' of '+max+'.';
    if(l.sel){
      const pts=[]; this.sarnatDef.forEach(r=>{ const i=l.sel[r.k]; if(i==null) return; const o=r.opts[i]; if(o&&o[1]>0) pts.push(r.label+' – '+o[0].toLowerCase()+' ('+o[1]+')'); });
      s+= pts.length ? ' Points assigned for: '+pts.join('; ')+'. All other categories normal.' : ' All categories normal.';
    }
    return s;
  }
  copySarnat(){
    const txt=(this.state.sarnatLog||[]).map(l=>this.sarnatProse(l)).join('\n');
    const done=()=>{ this.setState({copied:Date.now()}); setTimeout(()=>this.setState({copied:0}),1600); };
    const fallback=()=>{ const ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); }catch(e){} ta.remove(); done(); };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done,fallback); else fallback();
  }
  autoCheck(ck,id){ if(!ck[id]) ck[id]=Date.now(); return ck; }
  doneApgar(){ const ck=this.autoCheck({...this.state.checked},'s1e'); const ns={...this.state,apgarDone:true,checked:ck}; this.setState({apgarDone:true,checked:ck}); this.save(ns); }

  pad(n){ return String(n).padStart(2,'0'); }
  fmtUp(ms){ if(ms<0)ms=0; let t=Math.floor(ms/1000); let h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60; return h+':'+this.pad(m)+':'+this.pad(s); }
  mmss(ms){ let t=Math.floor(Math.abs(ms)/1000); if(t>=3600){ let h=Math.floor(t/3600),m=Math.floor(t%3600/60); return h+'h '+this.pad(m)+'m'; } let m=Math.floor(t/60),s=t%60; return m+':'+this.pad(s); }

  onBirthTime(e){ const v=e.target.value; if(!v)return; const p=v.split(':').map(Number); const d=new Date(); d.setHours(p[0],p[1],0,0); let b=d.getTime(); if(b>Date.now())b-=86400000; const ns={...this.state,birth:b}; this.setState({birth:b}); this.save(ns); }
  onBW(e){ const v=e.target.value; const ck={...this.state.checked}; if(v!=='') this.autoCheck(ck,'s1g'); const ns={...this.state,bw:v,checked:ck}; this.setState({bw:v,checked:ck}); this.save(ns); }
  // ---- Forgiving parsers: GA "39+2", "39 2/7", "39w2d", "39.2"; BW kg or grams ----
  parseGA(v){
    const s=String(v==null?'':v).trim().toLowerCase(); if(!s) return null;
    const m=s.match(/^(\d{2})\s*(?:(?:\+|w|wk|wks|weeks?|\.|\s)\s*(\d)\s*(?:\/\s*7|d|days?)?)?\s*(?:w|wk|wks|weeks?)?\s*$/);
    if(!m) return {err:true};
    const w=Number(m[1]), d=m[2]!=null?Number(m[2]):0;
    if(w<20||w>44||d>6) return {err:true};
    return {w:String(w),d:String(d)};
  }
  gaText(ga){ return (ga&&ga.w!==''&&ga.w!=null)?(ga.w+'+'+(ga.d||0)):''; }
  parseBW(v){
    const s=String(v==null?'':v).trim().toLowerCase().replace(/\s*(kg|g)$/,''); if(!s) return null;
    let n=parseFloat(s); if(!isFinite(n)||!/^\d*\.?\d+$/.test(s)) return {err:true};
    if(n>=200) n=n/1000;              // grams typed
    if(n<0.3||n>7) return {err:true};
    return {kg:(Math.round(n*1000)/1000).toString()};
  }
  // header edits are drafts until Enter / tap away / Save, so a half-typed value never syncs
  setDraft(k,v){ this.setState(s=>({hd:{...(s.hd||{}),[k]:v},hdErr:{...(s.hdErr||{}),[k]:false}})); }
  cancelDrafts(){ this.setState({hd:{},hdErr:{}}); }
  commitDrafts(){
    const hd=this.state.hd||{}; const err={}; let ns={...this.state}; const ck={...ns.checked}; let changed=false;
    if(hd.bw!=null){ const r=this.parseBW(hd.bw); if(r&&!r.err){ ns.bw=r.kg; this.autoCheck(ck,'s1g'); changed=true; } else if(r===null){ ns.bw=''; changed=true; } else err.bw=true; }
    if(hd.ga!=null){ const r=this.parseGA(hd.ga); if(r&&!r.err){ ns.ga=r; changed=true; } else if(r===null){ ns.ga={w:'',d:''}; changed=true; } else err.ga=true; }
    if(hd.bt!=null&&hd.bt!==''){ ns.birth=this.parseClock(hd.bt); changed=true; }
    ns.checked=ck;
    const keep={}; Object.keys(err).forEach(k=>keep[k]=hd[k]);
    this.setState({bw:ns.bw,ga:ns.ga,birth:ns.birth,checked:ck,hd:keep,hdErr:err});
    if(changed) this.save({...ns,hd:keep});
  }
  onDraftKey(e){ if(e&&e.key==='Enter'){ e.preventDefault&&e.preventDefault(); this.commitDrafts(); try{ e.target.blur(); }catch(_){} } if(e&&e.key==='Escape'){ this.cancelDrafts(); try{ e.target.blur(); }catch(_){} } }

  // ---- Gas entry: a small form; nothing reaches the record (or the verdict) until "Save gas" ----
  gasStore(which){ const st=this.state;
    if(which==='admit'){ const a=st.admitG||{}; return {cordArt:a.cordArt||{},cordVen:a.cordVen||{},baby:a.baby||[]}; }
    return {cordArt:st.cordArt||{},cordVen:st.cordVen||{},baby:st.babyGases||[]}; }
  gasWrite(which,store){
    if(which==='admit'){ this.setState({admitG:store}); return; }
    const ck={...this.state.checked}; if(this.gasHasVals(store.cordArt)||this.gasHasVals(store.cordVen)) this.autoCheck(ck,'s1d');
    const patch={cordArt:store.cordArt,cordVen:store.cordVen,babyGases:store.baby,gasTouched:true,checked:ck};
    this.setState(patch); this.save({...this.state,...patch});
  }
  nextSrc(store){ return !this.gasHasVals(store.cordArt)?'cordArt':(!this.gasHasVals(store.cordVen)?'cordVen':'baby'); }
  gfKey(which){ return which==='admit'?'agf':'gf'; }
  gfGet(which){ const f=this.state[this.gfKey(which)]; return f||{src:this.nextSrc(this.gasStore(which)),type:'art',time:'',ph:'',pco2:'',beMag:'',bePos:false,edit:null,err:''}; }
  gfSet(which,patch){ const k=this.gfKey(which); this.setState(s=>({[k]:{...(s[k]||this.gfGet(which)),...patch,err:''}})); }
  gfNum(which,field,e){ this.gfSet(which,{[field]:this.cleanNum(e.target.value)}); }
  gfBe(which,e){ let v=String(e.target.value||'').trim().replace('−','-'); const f=this.gfGet(which); let pos=f.bePos;
    if(v[0]==='-'){ pos=false; v=v.slice(1); } else if(v[0]==='+'){ pos=true; v=v.slice(1); }
    this.gfSet(which,{beMag:this.cleanNum(v),bePos:pos}); }
  gfSrc(which,src){ const f=this.gfGet(which); const patch={src,edit:null}; if(src==='baby'&&!f.time) patch.time=''; this.gfSet(which,patch); }
  gfKeyDown(which,e){ if(e&&e.key==='Enter'){ e.preventDefault&&e.preventDefault(); this.gfCommit(which); } }
  normPh(v){ const n=parseFloat(v); if(!isFinite(n)) return null; if(n>=600&&n<=800) return n/100; if(n>=60&&n<80) return n/10; return n; }
  gfCommit(which){
    const f=this.gfGet(which), k=this.gfKey(which);
    const ph=f.ph!==''?this.normPh(f.ph):null, pco2=f.pco2!==''?parseFloat(f.pco2):null, be=f.beMag!==''?parseFloat(f.beMag)*(f.bePos?1:-1):null;
    if(ph==null&&be==null){ this.setState({[k]:{...f,err:'Enter at least a pH or a base excess.'}}); return; }
    if(ph!=null&&(ph<6.5||ph>7.8)){ this.setState({[k]:{...f,err:'pH '+ph+' is outside 6.50–7.80 — check the value.'}}); return; }
    if(pco2!=null&&(!isFinite(pco2)||pco2<10||pco2>160)){ this.setState({[k]:{...f,err:'pCO₂ '+f.pco2+' is outside 10–160 mmHg — check the value.'}}); return; }
    if(be!=null&&(!isFinite(be)||Math.abs(be)>35)){ this.setState({[k]:{...f,err:'Base excess '+be+' looks out of range — check the value.'}}); return; }
    const g={ph:ph!=null?ph.toFixed(2):'',pco2:pco2!=null?String(pco2):'',bd:be!=null?String(be):'',bdPos:!!f.bePos,t:true};
    const store=this.gasStore(which);
    if(f.src==='baby'){ g.type=f.type||'art'; g.time=f.time||this.nowHM(); const arr=store.baby.slice(); if(f.edit!=null&&arr[f.edit]) arr[f.edit]=g; else arr.push(g); store.baby=arr; }
    else store[f.src]=g;
    this.gasWrite(which,store);
    this.setState({[k]:{src:this.nextSrc(store),type:'art',time:'',ph:'',pco2:'',beMag:'',bePos:false,edit:null,err:'',saved:Date.now()}});
  }
  gfEdit(which,src,idx){ const st=this.gasStore(which); const g=src==='baby'?st.baby[idx]:st[src]; if(!g) return;
    const bd=String(g.bd||''); this.setState({[this.gfKey(which)]:{src,type:g.type||'art',time:g.time||'',ph:g.ph||'',pco2:g.pco2||'',beMag:bd.replace(/^[-+−]/,''),bePos:this.bePos(g),edit:src==='baby'?idx:null,err:''}});
    setTimeout(()=>{ try{ const el=document.getElementById(which==='admit'?'hactt-agf-ph':'hactt-gf-ph'); if(el) el.focus(); }catch(_){} },60); }
  gfCancel(which){ this.setState({[this.gfKey(which)]:null}); }
  gasRemove(which,src,idx){ const store=this.gasStore(which); if(src==='baby') store.baby=store.baby.filter((_,i)=>i!==idx); else store[src]={}; this.gasWrite(which,store); }
  gasPanelModel(which){
    const self=this, store=this.gasStore(which), f=this.gfGet(which);
    const flagOf=(g)=>{ const c=this.gasClass(g); return c==='A'?['Severe · A','#9c5238','#f2e2da']:c==='B'?['Moderate · B','#8a6620','#f6ecd6']:c==='-'?['Not A/B','#6f665c','#efe8dc']:null; };
    const fmt=(g)=>{ const p=[]; const ph=parseFloat(g.ph); if(isFinite(ph)) p.push('pH '+ph.toFixed(2)); const c=parseFloat(g.pco2); if(isFinite(c)) p.push('pCO₂ '+c); const b=parseFloat(g.bd); if(isFinite(b)) p.push('BE '+String(b).replace('-','−')); return p.join('  ·  '); };
    const items=[];
    const add=(src,idx,g,label,sub)=>{ if(!this.gasHasVals(g)) return; const fl=flagOf(g); const editing=f.src===src&&(src!=='baby'||f.edit===idx)&&(src!=='baby'||f.edit!=null);
      items.push({label,sub,vals:fmt(g),hasFlag:!!fl,flag:fl?fl[0]:'',flagStyle:fl?{fontSize:'11px',fontWeight:700,color:fl[1],background:fl[2],borderRadius:'999px',padding:'3px 9px',whiteSpace:'nowrap'}:{},
        rowStyle:{display:'flex',alignItems:'center',gap:'12px',flexWrap:'wrap',padding:'9px 12px',background:editing?'#eef3ee':'#fdfbf7',border:'1px solid '+(editing?'#8fc0a3':'#ece4d6'),borderRadius:'10px'},
        onEdit:()=>self.gfEdit(which,src,idx), onRemove:()=>self.gasRemove(which,src,idx)}); };
    add('cordArt',null,store.cordArt,'Cord arterial','');
    add('cordVen',null,store.cordVen,'Cord venous','');
    store.baby.forEach((g,i)=>add('baby',i,g,'Baby gas '+(i+1),({art:'Art',cap:'Cap',ven:'Ven'}[g.type||'art'])+(g.time?' · '+g.time:'')));
    const segA={border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff',borderRadius:'9px',padding:'9px 13px',fontSize:'13.5px',fontWeight:700,cursor:'pointer'};
    const segI={border:'1px solid #e0d6c5',background:'#fff',color:'#4a443d',borderRadius:'9px',padding:'9px 13px',fontSize:'13.5px',fontWeight:600,cursor:'pointer'};
    const srcs=[['cordArt','Cord arterial'],['cordVen','Cord venous'],['baby','Baby gas']].map(p=>({label:p[1]+((p[0]!=='baby'&&this.gasHasVals(store[p[0]]))?' ✓':''),onClick:()=>self.gfSrc(which,p[0]),style:f.src===p[0]?segA:segI}));
    const types=[['art','Art'],['cap','Cap'],['ven','Ven']].map(t=>({label:t[1],onClick:()=>self.gfSet(which,{type:t[0]}),style:(f.type||'art')===t[0]?segA:segI}));
    const draft={ph:String(this.normPh(f.ph)??''),bd:f.beMag!==''?String((f.bePos?1:-1)*parseFloat(f.beMag)):''};
    const dph=parseFloat(draft.ph); const dfl=(isFinite(dph)&&(dph<6.5||dph>7.8))?null:flagOf(draft);
    const inS={width:'100%',minWidth:0,fontFamily:'inherit',fontSize:'18px',fontWeight:600,fontVariantNumeric:'tabular-nums',color:'#2c2825',background:'#fff',border:'1px solid #d8cdbb',borderRadius:'10px',padding:'10px 8px',textAlign:'center'};
    const replacing=(f.src!=='baby'&&this.gasHasVals(store[f.src]))||(f.src==='baby'&&f.edit!=null);
    const saveLabel= f.src==='baby'?(f.edit!=null?'Update baby gas '+(f.edit+1):'Add baby gas'):(replacing?'Update ':'Save ')+(f.src==='cordArt'?'cord arterial':'cord venous');
    return { items, hasItems:items.length>0, noItems:items.length===0,
      srcs, isBaby:f.src==='baby', types, time:f.time||'', onTime:(e)=>self.gfSet(which,{time:e.target.value}),
      ph:f.ph, onPh:(e)=>self.gfNum(which,'ph',e), pco2:f.pco2, onPco2:(e)=>self.gfNum(which,'pco2',e),
      beMag:f.beMag, onBe:(e)=>self.gfBe(which,e), beSign:f.bePos?'+':'−', onBeFlip:()=>self.gfSet(which,{bePos:!f.bePos}),
      beSignStyle:{flex:'0 0 42px',height:'46px',borderRadius:'10px',border:'1px solid '+(f.bePos?'#cfe0d4':'#e0c9bd'),background:f.bePos?'#e7efe9':'#f7ece6',color:f.bePos?'#3f6b52':'#9c5238',fontSize:'22px',fontWeight:700,cursor:'pointer',lineHeight:1},
      inStyle:inS, onKey:(e)=>self.gfKeyDown(which,e), onSave:()=>self.gfCommit(which), saveLabel,
      hasDraftFlag:!!dfl, draftFlag:dfl?('→ '+dfl[0]):'', draftFlagStyle:dfl?{fontSize:'12px',fontWeight:700,color:dfl[1]}:{},
      hasErr:!!f.err, err:f.err||'', canCancel:f.edit!=null||replacing||!!(f.ph||f.pco2||f.beMag), onCancel:()=>self.gfCancel(which),
      phId:which==='admit'?'hactt-agf-ph':'hactt-gf-ph' };
  }
  // ---- Gas entry: one model for cord + baby gases (admit screen and main view) ----
  nowHM(){ const d=new Date(Date.now()+(this.tOff||0)); return this.pad(d.getHours())+':'+this.pad(d.getMinutes()); }
  gasHasVals(g){ return !!g && ['ph','pco2','po2','bd'].some(k=>g[k]!=null&&String(g[k]).trim()!==''); }
  gasGet(ref){ const st=this.state; if(ref.k==='baby') return (st.babyGases||[])[ref.i]||{}; return st[ref.k]||{}; }
  bePos(g){ if(g&&g.bdPos!=null) return !!g.bdPos; const v=String((g&&g.bd)||'').trim(); return v!==''&&v[0]!=='-'&&v[0]!=='−'; }
  gasPatch(ref,patch){
    const st=this.state;
    if(ref.admit){ const cur={...(st[ref.k]||{}),...patch}; if(ref.timed && !cur.time && this.gasHasVals(cur)) cur.time=this.nowHM(); this.setState({[ref.k]:cur}); return; }
    if(ref.k==='baby'){
      const arr=(st.babyGases||[]).slice(); const cur={...(arr[ref.i]||{}),...patch,t:true};
      if(!cur.time && this.gasHasVals(cur)) cur.time=this.nowHM();
      arr[ref.i]=cur; const ns={...st,babyGases:arr,gasTouched:true}; this.setState({babyGases:arr,gasTouched:true}); this.save(ns); return;
    }
    const g={...(st[ref.k]||{}),...patch,t:true}; const ck={...st.checked};
    if(this.gasHasVals(g)) this.autoCheck(ck,'s1d');
    const ns={...st,gasTouched:true,checked:ck}; ns[ref.k]=g; this.setState({[ref.k]:g,gasTouched:true,checked:ck}); this.save(ns);
  }
  cleanNum(v){ return String(v==null?'':v).replace(/[^0-9.]/g,''); }
  onGasNum(ref,field,e){ this.gasPatch(ref,{[field]:this.cleanNum(e.target.value)}); }
  onPhBlur(ref){ const g=this.gasGet(ref); const n=parseFloat(g.ph); if(!isFinite(n)) return;
    let v=null; if(n>=600&&n<=800) v=n/100; else if(n>=60&&n<80) v=n/10;
    if(v!=null) this.gasPatch(ref,{ph:v.toFixed(2)}); }
  onBeInput(ref,e){
    const g=this.gasGet(ref); let pos=this.bePos(g); let v=String(e.target.value||'').trim().replace('−','-'); let bd;
    if(v===''||v==='-'||v==='+'){ if(v==='-')pos=false; if(v==='+')pos=true; bd=''; }
    else if(v[0]==='-'){ pos=false; bd='-'+this.cleanNum(v.slice(1)); }
    else if(v[0]==='+'){ pos=true; bd=this.cleanNum(v.slice(1)); }
    else { const m=this.cleanNum(v); bd=pos?m:'-'+m; }
    this.gasPatch(ref,{bd,bdPos:pos});
  }
  flipBe(ref){ const g=this.gasGet(ref); const pos=!this.bePos(g); const m=String(g.bd||'').replace(/^[-+−]/,''); this.gasPatch(ref,{bdPos:pos,bd:m===''?'':(pos?m:'-'+m)}); }
  setGasType(ref,type){ if(ref.admit){ this.setState(s=>({[ref.k]:{...(s[ref.k]||{}),type}})); return; } this.gasPatch(ref,{type}); }
  onGasTime(ref,e){ this.gasPatch(ref,{time:e.target.value}); }
  addBabyGas(){ const arr=[...(this.state.babyGases||[]),{type:'art',time:this.nowHM(),ph:'',pco2:'',po2:'',bd:'',t:true}]; const ns={...this.state,babyGases:arr,dataOpen:true}; this.setState({babyGases:arr,dataOpen:true}); this.save(ns); }
  removeBabyGas(idx){ const arr=(this.state.babyGases||[]).filter((_,i)=>i!==idx); const ns={...this.state,babyGases:arr}; this.setState({babyGases:arr}); this.save(ns); }
  gasClass(g){ const p=parseFloat(g&&g.ph), b=parseFloat(String((g&&g.bd)||'').replace('−','-'));
    const hp=isFinite(p), hb=isFinite(b); if(!hp&&!hb) return null;
    if((hp&&p<=7.0)||(hb&&b<=-16)) return 'A'; if((hp&&p<=7.15)||(hb&&b<=-10)) return 'B'; return '-'; }
  gasRowModel(ref, label, sub, opts){
    const self=this, g=this.gasGet(ref)||{}, cls=this.gasClass(g);
    const inBase={width:'100%',minWidth:0,fontFamily:'inherit',fontSize:'17px',fontWeight:600,fontVariantNumeric:'tabular-nums',color:'#2c2825',background:'#fff',border:'1px solid #e0d6c5',borderRadius:'9px',padding:'9px 6px',textAlign:'center'};
    const warn=Object.assign({},inBase,{border:'2px solid #bf8f44',background:'#fdf6e7'});
    const ph=g.ph||'', pn=parseFloat(ph), pc=parseFloat(g.pco2);
    const pos=this.bePos(g);
    const segA={border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff',borderRadius:'7px',padding:'6px 9px',fontSize:'12px',fontWeight:700,cursor:'pointer'};
    const segI={border:'1px solid #e0d6c5',background:'#fdfbf7',color:'#8a7f70',borderRadius:'7px',padding:'6px 9px',fontSize:'12px',fontWeight:600,cursor:'pointer'};
    const flag= cls==='A'?['Severe · A','#9c5238','#f2e2da'] : cls==='B'?['Moderate · B','#8a6620','#f6ecd6'] : cls==='-'?['Not A/B','#6f665c','#efe8dc'] : null;
    return { label, sub, isBaby:!!opts.baby, isCord:!opts.baby,
      timeValue:g.time||'', onTime:(e)=>self.onGasTime(ref,e),
      types:[['art','Art'],['cap','Cap'],['ven','Ven']].map(t=>({label:t[1],onClick:()=>self.setGasType(ref,t[0]),style:(g.type||'art')===t[0]?segA:segI})),
      ph, onPh:(e)=>self.onGasNum(ref,'ph',e), onPhBlur:()=>self.onPhBlur(ref), phStyle:(ph!==''&&isFinite(pn)&&(pn<6.5||pn>7.8))?warn:inBase,
      pco2:g.pco2||'', onPco2:(e)=>self.onGasNum(ref,'pco2',e), pco2Style:(isFinite(pc)&&(pc<10||pc>160))?warn:inBase,
      po2:g.po2||'', onPo2:(e)=>self.onGasNum(ref,'po2',e), inStyle:inBase,
      beMag:String(g.bd||'').replace(/^[-+−]/,''), onBe:(e)=>self.onBeInput(ref,e), onBeFlip:()=>self.flipBe(ref),
      beSign:pos?'+':'−', beSignStyle:{flex:'0 0 34px',height:'42px',borderRadius:'9px',border:'1px solid '+(pos?'#cfe0d4':'#e0c9bd'),background:pos?'#e7efe9':'#f7ece6',color:pos?'#3f6b52':'#9c5238',fontSize:'20px',fontWeight:700,cursor:'pointer',lineHeight:1},
      hasFlag:!!flag, flag:flag?flag[0]:'', flagStyle:flag?{fontSize:'10.5px',fontWeight:700,color:flag[1],background:flag[2],borderRadius:'999px',padding:'3px 8px',whiteSpace:'nowrap'}:{},
      canRemove:!!opts.removable, onRemove:()=>self.removeBabyGas(ref.i) };
  }
  toggleDataBand(){ const v=!this.state.dataOpen; const ns={...this.state,dataOpen:v}; this.setState({dataOpen:v}); this.save(ns); }
  toggleSec(id){ const e={...this.state.expanded}; e[id]=!e[id]; const ns={...this.state,expanded:e}; this.setState({expanded:e}); this.save(ns); }
  toggleTray(id){ const t={...this.state.tray}; t[id]=!t[id]; const ns={...this.state,tray:t}; this.setState({tray:t}); this.save(ns); }
  toggleItem(item, sec){ const ck={...this.state.checked}; let vals=this.state.vals||{}; if(ck[item.id]){ delete ck[item.id]; if(vals[item.id]){ vals={...vals}; delete vals[item.id]; } } else ck[item.id]=this.nowMs(); const e=this.afterCheck(ck,item.id); const ns={...this.state,checked:ck,vals,expanded:e}; this.setState({checked:ck,vals,expanded:e}); this.save(ns); }
  dismiss(key){ const d={...this.state.dismissed}; d[key]=true; const ns={...this.state,dismissed:d}; this.setState({dismissed:d}); this.save(ns); }
  toggleDetail(id){ const d={...(this.state.detail||{})}; d[id]=!d[id]; const ns={...this.state,detail:d}; this.setState({detail:d}); this.save(ns); }
  togglePerinatal(k){ const p={...(this.state.perinatal||{})}; if(p[k])delete p[k]; else p[k]=true; const ns={...this.state,perinatal:p}; this.setState({perinatal:p}); this.save(ns); }
  toggleSigResus(k){ const p={...(this.state.sigResus||{})}; if(p[k])delete p[k]; else p[k]=true; const ns={...this.state,sigResus:p}; this.setState({sigResus:p}); this.save(ns); }
  selectSarnat(k,i){ const s={...(this.state.sarnat||{})}; if(s[k]===i)delete s[k]; else s[k]=i; const ns={...this.state,sarnat:s}; this.setState({sarnat:s}); this.save(ns); }
  selectApgar(rk,col,val){ const a={...(this.state.apgar||{})}; const key=rk+'.'+col; if(a[key]===val)delete a[key]; else a[key]=val; const ns={...this.state,apgar:a}; this.setState({apgar:a}); this.save(ns); }
  onSarnatHol(e){ const v=e.target.value; const ns={...this.state,sarnatHol:v}; this.setState({sarnatHol:v}); this.save(ns); }
  reminderInterval(){ return ((this.props && this.props.sarnatReminderHours) || 2) * 3600000; }
  logSarnat(){
    const st=this.state, sar=st.sarnat||{}; let total=0,answered=0;
    this.sarnatDef.forEach(r=>{ const v=sar[r.k]; if(v!=null){ total+=r.opts[v][1]; answered++; } }); if(answered<this.sarnatDef.length) return;
    const t=st.sTime?this.parseClock(st.sTime):(Date.now()+(this.tOff||0));
    if(t<st.birth-60000){ this.setState({sErr:'That time is before birth — check the time performed.'}); return; }
    const hol=Math.round((t-st.birth)/360000)/10, entry={score:total,hol,t,sel:{...sar}};
    const log=(st.sarnatLog||[]).slice(); if(st.sEditIdx!=null&&log[st.sEditIdx]) log[st.sEditIdx]=entry; else log.push(entry);
    log.sort((x,y)=>x.t-y.t);
    const next=log[log.length-1].t+this.reminderInterval();
    const ns={...st,sarnatLog:log,sarnat:{},sarnatHol:'',nextSarnat:next};
    this.setState({sarnatLog:log,sarnat:{},sarnatHol:'',nextSarnat:next,sEditIdx:null,sTime:'',sErr:'',sDelIdx:null}); this.save(ns);
  }
  editSarnat(i){ const e=(this.state.sarnatLog||[])[i]; if(!e) return; const sel={...(e.sel||{})}; const ns={...this.state,sarnat:sel};
    this.setState({sarnat:sel,sEditIdx:i,sTime:this.clock(e.t),sErr:'',sDelIdx:null,sarShut:false}); this.save(ns);
    setTimeout(()=>this.scrollToId('hactt-sarnat'),80); }
  cancelSarnatEdit(){ const ns={...this.state,sarnat:{}}; this.setState({sarnat:{},sEditIdx:null,sTime:'',sErr:''}); this.save(ns); }
  deleteSarnat(i){ if(this.state.sDelIdx!==i){ this.setState({sDelIdx:i}); return; }
    const log=(this.state.sarnatLog||[]).filter((_,j)=>j!==i); const next=log.length?log[log.length-1].t+this.reminderInterval():0;
    const ns={...this.state,sarnatLog:log,nextSarnat:next}; this.setState({sarnatLog:log,nextSarnat:next,sDelIdx:null,sEditIdx:null}); this.save(ns); }
  snoozeSarnat(){ const next=Date.now()+this.reminderInterval(); const ns={...this.state,nextSarnat:next}; this.setState({nextSarnat:next}); this.save(ns); }
  clearSarnatReminder(){ const ns={...this.state,nextSarnat:0}; this.setState({nextSarnat:0}); this.save(ns); }

  // ---- Per-baby list edits: the standard list (this.data) is never changed; edits live on the patient record ----
  BUILD = 'demo-v6';
  sections(){
    const st=this.state, c=this.cuBase(), cx=this.ctxOf(), vals=st.vals||{};
    const g35=[st.path,st.listId,cx.ga,cx.bw,cx.breech,cx.intubated,JSON.stringify((vals.gh_linesused||{}).v||'')].join('|');
    if(this._secSrc===c&&this._secG===g35&&this._secB===this.listBase()&&this._secOut) return this._secOut;
    const mod=c.mod||{}, hide=c.hide||{}, add=c.add||[];
    const LB=this.listBase(); this._secB=LB;
    const base=LB.concat((c.secs||[]).map((s,i)=>({id:s.id,n:LB.length+i+1,title:s.title,window:'Added for this baby',items:[],custom:true})));
    const out=base.map(sec=>{ const items=[], hidden=[];
      sec.items.forEach(it=>{ if(it.showIf&&!this.cond(it.showIf,cx)) return;
        if(it.needs){ const vv=(vals[it.needs.item]||{}).v; if(!(Array.isArray(vv)&&vv.indexOf(it.needs.has)>=0)) return; }
        if(hide[it.id]){ hidden.push(it); return; } const e=mod[it.id];
        items.push(e?{...it,label:e.label!=null?e.label:it.label,critical:e.critical!=null?!!e.critical:!!it.critical,edited:true,orig:it}:it); });
      add.forEach(a=>{ if(a.sec===sec.id) items.push({id:a.id,label:a.label,critical:!!a.critical,added:true}); });
      return {...sec,items,hidden,customized:!!(sec.custom||hidden.length||items.some(it=>it.edited||it.added))}; });
    this._secSrc=c; this._secG=g35; this._secOut=out; return out;
  }
  // latest edits, even when two edits land before the state object refreshes (blur → click)
  cuBase(){ const s=this.state.custom; return (this._cuNew&&this._cuFrom===s)?this._cuNew:(s||{}); }
  cu(){ const c=this.cuBase(); return {add:(c.add||[]).slice(),mod:{...(c.mod||{})},hide:{...(c.hide||{})},secs:(c.secs||[]).slice()}; }
  setCustom(c,extra){ this._cuFrom=this.state.custom; this._cuNew=c; const patch={custom:c,...(extra||{})}; const ns={...this.state,...patch}; this.setState(patch); this.save(ns); }
  nowMs(){ return Date.now()+(this.tOff||0); }
  uid(p){ return p+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36); }
  secOf(id){ return this.sections().find(s=>s.id===id); }
  dropDraft(key,id){ this.setState(s=>{ const d={...(s[key]||{})}; delete d[id]; return {[key]:d}; }); }
  toggleEdit(secId){ this.setState({editSec:this.state.editSec===secId?null:secId,resetSec:null,delCard:null}); }
  addItem(secId){
    const txt=String((this.state.addDraft||{})[secId]||'').trim().slice(0,300); const sec=this.secOf(secId); if(!txt||!sec) return;
    const c=this.cu(), id=this.uid('u'); c.add.push({id,sec:secId,label:txt,critical:false,t:this.nowMs()});
    this.dropDraft('addDraft',secId); this.setCustom(c); this.logEdit('add_item',sec,{id,to:txt,std:false});
  }
  onItemKey(id,e){ if(!e) return;
    if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault&&e.preventDefault(); try{ e.target.blur(); }catch(_){} }
    if(e.key==='Escape'){ this._skipCommit=id; this.dropDraft('itemDraft',id); try{ e.target.blur(); }catch(_){} } }
  commitItemEdit(secId,id){
    if(this._skipCommit===id){ this._skipCommit=null; return; }
    const d=(this.state.itemDraft||{})[id]; if(d==null) return; this.dropDraft('itemDraft',id);
    const txt=String(d).trim().slice(0,300); const sec=this.secOf(secId), it=sec&&sec.items.find(x=>x.id===id); if(!it||!txt||txt===it.label) return;
    const c=this.cu();
    if(it.added) c.add=c.add.map(a=>a.id===id?{...a,label:txt}:a);
    else { const o=it.orig||it, m={...(c.mod[id]||{})}; if(txt===o.label) delete m.label; else m.label=txt; if(Object.keys(m).length) c.mod[id]=m; else delete c.mod[id]; }
    this.setCustom(c); this.logEdit('edit_item',sec,{id,from:it.label,to:txt,std:!it.added});
  }
  toggleCritical(secId,id){
    const sec=this.secOf(secId), it=sec&&sec.items.find(x=>x.id===id); if(!it) return; const v=!it.critical, c=this.cu();
    if(it.added) c.add=c.add.map(a=>a.id===id?{...a,critical:v}:a);
    else { const o=it.orig||it, m={...(c.mod[id]||{})}; if(v===!!o.critical) delete m.critical; else m.critical=v; if(Object.keys(m).length) c.mod[id]=m; else delete c.mod[id]; }
    this.setCustom(c); this.logEdit(v?'flag_critical':'unflag_critical',sec,{id,from:it.label,std:!it.added});
  }
  restoreItemText(secId,id){ const sec=this.secOf(secId), it=sec&&sec.items.find(x=>x.id===id); if(!it||!it.orig) return; const c=this.cu(); delete c.mod[id];
    this.dropDraft('itemDraft',id); this.setCustom(c); this.logEdit('restore_wording',sec,{id,from:it.label,to:it.orig.label,std:true}); }
  removeItem(secId,id){
    const sec=this.secOf(secId), it=sec&&sec.items.find(x=>x.id===id); if(!it) return; const c=this.cu();
    if(it.added) c.add=c.add.filter(a=>a.id!==id); else { c.hide[id]=this.nowMs(); delete c.mod[id]; }
    this.dropDraft('itemDraft',id); this.setCustom(c); this.logEdit('remove_item',sec,{id,from:(it.orig||it).label,std:!it.added});
  }
  restoreItem(secId,id){ const sec=this.secOf(secId), h=sec&&(sec.hidden||[]).find(x=>x.id===id); if(!h) return; const c=this.cu(); delete c.hide[id];
    this.setCustom(c); this.logEdit('restore_item',sec,{id,to:h.label,std:true}); }
  resetSec(secId){
    if(this.state.resetSec!==secId){ this.setState({resetSec:secId}); return; }
    const sec=this.secOf(secId); if(!sec) return; const c=this.cu(); const base=this.listBase().find(s=>s.id===secId);
    const n=c.add.filter(a=>a.sec===secId).length+(sec.hidden||[]).length+sec.items.filter(it=>it.edited).length;
    c.add=c.add.filter(a=>a.sec!==secId); if(base) base.items.forEach(it=>{ delete c.mod[it.id]; delete c.hide[it.id]; });
    this.setCustom(c,{resetSec:null}); this.logEdit('restore_card',sec,{from:n+' change'+(n===1?'':'s')+' cleared',std:true});
  }
  addCard(){
    const title=String(this.state.newCard||'').trim().slice(0,80); if(!title) return; const c=this.cu(), id=this.uid('c'); c.secs.push({id,title,t:this.nowMs()});
    const expanded={...this.state.expanded,[id]:true};
    this.setCustom(c,{expanded,newCard:''}); this.logEdit('add_card',{id,title,custom:true},{to:title,std:false});
  }
  renameCard(secId){
    const d=(this.state.titleDraft||{})[secId]; if(d==null) return; this.dropDraft('titleDraft',secId);
    const title=String(d).trim().slice(0,80); const sec=this.secOf(secId); if(!sec||!sec.custom||!title||title===sec.title) return;
    const c=this.cu(); c.secs=c.secs.map(s=>s.id===secId?{...s,title}:s); this.setCustom(c); this.logEdit('rename_card',{...sec,title},{from:sec.title,to:title,std:false});
  }
  removeCard(secId){
    if(this.state.delCard!==secId){ this.setState({delCard:secId}); return; }
    const sec=this.secOf(secId); if(!sec||!sec.custom) return; const c=this.cu();
    const lost=c.add.filter(a=>a.sec===secId).map(a=>a.label); c.secs=c.secs.filter(s=>s.id!==secId); c.add=c.add.filter(a=>a.sec!==secId);
    this.setCustom(c,{delCard:null,editSec:null}); this.logEdit('remove_card',sec,{from:sec.title+(lost.length?' — items: '+lost.join(' | '):''),std:false});
  }
  // ---- Site lists: each new baby starts from a snapshot of its site's list ----
  listBase(){ const s=this.state.listSnap; if(Array.isArray(s)&&s.length) return s; return this.LISTS[this.state.listId]||(this.isGh()?this.LISTS.gh:this.data); }
  isLead(){ return !!(this.auth&&this.auth.role==='center'&&this.auth.lead); }
  cleanSnap(secs){ return (Array.isArray(secs)&&secs.length)?secs.map(s=>{ const o={...s,items:(s.items||[]).map(it=>{ const x={...it}; delete x.src; delete x.ed; return x; })}; delete o.src; delete o.ed; return o; }):null; }
  async fetchList(list,c){
    if(!c||!this.auth) return null;
    try{ const ctl=(typeof AbortController!=='undefined')?new AbortController():null; const tm=setTimeout(()=>{ try{ ctl&&ctl.abort(); }catch(_){} },4000);
      const r=await this.api('/api/lists?list='+list+'&center='+encodeURIComponent(c),ctl?{signal:ctl.signal}:{}); clearTimeout(tm);
      return r.ok?await r.json():null; }catch(e){ return null; }
  }
  // Which list a Golden Hour baby gets: the site's small-baby list (if the site uses one) for ≤ 27 6/7 wk or ≤ 1000 g, otherwise the shared list.
  async pickList(path,c,small){
    if(path==='gh'&&small){ const j=await this.fetchList('ghsmall',c); if(j&&j.enabled) return {listId:'ghsmall',snap:this.cleanSnap(j.sections)}; }
    const j=await this.fetchList(path,c); return {listId:path,snap:j?this.cleanSnap(j.sections):null};
  }
  async admitWithList(){
    if(this._admitting) return;
    const plan=this.admitPlan();
    if(!plan.path){ this.setState({admitErr:'Enter the gestational age or birth weight — or choose a pathway.'}); return; }
    this._admitting=true; this._snapFor=null;
    const c=this.myCenter()||this.state.admitCenter;
    try{ const pk=await this.pickList(plan.path,c,plan.small); this._pathFor=plan.path; this._listFor=pk.listId; this._snapFor=pk.snap;
      this.admit(); }finally{ this._snapFor=null; this._pathFor=null; this._listFor=null; this._admitting=false; }
  }
  admitPlan(){ const st=this.state; const gaP=this.parseGA(st.admitGa), bwP=this.parseBW(st.admitBw);
    const ga=(gaP&&!gaP.err)?gaP:null, kg=(bwP&&!bwP.err)?parseFloat(bwP.kg):NaN; const auto=this.routeFor(ga,kg);
    const path=st.admitPath||(auto?auto.path:''); return {path,auto,small:path==='gh'&&this.isSmall(ga,kg),ga,kg}; }
  // ---- Pathways: GA and weight pick HIE-NeuroSafe or Golden Hour; one tap overrides ----
  isGh(st){ return ((st||this.state).path)==='gh'; }
  routeFor(ga,kg){
    const gw=ga?Number(ga.w)+Number(ga.d||0)/7:null, gt=ga?ga.w+'+'+(ga.d||0)+' wk':'', wt=isFinite(kg)?Math.round(kg*1000)+' g':'';
    if(gw!=null){ if(gw<35) return {path:'gh',why:gt+' — under 35 weeks → Golden Hour'};
      if(isFinite(kg)&&kg<1.8) return {path:'gh',why:gt+' but '+wt+' — under the 1800 g cooling threshold → Golden Hour'};
      return {path:'hie',why:gt+(wt?' · '+wt:'')+' → HIE-NeuroSafe'}; }
    if(isFinite(kg)) return kg<1.8?{path:'gh',why:wt+' — under 1800 g → Golden Hour (add GA to confirm)'}:{path:'hie',why:wt+' → HIE-NeuroSafe (add GA to confirm)'};
    return null; }
  isSmall(ga,kg){ const gw=ga?Number(ga.w)+Number(ga.d||0)/7:null; return (gw!=null&&gw<28)||(isFinite(kg)&&kg<=1.0); }
  ctxOf(st){ st=st||this.state; const g=st.ga||{}; const w=parseFloat(g.w); const ga=isFinite(w)?w+(parseFloat(g.d)||0)/7:null; const kg=parseFloat(st.bw); const bw=isFinite(kg)?Math.round(kg*1000):null;
    const v=st.vals||{}, val=(id)=>(v[id]||{}).v||'', resp=val('gh_resp'), air=val('rs_airway'), sup=val('rs_support');
    return {ga,bw,breech:!!st.breech,intubated:air==='Intubated'||sup==='Jet'||sup==='Conventional vent'||resp==='ETT / conv vent'||resp==='HFOV',ga35:ga!=null&&ga>=35&&ga<36}; }
  // "ga<32 | bw<1500", "ga>=30 & bw<1500", "breech", "intubated", "ga35" — unknown GA / weight never matches
  cond(expr,c){ if(!expr) return true; return String(expr).split('|').some(alt=>alt.split('&').every(a=>{ a=a.trim();
    if(a==='breech'||a==='intubated'||a==='ga35') return !!c[a];
    const m=a.match(/^(ga|bw)\s*(<=|>=|<|>)\s*([\d.]+)$/); if(!m) return false; const x=c[m[1]]; if(x==null) return false; const y=parseFloat(m[3]);
    return m[2]==='<'?x<y:(m[2]==='<='?x<=y:(m[2]==='>'?x>y:x>=y)); })); }
  variantOf(it,c){ return it.variants?(it.variants.find(v=>this.cond(v.if,c))||null):null; }
  async switchPath(){
    if(!this.state.switchArm){ this.setState({switchArm:true}); clearTimeout(this._swT); this._swT=setTimeout(()=>this.setState({switchArm:false}),4000); return; }
    const st=this.state, to=st.path==='gh'?'hie':'gh', c=st.center||this.myCenter(), cx=this.ctxOf();
    const small=to==='gh'&&((cx.ga!=null&&cx.ga<28)||(cx.bw!=null&&cx.bw<=1000));
    const snaps={...(st.snaps||{})}; snaps[st.listId]=st.listSnap||null;
    let listId=to, snap=null;
    if(small&&c){ const j=await this.fetchList('ghsmall',c); if(j&&j.enabled){ listId='ghsmall'; snap=snaps.ghsmall||this.cleanSnap(j.sections); } }
    if(!snap){ snap=snaps[listId]||null; if(!snap&&c){ const j=await this.fetchList(listId,c); snap=j?this.cleanSnap(j.sections):null; } }
    const base=snap||this.LISTS[listId]; const expanded={...(st.expanded||{})}; base.filter(x=>!x.before&&!x.after).slice(0,2).forEach(x=>{ expanded[x.id]=true; });
    const patch={path:to,listId,listSnap:snap,snaps,expanded,order:base.map(x=>x.id),switchArm:false,ed:null};
    this.setState(patch); this.save({...this.state,...patch}); try{ window.scrollTo(0,0); }catch(_){}
  }
  async loadSiteInfo(){
    const c=this.myCenter(); if(!c||!this.auth){ if(this.state.siteInfo) this.setState({siteInfo:null}); return; }
    try{ let pending=0, req=0; for(const l of ['hie','gh','ghsmall']){ const r=await this.api('/api/lists?list='+l+'&center='+encodeURIComponent(c)); if(!r.ok) continue; const j=await r.json(); if(j.enabled===false) continue;
        pending+=j.pending||0; req+=(j.updates||[]).filter(u=>u.required&&u.at>Date.now()-7*86400000).length; }
      this.setState({siteInfo:{center:c,pending,req}}); }catch(e){}
  }
  async promoteCard(secId){
    const st=this.state, c=this.myCenter()||st.center, sec=this.secOf(secId); if(!c||!sec) return;
    if(st.promo&&st.promo.sec===secId&&st.promo.state==='saving') return;
    const cu=this.cuBase(), ops=[];
    if(sec.custom) ops.push({t:'add_card',id:sec.id,title:sec.title});
    (cu.add||[]).filter(a=>a.sec===secId).forEach(a=>ops.push({t:'add_item',card:secId,label:a.label,critical:!!a.critical}));
    sec.items.forEach(it=>{ const m=(cu.mod||{})[it.id]; if(m&&!it.added){ const o={t:'edit_item',id:it.id}; if(m.label!=null)o.label=m.label; if(m.critical!=null)o.critical=!!m.critical; ops.push(o); } });
    (sec.hidden||[]).forEach(h=>ops.push({t:'remove_item',id:h.id}));
    if(!ops.length) return;
    this.setState({promo:{sec:secId,state:'saving'}});
    try{ const r=await this.api('/api/lists',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'siteOps',list:st.listId||'hie',center:c,ops})});
      let j={}; try{ j=await r.json(); }catch(_){} if(!r.ok) throw new Error(j.error||'Could not save to the site list.');
      this.setState({promo:{sec:secId,state:'done',text:'Saved to the '+c+' '+(this.LISTS[st.listId]&&st.listId!=='hie'?(st.listId==='ghsmall'?'small-baby':'Golden Hour')+' ':'')+'site list ('+ops.length+' change'+(ops.length===1?'':'s')+'). New admissions at '+c+' start with it; this baby keeps its own copy.'}});
      this.logEdit('save_to_site_list',sec,{to:ops.length+' change'+(ops.length===1?'':'s')+' saved to the '+c+' site list',std:false});
    }catch(e){ this.setState({promo:{sec:secId,state:'err',text:e.message||'Could not save to the site list.'}}); }
  }
  // ---- Golden Hour values: temperature (typed °F or °C, stored °C), glucose, numbers, choices, text, times ----
  units(){ return this.state.listId==='ghsmall'?'F':'C'; }
  cToF(c){ return c*9/5+32; }
  parseTempIn(v,room){ const n=parseFloat(String(v).replace(',','.')); if(!isFinite(n)) return {err:true};
    const c=n>=50?(n-32)*5/9:n; if(room?(c<10||c>40):(c<30||c>42.5)) return {err:true}; return {v:Math.round(c*100)/100}; }
  fmtT(c,short){ if(c==null||!isFinite(c)) return '—'; const f=this.cToF(c);
    if(short) return this.units()==='F'?f.toFixed(1)+'°F':c.toFixed(1)+'°C';
    return this.units()==='F'?f.toFixed(1)+' °F ('+c.toFixed(1)+' °C)':c.toFixed(1)+' °C ('+f.toFixed(1)+' °F)'; }
  tempGoal(c){ return c<36.5?'low':(c>37.5?'high':'ok'); }
  parseCap(it,raw){ const s=String(raw==null?'':raw).trim(); if(!s) return {v:null};
    const cap=it.cap;
    if(cap==='temp'||cap==='roomtemp'){ const r=this.parseTempIn(s,cap==='roomtemp'); return r.err?{err:cap==='roomtemp'?'Room temperature: enter °F (77) or °C (25)':'Temperature: enter °F (98.2) or °C (36.8)'}:r; }
    if(cap==='glu'){ const n=parseFloat(s); return (isFinite(n)&&n>=5&&n<=800)?{v:Math.round(n)}:{err:'Glucose: enter mg/dL (5–800)'}; }
    if(cap==='fio2'){ const n=parseFloat(s); return (isFinite(n)&&n>=21&&n<=100)?{v:Math.round(n)}:{err:'FiO₂: enter 21–100 %'}; }
    if(cap==='num'){ const n=parseFloat(s); return (isFinite(n)&&n>=0&&n<100000)?{v:n}:{err:'Enter a number'}; }
    return {v:s.slice(0,300)}; }
  valText(it,v){ if(v==null||v==='') return ''; const cap=it.cap;
    if(cap==='temp'||cap==='roomtemp') return this.fmtT(v,cap==='roomtemp'?false:false);
    if(cap==='glu') return v+' mg/dL'; if(cap==='fio2') return 'FiO₂ '+v+'%'; if(cap==='num') return v+(it.unit?' '+it.unit:'');
    if(Array.isArray(v)) return v.join(', '); return String(v); }
  valShort(it,v){ if(v==null||v==='') return ''; const cap=it.cap;
    if(cap==='temp'||cap==='roomtemp') return this.fmtT(v,true); if(cap==='glu') return String(v); if(cap==='fio2') return v+'%';
    if(cap==='num') return v+(it.unit?' '+it.unit:''); if(Array.isArray(v)) return v.join(' · '); return String(v).length>22?String(v).slice(0,21)+'…':String(v); }
  draftOf(it){ const d=(this.state.vd||{})[it.id]; if(d!=null) return d; const v=((this.state.vals||{})[it.id]||{}).v; if(v==null) return '';
    if(it.cap==='temp'||it.cap==='roomtemp'){ return this.units()==='F'?this.cToF(v).toFixed(1):String(Math.round(v*10)/10); } return Array.isArray(v)?'':String(v); }
  setVd(id,v){ this.setState(s=>({vd:{...(s.vd||{}),[id]:v},vdErr:{...(s.vdErr||{}),[id]:''}})); }
  commitVd(it){ const d=(this.state.vd||{})[it.id]; if(d==null) return; const r=this.parseCap(it,d);
    if(r.err){ this.setState(s=>({vdErr:{...(s.vdErr||{}),[it.id]:r.err}})); return; }
    this.dropDraft('vd',it.id); const cur=((this.state.vals||{})[it.id]||{}).v; if(r.v===cur||(r.v==null&&cur==null)) return; this.writeVal(it.id,r.v); }
  tapOpt(it,o){ const cur=((this.state.vals||{})[it.id]||{}).v;
    if(it.cap==='multi'){ const a=Array.isArray(cur)?cur.slice():[]; const i=a.indexOf(o); if(i>=0) a.splice(i,1); else a.push(o); this.writeVal(it.id,a); }
    else this.writeVal(it.id,cur===o?null:o); }
  // write one value; an item with a value counts as done at the time it was entered (editable)
  writeVal(id,v,t){ const st=this.state, vals={...(st.vals||{})}, ck={...st.checked};
    if(v==null||v===''||(Array.isArray(v)&&!v.length)){ delete vals[id]; delete ck[id]; } else { vals[id]={v,at:this.nowMs()}; ck[id]=t||ck[id]||this.nowMs(); }
    const e=this.afterCheck(ck,id); this.setState({vals,checked:ck,expanded:e}); this.save({...this.state,vals,checked:ck,expanded:e}); }
  // when a card is finished, fold it and open the next unfinished one
  afterCheck(ck,id){ const e={...this.state.expanded}; const S=this.sections(); const sec=S.find(x=>x.items.some(it=>it.id===id)); if(!sec) return e;
    const req=sec.items.filter(it=>!it.optional&&(!it.lockedBy||ck[it.lockedBy])); if(!(req.length&&req.every(it=>ck[it.id]))) return e;
    e[sec.id]=false; if(!this.isGh()) return e;
    const o=this.currentOrder(), i=o.indexOf(sec.id); for(let k=i+1;k<o.length;k++){ const s2=S.find(x=>x.id===o[k]); if(!s2||s2.after) continue; const r2=s2.items.filter(it=>!it.optional); if(r2.length&&!r2.every(it=>ck[it.id])){ e[s2.id]=true; break; } }
    return e; }
  keepActive(it){ return it.cap==='choice'||it.cap==='multi'||it.cap==='text'; }
  hmToMs(v){ if(!v) return null; const p=String(v).split(':').map(Number); if(p.length<2||!isFinite(p[0])||!isFinite(p[1])) return null;
    const b=this.state.birth, d=new Date(b); d.setHours(p[0],p[1],0,0); let t=d.getTime(); if(t>b+20*3600000) t-=86400000; if(t<b-4*3600000) t+=86400000; return t; }
  setCheckedTime(id,v){ const t=this.hmToMs(v); if(t==null) return; const ck={...this.state.checked,[id]:t}; this.setState({checked:ck}); this.save({...this.state,checked:ck}); }
  uncheck(id){ const ck={...this.state.checked}, vals={...(this.state.vals||{})}; delete ck[id]; delete vals[id]; this.setState({checked:ck,vals}); this.save({...this.state,checked:ck,vals}); }
  checkNow(id){ const S=this.sections(); for(const sec of S){ const it=sec.items.find(x=>x.id===id); if(it){ if(!this.state.checked[id]) this.toggleItem(it,sec); return; } } }
  setRoleF(r){ const v=this.state.roleF===r?'':r; this.setState({roleF:v}); try{ localStorage.setItem('hactt_role_v1',v); }catch(_){} }
  itemById(id){ for(const sec of this.sections()){ const it=sec.items.find(x=>x.id===id); if(it) return {it,sec}; } return null; }

  // ---- Team cooling decision: a log on the timeline. "Not cooling" starts hourly RN neuro checks until the 6-h mark ----
  // coolDecs = [{ d:'cool'|'nocool', t:decided (ms), at:logged (ms), checks:{ slotIndex:{ t:done (ms), res:'ok'|'chg' } } }], kept sorted by t.
  // Slots run every hour from the decision while ≤ 6 h of life; a last one at the 6-h mark is added when the hourly series ends ≥ 30 min before it.
  coolHrs(){ return (this.props && this.props.coolingWindowHours)||6; }
  NC_TODO = 'Alertness · tone · suck · Moro · pupils · breathing · seizure-like movements';
  decList(st){ st=st||this.state; return Array.isArray(st.coolDecs)?st.coolDecs:[]; }
  curDec(st){ const l=this.decList(st); return l.length?{...l[l.length-1],idx:l.length-1}:null; }
  decName(d){ return d==='cool'?'Cooling candidate':'Not cooling'; }
  ncSlots(dec){ if(!dec||dec.d!=='nocool') return []; const H=3600000, end=this.state.birth+this.coolHrs()*H, due=[];
    for(let t=dec.t+H; t<=end+60000; t+=H) due.push(t);
    const last=due.length?due[due.length-1]:dec.t; if(end-last>=30*60000) due.push(end);
    return due.map((d,k)=>{ const c=(dec.checks||{})[k]; return {k,due:d,final:Math.abs(d-end)<=60000,done:(c&&typeof c.t==='number')?c:null}; }); }
  // status of the current "not cooling" series at time `now` — each slot is soon (10 min ahead), overdue until the next one comes up, then missed
  ncModel(now){ const dec=this.curDec(); if(!dec||dec.d!=='nocool') return null; const end=this.state.birth+this.coolHrs()*3600000, SOON=10*60000;
    const raw=this.ncSlots(dec);
    const slots=raw.map((s,i)=>{ const wEnd=i+1<raw.length?raw[i+1].due-SOON:end+3600000; const state=s.done?'done':(now<s.due-SOON?'upcoming':(now<s.due?'soon':(now<wEnd?'over':'missed'))); return {...s,wEnd,state}; });
    const cur=slots.find(s=>s.state==='soon'||s.state==='over')||null, next=slots.find(s=>s.state==='upcoming')||null;
    return {dec,slots,cur,next,end,n:slots.length,doneN:slots.filter(s=>s.done).length,missedN:slots.filter(s=>s.state==='missed').length,chg:slots.filter(s=>s.done&&s.done.res==='chg'),closed:now>=end+3600000}; }
  decWrite(list,extra){ list=list.slice().sort((a,b)=>a.t-b.t); this.setState({coolDecs:list,...(extra||{})}); this.save({...this.state,coolDecs:list});
    // the patient-list summary is rebuilt on render — save once more after it so the list shows the team decision right away
    const slot=this.slot; setTimeout(()=>{ if(this.slot===slot&&this.state.admitted&&this.state.coolDecs===list) this.save(); },120); }
  ncLog(k,t,res){ const list=this.decList().map(e=>({...e})); const i=list.length-1; if(i<0||list[i].d!=='nocool') return;
    list[i].checks={...(list[i].checks||{}),[k]:{t:t||this.nowMs(),res:res==='chg'?'chg':'ok'}}; this.decWrite(list); if(!(this.state.ncAck||{})[list[i].at]) this.ackNc(list[i].at); }
  ncUnlog(k){ const list=this.decList().map(e=>({...e})); const i=list.length-1; if(i<0) return; const c={...(list[i].checks||{})}; delete c[k]; list[i].checks=c; this.decWrite(list); }
  // one tap: log the check that is due now (or the next one, if none is due yet)
  ncDoneNow(res){ const nc=this.ncModel(this.nowMs()); if(!nc) return; const s=nc.cur||nc.next; if(s) this.ncLog(s.k,this.nowMs(),res); }
  ncLocal(){ try{ return JSON.parse(localStorage.getItem('hactt_nc_v1'))||{}; }catch(_){ return {}; } }
  ncPersist(patch){ try{ const o={...this.ncLocal(),...patch}, cut=Date.now()-2*86400000; ['hide','ack'].forEach(k=>{ const m=o[k]||{}; Object.keys(m).forEach(x=>{ if(!(m[x]>cut)) delete m[x]; }); o[k]=m; }); localStorage.setItem('hactt_nc_v1',JSON.stringify(o)); }catch(_){} }
  ncHideSlot(key){ const h={...(this.state.ncHide||{}),[key]:Date.now()}, at=String(key).split('_')[0], a={...(this.state.ncAck||{}),[at]:Date.now()}; this.setState({ncHide:h,ncAck:a}); this.ncPersist({hide:h,ack:a}); }
  ackNc(at){ const a={...(this.state.ncAck||{}),[at]:Date.now()}; this.setState({ncAck:a}); this.ncPersist({ack:a}); }

  // ---- Header timeline editor: tap any event to change it right there ----
  edAnchor(ev){ try{ const tg=ev&&ev.currentTarget; const r=tg.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.bottom,top:r.top}; }catch(_){ return {x:200,y:200,top:200}; } }
  openEd(spec,ev){ const st=this.state, a=this.edAnchor(ev), ed={...spec,...a,err:''};
    if(spec.kind==='task'||spec.kind==='val'){ const f=this.itemById(spec.id); if(!f){ return; } ed.title=f.it.label; ed.time=st.checked[spec.id]?this.clock(st.checked[spec.id]):this.nowHM(); ed.val=this.draftOf({...f.it,id:spec.id}); if(spec.kind==='val'&&!f.it.cap) ed.kind='task'; }
    if(spec.kind==='gas'){ const g=spec.src==='baby'?(st.babyGases||[])[spec.idx]:st[spec.src]; if(spec.isNew||!g){ ed.isNew=true; ed.src=spec.src||this.nextSrc(this.gasStore('live')); ed.type='art'; ed.time=this.nowHM(); ed.ph=''; ed.pco2=''; ed.beMag=''; ed.bePos=false; }
      else { const bd=String(g.bd||''); Object.assign(ed,{type:g.type||'art',time:g.time||'',ph:g.ph||'',pco2:g.pco2||'',beMag:bd.replace(/^[-+−]/,''),bePos:this.bePos(g)}); } }
    if(spec.kind==='sar'){ const l=(st.sarnatLog||[])[spec.idx]; if(spec.isNew||!l){ ed.isNew=true; ed.sel={}; ed.time=this.nowHM(); } else { ed.sel={...(l.sel||{})}; ed.time=this.clock(l.t); } }
    if(spec.kind==='dec'){ const e=this.decList()[spec.idx]; if(spec.isNew||!e){ const cur=this.curDec(); ed.isNew=true; ed.d=spec.d||(cur?(cur.d==='cool'?'nocool':'cool'):''); ed.time=this.nowHM(); } else { ed.d=e.d; ed.time=this.clock(e.t); } }
    if(spec.kind==='nc'){ const nc=this.ncModel(this.nowMs()); if(!nc){ return; } let s=spec.k!=null?nc.slots.find(x=>x.k===spec.k):(nc.cur||nc.next);
      if(!s){ this.setState({ed:{kind:'msg',...a,title:nc.n?'Every hourly neuro check for this decision is logged — tap a check on the timeline to change one.':'No hourly checks are scheduled — the decision was logged after the '+this.coolHrs()+'-hour mark.'},tip:null}); return; }
      ed.k=s.k; ed.res=s.done?s.done.res:(spec.res||'ok'); ed.time=s.done?this.clock(s.done.t):this.nowHM(); }
    this.setState({ed,tip:null}); }
  quickAdd(kind,ev){ const st=this.state;
    if(kind==='gas'){ this.openEd({kind:'gas',isNew:true},ev); return; } if(kind==='sar'){ this.openEd({kind:'sar',isNew:true},ev); return; }
    if(kind==='dec'){ this.openEd({kind:'dec',isNew:true},ev); return; } if(kind==='nc'){ this.openEd({kind:'nc'},ev); return; }
    const caps=kind==='temp'?['temp']:['glu']; let pick=null; this.sections().forEach(sec=>{ if(sec.after) return; sec.items.forEach(it=>{ if(!pick&&caps.includes(it.cap)&&((st.vals||{})[it.id]||{}).v==null) pick=it; }); });
    if(!pick){ this.setState({ed:{kind:'msg',...this.edAnchor(ev),title:'Every '+(kind==='temp'?'temperature':'glucose')+' on this list has a value — tap a dot on the timeline to change one.'}}); return; }
    this.openEd({kind:'val',id:pick.id},ev); }
  closeEd(){ if(this.state.ed) this.setState({ed:null}); }
  edSet(patch){ this.setState(s=>({ed:s.ed?{...s.ed,err:'',...patch}:null})); } // any change clears the error; a patch that sets one shows it
  edSave(){ const st=this.state, ed=st.ed; if(!ed) return;
    if(ed.kind==='task'){ const t=this.hmToMs(ed.time); if(t==null){ this.edSet({err:'Enter a time'}); return; } const ck={...st.checked,[ed.id]:t}; const e=this.afterCheck(ck,ed.id); this.setState({checked:ck,expanded:e,ed:null}); this.save({...this.state,checked:ck,expanded:e}); return; }
    if(ed.kind==='val'){ const f=this.itemById(ed.id); if(!f) return; const t=this.hmToMs(ed.time); if(t==null){ this.edSet({err:'Enter a time'}); return; }
      if(f.it.cap==='choice'||f.it.cap==='multi'){ const ck={...st.checked,[ed.id]:t}; this.setState({checked:ck,ed:null}); this.save({...this.state,checked:ck}); return; }
      const r=this.parseCap(f.it,ed.val); if(r.err){ this.setState({ed:{...ed,err:r.err}}); return; }
      if(r.v==null){ this.uncheck(ed.id); this.setState({ed:null}); return; }
      this.dropDraft('vd',ed.id); this.writeVal(ed.id,r.v,t); this.setState({ed:null}); return; }
    if(ed.kind==='gas'){ const ph=ed.ph!==''?this.normPh(ed.ph):null, pco2=ed.pco2!==''?parseFloat(ed.pco2):null, be=ed.beMag!==''?parseFloat(ed.beMag)*(ed.bePos?1:-1):null;
      if(ph==null&&be==null){ this.edSet({err:'Enter at least a pH or a base excess.'}); return; }
      if(ph!=null&&(ph<6.5||ph>7.8)){ this.edSet({err:'pH '+ph+' is outside 6.50–7.80 — check the value.'}); return; }
      if(pco2!=null&&(!isFinite(pco2)||pco2<10||pco2>160)){ this.edSet({err:'pCO₂ is outside 10–160 mmHg — check the value.'}); return; }
      if(be!=null&&(!isFinite(be)||Math.abs(be)>35)){ this.edSet({err:'Base excess looks out of range — check the value.'}); return; }
      const g={ph:ph!=null?ph.toFixed(2):'',pco2:pco2!=null?String(pco2):'',bd:be!=null?String(be):'',bdPos:!!ed.bePos,t:true}; const store=this.gasStore('live');
      if(ed.src==='baby'){ g.type=ed.type||'art'; g.time=ed.time||this.nowHM(); const arr=store.baby.slice(); if(!ed.isNew&&arr[ed.idx]) arr[ed.idx]=g; else arr.push(g); store.baby=arr; } else store[ed.src]=g;
      this.gasWrite('live',store); this.setState({ed:null}); return; }
    if(ed.kind==='sar'){ const sel=ed.sel||{}; if(this.sarnatDef.some(r=>sel[r.k]==null)){ this.edSet({err:'Score all 11 signs to save.'}); return; }
      const t=this.hmToMs(ed.time); if(t==null){ this.edSet({err:'Enter the time performed'}); return; }
      const score=this.sarnatDef.reduce((a,r)=>a+r.opts[sel[r.k]][1],0), entry={score,hol:Math.round((t-st.birth)/360000)/10,t,sel:{...sel}};
      const log=(st.sarnatLog||[]).slice(); if(!ed.isNew&&log[ed.idx]) log[ed.idx]=entry; else log.push(entry); log.sort((x,y)=>x.t-y.t);
      const next=log[log.length-1].t+this.reminderInterval(); this.setState({sarnatLog:log,nextSarnat:next,ed:null}); this.save({...this.state,sarnatLog:log,nextSarnat:next}); return; }
    if(ed.kind==='dec'||ed.kind==='nc'){ const t=this.hmToMs(ed.time), now=this.nowMs();
      if(t==null){ this.edSet({err:'Enter a time'}); return; }
      if(t<st.birth-60000){ this.edSet({err:'That time is before birth ('+this.clock(st.birth)+').'}); return; }
      if(t>now+5*60000){ this.edSet({err:'That time is in the future.'}); return; }
      if(ed.kind==='dec'){ if(ed.d!=='cool'&&ed.d!=='nocool'){ this.edSet({err:'Choose cooling candidate or not cooling.'}); return; }
        const list=this.decList().map(e=>({...e}));
        if(ed.isNew||!list[ed.idx]) list.push({d:ed.d,t,at:now,checks:{}}); else list[ed.idx]={...list[ed.idx],d:ed.d,t};
        this.decWrite(list,{ed:null}); return; }
      this.ncLog(ed.k,t,ed.res); this.setState({ed:null}); return; }
    this.setState({ed:null}); }
  edDelete(){ const st=this.state, ed=st.ed; if(!ed) return; if(!ed.delArm){ this.setState({ed:{...ed,delArm:true}}); return; }
    if(ed.kind==='task'||ed.kind==='val') this.uncheck(ed.id);
    if(ed.kind==='gas'&&!ed.isNew) this.gasRemove('live',ed.src,ed.idx);
    if(ed.kind==='sar'&&!ed.isNew){ const log=(st.sarnatLog||[]).filter((_,j)=>j!==ed.idx); const next=log.length?log[log.length-1].t+this.reminderInterval():0; this.setState({sarnatLog:log,nextSarnat:next}); this.save({...this.state,sarnatLog:log,nextSarnat:next}); }
    if(ed.kind==='dec'&&!ed.isNew){ this.decWrite(this.decList().filter((_,j)=>j!==ed.idx),{ed:null}); return; }
    if(ed.kind==='nc') this.ncUnlog(ed.k);
    this.setState({ed:null}); }
  edView(){ const st=this.state, ed=st.ed, self=this; if(!ed) return {edOpen:false};
    const vw=(typeof window!=='undefined'?window.innerWidth:1000), vh=(typeof window!=='undefined'?window.innerHeight:800);
    const W=Math.min(ed.kind==='sar'?560:(ed.kind==='dec'||ed.kind==='nc'?380:360),vw-16), H=ed.kind==='sar'?Math.min(620,vh-24):(ed.kind==='gas'?330:(ed.kind==='dec'||ed.kind==='nc'?320:250));
    let top=ed.y+10; if(top+H>vh-8) top=Math.max(8,ed.top-10-H); if(top<8) top=8;
    const box={position:'fixed',left:Math.max(8,Math.min(vw-W-8,ed.x-W/2))+'px',top:top+'px',width:W+'px',maxHeight:(vh-16)+'px',overflowY:'auto',zIndex:90,background:'#fdfbf7',color:'#2c2825',border:'1px solid #d8cdbb',borderRadius:'14px',padding:'13px 14px',boxShadow:'0 18px 44px -14px rgba(44,40,37,.45)',display:'flex',flexDirection:'column',gap:'9px'};
    const segA={border:'1px solid #2c2825',background:'#2c2825',color:'#fff',borderRadius:'8px',padding:'7px 11px',fontSize:'12.5px',fontWeight:700,cursor:'pointer'}, segI={border:'1px solid #e0d6c5',background:'#fff',color:'#4a443d',borderRadius:'8px',padding:'7px 11px',fontSize:'12.5px',fontWeight:600,cursor:'pointer'};
    const v={edOpen:true,edBoxStyle:box,edErr:ed.err||'',edHasErr:!!ed.err,edTitle:ed.title||'',edIsMsg:ed.kind==='msg',edIsTask:ed.kind==='task',edIsVal:ed.kind==='val',edIsGas:ed.kind==='gas',edIsSar:ed.kind==='sar',
      edTime:ed.time||'',onEdTime:(e)=>self.edSet({time:e.target.value}),onEdSave:()=>self.edSave(),onEdClose:()=>self.closeEd(),onEdDelete:()=>self.edDelete(),
      edKey:(e)=>{ if(e&&e.key==='Enter'){ e.preventDefault&&e.preventDefault(); self.edSave(); } if(e&&e.key==='Escape') self.closeEd(); },
      edCanDelete:!ed.isNew&&ed.kind!=='msg',edDelLabel:ed.delArm?'Tap again to confirm':(ed.kind==='task'?'Mark not done':(ed.kind==='val'?'Clear':'Delete')),
      edDelStyle:{border:'1px solid '+(ed.delArm?'#b16a51':'#e0c9bd'),background:ed.delArm?'#b16a51':'#f7ece6',color:ed.delArm?'#fff':'#9c5238',borderRadius:'9px',padding:'8px 12px',fontSize:'12.5px',fontWeight:700,cursor:'pointer'},
      edSaveLabel:ed.isNew?'Add':'Save', edCanSave:ed.kind!=='msg', edShowTime:ed.kind!=='msg'&&!(ed.kind==='gas'&&ed.src!=='baby'), edTimeLabel:ed.kind==='sar'?'Time performed':(ed.kind==='gas'?'Time drawn':(ed.kind==='dec'?'Time decided':(ed.kind==='nc'?'Time done':'Time'))),
      edIsDec:ed.kind==='dec', edIsNc:ed.kind==='nc'};
    if(ed.kind==='dec'){ const list=this.decList(), cur=this.curDec(), e=ed.isNew?null:list[ed.idx], H=3600000;
      v.edTitle=ed.isNew?(cur?'Change the cooling decision':'Log the cooling decision'):('Cooling decision · entry '+(ed.idx+1)+' of '+list.length);
      v.edSub=ed.isNew?(cur?'Adds a new entry — '+this.decName(cur.d).toLowerCase()+' ('+this.clock(cur.t)+') stays on the timeline':'Goes on the timeline · any team member can log it'):('Logged for '+this.clock(e.t)+' · '+this.ageTxt(e.t));
      const segC={...segA,background:'#138a9c',borderColor:'#138a9c'}, segN={...segA,background:'#8a6620',borderColor:'#8a6620'};
      v.edDecOpts=[['cool','Cooling candidate'],['nocool','Not cooling']].map(p=>({label:p[1],onClick:()=>self.edSet({d:p[0]}),style:ed.d===p[0]?(p[0]==='cool'?segC:segN):segI}));
      const t=this.hmToMs(ed.time), coolHrs=this.coolHrs();
      if(ed.d==='nocool'){ const sl=t!=null?this.ncSlots({d:'nocool',t,checks:{}}):[]; v.edDecHint=sl.length?('Starts RN neuro checks every hour until '+coolHrs+' h of life: '+sl.map(s=>this.clock(s.due)).join(' · ')):('Decided after the '+coolHrs+'-hour mark — no hourly checks will be scheduled.'); }
      else if(ed.d==='cool') v.edDecHint='Confirms the baby is a cooling candidate — continue the cooling pathway (target 33.5 °C within '+coolHrs+' h).';
      else v.edDecHint='Choose one.';
      if(e){ const nChk=e.d==='nocool'?Object.keys(e.checks||{}).length:0; v.edDelLabel=ed.delArm?(nChk?'Tap again — also removes '+nChk+' logged check'+(nChk===1?'':'s'):'Tap again to confirm'):'Remove entry'; }
      v.edSaveLabel=ed.isNew?'Log decision':'Save'; }
    if(ed.kind==='nc'){ const nc=this.ncModel(this.nowMs()), s=nc?nc.slots.find(x=>x.k===ed.k):null;
      if(s){ v.edTitle='RN neuro check · due '+this.clock(s.due)+(s.final?' (6-h mark)':''); v.edSub='Check '+(s.k+1)+' of '+nc.n+' · '+this.ageTxt(s.due)+' · not cooling — hourly until '+this.coolHrs()+' h'+(s.done?' · done '+this.clock(s.done.t):'');
        v.edCanDelete=!!s.done; v.edDelLabel=ed.delArm?'Tap again to confirm':'Mark not done'; v.edSaveLabel=s.done?'Save':'Log check'; }
      v.edNcTodo=this.NC_TODO;
      const segOk={...segA,background:'#3f6b52',borderColor:'#3f6b52'}, segChg={...segA,background:'#9c5238',borderColor:'#9c5238'};
      v.edNcOpts=[['ok','No change'],['chg','Change → tell the neonatologist']].map(p=>({label:p[1],onClick:()=>self.edSet({res:p[0]}),style:ed.res===p[0]?(p[0]==='ok'?segOk:segChg):segI}));
      v.edNcHint=ed.res==='chg'?'Flags the change in Do next: repeat the modified Sarnat and reconsider cooling'+(this.nowMs()<this.state.birth+this.coolHrs()*3600000?' — it can still start before '+this.coolHrs()+' h.':'.'):''; v.edHasNcHint=!!v.edNcHint; }
    if(ed.kind==='val'||ed.kind==='task'){ const f=this.itemById(ed.id); if(f){ const it=f.it; v.edTitle=it.label; v.edSub=(f.sec.title||'')+(st.checked[ed.id]?' · done '+this.clock(st.checked[ed.id])+' ('+this.ageTxt(st.checked[ed.id])+')':' · not done yet');
      v.edIsOpts=it.cap==='choice'||it.cap==='multi'; v.edIsEntry=!!it.cap&&!v.edIsOpts; v.edVal=ed.val||''; v.onEdVal=(e)=>self.edSet({val:e.target.value});
      v.edUnit=it.cap==='temp'||it.cap==='roomtemp'?'°F or °C':(it.cap==='glu'?'mg/dL':(it.cap==='fio2'?'%':(it.unit||''))); v.edPlaceholder=it.cap==='temp'?(this.units()==='F'?'98.2':'36.8'):(it.cap==='roomtemp'?(this.units()==='F'?'78':'25.5'):(it.placeholder||''));
      const cur=((st.vals||{})[ed.id]||{}).v; v.edOpts=(it.options||[]).map(o=>{ const on=Array.isArray(cur)?cur.indexOf(o)>=0:cur===o; return {label:o,onClick:()=>self.tapOpt(it,o),style:on?segA:segI}; }); } }
    if(ed.kind==='gas'){ v.edTitle=ed.isNew?'Add a blood gas':({cordArt:'Cord arterial gas',cordVen:'Cord venous gas',baby:'Baby gas '+((ed.idx||0)+1)}[ed.src]);
      v.edSrcs=ed.isNew?[['cordArt','Cord arterial'],['cordVen','Cord venous'],['baby','Baby gas']].map(p=>({label:p[1],onClick:()=>self.edSet({src:p[0]}),style:ed.src===p[0]?segA:segI})):[]; v.edHasSrcs=ed.isNew;
      v.edIsBaby=ed.src==='baby'; v.edTypes=[['art','Art'],['cap','Cap'],['ven','Ven']].map(t=>({label:t[1],onClick:()=>self.edSet({type:t[0]}),style:(ed.type||'art')===t[0]?segA:segI}));
      v.edPh=ed.ph||''; v.onEdPh=(e)=>self.edSet({ph:self.cleanNum(e.target.value)}); v.edPco2=ed.pco2||''; v.onEdPco2=(e)=>self.edSet({pco2:self.cleanNum(e.target.value)});
      v.edBe=ed.beMag||''; v.onEdBe=(e)=>{ let x=String(e.target.value||'').trim().replace('−','-'); let pos=ed.bePos; if(x[0]==='-'){pos=false;x=x.slice(1);} else if(x[0]==='+'){pos=true;x=x.slice(1);} self.edSet({beMag:self.cleanNum(x),bePos:pos}); };
      v.edBeSign=ed.bePos?'+':'−'; v.onEdBeFlip=()=>self.edSet({bePos:!ed.bePos});
      const dr={ph:String(this.normPh(ed.ph)??''),bd:ed.beMag!==''?String((ed.bePos?1:-1)*parseFloat(ed.beMag)):''}; const k=this.gasClass(dr);
      v.edGasClass=k==='A'?'→ Severe acidosis · criterion A':(k==='B'?'→ Moderate acidosis · criterion B':(k==='-'?'→ Does not meet A or B':'')); v.edGasClassStyle={fontSize:'12px',fontWeight:700,color:k==='A'?'#9c5238':(k==='B'?'#8a6620':'#6f665c')}; }
    if(ed.kind==='sar'){ const sel=ed.sel||{}; let tot=0,n=0; const sbOn={border:'1px solid #6b5ea8',background:'#6b5ea8',color:'#fff',borderRadius:'7px',padding:'5px 8px',fontSize:'12px',fontWeight:600,cursor:'pointer',whiteSpace:'nowrap'}, sbOff={border:'1px solid #e0d6c5',background:'#fff',color:'#4a443d',borderRadius:'7px',padding:'5px 8px',fontSize:'12px',fontWeight:500,cursor:'pointer',whiteSpace:'nowrap'};
      const short=(t)=>({'Distal Flexion / Complete Extension':'Distal flex / Full ext','Deviated, Dilated, Non-Reactive':'Dilated / Non-reactive','Breathing Regularly':'Regular','Stupor or Coma':'Stupor / Coma','No Activity':'None','Hyper Alert':'Hyperalert'}[t]||t);
      v.edSarRows=this.sarnatDef.map(r=>{ const i=sel[r.k]; if(i!=null){ tot+=r.opts[i][1]; n++; } return {label:r.label,opts:r.opts.map((o,j)=>({label:short(o[0]),onClick:()=>{ const s2={...(self.state.ed.sel||{})}; if(s2[r.k]===j) delete s2[r.k]; else s2[r.k]=j; self.edSet({sel:s2}); },style:i===j?sbOn:sbOff}))}; });
      const nv=n===this.sarnatDef.length?this.neuroEval(sel):null;
      v.edTitle=ed.isNew?'New modified Sarnat evaluation':'Modified Sarnat evaluation '+(ed.idx+1); v.edSarScore=n?String(tot):'—'; v.edSarNote=n<this.sarnatDef.length?(n+' of '+this.sarnatDef.length+' signs scored'):('Total '+tot+(nv?' · neuro criterion '+(nv.lvl==='met'?'met':(nv.lvl==='disc'?'team discretion':'not met'))+' ('+nv.why+')':'')); }
    return v; }
  ageTxt(t){ const m=Math.max(0,Math.round((t-this.state.birth)/60000)); return m<120?m+' min of life':(Math.floor(m/60)+'h '+this.pad(m%60)+'m of life'); }
  // ---- New versions: open screens update themselves (patient data is on the server, so nothing is lost) ----
  async checkVersion(){
    try{ const r=await fetch('/',{method:'HEAD',cache:'no-store'}); const v=r.headers.get('etag')||r.headers.get('last-modified')||''; if(!v) return;
      if(!this._ver){ this._ver=v; return; } if(v!==this._ver&&!this.state.newVerAt) this.setState({newVerAt:Date.now()}); }catch(e){}
  }
  reloadBlocked(){ let typing=false; try{ const a=document.activeElement; typing=!!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }catch(_){}
    const st=this.state; return typing||!!st.ed||st.resetOpen||st.fbOpen||st.handoffOpen||!!(st.hd&&Object.keys(st.hd).length)||!!(st.gf&&(st.gf.ph||st.gf.pco2||st.gf.beMag)); }
  maybeReload(){ const t=this.state.newVerAt; if(!t||Date.now()-t<30000||this.reloadBlocked()) return; try{ location.reload(); }catch(_){} }

  // ---- Change log: every list edit is queued here and posted to /api/edits (no identifiers) ----
  recTag(){ const s=String(this.slot||''); let h=7; for(let i=0;i<s.length;i++){ h=(Math.imul(h,31)+s.charCodeAt(i))>>>0; } return h.toString(36); }
  logEdit(action,sec,d){
    const st=this.state, t=this.nowMs(); d=d||{};
    const e={t,action,list:st.listId||'hie',cardId:sec?sec.id:'',card:sec?sec.title:'',cardStd:!!(sec&&!sec.custom),itemId:d.id||'',itemStd:!!d.std,from:d.from||'',to:d.to||'',
      center:st.center||'',ageH:Math.round(Math.max(0,(t-st.birth)/360000))/10,rec:this.recTag(),build:this.BUILD,host:(typeof location!=='undefined'?location.host:''),w:(typeof window!=='undefined'?window.innerWidth:0)};
    this.editQ=(this.editQ||[]).concat([e]).slice(-500); this.persistEditQ(); this.flushEdits();
  }
  persistEditQ(){ try{ localStorage.setItem('hactt_editq_v1',JSON.stringify(this.editQ||[])); }catch(e){} }
  async flushEdits(){
    if(this._efl||!this.editQ||!this.editQ.length) return; this._efl=true; const n=Math.min(50,this.editQ.length), batch=this.editQ.slice(0,n);
    if(!this.auth){ this._efl=false; return; } try{ const r=await this.api('/api/edits',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({entries:batch})}); if(!r.ok) throw 0;
      this.editQ=this.editQ.slice(n); this.persistEditQ(); }catch(e){}
    this._efl=false;
  }
  scrollToId(id){ try{ const el=document.getElementById(id); if(!el) return; const hd=document.getElementById('hactt-top'); let off=12;
    if(hd&&el!==hd&&getComputedStyle(hd).position==='sticky') off+=hd.getBoundingClientRect().height;
    window.scrollTo({top:Math.max(0,el.getBoundingClientRect().top+(window.pageYOffset||0)-off),behavior:'smooth'}); }catch(_){} }

  // ---- Navigation from the summary strip ----
  goTo(target){
    let id;
    if(target==='gases'){ this.setState({gasShut:false}); id='hactt-gases'; }
    else if(target==='sarnat'){ this.setState({sarShut:false}); id='hactt-sarnat'; }
    else if(target==='header'){ id='hactt-top'; }
    else if(target==='nc'||target==='verdict'){ id='hactt-'+target; }
    else { const e={...this.state.expanded,[target]:true}; const ns={...this.state,expanded:e}; this.setState({expanded:e}); this.save(ns); id='hactt-sec-'+target; }
    setTimeout(()=>{ try{ this.scrollToId(id); if(target==='header'){ const i=document.getElementById('hactt-bw'); if(i) i.focus(); } if(target==='gases'){ const i=document.getElementById('hactt-gf-ph'); if(i) i.focus({preventScroll:true}); } }catch(_){} },120);
  }
  checkById(id){ const sec=this.sections().find(s=>s.items.some(it=>it.id===id)); if(!sec) return; const item=sec.items.find(it=>it.id===id); this.toggleItem(item,sec); }

  // ---- Neuro criterion from a complete Sarnat selection (mirrors Step 3 wording) ----
  neuroEval(sel){
    if(!sel) return null;
    const mild={loc:[1],moro:[1]}; // hyper-alert and exaggerated Moro are mild-stage signs
    const keys=['spont','posture','extone','trunk','moro','suck','pupils','hr','resp'];
    let n=0; keys.forEach(k=>{ const i=sel[k]; if(i==null) return; const def=this.sarnatDef.find(r=>r.k===k); if(def.opts[i][1]>0 && !(mild[k]&&mild[k].indexOf(i)>=0)) n++; });
    const seiz=sel.seizure===1, dep=sel.loc===2||sel.loc===3;
    if(seiz) return {lvl:'met',why:'seizures'};
    if(dep&&n>=2) return {lvl:'met',why:(sel.loc===3?'stupor/coma':'lethargy')+' + '+n+' moderate/severe signs'};
    if(dep||n>=1) return {lvl:'disc',why:(dep?(sel.loc===3?'stupor/coma':'lethargy')+' + ':'')+n+' moderate/severe sign'+(n===1?'':'s')};
    return {lvl:'none',why:'no moderate/severe signs'};
  }
  clock(t){ const d=new Date(t); return this.pad(d.getHours())+':'+this.pad(d.getMinutes()); }
  hol(t){ return (Math.max(0,(t-this.state.birth)/3600000)).toFixed(1)+' h'; }
  openFeedback(){ this.setState({fbOpen:true,fbState:'',fbErr:''}); }
  closeFeedback(){ this.setState({fbOpen:false}); }
  fbContext(){ const st=this.state; if(!st.admitted) return 'Admit screen (no baby admitted)';
    const h=Math.max(0,((Date.now()+(this.tOff||0))-st.birth)/3600000); return 'Baby admitted · age '+h.toFixed(1)+' h · '+(this._lastVerdict||''); }
  fbMailto(){ const st=this.state; const body=(st.fbText||'')+'\n\n— '+(st.fbName||'anonymous')+(st.fbCtx?('\nContext: '+this.fbContext()):'')+'\nSent from '+location.host+' · '+new Date().toLocaleString();
    return 'mailto:sangoram@gmail.com?subject='+encodeURIComponent('HIE-NeuroSafe feedback')+'&body='+encodeURIComponent(body); }
  async sendFeedback(){
    const st=this.state; const text=String(st.fbText||'').trim();
    if(!text){ this.setState({fbErr:'Write a comment first.'}); return; }
    this.setState({fbState:'sending',fbErr:''});
    const data={'form-name':'feedback','bot-field':'',name:st.fbName||'',comments:text,context:st.fbCtx?this.fbContext():'',page:location.host+' · '+new Date().toISOString()};
    const body=Object.keys(data).map(k=>encodeURIComponent(k)+'='+encodeURIComponent(data[k])).join('&');
    try{ const r=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body}); if(!r.ok) throw 0; this.setState({fbState:'sent',fbText:''}); }
    catch(e){ this.setState({fbState:'failed'}); }
  }
  openHandoff(){ this.setState({handoffOpen:true,hoCopied:0}); }
  closeHandoff(){ this.setState({handoffOpen:false}); }
  copyText(txt,flag){
    const done=()=>{ this.setState({[flag]:Date.now()}); setTimeout(()=>this.setState({[flag]:0}),1800); };
    const fallback=()=>{ const ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); }catch(e){} ta.remove(); done(); };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done,fallback); else fallback();
  }

  currentOrder(){ const st=this.state; const S=this.sections(); let o=(st.order&&st.order.length)?st.order.slice():S.map(s=>s.id); S.forEach(s=>{ if(o.indexOf(s.id)<0)o.push(s.id); }); return o; }
  onGripClick(e){ if(e&&e.stopPropagation)e.stopPropagation(); }
  onGripDragStart(id,e){ this._drag=id; if(e&&e.dataTransfer){ e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain',id); }catch(_){} } }
  onGripDragEnd(){ this._drag=null; }
  rowDragOver(e){ if(e&&e.preventDefault)e.preventDefault(); }
  rowDragEnter(id){ if(!this._drag||this._drag===id)return; const o=this.currentOrder(); const from=o.indexOf(this._drag), to=o.indexOf(id); if(from<0||to<0)return; o.splice(to,0,o.splice(from,1)[0]); const ns={...this.state,order:o}; this.setState({order:o}); this.save(ns); }

  tileBase(){ return {scrollMarginTop:'170px',background:'#fdfbf7',border:'1px solid #e9e1d4',borderRadius:'14px',boxShadow:'0 1px 2px rgba(70,50,25,.05)',overflow:'hidden'}; }

  // ===================== Header timeline: phases, events, measurement tracks, deadlines, the next task at "now" =====================
  // Everything plotted is editable: tap a dot, a label or a value to change it in place.
  tlModel(SEC,now,coolHrs){
    const st=this.state, gh=this.isGh(), ck=st.checked||{}, vals=st.vals||{}, birth=st.birth, self=this, tips={};
    const ageMin=Math.max(0,(now-birth)/60000);
    const decs=gh?[]:this.decList(), nc=gh?null:this.ncModel(now);
    let X, T, ticks=[];
    if(gh){ T=ageMin<=55?60:(ageMin<=85?90:(ageMin<=115?120:Math.min(360,Math.ceil((ageMin+20)/60)*60)));
      X=m=>Math.max(0,Math.min(100,m/T*100)); const step=T<=60?5:(T<=120?10:30), lab=T<=60?10:(T<=120?20:60);
      for(let m=0;m<=T;m+=step) ticks.push([m,m===0?'birth':(m%lab===0?m+'′':''),m%lab===0]); }
    else { const TH=Math.min(24,Math.max(coolHrs,Math.ceil(ageMin/60+0.25))); T=TH*60; const FH=32;
      X=m=>{ const h=Math.max(0,Math.min(TH,m/60)); return h<=1?h*FH:FH+(h-1)/(TH-1)*(100-FH); };
      [[0,'birth'],[10,'10m'],[30,'30m'],[60,'1h']].forEach(t=>ticks.push([t[0],t[1],true])); const stp=TH>12?2:1; for(let h=2;h<=TH;h+=stp) ticks.push([h*60,h+'h',true]); }
    const tickV=ticks.map(t=>({label:t[1],style:{position:'absolute',left:X(t[0])+'%',top:'0',transform:t[0]===0?'none':(X(t[0])>97?'translateX(-100%)':'translateX(-50%)'),fontSize:'10.5px',fontWeight:600,color:'#8a7f70',whiteSpace:'nowrap'},
      lineStyle:{position:'absolute',left:X(t[0])+'%',top:'0',bottom:'0',width:'1px',background:t[2]?'#e6ddd0':'#f1ead5'}}));
    const allItems=[]; SEC.forEach(sec=>sec.items.forEach(it=>allItems.push([it,sec])));
    const minOf=t=>(t-birth)/60000;

    // --- phase bands: one block per deadline group (Golden Hour) or per clinical phase (HIE) ---
    const bands=[];
    if(gh){ const dl=[...new Set(allItems.filter(p=>p[0].deadlineMin&&!p[0].optional&&!p[1].after).map(p=>p[0].deadlineMin))].sort((a,b)=>a-b);
      let prev=0; dl.forEach(d=>{ const its=allItems.filter(p=>p[0].deadlineMin===d&&!p[0].optional&&!p[1].after); const done=its.filter(p=>ck[p[0].id]).length;
        bands.push({a:prev,b:d,label:'By '+d+'′',count:done+'/'+its.length,state:done===its.length?'done':(ageMin>d?'over':(ageMin>prev?'now':'next')),items:its}); prev=d; });
      if(T>prev) bands.push({a:prev,b:T,label:'After the golden hour',count:'',state:ageMin>prev?'now':'next',items:[]}); }
    else { const secItems=id=>{ const s=SEC.find(x=>x.id===id); return s?s.items.map(it=>[it,s]):[]; };
      const defs=[[0,10,'Delivery room','s1'],[10,60,'Screen & decide','s2'],[60,coolHrs*60,'Cooling window','s3'],[coolHrs*60,T,'After '+coolHrs+' h','']];
      defs.forEach(d=>{ if(d[1]<=d[0]) return; const its=d[3]?secItems(d[3]):[]; const done=its.filter(p=>ck[p[0].id]).length;
        bands.push({a:d[0],b:d[1],label:d[2],count:its.length?done+'/'+its.length:'',state:its.length&&done===its.length?'done':(ageMin>d[1]?(its.length?'over':'past'):(ageMin>d[0]?'now':'next')),items:its}); });
      // not cooling: the cooling-window band becomes the hourly neuro-check window
      const cw=bands.find(b=>b.label==='Cooling window'); if(cw&&nc&&nc.n){ const anyOver=nc.slots.some(s=>s.state==='over'||s.state==='missed');
        Object.assign(cw,{label:'Not cooling · neuro checks q1h',count:nc.doneN+'/'+nc.n,state:nc.doneN===nc.n?'done':(anyOver?'over':(ageMin>cw.a?'now':'next')),items:[],tap:()=>self.goTo('nc'),
          tipLines:nc.slots.map(s=>[(s.done?'✓ ':'☐ ')+'Neuro check '+this.clock(s.due)+(s.done?' · done '+this.clock(s.done.t)+(s.done.res==='chg'?' · change':''):(s.state==='missed'?' · missed':(s.state==='over'?' · overdue':''))),!!s.done,s.state==='over'||s.state==='missed'])}); } }
    const BT={done:['#e3efe7','#3f6b52','#cfe0d4'],over:['#f6e2d9','#9c5238','#e6c3b4'],now:['#f8edd5','#7a5a17','#e3c27f'],next:['#f3eee5','#8a7f70','#e6ddd0'],past:['#efe8dc','#8a7f70','#e6ddd0']};
    const bandV=bands.map((b,i)=>{ const l=X(b.a), w=Math.max(0,X(b.b)-X(b.a)), c=BT[b.state]; const key='band_'+i;
      tips[key]={title:b.label+(b.count?' · '+b.count+' done':''),kind:'band',color:c[1],lines:b.tipLines||(b.items.length?b.items.map(p=>[(ck[p[0].id]?'✓ ':'☐ ')+(p[0].timerLabel||p[0].label),!!ck[p[0].id],!ck[p[0].id]&&b.state==='over']):[['No timed tasks',true]])};
      return {label:w>7?b.label:'',count:w>4?b.count:'',onEnter:(ev)=>self.showTip(key,ev),onLeave:()=>self.hideTip(key),onTap:()=>{ if(b.tap){ b.tap(); return; } const p=b.items.find(q=>!ck[q[0].id])||b.items[0]; if(p) self.goTo(p[1].id); },
        style:{position:'absolute',left:'calc('+l+'% + 1px)',width:'calc('+w+'% - 2px)',top:'0',bottom:'0',background:c[0],border:'1px solid '+c[2],borderRadius:'6px',display:'flex',alignItems:'center',gap:'6px',padding:'0 7px',overflow:'hidden',cursor:(b.items.length||b.tap)?'pointer':'default',boxShadow:b.state==='now'?'inset 0 -3px 0 '+c[2]:'none'},
        labelStyle:{fontSize:'11px',fontWeight:700,color:c[1],whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'},countStyle:{fontSize:'10.5px',fontWeight:700,color:c[1],opacity:.8,marginLeft:'auto',whiteSpace:'nowrap'}}; });

    // --- events: tasks with a time (dots + labels, stacked in lanes so labels never overlap) ---
    const evs=[];
    if(gh){ allItems.forEach(p=>{ const it=p[0], t=ck[it.id]; if(typeof t!=='number') return; if(['temp','glu','fio2','roomtemp'].includes(it.cap)) return; if(!(it.ev||it.critical)) return;
        const v=(vals[it.id]||{}).v; const vs=v!=null?this.valShort(it,v):'';
        evs.push({key:'ev_'+it.id,m:minOf(t),label:(it.ev||it.label.split(/[—(·]/)[0].trim().slice(0,22))+(vs&&it.cap!=='multi'?' · '+vs:''),kind:'task',color:it.critical?'#2f5f8a':'#5f8d75',t,open:{kind:it.cap?'val':'task',id:it.id},
          title:it.label,lines:[[(vs?vs+' · ':'')+'done '+this.clock(t)+' · '+this.ageTxt(t),true]].concat(it.deadlineMin?[[(minOf(t)<=it.deadlineMin?'✓ within ':'⚠ after ')+'the '+it.deadlineMin+'-minute target',false,minOf(t)>it.deadlineMin]]:[]).concat([['Tap to change the time or undo',true]])}); }); }
    else { const evMap={s2iv:'IV · gas · glucose',s2os:'Cooling order set',s2vitk:'Vitamin K',s2ul:'UAC / UVC',s2bg:'Babygram',s2abx:'Antibiotics',s2c:'Passive cooling',s3a:'Target 33.5 °C',s3e:'aEEG on',s4j:'Blood culture',s11reg:'HIE registry',s1e:'Apgars',s1d:'Cord gases'};
      Object.keys(evMap).forEach(id=>{ const t=ck[id]; if(typeof t==='number') evs.push({key:'ev_'+id,m:minOf(t),label:evMap[id],kind:'task',color:'#5f8d75',t,open:{kind:'task',id},title:evMap[id],lines:[['Checked '+this.clock(t)+' · '+this.ageTxt(t),true],['Tap to change the time or undo',true]]}); });
      decs.forEach((e,i)=>{ const cool=e.d==='cool', later=i<decs.length-1;
        evs.push({key:'ev_dec_'+i,m:minOf(e.t),label:'Decision · '+(cool?'cooling candidate':'not cooling'),kind:'dec',color:cool?'#138a9c':'#8a6620',t:e.t,open:{kind:'dec',idx:i},title:'Team decision · '+this.decName(e.d).toLowerCase(),
          lines:[[this.clock(e.t)+' · '+this.ageTxt(e.t),true]].concat(later?[['Superseded by a later decision',true]]:(cool?[['Continue the cooling pathway',false]]:[['RN neuro checks every hour until '+coolHrs+' h of life',false,true]])).concat([['Tap to change or remove',true]])}); }); }
    evs.sort((a,b)=>a.m-b.m);
    const tlW=(typeof window!=='undefined'&&window.innerWidth)?Math.max(620,Math.min(1160,window.innerWidth-90)):1000;
    const lanes=[]; const evV=evs.filter(e=>e.m>=-0.5&&e.m<=T).map(e=>{ const x=X(Math.max(0,e.m)); const wPct=Math.min(40,(e.label.length*6.4+22)/tlW*100);
      let L=lanes.findIndex(v=>x>v+0.5); if(L<0){ if(lanes.length<3){ lanes.push(-99); L=lanes.length-1; } else L=lanes.indexOf(Math.min.apply(null,lanes)); }
      const right=x+wPct>99; lanes[L]=right?x:x+wPct; tips[e.key]={title:e.title,kind:e.kind,color:e.color,lines:e.lines};
      return {label:e.label,onEnter:(ev)=>self.showTip(e.key,ev),onLeave:()=>self.hideTip(e.key),onTap:(ev)=>self.openEd(e.open,ev),
        style:{position:'absolute',left:x+'%',bottom:(L*22+2)+'px',transform:right?'translateX(-100%)':'none',display:'flex',flexDirection:right?'row-reverse':'row',alignItems:'center',gap:'4px',whiteSpace:'nowrap',cursor:'pointer',padding:'2px 0'},
        dotStyle:{width:'9px',height:'9px',borderRadius:'99px',background:e.color,boxShadow:e.kind==='dec'?'0 0 0 2px #fdfbf7,0 0 0 3.5px '+e.color:'0 0 0 2px #fdfbf7',flex:'0 0 auto',marginLeft:right?0:'-4.5px',marginRight:right?'-4.5px':0},
        stemStyle:{position:'absolute',left:x+'%',bottom:'0',height:(L*22+8)+'px',width:e.kind==='dec'?'2px':'1px',background:e.kind==='dec'?e.color:'#d8cdbb',opacity:e.kind==='dec'?.55:1},
        labelStyle:e.kind==='dec'?{fontSize:'11.5px',fontWeight:800,color:'#fff',background:e.color,border:'1px solid '+e.color,borderRadius:'6px',padding:'1px 6px'}:{fontSize:'11.5px',fontWeight:700,color:'#2c2825',background:'rgba(253,251,247,.95)',border:'1px solid #ece4d6',borderRadius:'6px',padding:'1px 6px'}}; });
    const evH=Math.max(1,lanes.length)*22+8;

    // --- measurement tracks: each its own small chart on the shared time axis ---
    const tracks=[];
    const mkTrack=(o)=>{ const H=o.h||54, lo=o.lo, hi=o.hi, Y=v=>Math.max(4,Math.min(96,(hi-v)/(hi-lo)*100));
      const pts=o.pts.filter(p=>p.m>=-0.5&&p.m<=T).sort((a,b)=>a.m-b.m);
      const pv=pts.map((p,i)=>{ const x=X(Math.max(0,p.m)), y=Y(p.v), key=o.id+'_'+i; tips[key]={title:p.tipTitle,kind:'val',color:p.color,lines:p.tipLines};
        const right=x>88, below=y<34;
        return {onEnter:(ev)=>self.showTip(key,ev),onLeave:()=>self.hideTip(key),onTap:(ev)=>self.openEd(p.open,ev),label:p.label,
          hitStyle:{position:'absolute',left:x+'%',top:y+'%',width:'26px',height:'26px',marginLeft:'-13px',marginTop:'-13px',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',zIndex:2},
          dotStyle:{width:o.diamond?'9px':'10px',height:o.diamond?'9px':'10px',borderRadius:o.diamond?'2px':'99px',transform:o.diamond?'rotate(45deg)':'none',background:p.hollow?'#fdfbf7':p.color,border:p.hollow?'2px solid '+p.color:'none',boxSizing:'border-box',boxShadow:'0 0 0 2px #fdfbf7'},
          labelStyle:{position:'absolute',left:x+'%',top:y+'%',transform:'translate('+(right?'calc(-100% - 8px)':'8px')+','+(below?'2px':'calc(-100% - 2px)')+')',fontSize:'11px',fontWeight:700,color:'#2c2825',whiteSpace:'nowrap',pointerEvents:'none',fontVariantNumeric:'tabular-nums'}}; });
      const poly=o.line&&pts.length>1?pts.map(p=>X(Math.max(0,p.m)).toFixed(2)+','+Y(p.v).toFixed(2)).join(' '):'';
      tracks.push({label:o.label,sub:o.sub||'',empty:!pts.length,emptyText:o.empty||'',points:pv,poly,hasPoly:!!poly,polyColor:o.polyColor||'#8a7f70',
        boxStyle:{position:'relative',height:H+'px',borderTop:'1px solid #efe7da'},
        bandStyle:o.band?{position:'absolute',left:'0',right:'0',top:Y(o.band[1])+'%',height:(Y(o.band[0])-Y(o.band[1]))+'%',background:o.bandColor||'rgba(95,141,117,.13)'}
          :(o.xband?{position:'absolute',top:'0',bottom:'0',left:X(Math.max(0,o.xband[0]))+'%',width:Math.max(0,X(o.xband[1])-X(Math.max(0,o.xband[0])))+'%',background:o.bandColor||'rgba(191,143,68,.1)',borderLeft:'2px solid rgba(138,102,32,.35)'}:{display:'none'}),
        refs:(o.refs||[]).map(r=>({label:r[1],style:{position:'absolute',left:'0',right:'0',top:Y(r[0])+'%',height:'1px',background:r[2]||'#e0c9bd'},labelStyle:{position:'absolute',right:'2px',top:Y(r[0])+'%',transform:'translateY(-100%)',fontSize:'9.5px',fontWeight:700,color:r[3]||'#b07a63'}}))}); };
    if(gh){ const F=this.units()==='F'; const tP=[], gP=[], fP=[];
      allItems.forEach(p=>{ const it=p[0], v=(vals[it.id]||{}).v, t=ck[it.id]; if(v==null||typeof t!=='number') return; const m=minOf(t), when=this.clock(t)+' · '+this.ageTxt(t);
        if(it.cap==='temp'){ const g=this.tempGoal(v); tP.push({m,v,color:g==='ok'?'#3f8f6b':(g==='low'?'#2f6fb0':'#c2412d'),label:this.fmtT(v,true),open:{kind:'val',id:it.id},tipTitle:it.ev||it.label,tipLines:[[this.fmtT(v)],[g==='ok'?'In goal 36.5–37.5 °C (97.7–99.5 °F)':(g==='low'?'Below goal — hypothermia':'Above goal'),false,g!=='ok'],[when,true],['Tap to change',true]]}); }
        if(it.cap==='glu'){ const low=v<40; gP.push({m,v:Math.min(v,150),color:low?'#c2412d':'#3f8f6b',label:String(v),open:{kind:'val',id:it.id},tipTitle:it.ev||it.label,tipLines:[[v+' mg/dL'],[low?'Below 40 mg/dL':'40 mg/dL or more',false,low],[when,true],['Tap to change',true]]}); }
        if(it.cap==='fio2'){ fP.push({m,v,color:v>30?'#c2412d':'#4b6a8a',label:v+'%',open:{kind:'val',id:it.id},tipTitle:'FiO₂',tipLines:[[v+'%'],[v>30?'Over 30% — consider surfactant':'30% or less',false,v>30],[when,true],['Tap to change',true]]}); } });
      mkTrack({id:'trT',label:'Temperature',sub:F?'goal 97.7–99.5 °F':'goal 36.5–37.5 °C',lo:35,hi:38.5,pts:tP,line:true,band:[36.5,37.5],polyColor:'#9fb7a8',empty:'Tap + Temp to record one'});
      mkTrack({id:'trG',label:'Glucose',sub:'mg/dL',lo:0,hi:150,pts:gP,line:true,refs:[[40,'40','#e0c9bd','#b07a63']],polyColor:'#c9bfae',h:44,empty:'Tap + Glucose to record one'});
      if(fP.length) mkTrack({id:'trF',label:'FiO₂',sub:'%',lo:21,hi:100,pts:fP,line:true,refs:[[30,'30% · surfactant','#e0c9bd','#b07a63']],polyColor:'#c9bfae',h:40}); }
    else { const gP=[], sP=[]; const phCol=(g)=>{ const p=parseFloat(g&&g.ph); if(isFinite(p)) return p<=7.0?'#c2412d':(p<=7.15?'#e08a1e':'#2f6fb0'); const c=this.gasClass(g); return c==='A'?'#c2412d':(c==='B'?'#e08a1e':'#2f6fb0'); };
      const addGas=(g,m,name,open)=>{ if(!g||!g.t||!this.gasHasVals(g)) return; const p=parseFloat(g.ph), b=parseFloat(String(g.bd||'').replace('−','-')), c=parseFloat(g.pco2), k=this.gasClass(g);
        gP.push({m,v:isFinite(p)?p:(k==='A'?6.95:(k==='B'?7.08:7.25)),color:phCol(g),label:(isFinite(p)?p.toFixed(2):'BE '+String(b).replace('-','−')),open,tipTitle:name,
          tipLines:[['pH '+(isFinite(p)?p.toFixed(2):'—')+' · pCO₂ '+(isFinite(c)?c:'—')+' · BE '+(isFinite(b)?String(b).replace('-','−'):'—')],[k==='A'?'Severe acidosis — criterion A':(k==='B'?'Moderate acidosis — criterion B (needs Part D)':'Does not meet A or B'),false,k==='A'||k==='B'],['Tap to change',true]]}); };
      addGas(st.cordArt,0,'Cord arterial gas',{kind:'gas',src:'cordArt'}); addGas(st.cordVen,0.6,'Cord venous gas',{kind:'gas',src:'cordVen'});
      (st.babyGases||[]).forEach((g,i)=>{ const t=this.hmToMs(g.time); if(t!=null) addGas(g,minOf(t),'Baby gas '+(i+1)+' · '+({art:'arterial',cap:'capillary',ven:'venous'}[g.type||'art'])+' · '+this.clock(t),{kind:'gas',src:'baby',idx:i}); });
      (st.sarnatLog||[]).forEach((l,i)=>{ const nv=this.neuroEval(l.sel); sP.push({m:minOf(l.t),v:Number(l.score),color:'#6b5ea8',label:String(l.score),open:{kind:'sar',idx:i},tipTitle:'Modified Sarnat '+l.score+' · '+this.clock(l.t)+' · '+l.hol+' h',
        tipLines:(l.sel?this.sarnatDef.filter(r=>l.sel[r.k]!=null&&r.opts[l.sel[r.k]][1]>0).map(r=>[r.label+': '+r.opts[l.sel[r.k]][0]+' ('+r.opts[l.sel[r.k]][1]+')',false,true]):[]).concat(nv?[['Neuro criterion: '+(nv.lvl==='met'?'met':(nv.lvl==='disc'?'team discretion':'not met'))+' — '+nv.why,false,true]]:[]).concat([['Tap to change findings or time',true]])}); });
      mkTrack({id:'trP',label:'Gas pH',sub:'≤ 7.00 severe · ≤ 7.15 moderate',lo:6.75,hi:7.45,pts:gP,line:false,refs:[[7.0,'7.00','#e6c3b4','#9c5238'],[7.15,'7.15','#ecdcb8','#8a6620']],empty:'Tap + Gas to add one'});
      mkTrack({id:'trS',label:'Modified Sarnat',sub:'score · higher = more encephalopathy',lo:0,hi:22,pts:sP,line:true,diamond:true,polyColor:'#b9b0dc',h:46,empty:'Tap + Sarnat to log an evaluation'});
      // hourly RN neuro checks (not cooling): hollow = due, filled = done (red if a change was reported); earlier series keep their done checks
      const nP=[]; decs.forEach((e,i)=>{ if(e.d!=='nocool') return; const isCur=nc&&i===decs.length-1; const slots=isCur?nc.slots:this.ncSlots(e).filter(s=>s.done);
        slots.forEach(s=>{ const d=s.done, chg=!!(d&&d.res==='chg'), st8=isCur?s.state:'done';
          const col=d?(chg?'#c2412d':'#3f8f6b'):(st8==='over'||st8==='missed'?'#c2412d':(st8==='soon'?'#e08a1e':'#a59a8d'));
          nP.push({m:minOf(d?d.t:s.due),v:1,color:col,hollow:!d,label:d?(chg?'⚠ ':'✓ ')+this.clock(d.t):(st8==='missed'?'missed ':'')+this.clock(s.due),open:isCur?{kind:'nc',k:s.k}:{kind:'dec',idx:i},
            tipTitle:'RN neuro check · due '+this.clock(s.due)+(s.final?' (6-h mark)':''),
            tipLines:[[d?('Done '+this.clock(d.t)+' · '+(chg?'change reported':'no change')):({over:'Overdue',missed:'Missed — not logged',soon:'Due soon',upcoming:'Upcoming'}[st8]||''),!d&&st8==='upcoming',chg||st8==='over'||st8==='missed'],[this.ageTxt(s.due),true]].concat(isCur?[[d?'Tap to change or undo':'Tap to log it',true]]:[['Earlier not-cooling decision',true]])}); }); });
      if(nP.length||nc) mkTrack({id:'trN',label:'Neuro checks',sub:'RN · q1h to '+coolHrs+' h · not cooling',lo:0,hi:2,pts:nP,line:false,h:40,xband:nc?[minOf(nc.dec.t),minOf(nc.end)]:null,empty:nc&&!nc.n?'Decided after the '+coolHrs+'-h mark — no hourly checks':''}); }

    // --- deadline pins under the axis, grouped by minute ---
    const groups={}; allItems.forEach(p=>{ const it=p[0]; if(!it.deadlineMin||it.optional||p[1].after) return; if(st.dismissed&&st.dismissed['dl_'+it.id]&&!ck[it.id]) return; (groups[it.deadlineMin]=groups[it.deadlineMin]||[]).push(p); });
    const dLanes=[]; const dues=Object.keys(groups).map(Number).sort((a,b)=>a-b).filter(d=>d<=T).map(d=>{ const its=groups[d], left=its.filter(p=>!ck[p[0].id]), done=!left.length, over=!done&&ageMin>d, x=X(d), right=x>85;
      const col=done?'#3f6b52':(over?'#9c5238':'#8a6620'); const key='due_'+d; tips[key]={title:(gh?'By '+d+' minutes of life':'By '+(d<60?d+' min':(d/60)+' h')),kind:'due',color:col,lines:its.map(p=>[(ck[p[0].id]?'✓ ':'☐ ')+(p[0].timerLabel||p[0].label)+(ck[p[0].id]?' · '+this.clock(ck[p[0].id]):''),!!ck[p[0].id],over&&!ck[p[0].id]])};
      const lbl=(done?'✓ ':(over?'⚠ ':''))+(gh?d+'′':(d<60?d+'m':(d/60)+'h'))+(done?'':' · '+left.length+(its.length>1||gh?' left':''));
      let L=dLanes.findIndex(v=>x-v>=9); if(L<0){ dLanes.push(-99); L=dLanes.length-1; } dLanes[L]=x;
      return {label:lbl,onEnter:(ev)=>self.showTip(key,ev),onLeave:()=>self.hideTip(key),onTap:()=>{ const p=left[0]||its[0]; self.goTo(p[1].id); },
        style:{position:'absolute',left:x+'%',top:(L*24+6)+'px',transform:right?'translateX(-100%)':'translateX(-5px)',fontSize:'11px',fontWeight:700,color:col,whiteSpace:'nowrap',background:done?'#e7efe9':(over?'#f2e2da':'#f6ecd6'),borderRadius:'6px',padding:'2px 6px',cursor:'pointer'},
        pinStyle:{position:'absolute',left:x+'%',top:'-3px',width:'2px',height:(L*24+10)+'px',background:col,transform:'translateX(-1px)'}}; });

    // --- the next task, pinned to "now" ---
    const pend=allItems.filter(p=>p[0].deadlineMin&&!p[0].optional&&!p[1].after&&!ck[p[0].id]&&!(st.dismissed&&st.dismissed['dl_'+p[0].id])).sort((a,b)=>a[0].deadlineMin-b[0].deadlineMin);
    const notCooling=!!(nc||(decs.length&&decs[decs.length-1].d==='nocool')), coolOnly={s2os:1,s2c:1};
    let nx=pend[0]||null; if(!nx){ const cr=allItems.filter(p=>p[0].critical&&!p[1].after&&!ck[p[0].id]&&!(notCooling&&coolOnly[p[0].id])); nx=cr[0]||null; }
    if(!gh&&st.nextSarnat&&now>=st.nextSarnat) nx={sarnat:true};
    // a due hourly neuro check takes the Next bar (unless a Sarnat repeat came due earlier)
    if(nc&&nc.cur&&!nc.closed&&!(nx&&nx.sarnat&&st.nextSarnat<nc.cur.due)) nx={neuro:nc.cur};
    let next={has:false};
    if(nx&&nx.neuro){ const s=nx.neuro, over=s.state==='over', ms=Math.abs(s.due-now), fm=ms<120000?this.mmss(ms):Math.floor(ms/60000)+' min';
      next={has:true,label:'RN neuro check · '+this.clock(s.due)+(s.final?' (6-h mark)':''),sub:(over?'overdue by '+fm:fm+' left')+' · not cooling · '+(s.k+1)+' of '+nc.n,tone:over?'over':'soon',
        act:'✓ Done now',onAct:()=>self.ncLog(s.k,self.nowMs(),'ok'),onGo:()=>self.goTo('nc'),then:nc.slots.filter(x=>x.k>s.k&&!x.done).slice(0,2).map(x=>this.clock(x.due)).join(' · ')}; }
    else if(nx&&nx.sarnat){ next={has:true,label:'Repeat the modified Sarnat evaluation',sub:'due '+this.mmss(now-st.nextSarnat)+' ago',tone:'over',act:'Score now',onAct:(ev)=>self.openEd({kind:'sar',isNew:true},ev),then:''}; }
    else if(nx){ const it=nx[0], due=it.deadlineMin?birth+it.deadlineMin*60000:null, rem=due?due-now:null, over=rem!=null&&rem<0;
      const fm=(ms)=>{ ms=Math.abs(ms); return ms<120000?this.mmss(ms):Math.floor(ms/60000)+' min'; };
      next={has:true,label:it.timerLabel||it.label,sub:due?(over?'overdue by '+fm(rem):fm(rem)+' left'):'time-critical · '+nx[1].title,tone:over?'over':(rem!=null&&rem<5*60000?'soon':'ok'),
        act:it.cap&&it.cap!=='time'?'Enter →':'✓ Done now',onAct:(ev)=>{ if(it.cap&&it.cap!=='time') self.openEd({kind:'val',id:it.id},ev); else self.checkNow(it.id); },onGo:()=>self.goTo(nx[1].id),
        then:pend.filter(p=>p!==nx).slice(0,2).map(p=>(p[0].timerLabel||p[0].label)+' ('+(p[0].deadlineMin)+'′)').join(' · ')}; }
    const NT={over:['#9c5238','#fbefe9','#e6ccbf'],soon:['#8a6620','#fbf3e2','#ecdcb8'],ok:['#2c2825','#fdfbf7','#e6ddd0']}[next.tone||'ok'];
    next.style={display:'flex',alignItems:'center',gap:'10px',flexWrap:'wrap',padding:'7px 10px 7px 12px',background:NT[1],border:'1px solid '+NT[2],borderLeft:'4px solid '+NT[0],borderRadius:'10px',animation:next.tone==='over'?'hiePulse 1.6s infinite':'none'};
    next.labelStyle={fontSize:'14px',fontWeight:700,color:NT[0]}; next.subStyle={fontSize:'12px',fontWeight:700,color:NT[0],opacity:.85,fontVariantNumeric:'tabular-nums'};
    next.hasThen=!!next.then; next.hasGo=!!next.onGo;
    const allDue=Object.keys(groups).length; const doneDue=Object.keys(groups).filter(d=>groups[d].every(p=>ck[p[0].id])).length;
    const xNow=X(ageMin);
    this._tlTips=tips;
    return { tlTicks:tickV, tlBands:bandV, tlEvents:evV, tlEvH:{position:'relative',height:(evH+22)+'px'}, tlTracks:tracks, tlDues:dues, tlDueH:{position:'relative',height:(Math.max(1,dLanes.length)*24+10)+'px'},
      tlNext:next, tlNowStyle:{position:'absolute',left:xNow+'%',top:'0',bottom:'0',width:'2px',background:'#2c2825',transform:'translateX(-1px)',pointerEvents:'none',zIndex:3},
      tlNowLabel:'Now · '+(gh||ageMin<120?Math.floor(ageMin)+' min':Math.floor(ageMin/60)+'h '+this.pad(Math.floor(ageMin%60))+'m'),
      tlNowLabelStyle:{position:'absolute',left:xNow+'%',top:'0',transform:xNow>88?'translateX(-100%)':(xNow<6?'none':'translateX(-50%)'),fontSize:'10.5px',fontWeight:800,letterSpacing:'.06em',textTransform:'uppercase',color:'#fff',background:'#2c2825',borderRadius:'5px',padding:'2px 6px',whiteSpace:'nowrap',zIndex:4},
      tlElapsedStyle:{position:'absolute',left:'0',top:'0',bottom:'0',width:xNow+'%',background:'repeating-linear-gradient(90deg,rgba(44,40,37,.035) 0 1px,transparent 1px 100%)',pointerEvents:'none'},
      tlTitle:gh?'Golden hour · minute by minute':'First hours', tlScale:gh?(T===60?'0–60 minutes of life':'0–'+T+' minutes of life'):'first hour expanded · cooling window '+coolHrs+' h',
      tlDueSummary:allDue?doneDue+' of '+allDue+' deadlines met':'', tlAdds:gh?[{label:'+ Temp',k:'temp'},{label:'+ Glucose',k:'glu'}].map(a=>({label:a.label,onClick:(ev)=>self.quickAdd(a.k,ev)})):[{label:'+ Gas',k:'gas'},{label:'+ Sarnat',k:'sar'},{label:'+ Decision',k:'dec'}].concat(nc&&nc.n?[{label:'+ Neuro check',k:'nc'}]:[]).map(a=>({label:a.label,onClick:(ev)=>self.quickAdd(a.k,ev)})) };
  }
  // ===================== Golden Hour handoff summary: what's done (with minutes of life), the numbers, what remains =====================
  ghHandoff(SEC,now){
    const st=this.state, ck=st.checked||{}, vals=st.vals||{}, L=[], mol=t=>Math.round((t-st.birth)/60000), cx=this.ctxOf();
    const name=st.listId==='ghsmall'?'GOLDEN HOUR — SMALL BABY (≤ 27 6/7 wk or ≤ 1000 g)':'GOLDEN HOUR ADMISSION';
    const age=Math.max(0,Math.floor((now-st.birth)/60000));
    L.push(name+' — HANDOFF SUMMARY');
    L.push('Generated '+this.clock(now)+' · '+age+' minutes of life · decision-support summary, verify before use · no names or MRNs (attach KPHC label)');
    L.push('');
    L.push('BIRTH');
    L.push('Center of birth: '+(st.center||'not set')+(st.listId==='ghsmall'?' · site small-baby list':''));
    L.push('Birth time '+this.clock(st.birth)+' · GA '+(cx.ga!=null?this.gaText(st.ga)+' wk':'not entered')+' · BW '+(cx.bw!=null?cx.bw+' g':'not entered'));
    if(cx.bw!=null){ const kg=cx.bw/1000; L.push('Line/ETT depth estimates from BW (verify on X-ray): UVC '+((kg*3+10)/2).toFixed(1)+' cm · UAC '+(kg*3+9).toFixed(1)+' cm · ETT '+(kg+6).toFixed(1)+' cm'); }
    L.push('');
    L.push('STATUS: '+(this._ghStatus||''));
    const items=[]; SEC.forEach(sec=>sec.items.forEach(it=>items.push([it,sec])));
    const withVal=(caps)=>items.filter(p=>caps.includes(p[0].cap)&&vals[p[0].id]&&vals[p[0].id].v!=null).sort((a,b)=>(ck[a[0].id]||0)-(ck[b[0].id]||0));
    const tline=(p)=>{ const it=p[0], v=vals[it.id].v, t=ck[it.id]; return '• '+(it.ev||it.label)+': '+this.valText(it,v)+(typeof t==='number'?' at '+mol(t)+' min ('+this.clock(t)+')'+(it.deadlineMin?(mol(t)<=it.deadlineMin?' ✓ within '+it.deadlineMin+'′ target':' ⚠ after '+it.deadlineMin+'′ target'):''):''); };
    L.push(''); L.push('MEASUREMENTS');
    const temps=withVal(['temp']); if(temps.length) temps.forEach(p=>{ const g=this.tempGoal(vals[p[0].id].v); L.push(tline(p)+(g==='ok'?' — in goal':(g==='low'?' — BELOW goal':' — ABOVE goal'))); }); else L.push('• Temperature: none recorded');
    const glus=withVal(['glu']); if(glus.length) glus.forEach(p=>L.push(tline(p)+(vals[p[0].id].v<40?' — LOW (< 40)':''))); else L.push('• Glucose: none recorded');
    withVal(['fio2','roomtemp','num']).forEach(p=>L.push(tline(p)));
    const choices=items.filter(p=>['choice','multi'].includes(p[0].cap)&&!p[1].after&&vals[p[0].id]&&vals[p[0].id].v!=null&&(!Array.isArray(vals[p[0].id].v)||vals[p[0].id].v.length));
    choices.forEach(p=>L.push('• '+p[0].label+': '+this.valText(p[0],vals[p[0].id].v)));
    const texts=items.filter(p=>p[0].cap==='text'&&!p[1].after&&vals[p[0].id]&&vals[p[0].id].v); texts.forEach(p=>L.push('• '+p[0].label+': '+vals[p[0].id].v));
    L.push(''); L.push('KEY TIMES (minutes of life)');
    const keys=items.filter(p=>(p[0].ev||p[0].deadlineMin)&&!p[1].after&&typeof ck[p[0].id]==='number'&&!['temp','glu','fio2'].includes(p[0].cap)).sort((a,b)=>ck[a[0].id]-ck[b[0].id]);
    if(keys.length) keys.forEach(p=>{ const it=p[0], m=mol(ck[it.id]); L.push('• '+(it.ev||it.label)+': '+m+' min ('+this.clock(ck[it.id])+')'+(it.deadlineMin?(m<=it.deadlineMin?' ✓ within '+it.deadlineMin+'′ target':' ⚠ after '+it.deadlineMin+'′ target'):'')); });
    else L.push('None recorded');
    L.push(''); L.push('STILL TO DO');
    const open=items.filter(p=>!p[1].after&&!p[0].optional&&!ck[p[0].id]);
    const timed=open.filter(p=>p[0].deadlineMin).sort((a,b)=>a[0].deadlineMin-b[0].deadlineMin), crit=open.filter(p=>!p[0].deadlineMin&&p[0].critical), rest=open.filter(p=>!p[0].deadlineMin&&!p[0].critical);
    timed.forEach(p=>L.push('  ☐ '+p[0].label+' — target '+p[0].deadlineMin+' min'+(age>p[0].deadlineMin?' (OVERDUE)':'')));
    crit.forEach(p=>L.push('  ☐ '+p[0].label+' (time-critical)'));
    rest.forEach(p=>L.push('  ☐ '+p[0].label+(p[0].roles&&p[0].roles.length?' ['+p[0].roles.join(', ')+']':'')));
    if(!open.length) L.push('Nothing open on the golden hour list');
    const lows=items.filter(p=>p[0].low&&vals[p[0].id]&&vals[p[0].id].v!=null&&vals[p[0].id].v<p[0].low.below); if(lows.length){ L.push(''); L.push('FOLLOW UP'); lows.forEach(p=>L.push('• '+p[0].low.text+' ('+(p[0].ev||p[0].label)+' '+this.valText(p[0],vals[p[0].id].v)+')')); }
    const og=items.filter(p=>p[1].after&&!p[0].cap);
    if(og.length){ L.push(''); L.push('AFTER THE GOLDEN HOUR (GA & weight specific)'); og.forEach(p=>L.push('  '+(ck[p[0].id]?'✓':'☐')+' '+p[0].label+(p[0].trigger?'  ['+p[0].trigger+']':'')+(p[0].optional?' (consider)':''))); }
    const db=items.filter(p=>p[1].after&&p[0].cap&&vals[p[0].id]&&vals[p[0].id].v!=null);
    if(db.length){ L.push(''); L.push('DEBRIEF'); db.forEach(p=>L.push('• '+p[0].label+': '+this.valText(p[0],vals[p[0].id].v))); }
    L.push(''); L.push('COMPLETED');
    SEC.forEach(sec=>{ const done=sec.items.filter(it=>typeof ck[it.id]==='number'&&!it.cap); if(!done.length) return; L.push(sec.title+':'); done.forEach(it=>L.push('  ✓ '+mol(ck[it.id])+' min  '+it.label)); });
    const cuA=[], cuR=[]; SEC.forEach(sec=>{ sec.items.forEach(it=>{ if(it.added) cuA.push('  '+(ck[it.id]?'✓':'☐')+' '+it.label+' ('+sec.title+')'); }); (sec.hidden||[]).forEach(h=>cuR.push('  – '+h.label)); });
    if(cuA.length||cuR.length){ L.push(''); L.push('LIST CHANGES FOR THIS BABY'); if(cuA.length){ L.push('Added to-dos:'); cuA.forEach(x=>L.push(x)); } if(cuR.length){ L.push('Standard items removed from this list:'); cuR.forEach(x=>L.push(x)); } }
    return L.join('\n');
  }
  renderVals(){
    const self=this, st=this.state, now=st.now, ck=st.checked, SEC=this.sections();
    const coolHrs=(this.props && this.props.coolingWindowHours)||6;

    const ghMode=this.isGh(), cx=this.ctxOf(), ageMinNow=Math.max(0,(now-st.birth)/60000);
    let masterClock=this.fmtUp(now-st.birth);
    const bd=new Date(st.birth); const birthTimeStr=this.pad(bd.getHours())+':'+this.pad(bd.getMinutes());
    const coolDue=st.birth+coolHrs*3600000; const cr=coolDue-now;
    let coolClock, coolLabel, theme;
    const dec=ghMode?null:this.curDec(), nc=ghMode?null:this.ncModel(now);
    if(cr>=0){ coolClock=this.fmtUp(cr); coolLabel=nc&&nc.n?'Neuro checks to '+coolHrs+' h':'Cooling window'; theme=cr>3600000?'sage':'amber'; }
    else { coolClock='+'+this.fmtUp(-cr); coolLabel='Window passed'; theme='clay'; }
    const themes={ sage:{background:'#e7efe9',borderColor:'#cfe0d4',color:'#3f6b52'}, amber:{background:'#f6ecd6',borderColor:'#ecdcb8',color:'#8a6620'}, clay:{background:'#f2e2da',borderColor:'#e6ccbf',color:'#9c5238'} };
    if(ghMode){ const gr=st.birth+3600000-now; masterClock=ageMinNow<120?Math.floor(ageMinNow)+' min':this.fmtUp(now-st.birth);
      if(gr>=0){ coolLabel='Golden hour'; coolClock=this.mmss(gr)+' left'; theme=gr>15*60000?'sage':'amber'; } else { coolLabel='Past golden hour'; coolClock='+'+this.mmss(-gr); theme='clay'; } }
    let coolBoxStyle=Object.assign({display:'flex',flexDirection:'column',gap:'2px',padding:'5px 13px',borderRadius:'10px',minWidth:'114px',border:'1px solid'}, themes[theme], theme==='clay'?{animation:'hiePulse 1.6s infinite'}:{});

    const bwNum=parseFloat(st.bw);
    const fmt1=v=>isFinite(v)?(v.toFixed(1)+' cm'):'—';
    const uvcDepth=fmt1((bwNum*3+10)/2);
    const uacDepth=fmt1(bwNum*3+9);
    const ettDepth=fmt1(bwNum+6);

    // ---- Blood gases (header patient-data band) ----
    const cordArtS=st.cordArt||{}, cordVenS=st.cordVen||{};
    const segActive={border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff',borderRadius:'7px',padding:'4px 9px',fontSize:'11px',fontWeight:700,cursor:'pointer'};
    const segIdle={border:'1px solid #e0d6c5',background:'#fdfbf7',color:'#8a7f70',borderRadius:'7px',padding:'4px 9px',fontSize:'11px',fontWeight:600,cursor:'pointer'};
    const typeDefs=[['art','Art'],['cap','Cap'],['ven','Ven']];
    const babyArr=st.babyGases||[];
    const gasPanel=this.gasPanelModel('live'), admitGasPanel=this.gasPanelModel('admit');
    const allGas=[cordArtS,cordVenS].concat(babyArr).filter(g=>g&&g.t);
    let phVals=[], bdVals=[];
    allGas.forEach(g=>{ const p=parseFloat(g&&g.ph); if(isFinite(p))phVals.push(p); const b=parseFloat(g&&g.bd); if(isFinite(b))bdVals.push(b); });
    const worstPh=phVals.length?Math.min.apply(null,phVals):null;
    const worstBe=bdVals.length?Math.min.apply(null,bdVals):null;
    const fv=(v,d)=>{ const n=parseFloat(v); return isFinite(n)?(d!=null?n.toFixed(d):String(n)):null; };
    const gasLine=(g,po2)=>{ const p=[]; const ph=fv(g.ph,2); if(ph)p.push('pH '+ph); const c=fv(g.pco2); if(c)p.push('pCO₂ '+c); if(po2){ const o=fv(g.po2); if(o)p.push('pO₂ '+o); } const b=fv(g.bd); if(b)p.push('BE '+b.replace('-','−')); return p.join(' · '); };
    const gasChips=[];
    if(cordArtS.t){ const v=gasLine(cordArtS); if(v) gasChips.push({label:'Cord art', vals:v}); }
    if(cordVenS.t){ const v=gasLine(cordVenS); if(v) gasChips.push({label:'Cord ven', vals:v}); }
    babyArr.forEach((g,i)=>{ if(!g.t) return; const v=gasLine(g); if(!v) return; const ty={art:'Art',cap:'Cap',ven:'Ven'}[g.type||'art']; gasChips.push({label:'Baby '+(i+1)+' · '+ty+(g.time?' '+g.time:''), vals:v}); });
    const dataOpen=!!st.dataOpen;
    const dataChevStyle={fontSize:'16px',color:'#bdb3a4',transform:dataOpen?'rotate(180deg)':'none',display:'inline-block',lineHeight:1,transition:'transform .2s'};

    // ---- Eligibility gate (algorithm Step 1) ----
    const bwEntered=isFinite(bwNum);
    const bwIneligible=bwEntered && bwNum<1.8;
    const bwGateCardStyle={flex:'1',minWidth:'150px',borderRadius:'10px',padding:'9px 12px',
      background: bwIneligible?'#f6e4da':(bwEntered?'#eef3ee':'#fdfbf7'),
      border:'1px solid '+(bwIneligible?'#e0c0b2':(bwEntered?'#cfe0d4':'#e9e1d4'))};
    const bwGateValue= bwEntered?(bwNum.toFixed(2)+' kg'):'≥ 1800 g';
    const bwGateValueStyle={fontSize:'17px',fontWeight:700,lineHeight:1.2,color: bwIneligible?'#9c5238':(bwEntered?'#3f6b52':'#2c2825')};
    const bwGateNote= bwIneligible?'✗ Below 1800 g threshold':(bwEntered?'✓ Meets ≥ 1800 g':'Enter in header to check');
    const bwGateNoteStyle={fontSize:'10.5px',fontWeight:700,marginTop:'3px',color: bwIneligible?'#9c5238':(bwEntered?'#3f6b52':'#a59a8d')};
    let ageHrs=(now-st.birth)/3600000; if(ageHrs<0)ageHrs=0;
    const ageOk=ageHrs<=6;
    let ageHH=Math.floor(ageHrs), ageMM=Math.round((ageHrs-ageHH)*60); if(ageMM===60){ageHH++;ageMM=0;}
    const ageGateValue=ageHH+'h '+this.pad(ageMM)+'m';
    const ageGateCardStyle={flex:'1',minWidth:'150px',borderRadius:'10px',padding:'9px 12px',
      background: ageOk?'#eef3ee':'#f6ecd6', border:'1px solid '+(ageOk?'#cfe0d4':'#ecdcb8')};
    const ageGateValueStyle={fontSize:'17px',fontWeight:700,lineHeight:1.2,color: ageOk?'#3f6b52':'#8a6620'};
    const ageGateNote= ageOk?'✓ Within 6 h window':'⚠ Past 6 h — team discretion';
    const ageGateNoteStyle={fontSize:'10.5px',fontWeight:700,marginTop:'3px',color: ageOk?'#3f6b52':'#8a6620'};
    const gaS=st.ga||{}, gaWn=parseFloat(gaS.w), gaDn=parseFloat(gaS.d)||0, gaEntered=isFinite(gaWn), gaIneligible=gaEntered&&gaWn<35, gaDiscuss=gaEntered&&gaWn>=35&&gaWn<36;
    const gaGateCardStyle={flex:'1',minWidth:'150px',borderRadius:'10px',padding:'9px 12px',
      background: gaIneligible?'#f6e4da':(gaDiscuss?'#f6ecd6':(gaEntered?'#eef3ee':'#fdfbf7')),
      border:'1px solid '+(gaIneligible?'#e0c0b2':(gaDiscuss?'#ecdcb8':(gaEntered?'#cfe0d4':'#e9e1d4')))};
    const gaGateValue= gaEntered?(gaWn+'+'+gaDn+' wk'):'≥ 36 weeks';
    const gaGateValueStyle={fontSize:'17px',fontWeight:700,lineHeight:1.2,color: gaIneligible?'#9c5238':(gaDiscuss?'#8a6620':(gaEntered?'#3f6b52':'#2c2825'))};
    const gaGateNote= gaIneligible?'✗ Below 35 wk — not recommended':(gaDiscuss?'⚠ 35 wk — discuss with family / cooling center':(gaEntered?'✓ Meets ≥ 36 wk':'Enter in header to check'));
    const gaGateNoteStyle={fontSize:'10.5px',fontWeight:700,marginTop:'3px',color: gaIneligible?'#9c5238':(gaDiscuss?'#8a6620':(gaEntered?'#3f6b52':'#a59a8d'))};
    const neReasons=[]; if(bwIneligible) neReasons.push('birth weight '+bwNum.toFixed(2)+' kg is below the 1800 g (1.8 kg) threshold'); if(gaIneligible) neReasons.push('gestational age '+gaWn+'+'+gaDn+' wk is below 35 weeks');
    const algoNotEligibleText='Not a cooling candidate — '+neReasons.join('; ')+'.';

    const phoneList=this.phoneList.map(p=>({ name:p.name, number:p.number, href:'tel:'+p.number.replace(/[^0-9+]/g,'') }));

    const ACC={ amber:{a:'#bf8f44',b:'#ecdcb8',bg:'#f6ecd6',t:'#8a6620'}, clay:{a:'#b16a51',b:'#e6ccbf',bg:'#f2e2da',t:'#9c5238'}, sage:{a:'#5f8d75',b:'#cfe0d4',bg:'#e7efe9',t:'#3f6b52'} };
    const reminders=[]; let doneTotal=0, reqTotal=0;
    SEC.forEach(sec=>{ sec.items.forEach(item=>{
      const cAt=ck[item.id];
      if(item.deadlineMin){ const due=st.birth+item.deadlineMin*60000; const key='dl_'+item.id;
        if(!cAt && !st.dismissed[key]){ const remain=due-now, over=remain<0, acc=over?ACC.clay:ACC.amber;
          reminders.push({ id:key, _s:over?0:1, _t:due,
            style:{display:'flex',alignItems:'center',gap:'10px',padding:'9px 8px 9px 12px',background:over?'#f6e4da':'#f7ead0',border:'1px solid '+acc.a,borderRadius:'12px',maxWidth:'360px',boxShadow:'0 1px 2px rgba(70,50,25,.05)',animation:over?'hiePulse 1.6s infinite':'none'},
            dotStyle:{flex:'0 0 auto',width:'8px',height:'8px',borderRadius:'999px',background:acc.a,marginTop:'1px'},
            text:item.timerLabel, timeStyle:{fontSize:'11.5px',fontWeight:600,color:acc.t}, time:(over?'Overdue by ':'Due in ')+this.mmss(remain),
            actLabel:(item.cap&&item.cap!=='time')?'Enter →':'Mark done', actStyle:{flex:'0 0 auto',border:'1px solid '+acc.b,background:acc.bg,color:acc.t,borderRadius:'8px',padding:'5px 9px',fontSize:'11.5px',fontWeight:600,whiteSpace:'nowrap',cursor:'pointer'},
            onAct:(item.cap&&item.cap!=='time')?((ev)=>self.openEd({kind:'val',id:item.id},ev)):(()=>self.toggleItem(item,sec)), onDismiss:()=>self.dismiss(key) });
        }
      }
      if(item.followup){ const key='fu_'+item.id;
        if(cAt && !st.dismissed[key]){ const acc=ACC.sage;
          reminders.push({ id:key, _s:2, _t:cAt,
            style:{display:'flex',alignItems:'center',gap:'10px',padding:'9px 8px 9px 12px',background:'#e7efe9',border:'1px solid '+acc.a,borderRadius:'12px',maxWidth:'360px',boxShadow:'0 1px 2px rgba(70,50,25,.05)'},
            dotStyle:{flex:'0 0 auto',width:'8px',height:'8px',borderRadius:'999px',background:acc.a,marginTop:'1px'},
            text:item.followup, timeStyle:{fontSize:'11.5px',fontWeight:500,color:'#a59a8d'}, time:'Follow-up · '+sec.title,
            actLabel:'Got it', actStyle:{flex:'0 0 auto',border:'1px solid '+acc.b,background:acc.bg,color:acc.t,borderRadius:'8px',padding:'5px 9px',fontSize:'11.5px',fontWeight:600,whiteSpace:'nowrap',cursor:'pointer'},
            onAct:()=>self.dismiss(key), onDismiss:()=>self.dismiss(key) });
        }
      }
    }); });
    if(st.nextSarnat && now>=st.nextSarnat){ const over=now-st.nextSarnat; const acc=ACC.clay;
      reminders.push({ id:'sarnat_due', _s:0, _t:st.nextSarnat,
        style:{display:'flex',alignItems:'center',gap:'10px',padding:'9px 8px 9px 12px',background:'#f6e4da',border:'1px solid '+acc.a,borderRadius:'12px',maxWidth:'360px',boxShadow:'0 1px 2px rgba(70,50,25,.05)',animation:'hiePulse 1.6s infinite'},
        dotStyle:{flex:'0 0 auto',width:'8px',height:'8px',borderRadius:'999px',background:acc.a,marginTop:'1px'},
        text:'Repeat modified Sarnat evaluation (Sarnat card)', timeStyle:{fontSize:'11.5px',fontWeight:600,color:acc.t}, time:'Due '+this.mmss(over)+' ago',
        actLabel:'Snooze', actStyle:{flex:'0 0 auto',border:'1px solid '+acc.b,background:acc.bg,color:acc.t,borderRadius:'8px',padding:'5px 9px',fontSize:'11.5px',fontWeight:600,whiteSpace:'nowrap',cursor:'pointer'},
        onAct:()=>self.snoozeSarnat(), onDismiss:()=>self.clearSarnatReminder() });
    }
    // hourly RN neuro check (not cooling) — the one that is due now; × hides it on this device until the next one
    const ncCur=nc&&!nc.closed?nc.cur:null, ncKey=ncCur?nc.dec.at+'_'+ncCur.k:'';
    if(ncCur&&!(st.ncHide||{})[ncKey]){ const over=ncCur.state==='over';
      reminders.push({ id:'nc_'+ncKey, _s:over?0:1, _t:ncCur.due, text:'RN neuro check — '+this.clock(ncCur.due)+(ncCur.final?' (6-h mark)':'')+' · '+(ncCur.k+1)+' of '+nc.n,
        time:(over?'Overdue by ':'Due in ')+this.mmss(ncCur.due-now)+' · not cooling', actLabel:'✓ Done', onAct:()=>self.ncLog(ncCur.k,self.nowMs(),'ok'), onDismiss:()=>self.ncHideSlot(ncKey), onGo:()=>self.goTo('nc') });
    }
    reminders.sort((a,b)=> a._s-b._s || a._t-b._t);

    const ringC=2*Math.PI*13;
    const apgarDef=[['appearance','Appearance'],['pulse','Pulse'],['grimace','Grimace'],['activity','Activity'],['resp','Respirations']];
    const secById={}; SEC.forEach(s=>secById[s.id]=s);
    const secList=this.currentOrder().map(id=>secById[id]).filter(Boolean);

    // ---- Step 2 physiologic criterion (A/B/C), evaluated live from entered gases ----
    const haveGas=(worstPh!=null||worstBe!=null);
    const sevPh=worstPh!=null&&worstPh<=7.0, sevBe=worstBe!=null&&worstBe<=-16;
    const modPh=worstPh!=null&&worstPh>=7.01&&worstPh<=7.15, modBe=worstBe!=null&&worstBe>=-15.9&&worstBe<=-10;
    let physioClass=null;
    if(sevPh||sevBe) physioClass='A';
    else if(modPh||modBe) physioClass='B';
    else if(!haveGas) physioClass='C';
    const physioAMet=physioClass==='A', physioBMet=physioClass==='B', physioCMet=physioClass==='C';

    const perinatalDefs=['Placental abruption','Cord/uterine rupture','Cord prolapse','Maternal trauma','Maternal hemorrhage','Cardioresp. arrest','Severe FHR abnormality','Shoulder dystocia','Meconium aspiration'];
    const sigResusDefs=['Apgar ≤ 5 at 10 min of life','Continued PPV at 10 min of life'];
    const periSel=st.perinatal||{}, sigSel=st.sigResus||{};
    const nPeri=Object.keys(periSel).filter(k=>periSel[k]).length, nSig=Object.keys(sigSel).filter(k=>sigSel[k]).length;
    const dMet=nPeri>0&&nSig>0;
    const chipIdle={border:'1px solid #e0d6c5',background:'#fdfbf7',color:'#6f665c',borderRadius:'999px',padding:'4px 10px',fontSize:'11.5px',fontWeight:600,cursor:'pointer',lineHeight:1.25};
    const chipOn={border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff',borderRadius:'999px',padding:'4px 10px',fontSize:'11.5px',fontWeight:600,cursor:'pointer',lineHeight:1.25};
    const resIdle={border:'1px solid #e0d6c5',background:'#fdfbf7',color:'#4a443d',borderRadius:'9px',padding:'7px 12px',fontSize:'12px',fontWeight:600,cursor:'pointer',lineHeight:1.25};
    const resOn={border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff',borderRadius:'9px',padding:'7px 12px',fontSize:'12px',fontWeight:600,cursor:'pointer',lineHeight:1.25};
    const perinatalChips=perinatalDefs.map(label=>({ label, onClick:()=>self.togglePerinatal(label), style: periSel[label]?chipOn:chipIdle }));
    const sigResusBtns=sigResusDefs.map(label=>({ label, onClick:()=>self.toggleSigResus(label), style: sigSel[label]?resOn:resIdle }));

    const AQ={bg:'#e0f3f6',bd:'#8fd0db',tx:'#0f6b7a',st:'#138a9c'}, AQ_CARD={background:AQ.bg,border:'1px solid '+AQ.bd,borderTop:'3px solid '+AQ.st,boxShadow:'0 0 0 2px rgba(19,138,156,.25)'};
    const pillQ={fontSize:'9px',fontWeight:700,color:'#fff',background:AQ.st,borderRadius:'999px',padding:'2px 7px',whiteSpace:'nowrap'};
    const cardBaseA={flex:'1',minWidth:'200px',background:'#fdfbf7',border:'1px solid #cfe0d4',borderTop:'3px solid #5f8d75',borderRadius:'10px',padding:'10px 12px'};
    const cardBaseAmber={flex:'1',minWidth:'200px',background:'#fdfbf7',border:'1px solid #ecdcb8',borderTop:'3px solid #bf8f44',borderRadius:'10px',padding:'10px 12px'};
    const physioAStyle= physioAMet? Object.assign({},cardBaseA,AQ_CARD) : cardBaseA;
    const physioBStyle= physioBMet? Object.assign({},cardBaseAmber,dMet?AQ_CARD:{background:'#f6ecd6',boxShadow:'0 0 0 2px rgba(191,143,68,.28)'}) : cardBaseAmber;
    const physioCStyle= physioCMet? Object.assign({},cardBaseAmber,dMet?AQ_CARD:{background:'#f6ecd6',boxShadow:'0 0 0 2px rgba(191,143,68,.28)'}) : cardBaseAmber;
    const pillG=(strong)=>({fontSize:'9px',fontWeight:700,color:'#3f6b52',background:strong?'#bfe0cd':'#e7efe9',borderRadius:'999px',padding:'2px 7px',whiteSpace:'nowrap'});
    const pillA=(strong)=>({fontSize:'9px',fontWeight:700,color:'#8a6620',background:strong?'#eddaa8':'#f6ecd6',borderRadius:'999px',padding:'2px 7px',whiteSpace:'nowrap'});
    const physioABadge= physioAMet?'✓ Met':'Qualifies alone', physioABadgeStyle=physioAMet?pillQ:pillG(false);
    const physioBBadge= physioBMet?(dMet?'✓ Met with D':'✓ Present · needs D'):'＋ D below', physioBBadgeStyle=(physioBMet&&dMet)?pillQ:pillA(physioBMet);
    const physioCBadge= physioCMet?(dMet?'✓ Met with D':'Active · needs D'):'＋ D below', physioCBadgeStyle=(physioCMet&&dMet)?pillQ:pillA(physioCMet);
    const physioDStyle= dMet ? {marginTop:'9px',background:AQ.bg,border:'1px solid '+AQ.bd,borderRadius:'10px',padding:'10px 12px'} : {marginTop:'9px',background:'#fdfbf7',border:'1px dashed #d8cdbb',borderRadius:'10px',padding:'10px 12px'};
    const physioDBadge= dMet? '✓ Both categories' : ('Need ≥1 of each · '+nPeri+' / '+nSig), physioDBadgeStyle= dMet? pillQ : pillA(false);
    const worstPhStr= worstPh!=null? worstPh.toFixed(2):'—', worstBeStr= worstBe!=null? String(worstBe).replace('-','−'):'—';
    const gasStr='Worst pH '+worstPhStr+' · BE '+worstBeStr;
    let vTone,vIcon,vText;
    if(physioClass==='A'){ vTone='sage'; vIcon='✓'; vText=gasStr+' → Criterion A met (severe acidosis). Qualifies on physiology alone.'; }
    else if(physioClass==='B'){ if(dMet){ vTone='sage'; vIcon='✓'; vText=gasStr+' → Criterion B (moderate) + Part D complete → physiologic criterion met.'; } else { vTone='amber'; vIcon='→'; vText=gasStr+' → Criterion B (moderate). Complete Part D below to qualify.'; } }
    else if(physioClass==='C'){ if(dMet){ vTone='sage'; vIcon='✓'; vText='No blood gas entered — Criterion C + Part D complete → physiologic criterion met.'; } else { vTone='amber'; vIcon='ℹ'; vText='No blood gas entered — Criterion C: proceed on history and complete Part D below.'; } }
    else { vTone='clay'; vIcon='⚠'; vText=gasStr+' → does not meet A or B. Re-check values, or use history (C) + Part D.'; }
    const vTheme={sage:{background:AQ.bg,borderColor:AQ.bd,color:AQ.tx},amber:{background:'#f6ecd6',borderColor:'#ecdcb8',color:'#8a6620'},clay:{background:'#f2e2da',borderColor:'#e6ccbf',color:'#9c5238'}}[vTone];
    const physioVerdictStyle=Object.assign({display:'flex',alignItems:'center',gap:'9px',borderRadius:'10px',padding:'8px 12px',marginBottom:'10px',border:'1px solid'},vTheme);

    // ---- Sync chip, admit screen, header Apgar ----
    const syncMap={live:['Synced','#3f6b52','#e7efe9','#5f8d75'],offline:['Offline · queued','#9c5238','#f2e2da','#b16a51'],local:['This device only','#8a6620','#f6ecd6','#bf8f44']};
    const sm=syncMap[st.sync]||syncMap.local;
    const syncStyle={display:'flex',alignItems:'center',gap:'6px',fontSize:'11.5px',fontWeight:700,color:sm[1],background:sm[2],border:'1px solid '+sm[2],borderRadius:'999px',padding:'6px 11px'};
    const syncDotStyle={width:'7px',height:'7px',borderRadius:'99px',background:sm[3],display:'inline-block'};
    const nd=new Date(now); const admitTimeStr=st.admitTime||(this.pad(nd.getHours())+':'+this.pad(nd.getMinutes()));
    const cap=k=>'on'+k[0].toUpperCase()+k.slice(1);
    const aSar=st.admitSar||{}; let aTot=0,aN=0;
    const sarShort=(t)=>({'Distal Flexion / Complete Extension':'Distal flex / Full ext','Deviated, Dilated, Non-Reactive':'Dilated / Non-reactive','Breathing Regularly':'Regular','Stupor or Coma':'Stupor / Coma','No Activity':'None','Hyper Alert':'Hyperalert'}[t]||t);
    const sbOn={border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff',borderRadius:'7px',padding:'6px 9px',fontSize:'12px',fontWeight:600,cursor:'pointer',lineHeight:1.15,whiteSpace:'nowrap'};
    const sbOff={border:'1px solid #e0d6c5',background:'#fff',color:'#4a443d',borderRadius:'7px',padding:'6px 9px',fontSize:'12px',fontWeight:500,cursor:'pointer',lineHeight:1.15,whiteSpace:'nowrap'};
    const aChipOn={border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff',borderRadius:'9px',padding:'8px 12px',fontSize:'13px',fontWeight:600,cursor:'pointer',lineHeight:1.2};
    const aChipIdle={border:'1px solid #e0d6c5',background:'#fff',color:'#4a443d',borderRadius:'9px',padding:'8px 12px',fontSize:'13px',fontWeight:500,cursor:'pointer',lineHeight:1.2};
    const admitSarRows=this.sarnatDef.map(row=>{ const sel=aSar[row.k]; if(sel!=null){ aTot+=row.opts[sel][1]; aN++; }
      return { label:row.label, opts:row.opts.map((o,i)=>({ label:sarShort(o[0]), full:o[0], onClick:()=>self.selectAdmitSar(row.k,i), style:i===sel?sbOn:sbOff })) }; });
    const aSN=this.sarnatDef.length, aDone=aN===aSN;
    const admitSarSummary= aN===0?'Optional · '+aSN+' signs · tap to score':(aDone?'Complete · total score '+aTot+' · logged at admit':aN+' of '+aSN+' scored · carries into the Sarnat card');
    const admitSarScoreStyle={flex:'0 0 auto',minWidth:'40px',height:'40px',padding:'0 11px',borderRadius:'11px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'18px',fontWeight:700,background:aDone?'#5f8d75':'#efe8dc',color:aDone?'#fff':'#8a7f70'};
    const admitSarChevStyle={fontSize:'18px',color:'#bdb3a4',transform:st.admitSarOpen?'rotate(180deg)':'none',display:'inline-block',lineHeight:1,transition:'transform .2s'};
    const TN={ none:['#fdfbf7','#e9e1d4','#a59a8d','#2c2825'], ok:['#eef3ee','#cfe0d4','#3f6b52','#3f6b52'], warn:['#f6ecd6','#ecdcb8','#8a6620','#8a6620'], bad:['#f6e4da','#e0c0b2','#9c5238','#9c5238'] };
    const tile=(label,value,note,tn)=>{ const c=TN[tn]; return { label, value, note, style:{flex:'1 1 120px',minWidth:'0',background:c[0],border:'1px solid '+c[1],borderRadius:'12px',padding:'9px 11px'}, valueStyle:{fontSize:'16px',fontWeight:700,lineHeight:1.25,color:c[3]}, noteStyle:{fontSize:'10.5px',fontWeight:700,marginTop:'3px',color:c[2],lineHeight:1.3} }; };
    const aBwP=this.parseBW(st.admitBw), aGaP=this.parseGA(st.admitGa);
    const aBw=(aBwP&&!aBwP.err)?parseFloat(aBwP.kg):NaN, aGw=(aGaP&&!aGaP.err)?Number(aGaP.w):NaN, aGd=(aGaP&&!aGaP.err)?Number(aGaP.d):0;
    const aAp=st.admitApgar||{}, AKs=apgarDef.map(p=>p[0]);
    const apOn={width:'34px',height:'34px',borderRadius:'8px',border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff',fontSize:'14px',fontWeight:700,cursor:'pointer'};
    const apOff={width:'34px',height:'34px',borderRadius:'8px',border:'1px solid #e0d6c5',background:'#fff',color:'#8a7f70',fontSize:'14px',fontWeight:600,cursor:'pointer'};
    const admitApgarRows=apgarDef.map(p=>({ label:p[1], cells:[0,1,2].map(c=>({ opts:[0,1,2].map(v=>({ label:String(v), onClick:()=>self.selectAdmitApgar(p[0],c,v), style:aAp[p[0]+'.'+c]===v?apOn:apOff })) })) }));
    const apCol=c=>{ let any=false,sum=0,n=0; AKs.forEach(k=>{ const v=aAp[k+'.'+c]; if(v!=null){any=true;sum+=v;n++;} }); return {any,sum,full:n===AKs.length}; };
    const apCols=[0,1,2].map(apCol);
    const admitApgarTotals=apCols.map(x=>x.any?String(x.sum):'—');
    const apAny=apCols.some(x=>x.any);
    const apLine=['1′','5′','10′'].map((l,i)=>l+' '+admitApgarTotals[i]).join(' · ');
    const admitApgarSummary=apAny?apLine:'Optional · 1, 5 and 10 min · tap to score';
    const admitApgarChevStyle={fontSize:'18px',color:'#bdb3a4',transform:st.admitApgarOpen?'rotate(180deg)':'none',display:'inline-block',lineHeight:1,transition:'transform .2s'};
    const admitPreview=[];
    admitPreview.push(isFinite(aBw)?tile('Birth weight',aBw.toFixed(2)+' kg',aBw<1.8?'✗ Below 1.8 kg':'✓ Meets ≥ 1.8 kg',aBw<1.8?'bad':'ok'):tile('Birth weight','—','Needs ≥ 1.8 kg','none'));
    admitPreview.push(isFinite(aGw)?(aGw<35?tile('Gestational age',aGw+'+'+aGd+' wk','✗ Below 35 wk','bad'):(aGw<36?tile('Gestational age',aGw+'+'+aGd+' wk','⚠ 35 wk — discuss with family / cooling center','warn'):tile('Gestational age',aGw+'+'+aGd+' wk','✓ Meets ≥ 36 wk','ok'))):tile('Gestational age','—','≥ 36 wk · 35 wk = discuss','none'));
    const aGs=this.gasStore('admit'); const aPh=[],aBe=[]; [aGs.cordArt,aGs.cordVen].concat(aGs.baby).forEach(g=>{ if(!g)return; const p=parseFloat(g.ph); if(isFinite(p))aPh.push(p); const q=parseFloat(String(g.bd||'').replace('−','-')); if(isFinite(q))aBe.push(q); });
    const wPh=aPh.length?Math.min.apply(null,aPh):null, wBe=aBe.length?Math.min.apply(null,aBe):null;
    if(wPh==null&&wBe==null) admitPreview.push(tile('Worst gas','—','None → history (C) + Part D','none'));
    else { const gv=[wPh!=null?'pH '+wPh.toFixed(2):null, wBe!=null?'BE '+String(wBe).replace('-','−'):null].filter(Boolean).join(' · ');
      if((wPh!=null&&wPh<=7.0)||(wBe!=null&&wBe<=-16)) admitPreview.push(tile('Worst gas',gv,'✓ Criterion A — severe','ok'));
      else if((wPh!=null&&wPh<=7.15)||(wBe!=null&&wBe<=-10)) admitPreview.push(tile('Worst gas',gv,'Criterion B — needs Part D','warn'));
      else admitPreview.push(tile('Worst gas',gv,'Does not meet A or B','bad')); }
    const ap10=apCols[2];
    admitPreview.push(!apAny?tile('Apgars','—','Not scored','none'):(ap10.full?(ap10.sum<=5?tile('Apgars',apLine,'✓ Part D: Apgar ≤ 5 at 10 min','ok'):tile('Apgars',apLine,'10 min > 5','none')):tile('Apgars',apLine,'10 min pending','none')));
    admitPreview.push(aN===0?tile('Modified Sarnat','—','Not scored','none'):(aDone?tile('Modified Sarnat','Score '+aTot,aTot===0?'Less likely candidate':'Logged at admit',aTot===0?'bad':'ok'):tile('Modified Sarnat',aN+' / '+aSN,'Finish in the Sarnat card','warn')));
    const apS=st.apgar||{};
    const apgarCells=['1′','5′','10′'].map((lbl,c)=>{ let any=false,sum=0; apgarDef.forEach(p=>{ const v=apS[p[0]+'.'+c]; if(v!=null){any=true;sum+=v;} }); return {lbl, val:any?String(sum):'—'}; });

    // ---- Sarnat exam (algorithm Step 3) ----
    const sd=this.sarnatDef, sarS=st.sarnat||{}; let sTotal=0, sAns=0;
    const sarnatRows=sd.map(row=>{ const sel=sarS[row.k], hasSel=(sel!==undefined&&sel!==null); if(hasSel){ sTotal+=row.opts[sel][1]; sAns++; }
      return { label:row.label, opts:row.opts.map((o,i)=>({ label:sarShort(o[0]), full:o[0], onClick:()=>self.selectSarnat(row.k,i), style: i===sel?sbOn:sbOff })) }; });
    const sarnatComplete=sAns===sd.length;
    const sLog=st.sarnatLog||[], sLast=sLog[sLog.length-1];
    const sarnatVals={ sarnatRows, sarnatComplete, sarnatTotal:sTotal,
      sarnatSummary: sarnatComplete?('Infant has total encephalopathy score of '+sTotal+'.'):(sAns+' of '+sd.length+' signs scored'),
      sarnatScoreStyle:{flex:'0 0 auto',minWidth:'42px',height:'42px',padding:'0 13px',borderRadius:'11px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'20px',fontWeight:700,fontVariantNumeric:'tabular-nums',background:sarnatComplete?'#5f8d75':'#efe8dc',color:sarnatComplete?'#fff':'#8a7f70'},
      sarnatHolValue:(st.sarnatHol!=null?st.sarnatHol:''), sarnatHolPlaceholder:String(Math.round((now-st.birth)/3600000*10)/10),
      onSarnatHol:(e)=>self.onSarnatHol(e), onLogSarnat:()=>self.logSarnat(),
      hasSarnatLog:sLog.length>0, sarnatLogChips:sLog.map(l=>'Score '+l.score+' @ '+l.hol+' h'),
      sarnatLogRows:sLog.map((l,i)=>({ label:'Evaluation '+(i+1), when:this.clock(l.t)+' · '+l.hol+' h of life', score:'Score '+l.score,
        rowStyle:{display:'flex',alignItems:'center',gap:'10px',flexWrap:'wrap',padding:'7px 10px',borderRadius:'9px',background:st.sEditIdx===i?'#eef3ee':'#fdfbf7',border:'1px solid '+(st.sEditIdx===i?'#8fc0a3':'#ece4d6')},
        onEdit:()=>self.editSarnat(i), onDelete:()=>self.deleteSarnat(i), delLabel:st.sDelIdx===i?'Confirm delete':'Delete',
        delStyle:{border:'1px solid '+(st.sDelIdx===i?'#b16a51':'#e6ddd0'),background:st.sDelIdx===i?'#b16a51':'#fff',color:st.sDelIdx===i?'#fff':'#9c5238',borderRadius:'8px',padding:'5px 10px',fontSize:'12px',fontWeight:700,cursor:'pointer'} })),
      sEditing:st.sEditIdx!=null, sEditText:st.sEditIdx!=null?('Editing evaluation '+(st.sEditIdx+1)+' — change any finding or the time performed, then Save changes.'):'',
      sTimeValue:st.sTime||this.clock(now), onSTime:(e)=>self.setState({sTime:e.target.value,sErr:''}),
      sHolHint:(()=>{ const t=st.sTime?this.parseClock(st.sTime):now; return '= '+(Math.round((t-st.birth)/360000)/10)+' h of life'; })(),
      sLogLabel:st.sEditIdx!=null?'Save changes':'Log evaluation', onCancelSarnatEdit:()=>self.cancelSarnatEdit(), sHasErr:!!st.sErr, sErr:st.sErr||'',
      sarnatZero:!!(sLast&&Number(sLast.score)===0) };

    let doneTotalPre=0, reqTotalPre=0; SEC.forEach(sec=>{ if(ghMode&&sec.after) return; const req=sec.items.filter(it=>!it.optional&&(!it.lockedBy||ck[it.lockedBy])); reqTotalPre+=req.length; doneTotalPre+=req.filter(it=>ck[it.id]).length; });
    // ===================== Summary strip: verdict · key numbers · do next · timeline =====================
    const latestExam=sLog.length?sLog[sLog.length-1]:null;
    const examSel=(latestExam&&latestExam.sel)?latestExam.sel:(sarnatComplete?sarS:null);
    const neuro=this.neuroEval(examSel);
    const prevExam=sLog.length>1?sLog[sLog.length-2]:null;
    const trend=(latestExam&&prevExam)?(Number(latestExam.score)<Number(prevExam.score)?'improving':(Number(latestExam.score)>Number(prevExam.score)?'worsening':'unchanged')):'';
    const trendTxt=trend?(sLog.map(l=>l.score).join(' → ')+' ('+trend+')'):'';
    const physioMet=physioClass==='A'||((physioClass==='B'||physioClass==='C')&&dMet);
    const gateBad=bwIneligible||gaIneligible;
    const physioWhy= physioClass==='A'?'A · severe acidosis':(physioClass==='B'?'B · moderate acidosis'+(dMet?' + Part D':''):(physioClass==='C'?'C · history'+(dMet?' + Part D':''):'gas does not meet A or B'));
    let vKey='neutral', vTitle='Screening in progress', vDetail='';
    if(gateBad){ vKey='clay'; vTitle='Not a cooling candidate'; vDetail=neReasons.join('; '); }
    else if(physioMet&&neuro&&neuro.lvl==='met'){ vKey='go'; vTitle='Meets criteria for therapeutic hypothermia'; vDetail='Physiologic '+physioWhy+' · Neuro: '+neuro.why; }
    else if(physioMet&&neuro&&neuro.lvl==='disc'){ vKey='amber'; vTitle='Team discretion — may initiate cooling'; vDetail='Physiologic '+physioWhy+' · Neuro: '+neuro.why; }
    else if(physioMet&&neuro){ vKey='amber'; vTitle='Physiology met · Sarnat not meeting criteria'; vDetail='Re-examine q1–2 h — reconsider if seizures or the exam worsens'; }
    else if(physioMet){ vKey='amber'; vTitle='Physiology met — modified Sarnat evaluation needed'; vDetail='Physiologic '+physioWhy+' · complete the modified Sarnat evaluation (card at the top)'; }
    else if(physioClass===null){ vKey='amber'; vTitle='Gas does not meet A or B'; vDetail=gasStr+' — re-check, or use history (C) + Part D'; }
    else { const need=[]; if(!bwEntered)need.push('birth weight'); if(!gaEntered)need.push('GA'); const pdNeed=(nPeri&&!nSig)?'Part D resuscitation (Apgar ≤ 5 or PPV at 10 min)':((!nPeri&&nSig)?'Part D perinatal event':'Part D (event + resuscitation)'); need.push(physioClass==='B'?pdNeed:'a blood gas — or, on history, '+pdNeed); if(!neuro)need.push('modified Sarnat evaluation'); vDetail='Still needed: '+need.join(' · '); }
    if(!gateBad){ const adds=[]; if(gaDiscuss)adds.push('35 wk: discuss with family / cooling center'); if(!ageOk)adds.push('past 6 h — team discretion'); if(vKey!=='neutral'){ const miss=[!bwEntered?'BW':null,!gaEntered?'GA':null].filter(Boolean); if(miss.length)adds.push('enter '+miss.join(' & ')+' to confirm entry criteria'); } if(adds.length)vDetail+=' · '+adds.join(' · '); }
    const evPe=Object.keys(periSel).filter(k=>periSel[k]), evSr=Object.keys(sigSel).filter(k=>sigSel[k]);
    let verdictKicker='Cooling decision · live';
    if(ghMode){ const gI=[]; SEC.forEach(sec=>{ if(sec.after) return; sec.items.forEach(it=>{ if(!it.optional) gI.push([it,sec]); }); });
      const overdue=gI.filter(p=>p[0].deadlineMin&&!ck[p[0].id]&&ageMinNow>p[0].deadlineMin), doneN=gI.filter(p=>ck[p[0].id]).length;
      verdictKicker=(st.listId==='ghsmall'?'Golden hour · small baby':'Golden hour')+' · live';
      if(!gI.length){ vKey='neutral'; vTitle='Golden hour'; vDetail='No tasks on this list'; }
      else if(overdue.length){ vKey='clay'; vTitle=overdue.length+' timed task'+(overdue.length===1?'':'s')+' overdue'; vDetail=overdue.slice(0,3).map(p=>p[0].timerLabel||p[0].label).join(' · ')+' · '+doneN+' of '+gI.length+' tasks done'; }
      else if(doneN===gI.length){ vKey='go'; vTitle='Golden hour checklist complete'; vDetail='All '+gI.length+' tasks done'; }
      else { vKey=ageMinNow>60?'amber':'neutral'; vTitle=ageMinNow>60?'Past the golden hour — '+(gI.length-doneN)+' tasks open':'On track'; vDetail=doneN+' of '+gI.length+' tasks done'+(cx.ga==null?' · enter GA to show GA-specific tasks':''); } }
      this._ghStatus=vTitle+(vDetail?' — '+vDetail:'');
    let verdictEvent=ghMode?'':[evPe.length?('Event: '+evPe.join(', ')):null, evSr.length?('Resus: '+evSr.join(', ')):null].filter(Boolean).join('   ·   ');
    this._lastVerdict=vTitle;
    const VT={ go:['#138a9c','#138a9c','#ffffff','#d5f1f5'], amber:['#f6ecd6','#e3cc98','#6f4f12','#8a6620'], clay:['#f2e2da','#e0c0b2','#7d3d26','#9c5238'], neutral:['#fdfbf7','#e6ddd0','#2c2825','#8a7f70'] }[vKey];
    const verdictStyle={flex:'1 1 320px',minWidth:0,background:VT[0],border:'1px solid '+VT[1],borderRadius:'14px',padding:'13px 16px',display:'flex',flexDirection:'column',gap:'4px'};
    const verdictKickerStyle={fontSize:'10.5px',fontWeight:700,letterSpacing:'.1em',textTransform:'uppercase',color:VT[3]};
    const verdictTitleStyle={fontFamily:"'Source Serif 4',serif",fontSize:'21px',fontWeight:700,lineHeight:1.15,color:VT[2],letterSpacing:'-.01em'};
    const verdictDetailStyle={fontSize:'12.5px',lineHeight:1.4,color:VT[3],fontWeight:600};
    // steps strip: Entry → Physiology → Neuro
    const stepTone=(t)=>({ok:['#e0f3f6','#0f6b7a','✓'],warn:['#f6ecd6','#8a6620','!'],bad:['#f2e2da','#9c5238','✗'],todo:['#efe8dc','#8a7f70','·']}[t]);
    const entryT= gateBad?'bad':((!bwEntered||!gaEntered)?'todo':((gaDiscuss||!ageOk)?'warn':'ok'));
    const physT= physioMet?'ok':(physioClass===null?'bad':'todo');
    const neuroT= !neuro?'todo':(neuro.lvl==='met'?'ok':(neuro.lvl==='disc'?'warn':'bad'));
    let verdictSteps=[['Entry',entryT],['Physiology',physT],['Neuro',neuroT]].map(p=>{ const c=stepTone(p[1]); return { label:p[0], glyph:c[2], style:{display:'inline-flex',alignItems:'center',gap:'5px',fontSize:'11.5px',fontWeight:700,color:vKey==='go'?'#ffffff':c[1],background:vKey==='go'?'rgba(255,255,255,.14)':c[0],borderRadius:'999px',padding:'3px 10px 3px 4px'}, glyphStyle:{width:'17px',height:'17px',borderRadius:'99px',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'11px',background:vKey==='go'?'#ffffff':c[1],color:vKey==='go'?'#138a9c':'#fff'} }; });

    // key numbers
    const statT=(label,value,note,tone,met)=>{ const c=met?'#0f6b7a':{ok:'#3f6b52',warn:'#8a6620',bad:'#9c5238',none:'#8a7f70'}[tone||'none']; return {label,value,note:met?note+' · ✓ met':note,noteStyle:{fontSize:'11px',fontWeight:700,color:c,lineHeight:1.25},style:{background:met?'#e0f3f6':'#fdfbf7',boxShadow:met?'inset 4px 0 0 #138a9c':'none',padding:'10px 13px',display:'flex',flexDirection:'column',gap:'2px',minWidth:0},labelStyle:{fontSize:'9.5px',fontWeight:700,letterSpacing:'.09em',textTransform:'uppercase',color:met?'#0f6b7a':'#a59a8d'}}; };
    const apTen=apgarCells[2];
    const nextSarnatTxt= st.nextSarnat? (now>=st.nextSarnat?'repeat due now':'next in '+this.mmss(st.nextSarnat-now)) : '';
    let stats=[
      haveGas? statT('Worst gas','pH '+worstPhStr+' · BE '+(worstBe!=null?String(worstBe).replace('-','−'):'—'), physioClass==='A'?'Severe (A)':(physioClass==='B'?'Moderate (B)':'Not A/B'), physioClass==='A'?'bad':(physioClass==='B'?'warn':'none'), physioMet&&!gateBad) : statT('Worst gas','—','none entered','none'),
      latestExam? statT('Modified Sarnat','Score '+latestExam.score+' @ '+latestExam.hol+' h', (trendTxt?trendTxt:(sLog.length+' logged'))+(nextSarnatTxt?' · '+nextSarnatTxt:''), (st.nextSarnat&&now>=st.nextSarnat)?'bad':(trend==='worsening'?'bad':'ok'), !!(neuro&&neuro.lvl==='met')&&!gateBad) : statT('Modified Sarnat', sAns?(sAns+' / '+sd.length+' scored'):'—', 'not yet logged','warn'),
      statT('Apgars', apgarCells.map(c=>c.val).join(' · '), apTen.val!=='—'?(Number(apTen.val)<=5?'10′ ≤ 5 → Part D':'1′ · 5′ · 10′'):'1′ · 5′ · 10′', apTen.val!=='—'&&Number(apTen.val)<=5?'warn':'none'),
      statT('Checklist', doneTotalPre+' / '+reqTotalPre, 'tasks checked', 'none')
    ];

    if(ghMode){ // phase chips + key numbers for the golden hour
      const grp={}; SEC.forEach(sec=>{ if(sec.after) return; sec.items.forEach(it=>{ if(it.deadlineMin&&!it.optional) (grp[it.deadlineMin]=grp[it.deadlineMin]||[]).push(it); }); });
      verdictSteps=Object.keys(grp).map(Number).sort((a,b)=>a-b).map(d=>{ const left=grp[d].filter(it=>!ck[it.id]).length; const t=left===0?'ok':(ageMinNow>d?'bad':(ageMinNow>d-10?'warn':'todo')); const c=stepTone(t);
        return { label:d+'′'+(left?' · '+left+' left':''), glyph:c[2], style:{display:'inline-flex',alignItems:'center',gap:'5px',fontSize:'11.5px',fontWeight:700,color:vKey==='go'?'#ffffff':c[1],background:vKey==='go'?'rgba(255,255,255,.14)':c[0],borderRadius:'999px',padding:'3px 10px 3px 4px'}, glyphStyle:{width:'17px',height:'17px',borderRadius:'99px',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'11px',background:vKey==='go'?'#ffffff':c[1],color:vKey==='go'?'#138a9c':'#fff'} }; });
      const lastVal=(caps)=>{ let best=null; SEC.forEach(sec=>sec.items.forEach(it=>{ if(!caps.includes(it.cap)) return; const v=(st.vals||{})[it.id], t=ck[it.id]; if(v&&v.v!=null&&typeof t==='number'&&(!best||t>best.t)) best={it,v:v.v,t}; })); return best; };
      const lt=lastVal(['temp']), lg=lastVal(['glu']); const abx=SEC.reduce((a,sec)=>a.concat(sec.items.filter(it=>/^(gh_amp|rs_amp)$/.test(it.id))),[])[0];
      const lines=SEC.reduce((a,sec)=>a.concat(sec.items.filter(it=>/^(rs_uvc|rs_uac|gh_linestart|gh_pivstart)$/.test(it.id)&&ck[it.id])),[]);
      stats=[ lt?statT('Temperature',this.fmtT(lt.v,true)+' @ '+Math.round((lt.t-st.birth)/60000)+'′',this.tempGoal(lt.v)==='ok'?'in goal':(this.tempGoal(lt.v)==='low'?'below goal':'above goal'),this.tempGoal(lt.v)==='ok'?'ok':'bad'):statT('Temperature','—','not recorded yet','warn'),
        lg?statT('Glucose',lg.v+' mg/dL',lg.v<40?'below 40':'@ '+Math.round((lg.t-st.birth)/60000)+'′',lg.v<40?'bad':'ok'):statT('Glucose','—','not recorded yet','warn'),
        abx?(ck[abx.id]?statT('Ampicillin',this.clock(ck[abx.id]),Math.round((ck[abx.id]-st.birth)/60000)+' min of life',(ck[abx.id]-st.birth)/60000>abx.deadlineMin?'warn':'ok'):statT('Ampicillin','due',abx.deadlineMin?'by '+abx.deadlineMin+' min':'',ageMinNow>(abx.deadlineMin||60)?'bad':'warn')):statT('Lines',lines.length?lines.length+' placed':'—','', 'none'),
        statT('Checklist',doneTotalPre+' / '+reqTotalPre,'golden hour tasks','none') ]; }
    // do next
    const next=[];
    const toneBar={clay:'#b16a51',amber:'#bf8f44',sage:'#5f8d75',ink:'#8a7f70'};
    const mkNext=(o)=>Object.assign({canDismiss:false,hasGo:false,onGo:()=>{},onDismiss:()=>{}},o,{
      rowStyle:{display:'flex',alignItems:'center',gap:'10px',padding:'8px 8px 8px 12px',background:o.tone==='clay'?'#fbefe9':'#fdfbf7',border:'1px solid '+(o.tone==='clay'?'#e6ccbf':'#ece4d6'),borderLeft:'4px solid '+toneBar[o.tone],borderRadius:'10px',animation:o.tone==='clay'?'hiePulse 1.6s infinite':'none'},
      subStyle:{fontSize:'11.5px',fontWeight:600,color:o.tone==='clay'?'#9c5238':(o.tone==='amber'?'#8a6620':'#a59a8d')},
      actStyle:{flex:'0 0 auto',border:'1px solid #cfe0d4',background:'#e7efe9',color:'#3f6b52',borderRadius:'8px',padding:'6px 11px',fontSize:'12px',fontWeight:700,whiteSpace:'nowrap',cursor:'pointer'} });
    reminders.forEach(r=>next.push(mkNext({ text:r.text, sub:r.time, tone:r._s===0?'clay':(r._s===1?'amber':'sage'), actLabel:r.actLabel, onAct:r.onAct, canDismiss:true, onDismiss:r.onDismiss, hasGo:!!r.onGo, onGo:r.onGo||(()=>{}) })));
    if(nc) nc.chg.forEach(s=>{ const key='ncchg_'+nc.dec.at+'_'+s.k; if(st.dismissed[key]) return;
      next.unshift(mkNext({ text:'Neuro check '+this.clock(s.done.t)+': change reported', sub:'Tell the neonatologist · repeat the modified Sarnat · '+(now<nc.end?'cooling can still start before '+coolHrs+' h':'past '+coolHrs+' h — team discretion'), tone:'clay', actLabel:'Score now', onAct:(ev)=>self.openEd({kind:'sar',isNew:true},ev), canDismiss:true, onDismiss:()=>self.dismiss(key) })); });
    const gap=(text,sub,target)=>next.push(mkNext({ text, sub, tone:'amber', actLabel:'Go →', onAct:()=>self.goTo(target) }));
    if(ghMode){ SEC.forEach(sec=>sec.items.forEach(it=>{ const v=(st.vals||{})[it.id]; if(!(it.low&&v&&v.v!=null&&v.v<it.low.below)) return; const key='low_'+it.id+'_'+v.at; if(st.dismissed[key]) return;
        next.unshift(mkNext({ text:it.low.text, sub:(it.ev||it.label)+' · '+this.valText(it,v.v), tone:'clay', actLabel:'Got it', onAct:()=>self.dismiss(key), canDismiss:false })); }));
      if(cx.ga==null||cx.bw==null) gap('Enter '+[cx.ga==null?'GA':null,cx.bw==null?'birth weight':null].filter(Boolean).join(' & '),'GA- and weight-specific tasks and doses appear once entered','header'); }
    if(!gateBad&&!ghMode){
      if(!bwEntered) gap('Enter birth weight','Eligibility gate · line depths auto-calculate','header');
      if(!gaEntered) gap('Enter gestational age','Eligibility gate (≥ 36 wk; 35 wk = discuss)','header');
      if(!haveGas&&!dMet) gap('Enter cord or first baby gas','Physiologic criterion A or B','gases');
      if(!physioMet&&(physioClass==='B'||physioClass==='C')) gap((nPeri&&!nSig)?'Part D: event ✓ — still needs significant resuscitation':((!nPeri&&nSig)?'Part D: resuscitation ✓ — still needs a perinatal event':'Complete Part D — perinatal event + resuscitation'),(nPeri&&!nSig)?'Apgar ≤ 5 at 10 min or PPV at 10 min · Card 2':'Card 2 · Step 2','s2');
      if(!neuro) gap(sAns?('Finish the modified Sarnat evaluation ('+sAns+' / '+sd.length+')'):'Do the modified Sarnat evaluation','Sarnat card · top of page · logs with time performed','sarnat');
    }
    // once the screen has an answer, ask the team to log its decision (it goes on the timeline)
    if(!ghMode&&!dec&&vKey!=='neutral') next.push(mkNext({ text:'Log the team’s cooling decision', sub:'Cooling candidate or not cooling · goes on the timeline · not cooling starts hourly RN neuro checks', tone:'amber', actLabel:'Log →',
      onAct:(ev)=>self.openEd({kind:'dec',isNew:true,d:gateBad?'nocool':(vKey==='go'?'cool':'')},ev), hasGo:true, onGo:()=>self.goTo('verdict') }));
    const remIds={}; SEC.forEach(sec=>sec.items.forEach(it=>{ if(it.deadlineMin&&!ck[it.id]&&!st.dismissed['dl_'+it.id]) remIds[it.id]=1; }));
    const skipIfNot={s2os:1,s2c:1}, notCooling=!!(dec&&dec.d==='nocool');
    const crit=[]; SEC.forEach(sec=>{ if(sec.after) return; sec.items.forEach(it=>{ if(it.critical&&!ck[it.id]&&!remIds[it.id]&&!((gateBad||notCooling)&&!ghMode&&skipIfNot[it.id])) crit.push([it,sec]); }); });
    crit.slice(0,3).forEach(p=>{ const it=p[0], sec=p[1], ent=it.cap&&it.cap!=='time'; next.push(mkNext({ text:it.label, sub:'Card '+sec.n+' · '+sec.title+' · '+sec.window, tone:'ink', actLabel:ent?'Enter →':'✓ Done', onAct:ent?((ev)=>self.openEd({kind:'val',id:it.id},ev)):(()=>self.toggleItem(it,sec)), hasGo:true, onGo:()=>self.goTo(sec.id) })); });
    const nextShown=next.slice(0,6), nextMore=Math.max(0,next.length-6)+Math.max(0,crit.length-3);
    const goStyle={flex:'0 0 auto',border:'none',background:'transparent',color:'#5f8d75',fontSize:'12px',fontWeight:700,cursor:'pointer',padding:'4px 2px'};

    // ===================== Team cooling decision (verdict card) · hourly neuro-check to-dos · pop-up =====================
    const onGo=vKey==='go', decL=this.decList();
    const decBoxStyle={marginTop:'8px',paddingTop:'9px',borderTop:'1px solid '+(onGo?'rgba(255,255,255,.28)':'rgba(44,40,37,.12)'),display:'flex',flexDirection:'column',gap:'6px'};
    const decKickerStyle={fontSize:'10px',fontWeight:800,letterSpacing:'.1em',textTransform:'uppercase',color:onGo?'#d5f1f5':'#8a7f70'};
    const decBtnBase={borderRadius:'9px',padding:'7px 13px',fontSize:'13px',fontWeight:700,cursor:'pointer',whiteSpace:'nowrap'};
    const decBtns=[['cool','Cooling candidate','#138a9c'],['nocool','Not cooling','#8a6620']].map(p=>({label:p[1],onClick:(ev)=>self.openEd({kind:'dec',isNew:true,d:p[0]},ev),
      style:Object.assign({},decBtnBase,onGo?{border:'1px solid #fff',background:p[0]==='cool'?'#fff':'transparent',color:p[0]==='cool'?'#138a9c':'#fff'}:{border:'1px solid '+p[2],background:'#fff',color:p[2]})}));
    const decHintStyle={fontSize:'11.5px',fontWeight:600,lineHeight:1.35,color:onGo?'#d5f1f5':'#8a7f70'};
    let decPill='', decWhen='', decNcLine='';
    if(dec){ decPill=(dec.d==='cool'?'✓ ':'')+this.decName(dec.d); decWhen='logged for '+this.clock(dec.t)+' · '+this.ageTxt(dec.t)+(decL.length>1?' · '+decL.length+' entries on the timeline':'');
      if(nc) decNcLine=nc.n?('RN neuro checks every hour to '+coolHrs+' h: '+nc.doneN+' of '+nc.n+' done'+(nc.missedN?' · '+nc.missedN+' missed':'')+(nc.cur?' · '+(nc.cur.state==='over'?'overdue since ':'due ')+this.clock(nc.cur.due):(nc.next?' · next '+this.clock(nc.next.due):''))):'Logged after the '+coolHrs+'-hour mark — no hourly checks scheduled; continue routine neuro monitoring.';
      else decNcLine='Continue the cooling pathway — target 33.5 °C within '+coolHrs+' h.'; }
    const decPillStyle={fontSize:'13px',fontWeight:800,borderRadius:'999px',padding:'4px 11px',whiteSpace:'nowrap',...(dec&&dec.d==='cool'?(onGo?{background:'#fff',color:'#138a9c'}:{background:'#138a9c',color:'#fff'}):(onGo?{background:'rgba(255,255,255,.18)',color:'#fff'}:{background:'#8a6620',color:'#fff'}))};
    const decWhenStyle={fontSize:'12px',fontWeight:600,color:onGo?'#d5f1f5':'#6f665c',fontVariantNumeric:'tabular-nums'};
    const decChangeStyle={border:'1px solid '+(onGo?'rgba(255,255,255,.6)':'#d8cdbb'),background:'transparent',color:onGo?'#fff':'#4a443d',borderRadius:'8px',padding:'5px 10px',fontSize:'12px',fontWeight:700,cursor:'pointer',whiteSpace:'nowrap'};

    // the to-do list: one row per hourly check
    const ncRows=nc?nc.slots.map(s=>{ const d=s.done, chg=!!(d&&d.res==='chg'), live=s.state==='soon'||s.state==='over';
      const tone=d?(chg?'clay':'sage'):(s.state==='over'||s.state==='missed'?'clay':(s.state==='soon'?'amber':'ink')); const C={sage:['#3f6b52','#e7efe9','#cfe0d4'],clay:['#9c5238','#fbefe9','#e6ccbf'],amber:['#8a6620','#fbf3e2','#ecdcb8'],ink:['#8a7f70','#fdfbf7','#ece4d6']}[tone];
      const left=s.due-now, fm=(ms)=>{ ms=Math.abs(ms); return ms<120000?this.mmss(ms):(ms<3600000?Math.floor(ms/60000)+' min':Math.floor(ms/3600000)+' h '+Math.floor(ms%3600000/60000)+' min'); };
      const sub=d?('Done '+this.clock(d.t)+' · '+(chg?'change reported':'no change')):({soon:'due in '+fm(left),over:'overdue by '+fm(left),missed:'missed — not logged',upcoming:'in '+fm(left)}[s.state]);
      const am=Math.round((s.due-st.birth)/60000);
      return { label:this.clock(s.due)+' · '+Math.floor(am/60)+'h '+this.pad(am%60)+'m'+(s.final?' · 6-h mark':''), sub, glyph:d?(chg?'!':'✓'):'',
        rowStyle:{display:'flex',alignItems:'center',gap:'10px',padding:'7px 8px 7px 10px',background:C[1],border:'1px solid '+C[2],borderLeft:'4px solid '+C[0],borderRadius:'10px',animation:s.state==='over'?'hiePulse 1.6s infinite':'none'},
        subStyle:{fontSize:'11.5px',fontWeight:700,color:C[0],fontVariantNumeric:'tabular-nums'},
        boxStyle:{flex:'0 0 auto',width:'24px',height:'24px',borderRadius:'7px',border:d?'2px solid '+C[0]:'2px solid '+(live?C[0]:'#d3c8b6'),background:d?C[0]:'#fff',color:'#fff',fontSize:'13px',fontWeight:800,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',padding:0},
        onBox:(ev)=>{ if(!d&&live) self.ncLog(s.k,self.nowMs(),'ok'); else self.openEd({kind:'nc',k:s.k},ev); },
        editLabel:d?'Edit':(live?'Change…':'Log…'), onEdit:(ev)=>self.openEd({kind:'nc',k:s.k,res:live&&!d?'chg':undefined},ev),
        editStyle:{flex:'0 0 auto',border:'1px solid #e0d6c5',background:'#fff',color:'#4a443d',borderRadius:'8px',padding:'5px 9px',fontSize:'12px',fontWeight:700,cursor:'pointer',whiteSpace:'nowrap'} }; }):[];
    const ncCardStyle={background:'#fdfbf7',border:'1px solid #ecdcb8',borderTop:'3px solid #8a6620',borderRadius:'14px',padding:'12px 14px',scrollMarginTop:'170px'};
    const ncCount=nc?(nc.doneN+' of '+nc.n+' done'+(nc.missedN?' · '+nc.missedN+' missed':'')):'';
    const ncCountStyle={fontSize:'12px',fontWeight:800,color:nc&&nc.missedN?'#9c5238':(nc&&nc.n&&nc.doneN===nc.n?'#3f6b52':'#8a6620'),background:nc&&nc.missedN?'#fbefe9':(nc&&nc.n&&nc.doneN===nc.n?'#e7efe9':'#f6ecd6'),borderRadius:'999px',padding:'3px 10px',whiteSpace:'nowrap'};

    // pop-up: a due check (until logged or hidden on this device), else the new "not cooling" plan until acknowledged on this device
    let toast=null; const TB={border:'none',borderRadius:'9px',padding:'8px 13px',fontSize:'13px',fontWeight:700,cursor:'pointer',whiteSpace:'nowrap'};
    if(ncCur&&!(st.ncHide||{})[ncKey]){ const over=ncCur.state==='over';
      toast={tone:over?'over':'soon',kicker:(over?'Overdue':'Due '+(ncCur.due>now?'in '+this.mmss(ncCur.due-now):'now'))+' · RN neuro check '+(ncCur.k+1)+' of '+nc.n,
        title:'Neuro check due '+this.clock(ncCur.due)+(ncCur.final?' (6-h mark)':'')+(over?' · overdue by '+this.mmss(now-ncCur.due):''), text:'Not cooling · '+this.NC_TODO+'. Any change → tell the neonatologist.',
        btns:[{label:'✓ Done · no change',onClick:()=>self.ncLog(ncCur.k,self.nowMs(),'ok'),style:{...TB,background:'#5f8d75',color:'#fff'}},{label:'Change…',onClick:(ev)=>self.openEd({kind:'nc',k:ncCur.k,res:'chg'},ev),style:{...TB,background:'transparent',color:'#fdfbf7',border:'1px solid rgba(253,251,247,.45)'}}],
        onHide:()=>self.ncHideSlot(ncKey)}; }
    else if(dec&&dec.d==='nocool'&&!(st.ncAck||{})[dec.at]&&!(nc&&nc.closed)){
      toast={tone:'info',kicker:'Not cooling · logged for '+this.clock(dec.t),title:nc&&nc.n?'RN neuro checks every hour until '+coolHrs+' h of life':'No hourly checks — decided after the '+coolHrs+'-hour mark',
        text:nc&&nc.n?nc.slots.map(s=>this.clock(s.due)).join(' · ')+' — each pops up here when due; anyone on the team can log it.':'Continue routine neuro monitoring.',
        btns:[{label:'Got it',onClick:()=>self.ackNc(dec.at),style:{...TB,background:'#fdfbf7',color:'#2c2825'}}].concat(nc&&nc.n?[{label:'See the checks',onClick:()=>{ self.ackNc(dec.at); self.goTo('nc'); },style:{...TB,background:'transparent',color:'#fdfbf7',border:'1px solid rgba(253,251,247,.45)'}}]:[]),
        onHide:()=>self.ackNc(dec.at)}; }
    const TA={over:'#d9825f',soon:'#e0b04f',info:'#7fc6d1'}[toast?toast.tone:'info'];
    const toastStyle=toast?{position:'fixed',right:'16px',bottom:'16px',zIndex:85,width:'min(400px,calc(100vw - 24px))',background:'#2c2825',color:'#fdfbf7',borderRadius:'14px',borderLeft:'5px solid '+TA,padding:'12px 12px 12px 14px',boxShadow:'0 18px 44px -14px rgba(44,40,37,.55)',display:'flex',flexDirection:'column',gap:'10px',animation:toast.tone==='over'?'hiePulse 1.6s infinite':'hieToastIn .25s ease-out'}:{};

    // timeline (first hour expanded so early deadlines are readable)
    const ageH=Math.max(0,(now-st.birth)/3600000);
    const T=Math.min(24,Math.max(coolHrs,Math.ceil(ageH+0.25)));
    const FH=32; const X=h=>{ h=Math.max(0,Math.min(T,h)); return h<=1? h*FH : FH+(h-1)/(T-1)*(100-FH); };
    const tl={ ticks:[], events:[], dues:[] };
    const tk=[[0,'birth'],[10/60,'10m'],[0.5,'30m'],[1,'1h']]; const stp=T>12?2:1; for(let h=2;h<=T;h+=stp) tk.push([h,h+'h']);
    tl.ticks=tk.map(t=>({ label:t[1], style:{position:'absolute',left:X(t[0])+'%',top:'0',transform:t[0]===0?'none':(X(t[0])>97?'translateX(-100%)':'translateX(-50%)'),fontSize:'10.5px',fontWeight:600,color:'#a59a8d',whiteSpace:'nowrap'}, lineStyle:{position:'absolute',left:X(t[0])+'%',top:'-4px',width:'1px',height:'16px',background:'#d8cdbb'} }));
    const tlW=(typeof window!=='undefined'&&window.innerWidth)?Math.max(620,Math.min(1160,window.innerWidth-90)):1000; const GAP=Math.min(30,150/tlW*100);
    const lanes=[]; const place=(x)=>{ let L=lanes.findIndex(v=>x-v>=GAP); if(L<0){ if(lanes.length<4){ lanes.push(-99); L=lanes.length-1; } else { L=lanes.indexOf(Math.min.apply(null,lanes)); } } lanes[L]=x; return L; };
    const evs=[];
    const evMap={s2iv:'IV · gas · glucose',s2os:'Cooling order set',s2vitk:'Vitamin K',s2ul:'UAC / UVC',s2bg:'Babygram',s2abx:'Antibiotics',s2c:'Passive cooling',s3a:'Target 33.5 °C',s3e:'aEEG on',s4j:'Blood culture',s11reg:'HIE registry'};
    const phCol=(g)=>{ const p=parseFloat(g&&g.ph); if(isFinite(p)) return p<=7.0?'#c2412d':(p<=7.15?'#e08a1e':'#2f6fb0'); const c=this.gasClass(g); return c==='A'?'#c2412d':(c==='B'?'#e08a1e':'#2f6fb0'); };
    const gasTip=(name,g,when)=>{ const p=parseFloat(g.ph), c=parseFloat(g.pco2), b=parseFloat(String(g.bd||'').replace('−','-')), k=this.gasClass(g);
      return { title:name, lines:[['pH '+(isFinite(p)?p.toFixed(2):'—')],['pCO₂ '+(isFinite(c)?c+' mmHg':'—')],['BE '+(isFinite(b)?String(b).replace('-','−')+' mmol/L':'—')],
        [k==='A'?'Severe acidosis — criterion A':(k==='B'?'Moderate acidosis — criterion B (needs Part D)':'Does not meet A or B'),false,true],[when,true]] }; };
    const gLbl=(g)=>{ const p=parseFloat(g.ph); return isFinite(p)?'pH '+p.toFixed(2):'BE '+String(g.bd).replace('-','−'); };
    Object.keys(evMap).forEach(id=>{ const t=ck[id]; if(typeof t==='number') evs.push({key:'task_'+id,h:(t-st.birth)/3600000,label:evMap[id],kind:'task',t,title:evMap[id],lines:[['Checked '+this.clock(t)+' · '+this.hol(t)+' of life',true]]}); });
    [['Cord art','Cord arterial gas',cordArtS,'cordArt'],['Cord ven','Cord venous gas',cordVenS,'cordVen']].forEach(p=>{ const g=p[2]; if(g&&g.t&&this.gasHasVals(g)) evs.push({key:'gas_'+p[3],h:0,label:p[0]+' '+gLbl(g),kind:'gas',t:st.birth,color:phCol(g),...gasTip(p[1],g,'Cord gas · at birth')}); });
    sLog.forEach((l,i)=>{ const L=[]; if(l.sel) this.sarnatDef.forEach(r=>{ const j=l.sel[r.k]; if(j==null) return; const o=r.opts[j]; L.push([r.label+': '+o[0]+' ('+o[1]+')',o[1]===0,o[1]>0]); });
      const nv=this.neuroEval(l.sel); if(nv) L.push(['Neuro criterion: '+(nv.lvl==='met'?'met':(nv.lvl==='disc'?'team discretion':'not met'))+' — '+nv.why,false,true]);
      evs.push({key:'sar_'+i,h:Number(l.hol)||((l.t-st.birth)/3600000),label:'Mod. Sarnat '+l.score,kind:'sarnat',t:l.t,title:'Modified Sarnat '+l.score+' · '+this.clock(l.t)+' · '+l.hol+' h of life',lines:L}); });
    const parseHM=(v)=>{ if(!v) return null; const p=String(v).split(':').map(Number); if(p.length<2||!isFinite(p[0])) return null; const d=new Date(st.birth); d.setHours(p[0],p[1],0,0); let t=d.getTime(); if(t<st.birth-60000) t+=86400000; return t; };
    babyArr.forEach((g,i)=>{ const t=parseHM(g.time); if(t&&g.t&&this.gasHasVals(g)) evs.push({key:'gas_b'+i,h:(t-st.birth)/3600000,label:'Gas '+gLbl(g),kind:'gas',t,color:phCol(g),
      ...gasTip('Baby gas '+(i+1)+' · '+({art:'arterial',cap:'capillary',ven:'venous'}[g.type||'art']),g,this.clock(t)+' · '+this.hol(t)+' of life')}); });
    evs.sort((a,b)=>a.h-b.h);
    const kindC={task:'#5f8d75',sarnat:'#6b5ea8',gas:'#2f6f8f'};
    tl.events=evs.filter(e=>e.h>=-0.05&&e.h<=T).map(e=>{ const x=X(e.h), L=place(x), right=x>80;
      return { label:e.label, time:this.clock(e.t), onEnter:(ev)=>self.showTip(e.key,ev), onLeave:()=>self.hideTip(e.key), onTap:(ev)=>self.showTip(e.key,ev,true), style:{cursor:'help',position:'absolute',left:x+'%',bottom:(L*24)+'px',transform:right?'translateX(-100%)':'none',display:'flex',flexDirection:right?'row-reverse':'row',alignItems:'center',gap:'5px',whiteSpace:'nowrap'},
        dotStyle:{width:'9px',height:'9px',borderRadius:e.kind==='sarnat'?'2px':'99px',transform:e.kind==='sarnat'?'rotate(45deg)':'none',background:e.color||kindC[e.kind],flex:'0 0 auto',marginLeft:right?0:'-4.5px',marginRight:right?'-4.5px':0},
        labelStyle:{fontSize:'11px',fontWeight:700,color:'#2c2825',background:'rgba(253,251,247,.92)',borderRadius:'5px',padding:'1px 4px'} }; });
    const tlLaneH=Math.max(1,lanes.length)*24+6;
    const TL=this.tlModel(SEC,now,coolHrs);
    const tipEv=st.tip?((this._tlTips||{})[st.tip.k]||null):null;
    let tipStyle={}, tipDotStyle={}, tipTitle='', tipLines=[];
    if(tipEv){ const vw=(typeof window!=='undefined'?window.innerWidth:1000), vh=(typeof window!=='undefined'?window.innerHeight:800), W=Math.min(300,vw-16), H=34+tipEv.lines.length*18;
      let top=st.tip.y+10; if(top+H>vh-8) top=Math.max(8,st.tip.top-10-H);
      tipStyle={position:'fixed',left:Math.max(8,Math.min(vw-W-8,st.tip.x-W/2))+'px',top:top+'px',width:W+'px',zIndex:80,background:'#2c2825',color:'#fdfbf7',borderRadius:'10px',padding:'9px 12px',boxShadow:'0 10px 30px -10px rgba(0,0,0,.45)',pointerEvents:'none',fontSize:'12px',lineHeight:1.45,fontVariantNumeric:'tabular-nums'};
      tipDotStyle={width:'9px',height:'9px',flex:'0 0 auto',borderRadius:(tipEv.kind==='sarnat'||tipEv.kind==='band')?'2px':'99px',transform:tipEv.kind==='sarnat'?'rotate(45deg)':'none',background:tipEv.color||kindC[tipEv.kind]};
      tipTitle=tipEv.title; tipLines=tipEv.lines.map(l=>({text:l[0],style:{color:l[1]?'#a59a8d':'#fdfbf7',fontWeight:l[2]?700:400}})); }
    const dueDefs=[[10/60,'Apgar 10′','s1e'],[0.5,'Gas + glucose by 30 m','s2iv'],[coolHrs,'Cool by '+coolHrs+' h','s3a']];
    const dLanes=[];
    tl.dues=dueDefs.map(d=>{ const done=!!ck[d[2]], over=!done&&ageH>d[0], x=X(d[0]), right=x>80; const col=done?'#3f6b52':(over?'#9c5238':'#8a6620');
      let L=dLanes.findIndex(v=>x-v>=18); if(L<0){ dLanes.push(-99); L=dLanes.length-1; } dLanes[L]=x;
      return { label:(done?'✓ ':(over?'⚠ ':''))+d[1], style:{position:'absolute',left:x+'%',top:(L*26)+'px',transform:right?'translateX(-100%)':'translateX(-6px)',fontSize:'11px',fontWeight:700,color:col,whiteSpace:'nowrap',background:done?'#e7efe9':(over?'#f2e2da':'#f6ecd6'),borderRadius:'6px',padding:'2px 6px'},
        pinStyle:{position:'absolute',left:x+'%',top:'-9px',width:'2px',height:'18px',background:col,transform:'translateX(-1px)'} }; });
    const tlWindowStyle={position:'absolute',left:'0',top:'0',bottom:'0',width:X(coolHrs)+'%',background:'#e3ede6',borderRadius:'99px 0 0 99px'};
    const tlAfterStyle={position:'absolute',left:X(coolHrs)+'%',top:'0',bottom:'0',right:'0',background:'repeating-linear-gradient(45deg,#f2e2da,#f2e2da 4px,#f7ece6 4px,#f7ece6 8px)',borderRadius:'0 99px 99px 0'};
    const tlElapsedStyle={position:'absolute',left:'0',top:'0',bottom:'0',width:X(ageH)+'%',background:ageH>coolHrs?'#c98b73':'#7fa88f',borderRadius:'99px',opacity:.85};
    const tlNowStyle={pointerEvents:'none',position:'absolute',left:X(ageH)+'%',top:'-'+(tlLaneH+4)+'px',bottom:'-6px',width:'2px',background:'#2c2825',transform:'translateX(-1px)'};
    const tlNowLabelStyle={pointerEvents:'none',position:'absolute',left:X(ageH)+'%',top:'-'+(tlLaneH+22)+'px',transform:X(ageH)>85?'translateX(-100%)':(X(ageH)<5?'translateX(-7px)':'translateX(-50%)'),fontSize:'10.5px',fontWeight:800,letterSpacing:'.06em',textTransform:'uppercase',color:'#fff',background:'#2c2825',borderRadius:'5px',padding:'2px 6px',whiteSpace:'nowrap'};
    const tlBoxStyle={position:'relative',margin:(tlLaneH+30)+'px 6px 0',height:'10px'};
    const ahh=Math.floor(ageH), amm=Math.floor((ageH-ahh)*60); const tlNowLabel='Now · '+(ahh?ahh+'h ':'')+amm+'m';

    // ===================== Transport handoff summary =====================
    let handoffText='';
    if(st.handoffOpen&&ghMode) handoffText=this.ghHandoff(SEC,now);
    else if(st.handoffOpen){
      const L=[]; const gl=(g,po2)=>{ const v=gasLine(g,po2); return v||'—'; };
      L.push('HIE / THERAPEUTIC HYPOTHERMIA — TRANSFER HANDOFF');
      L.push('Generated '+this.clock(now)+' · age '+ahh+'h '+this.pad(amm)+'m · decision-support summary, verify before use · no names or MRNs (attach KPHC label)');
      L.push('');
      L.push('BIRTH');
      L.push('Center of birth: '+(st.center||'not set'));
      L.push('Birth time '+this.clock(st.birth)+' · GA '+(gaEntered?gaWn+'+'+gaDn+' wk':'not entered')+' · BW '+(bwEntered?bwNum.toFixed(2)+' kg':'not entered'));
      L.push('Apgars 1′ '+apgarCells[0].val+' · 5′ '+apgarCells[1].val+' · 10′ '+apgarCells[2].val);
      L.push('');
      L.push('COOLING DECISION: '+vTitle.toUpperCase());
      if(vDetail) L.push(vDetail);
      if(decL.length) decL.forEach((e,i)=>L.push((i===decL.length-1?'TEAM DECISION (logged): ':'  earlier entry: ')+this.decName(e.d).toUpperCase()+' — '+this.clock(e.t)+' ('+this.hol(e.t)+' of life)'));
      else L.push('TEAM DECISION: not logged yet');
      if(nc){ L.push('HOURLY RN NEURO CHECKS (not cooling, until '+coolHrs+' h): '+(nc.n?nc.doneN+' of '+nc.n+' done'+(nc.missedN?' · '+nc.missedN+' missed':''):'none scheduled — decided after '+coolHrs+' h'));
        nc.slots.forEach(s=>L.push('  '+(s.done?'✓':'☐')+' due '+this.clock(s.due)+' ('+this.hol(s.due)+')'+(s.done?' — done '+this.clock(s.done.t)+(s.done.res==='chg'?' · CHANGE REPORTED':' · no change'):({missed:' — missed',over:' — overdue',soon:' — due now',upcoming:''}[s.state])))); }
      L.push('• Entry: GA '+(gaEntered?gaWn+'+'+gaDn+' wk'+(gaIneligible?' (below 35 wk)':(gaDiscuss?' (35 wk — discuss)':' ✓')):'—')+' · BW '+(bwEntered?bwNum.toFixed(2)+' kg'+(bwIneligible?' (below 1.8 kg)':' ✓'):'—')+' · age at summary '+ahh+'h '+this.pad(amm)+'m'+(ageOk?' (within 6 h)':' (past 6 h)'));
      L.push('• Physiologic: '+physioWhy+(haveGas?' — '+gasStr:''));
      const pe=Object.keys(periSel).filter(k=>periSel[k]), sr=Object.keys(sigSel).filter(k=>sigSel[k]);
      L.push('  Perinatal event: '+(pe.length?pe.join(', '):'none selected')+' · Resuscitation: '+(sr.length?sr.join(', '):'none selected'));
      L.push('• Neurologic: '+(latestExam?('latest modified Sarnat evaluation '+latestExam.score+' at '+latestExam.hol+' h of life'):'no exam logged')+(neuro?' — '+(neuro.lvl==='met'?'criterion met':(neuro.lvl==='disc'?'team discretion':'not meeting criteria'))+' ('+neuro.why+')':''));
      if(trendTxt) L.push('  Modified Sarnat trend: '+trendTxt);
      L.push('');
      L.push('BLOOD GASES');
      if(cordArtS.t&&gasLine(cordArtS)) L.push('Cord arterial: '+gl(cordArtS));
      if(cordVenS.t&&gasLine(cordVenS)) L.push('Cord venous: '+gl(cordVenS));
      babyArr.forEach((g,i)=>{ if(g.t&&gasLine(g)) L.push('Baby gas '+(i+1)+' ('+({art:'arterial',cap:'capillary',ven:'venous'}[g.type||'art'])+(g.time?' '+g.time:'')+'): '+gl(g)); });
      if(!haveGas) L.push('None entered');
      L.push('');
      L.push('MODIFIED SARNAT EVALUATIONS');
      if(sLog.length) sLog.forEach(l=>L.push('• '+this.sarnatProse(l))); else L.push('None logged');
      L.push('');
      L.push('KEY TIMES');
      const kt=[['s2c','Passive cooling started'],['s2os','Cooling order set placed'],['s3a','Target 33.5 °C set / probe placed'],['s3e','aEEG applied'],['s2iv','PIV + venous gas + glucose'],['s2vitk','Vitamin K'],['s2ul','Umbilical lines'],['s2abx','Antibiotics'],['s4j','Blood culture']];
      kt.forEach(p=>{ if(typeof ck[p[0]]==='number') L.push('• '+p[1]+': '+this.clock(ck[p[0]])+' ('+this.hol(ck[p[0]])+')'); });
      if(!kt.some(p=>ck[p[0]])) L.push('None recorded');
      if(bwEntered) L.push('Line/ETT depth estimates from BW (verify on X-ray): UVC '+uvcDepth+' · UAC '+uacDepth+' · ETT '+ettDepth);
      L.push('');
      L.push('COMPLETED TASKS');
      SEC.forEach(sec=>{ const done=sec.items.filter(it=>typeof ck[it.id]==='number'); if(!done.length) return; L.push(sec.title+':'); done.forEach(it=>L.push('  ✓ '+this.clock(ck[it.id])+'  '+it.label)); });
      L.push('');
      L.push('OUTSTANDING TIME-CRITICAL ITEMS');
      const out=[]; SEC.forEach(sec=>sec.items.forEach(it=>{ if(it.critical&&!ck[it.id]&&!(notCooling&&skipIfNot[it.id])) out.push('  ☐ '+it.label); }));
      L.push(out.length?out.join('\n'):'None');
      const cuA=[], cuR=[]; SEC.forEach(sec=>{ sec.items.forEach(it=>{ if(it.added) cuA.push('  '+(ck[it.id]?'✓':'☐')+' '+it.label+' ('+sec.title+')'); }); (sec.hidden||[]).forEach(h=>cuR.push('  – '+h.label)); });
      if(cuA.length||cuR.length){ L.push(''); L.push('LIST CHANGES FOR THIS BABY'); if(cuA.length){ L.push('Added to-dos:'); cuA.forEach(x=>L.push(x)); } if(cuR.length){ L.push('Standard items removed from this list:'); cuR.forEach(x=>L.push(x)); } }
      handoffText=L.join('\n');
    }
    const btnBase={borderRadius:'9px',padding:'8px 13px',fontSize:'12.5px',fontWeight:700,cursor:'pointer',whiteSpace:'nowrap'};
    const btnGo={border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff'}, btnOff={border:'1px solid #efe8dc',background:'#efe8dc',color:'#bdb3a4',cursor:'default'};
    const neuroLine= latestExam?('Latest score '+latestExam.score+' @ '+latestExam.hol+' h of life'+(neuro?' — '+(neuro.lvl==='met'?'criterion met':(neuro.lvl==='disc'?'team discretion':'not meeting criteria'))+' ('+neuro.why+')':'')+(trendTxt?' · trend '+trendTxt:'')):(sAns?('In progress — '+sAns+' of '+sd.length+' signs scored'):'Not yet scored');
    const gasHeadNote= haveGas?('Worst pH '+worstPhStr+' · BE '+worstBeStr+' · '+(physioClass==='A'?'Severe (A)':(physioClass==='B'?'Moderate (B)':'Not A/B'))):'none entered yet';
    const headNote=(tone)=>({flex:'1 1 0',minWidth:0,fontSize:'12px',fontWeight:700,fontVariantNumeric:'tabular-nums',color:{bad:'#9c5238',warn:'#8a6620',ok:'#3f6b52',none:'#a59a8d',met:'#0f6b7a'}[tone]});
    const gasHeadNoteStyle=headNote(!haveGas?'none':(physioMet&&!gateBad)?'met':(physioClass==='A'?'bad':(physioClass==='B'?'warn':'none')));
    const sarDue=!!(st.nextSarnat&&now>=st.nextSarnat);
    const sarHeadNote= latestExam?('Score '+latestExam.score+' @ '+latestExam.hol+' h'+(trendTxt?' · '+trendTxt:'')+(nextSarnatTxt?' · '+nextSarnatTxt:'')):(sAns?(sAns+' of '+sd.length+' scored'):'tap one per sign');
    const sarHeadNoteStyle=headNote(sarDue?'bad':(neuro&&neuro.lvl==='met'&&!gateBad)?'met':(latestExam?'ok':(sAns?'warn':'none')));
    const chev=(open)=>({fontSize:'16px',color:'#bdb3a4',transform:open?'rotate(180deg)':'none',display:'inline-block',lineHeight:1,transition:'transform .2s'});
    const rows=[];
    const OPT_ON={border:'1px solid #94680c',background:'#94680c',color:'#fff',borderRadius:'9px',padding:'7px 12px',fontSize:'13px',fontWeight:700,cursor:'pointer',lineHeight:1.2};
    const OPT_OFF={border:'1px solid #d8cdbb',background:'#fff',color:'#4a443d',borderRadius:'9px',padding:'7px 12px',fontSize:'13px',fontWeight:600,cursor:'pointer',lineHeight:1.2};
    secList.forEach(sec=>{
      const req=sec.items.filter(it=>!it.optional&&(!it.lockedBy||ck[it.lockedBy]));
      const reqCount=req.length, doneCount=req.filter(it=>ck[it.id]).length;
      if(!(ghMode&&sec.after)){ reqTotal+=reqCount; doneTotal+=doneCount; }
      let roleHidden=0;
      const allDone=reqCount>0&&doneCount===reqCount, frac=reqCount?doneCount/reqCount:0;
      const ringColor=allDone?'#5f8d75':(doneCount>0?'#bf8f44':'#d8cdbb');
      const expanded=!!st.expanded[sec.id];
      const activeItems=[], doneItems=[];
      sec.items.forEach(item=>{
        if(ck[item.id]&&!self.keepActive(item)){ const vv=(st.vals||{})[item.id], tt=ck[item.id];
          doneItems.push({ id:item.id, label:item.label, onToggle:()=>self.toggleItem(item,sec), hasVal:!!(vv&&vv.v!=null), valText:vv?self.valText(item,vv.v):'',
            timeVal:typeof tt==='number'?self.clock(tt):'', onTime:(e)=>self.setCheckedTime(item.id,e.target.value),
            hasLate:!!(item.deadlineMin&&typeof tt==='number'&&(tt-st.birth)/60000>item.deadlineMin), lateText:item.deadlineMin?'after the '+item.deadlineMin+'′ target':'' }); return; }
        if(ghMode&&st.roleF&&item.roles&&item.roles.length&&item.roles.indexOf(st.roleF)<0){ roleHidden++; return; }
        const locked=item.lockedBy && !ck[item.lockedBy];
        let timerText=null, timerStyle=null;
        if(item.deadlineMin){ const due=st.birth+item.deadlineMin*60000, remain=due-now, over=remain<0, acc=over?ACC.clay:ACC.amber;
          timerText=item.timerLabel+' · '+(over?'overdue '+this.mmss(remain):this.mmss(remain)+' left');
          timerStyle={fontSize:'11px',fontWeight:600,color:acc.t,background:acc.bg,borderRadius:'999px',padding:'3px 9px'}; }
        const ai={ id:item.id, label:item.label, note:item.note||null, critical:!!item.critical, locked:!!locked, lockLabel:item.lockLabel||'', timerText, timerStyle,
          hasTags:!!(item.critical||timerText||locked),
          rowStyle:{display:'flex',alignItems:'flex-start',gap:'11px',padding:'9px 8px',borderRadius:'10px',background:locked?'#f7f2ea':'transparent',opacity:locked?.72:1},
          labelStyle:{fontSize:'14px',fontWeight:500,color:locked?'#a59a8d':'#2c2825',lineHeight:1.35},
          boxStyle:locked?{flex:'0 0 auto',width:'22px',height:'22px',marginTop:'1px',borderRadius:'7px',border:'2px dashed #d8cdbb',background:'#efe8dc',cursor:'default'}:{flex:'0 0 auto',width:'22px',height:'22px',marginTop:'1px',borderRadius:'7px',border:'2px solid #d3c8b6',background:'#fff',color:'transparent',cursor:'pointer'},
          boxGlyph:'', onToggle: locked?(()=>{}):(()=>self.toggleItem(item,sec)) };
        if(ghMode||item.cap||item.roles){ const vr=self.variantOf(item,cx)||{}; const nt=vr.note||item.note||null; ai.note=vr.alert?null:nt; ai.hasAlertNote=!!(vr.alert&&nt); ai.alertNote=vr.alert?nt:'';
          const trig=vr.trigger||item.trigger||''; ai.hasTrigger=!!trig; ai.trigger=trig; ai.isOptional=!!item.optional; ai.hasFlag=!!item.flag; ai.flag=item.flag||'';
          ai.hasRoles=!!(item.roles&&item.roles.length); ai.roleText=(item.roles||[]).join(' · '); ai.hasMeta=ai.hasRoles||ai.hasTrigger||ai.isOptional||ai.hasFlag;
          const cap=item.cap||'', vv=(st.vals||{})[item.id], v=vv?vv.v:undefined;
          ai.isOpts=cap==='choice'||cap==='multi'; ai.isText=cap==='text'; ai.isEntry=['temp','roomtemp','glu','fio2','num'].includes(cap);
          if(ai.isOpts) ai.opts=(item.options||[]).map(o=>{ const on=Array.isArray(v)?v.indexOf(o)>=0:v===o; return {label:o,onClick:()=>self.tapOpt(item,o),style:on?OPT_ON:OPT_OFF}; });
          if(ai.isEntry||ai.isText){ const er=(st.vdErr||{})[item.id], pend=(st.vd||{})[item.id]!=null;
            ai.valDraft=self.draftOf(item); ai.onValInput=(e)=>self.setVd(item.id,e.target.value); ai.onValBlur=()=>setTimeout(()=>self.commitVd(item),150);
            ai.onValKey=(e)=>{ if(e&&e.key==='Enter'&&!e.shiftKey){ e.preventDefault&&e.preventDefault(); self.commitVd(item); try{ e.target.blur(); }catch(_){} } if(e&&e.key==='Escape'){ self.dropDraft('vd',item.id); try{ e.target.blur(); }catch(_){} } };
            ai.valUnit=cap==='temp'||cap==='roomtemp'?(self.units()==='F'?'°F':'°C'):(cap==='glu'?'mg/dL':(cap==='fio2'?'%':(item.unit||'')));
            ai.valPlaceholder=cap==='temp'?(self.units()==='F'?'98.2':'36.8'):(cap==='roomtemp'?(self.units()==='F'?'78':'25.5'):(cap==='glu'?'mg/dL':(item.placeholder||'')));
            ai.hasValErr=!!er; ai.valErr=er||'';
            ai.valInStyle={width:ai.isText?'100%':'112px',fontFamily:'inherit',fontSize:'17px',fontWeight:600,fontVariantNumeric:'tabular-nums',color:'#2c2825',background:'#fff',border:er?'2px solid #b16a51':(pend?'2px solid #bf8f44':'1px solid #d8cdbb'),borderRadius:'9px',padding:'7px 10px',textAlign:ai.isText?'left':'center'}; }
          let hint='', tone='none';
          if(cap==='temp'){ if(v!=null){ const g=self.tempGoal(v); hint=self.fmtT(v)+(g==='ok'?' · in goal':(g==='low'?' · below goal':' · above goal')); tone=g==='ok'?'ok':'bad'; } else hint='goal 97.7–99.5 °F (36.5–37.5 °C) · type °F or °C'; }
          if(cap==='roomtemp'){ if(v!=null){ const ok=!item.goal||(v>=item.goal[0]&&v<=item.goal[1]); hint=self.fmtT(v)+(item.goal?(ok?' · in goal':' · outside goal'):''); tone=ok?'ok':'warn'; } else hint=item.goal?'goal '+self.fmtT(item.goal[0],true)+'–'+self.fmtT(item.goal[1],true):''; }
          if(cap==='glu'&&v!=null){ tone=v<40?'bad':'ok'; hint=v<40?'below 40 mg/dL':'40 mg/dL or more'; }
          if(cap==='fio2'&&v!=null){ tone=v>30?'warn':'ok'; hint=v>30?'over 30% — consider surfactant':''; }
          if(cap==='num'&&v!=null&&item.goal){ const ok=v>=item.goal[0]&&v<=item.goal[1]; tone=ok?'ok':'warn'; hint=ok?'in goal':'outside goal '+item.goal[0]+'–'+item.goal[1]+(item.unit?' '+item.unit:''); }
          ai.hasHint=!!hint; ai.valHint=hint; ai.valHintStyle={fontSize:'12px',fontWeight:700,color:{ok:'#3f6b52',warn:'#8a6620',bad:'#9c5238',none:'#a59a8d'}[tone]};
          ai.hasLow=!!(item.low&&v!=null&&v<item.low.below); ai.lowText=item.low?item.low.text:'';
          if(ck[item.id]){ ai.boxGlyph='✓'; ai.boxStyle={flex:'0 0 auto',width:'22px',height:'22px',marginTop:'1px',borderRadius:'7px',border:'2px solid #5f8d75',background:'#5f8d75',color:'#fff',fontSize:'13px',fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer'}; } }
        const editing=st.editSec===sec.id; ai.editing=editing; ai.notEditing=!editing;
        if(item.added||item.edited){ ai.hasMark=true; ai.mark=item.added?'Added':'Edited'; ai.hasTags=true; }
        if(editing){ const dv=(st.itemDraft||{})[item.id];
          ai.editValue=dv!=null?dv:item.label;
          ai.onEditInput=(e)=>{ const v=e.target.value; self.setState(s=>({itemDraft:{...(s.itemDraft||{}),[item.id]:v}})); };
          ai.onEditCommit=()=>setTimeout(()=>self.commitItemEdit(sec.id,item.id),180); /* after any click that caused the blur, so the row does not shift under the pointer */ ai.onEditKey=(e)=>self.onItemKey(item.id,e);
          ai.onToggleCritical=()=>self.toggleCritical(sec.id,item.id);
          ai.critBtnStyle=Object.assign({borderRadius:'8px',padding:'7px 10px',fontSize:'12px',fontWeight:700,cursor:'pointer',whiteSpace:'nowrap'},item.critical?{border:'1px solid #b16a51',background:'#b16a51',color:'#fff'}:{border:'1px solid #e0d6c5',background:'#fff',color:'#8a7f70'});
          ai.onRemove=()=>self.removeItem(sec.id,item.id); ai.removeLabel=item.added?'Delete':'Remove';
          ai.hasOrig=!!item.edited; ai.origText=item.orig?(item.orig.label+((!!item.orig.critical)!==(!!item.critical)?(item.orig.critical?' · time-critical':' · not time-critical'):'')):''; ai.onRestoreText=()=>self.restoreItemText(sec.id,item.id); }
        if(item.detail){ const open=!!st.detail[item.id]; ai.hasDetail=true; ai.detail=item.detail; ai.detailOpen=open; ai.detailToggleLabel=open?'Hide details':'Details'; ai.detailChevStyle={fontSize:'13px',transform:open?'rotate(180deg)':'none',display:'inline-block',transition:'transform .2s'}; ai.onToggleDetail=()=>self.toggleDetail(item.id); }
        if(item.id==='s11neuro'){ const lg=st.sarnatLog||[]; ai.hasSarnatNotes=lg.length>0; ai.sarnatNotes=lg.map(l=>self.sarnatProse(l)); ai.onCopySarnat=()=>self.copySarnat(); ai.copyLabel=st.copied?'Copied ✓':(lg.length>1?'Copy all':'Copy'); }
        if(item.apgar){ const a=st.apgar||{};
          ai.hasApgar=true;
          ai.apgar={ colLabels:['1 min','5 min','10 min'], onDone:()=>self.doneApgar(),
            rows: apgarDef.map(p=>({ label:p[1], cells:[0,1,2].map(c=>({ opts:[0,1,2].map(v=>{ const sel=a[p[0]+'.'+c]===v; return { label:String(v), onClick:()=>self.selectApgar(p[0],c,v),
              style: sel?{width:'30px',height:'30px',borderRadius:'8px',border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff',fontSize:'13px',fontWeight:700,cursor:'pointer'}:{width:'30px',height:'30px',borderRadius:'8px',border:'1px solid #e0d6c5',background:'#fdfbf7',color:'#8a7f70',fontSize:'13px',fontWeight:600,cursor:'pointer'} }; }) })) })),
            totals:[0,1,2].map(c=>{ let any=false,sum=0; apgarDef.forEach(p=>{ const v=a[p[0]+'.'+c]; if(v!=null){any=true;sum+=v;} }); return any?String(sum):'—'; }) };
        }
        if(item.sarnat){ const sar=st.sarnat||{}; let total=0, answered=0;
          ai.sarnatRows=item.sarnat.map(row=>{ const sel=sar[row.k], hasSel=(sel!==undefined&&sel!==null); if(hasSel){ total+=row.opts[sel][1]; answered++; }
            return { label:row.label, opts:row.opts.map((o,i)=>({ label:o[0], onClick:()=>self.selectSarnat(row.k,i),
              style: i===sel ? {border:'1px solid #5f8d75',background:'#5f8d75',color:'#fff',borderRadius:'8px',padding:'6px 11px',fontSize:'12.5px',fontWeight:600,cursor:'pointer',lineHeight:1.2,whiteSpace:'nowrap'}
                : {border:'1px solid #e0d6c5',background:'#fdfbf7',color:'#4a443d',borderRadius:'8px',padding:'6px 11px',fontSize:'12.5px',fontWeight:500,cursor:'pointer',lineHeight:1.2,whiteSpace:'nowrap'} })) };
          });
          const complete=answered===item.sarnat.length;
          const hol0=Math.round((now-st.birth)/3600000*10)/10;
          const logArr=st.sarnatLog||[];
          ai.hasSarnat=true; ai.sarnatTotal=total; ai.sarnatComplete=complete;
          ai.sarnatSummary = complete ? ('Infant has total encephalopathy score of '+total+'.') : (answered+' of '+item.sarnat.length+' signs scored');
          ai.sarnatScoreStyle={flex:'0 0 auto',minWidth:'42px',height:'42px',padding:'0 13px',borderRadius:'11px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'20px',fontWeight:700,fontVariantNumeric:'tabular-nums',background:complete?'#5f8d75':'#efe8dc',color:complete?'#fff':'#8a7f70'};
          ai.sarnatHolValue=(st.sarnatHol!=null?st.sarnatHol:''); ai.sarnatHolPlaceholder=String(hol0);
          ai.onSarnatHol=(e)=>self.onSarnatHol(e); ai.onLogSarnat=()=>self.logSarnat(item);
          ai.hasSarnatLog=logArr.length>0; ai.sarnatLogChips=logArr.map(l=>'Score '+l.score+' @ '+l.hol+' h');
        }
        activeItems.push(ai);
      });
      activeItems.sort((a,b)=>(a.locked?1:0)-(b.locked?1:0));

      let headerNote=null, tone='clay';
      if(sec.headerNote){ headerNote=sec.headerNote; tone=sec.headerNoteTone||'clay'; }
      if(sec.sarnatHeader){ const log=st.sarnatLog||[]; if(log.length){ const last=log[log.length-1]; headerNote='Latest encephalopathy score '+last.score+' @ '+last.hol+' h of life · '+log.length+' evaluation'+(log.length>1?'s':'')+' logged'; tone='sage'; } }
      const toneColor={clay:'#9c5238',sage:'#3f6b52',amber:'#8a6620'}[tone]||'#9c5238';

      const editing=st.editSec===sec.id, addV=(st.addDraft||{})[sec.id]||'';
      const hiddenItems=(sec.hidden||[]).map(h=>({label:h.label,onRestore:()=>self.restoreItem(sec.id,h.id)}));
      const titleD=(st.titleDraft||{})[sec.id];
      rows.push({ id:sec.id, domId:'hactt-sec-'+sec.id, hasRoleHidden:roleHidden>0, roleHiddenText:roleHidden+' task'+(roleHidden===1?'':'s')+' for other roles hidden · '+st.roleF+' view', n:sec.n, title:sec.title, window:sec.window,
        editing, onToggleEdit:()=>self.toggleEdit(sec.id), editLabel:editing?'Done editing':'Edit list', editBtnStyle:Object.assign({},btnBase,editing?{border:'1px solid #6b5ea8',background:'#6b5ea8',color:'#fff'}:{border:'1px solid #d8cdbb',background:'#fdfbf7',color:'#4a443d'}),
        addValue:addV, onAddInput:(e)=>{ const v=e.target.value; self.setState(s=>({addDraft:{...(s.addDraft||{}),[sec.id]:v}})); }, onAddKey:(e)=>{ if(e&&e.key==='Enter'){ e.preventDefault&&e.preventDefault(); self.addItem(sec.id); } }, onAdd:()=>self.addItem(sec.id),
        addBtnStyle:Object.assign({},btnBase,addV.trim()?btnGo:btnOff),
        hasHidden:hiddenItems.length>0, hiddenCount:hiddenItems.length, hiddenItems,
        isCustom:!!sec.custom, hasPill:!!sec.customized, pill:sec.custom?'Added card':'Edited for this baby',
        editNote:(self.isLead()||self.isAdmin())?'Editing this baby’s copy of the card — change wording, flag time-critical, remove or add items. To make these changes your site’s standard for new admissions, use “Save to site list”.':'Editing this baby’s copy of the card — change wording, flag time-critical, remove or add items. Your site’s list and the master list are not changed.',
        canPromote:(self.isLead()||self.isAdmin())&&!!sec.customized&&!!(self.myCenter()||st.center), onPromote:()=>self.promoteCard(sec.id),
        promoteLabel:(st.promo&&st.promo.sec===sec.id&&st.promo.state==='saving')?'Saving…':'Save to '+(self.myCenter()||st.center||'site')+' site list',
        promoteStyle:{borderRadius:'9px',padding:'8px 13px',fontSize:'12.5px',fontWeight:700,cursor:'pointer',whiteSpace:'nowrap',border:'1px solid #3f6b52',background:'#3f6b52',color:'#fff'},
        hasPromoMsg:!!(st.promo&&st.promo.sec===sec.id&&st.promo.text), promoMsg:(st.promo&&st.promo.sec===sec.id&&st.promo.text)||'',
        promoMsgStyle:{fontSize:'12.5px',fontWeight:700,borderRadius:'8px',padding:'7px 10px',color:(st.promo&&st.promo.state==='err')?'#9c5238':'#3f6b52',background:(st.promo&&st.promo.state==='err')?'#fbefe9':'#e7efe9'},
        canReset:!sec.custom&&!!sec.customized, onReset:()=>self.resetSec(sec.id), resetLabel:st.resetSec===sec.id?'Confirm — restore the standard list':'Restore the standard list',
        resetStyle:Object.assign({},btnBase,st.resetSec===sec.id?{border:'1px solid #b16a51',background:'#b16a51',color:'#fff'}:{border:'1px solid #d9d5ee',background:'#fff',color:'#4b4279'}),
        titleValue:titleD!=null?titleD:sec.title, onTitleInput:(e)=>{ const v=e.target.value; self.setState(s=>({titleDraft:{...(s.titleDraft||{}),[sec.id]:v}})); }, onTitleCommit:()=>setTimeout(()=>self.renameCard(sec.id),180), onTitleKey:(e)=>{ if(e&&e.key==='Enter'){ e.preventDefault&&e.preventDefault(); try{ e.target.blur(); }catch(_){} } },
        onRemoveCard:()=>self.removeCard(sec.id), removeCardLabel:st.delCard===sec.id?'Confirm — delete card':'Delete card',
        removeCardStyle:Object.assign({},btnBase,st.delCard===sec.id?{border:'1px solid #b16a51',background:'#b16a51',color:'#fff'}:{border:'1px solid #e0c9bd',background:'#f7ece6',color:'#9c5238'}),
        neuroLine, onGoSarnat:()=>self.goTo('sarnat'), goSarnatLabel:latestExam?'Score again ↑':'Score it ↑',
        phones:!!sec.phones,
        bwGateCardStyle, bwGateValue, bwGateValueStyle, bwGateNote, bwGateNoteStyle,
        ageGateCardStyle, ageGateValue, ageGateValueStyle, ageGateNote, ageGateNoteStyle,
        gaGateCardStyle, gaGateValue, gaGateValueStyle, gaGateNote, gaGateNoteStyle,
        algoNotEligible:bwIneligible||gaIneligible, algoNotEligibleText, algoDiscuss:gaDiscuss&&!(bwIneligible||gaIneligible), algoDiscussText:'Gestational age '+gaWn+'+'+gaDn+' wk — cooling at 35 0/7–35 6/7 is case-by-case: discuss with family and the cooling center.',
        physioVerdictStyle, physioVerdictIcon:vIcon, physioVerdictText:vText,
        physioAStyle, physioABadge, physioABadgeStyle,
        physioBStyle, physioBBadge, physioBBadgeStyle,
        physioCStyle, physioCBadge, physioCBadgeStyle,
        physioDStyle, physioDBadge, physioDBadgeStyle,
        perinatalChips, sigResusBtns,
        ...sarnatVals,
        algo:!!sec.algo, algoGridOpen:!!st.detail['__algogrid'], onToggleAlgoGrid:()=>self.toggleDetail('__algogrid'),
        algoGridChevStyle:{fontSize:'13px',transform:st.detail['__algogrid']?'rotate(180deg)':'none',display:'inline-block',transition:'transform .2s'},
        headerNote, headerNoteStyle:{fontSize:'11.5px',fontWeight:600,color:toneColor,marginTop:'3px',lineHeight:1.3},
        ringColor, ringC, ringOffset:ringC*(1-frac), countText:doneCount+'/'+reqCount, allDone, expanded,
        doneCount:doneItems.length, hasDone:doneItems.length>0, trayOpen:!!st.tray[sec.id], activeItems, doneItems,
        onToggle:()=>self.toggleSec(sec.id), onToggleTray:()=>self.toggleTray(sec.id),
        onGripClick:(e)=>self.onGripClick(e), onGripDragStart:(e)=>self.onGripDragStart(sec.id,e), onGripDragEnd:()=>self.onGripDragEnd(),
        onRowDragOver:(e)=>self.rowDragOver(e), onRowDragEnter:()=>self.rowDragEnter(sec.id), onRowDrop:(e)=>self.rowDragOver(e),
        tileStyle:this.tileBase(),
        headerStyle:{width:'100%',display:'flex',alignItems:'center',gap:'11px',padding:'15px 16px',background:'transparent',border:'none',borderBottom:expanded?'1px solid #f1ead5':'none',cursor:'pointer',textAlign:'left'},
        numStyle:{flex:'0 0 auto',width:'27px',height:'27px',borderRadius:'9px',background:allDone?'#e7efe9':'#efe8dc',color:allDone?'#3f6b52':'#8a7f70',fontSize:'12.5px',fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center'},
        chevStyle:{fontSize:'18px',color:'#bdb3a4',transform:expanded?'rotate(180deg)':'none',display:'inline-block',lineHeight:1,transition:'transform .2s'},
        trayChevStyle:{fontSize:'15px',color:'#a59a8d',transform:st.tray[sec.id]?'rotate(180deg)':'none',display:'inline-block',transition:'transform .2s'} });
    });


    // ===================== Patients: list, centers =====================
    this._summary=ghMode?{path:'gh',verdict:vTitle,key:vKey,worst:stats[0]&&stats[0].value!=='—'?'Temp '+stats[0].value:'',sarnat:null,trend:'',extra:doneTotalPre+'/'+reqTotalPre+' tasks'}
      :{verdict:dec?this.decName(dec.d)+' · team decision':vTitle,key:dec?(dec.d==='cool'?'go':'neutral'):vKey,worst:haveGas?('pH '+worstPhStr+' · BE '+worstBeStr):'',sarnat:latestExam?latestExam.score:null,trend:trend||'',
        extra:nc&&nc.n?'Neuro checks '+nc.doneN+'/'+nc.n:''};
    const CEN=this.centerIds();
    const cOn={border:'2px solid #fdfbf7',background:'#fdfbf7',color:'#3f6b52',borderRadius:'10px',padding:'9px 0',fontSize:'15px',fontWeight:800,cursor:'pointer',minWidth:'64px'};
    const cOff={border:'2px solid rgba(255,255,255,.45)',background:'transparent',color:'#ffffff',borderRadius:'10px',padding:'9px 0',fontSize:'15px',fontWeight:700,cursor:'pointer',minWidth:'64px'};
    const admitCenters=(this.myCenter()?[this.myCenter()]:CEN).map(c=>({label:c,onClick:()=>self.setState({admitCenter:c,admitErr:''}),style:st.admitCenter===c?cOn:cOff}));
    const centerOptions=this.myCenter()?[{value:this.myCenter(),label:this.myCenter()}]:[{value:'',label:'Center…'}].concat(CEN.map(c=>({value:c,label:c})));
    const fmtDob=(t)=>{ const d=new Date(t); return d.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' · '+this.pad(d.getHours())+':'+this.pad(d.getMinutes()); };
    const fmtAge=(t)=>{ const h=Math.max(0,(now-t)/3600000); if(h>=48) return Math.floor(h/24)+'d '+Math.floor(h%24)+'h'; return Math.floor(h)+'h '+this.pad(Math.floor((h%1)*60))+'m'; };
    const ago=(t)=>{ if(!t) return ''; const m=Math.max(0,Math.round((now-t)/60000)); return m<1?'updated just now':(m<60?'updated '+m+' min ago':'updated '+Math.floor(m/60)+' h ago'); };
    const vCol={go:['#0f6b7a','#e0f3f6'],amber:['#8a6620','#f6ecd6'],clay:['#9c5238','#f2e2da'],neutral:['#6f665c','#efe8dc']};
    const plist=(st.patients||[]).slice();
    const groupsOrder=CEN.concat([...new Set(plist.map(p=>p.center||''))].filter(c=>c&&CEN.indexOf(c)<0)).concat(['']);
    const patientGroups=groupsOrder.map(c=>{ const rows=plist.filter(p=>(p.center||'')===c).sort((a,b)=>(a.birth||0)-(b.birth||0)).map(p=>{ const sm=p.summary||{}; const vc=vCol[sm.key]||vCol.neutral;
        const ga=p.ga&&p.ga.w?(p.ga.w+'+'+(p.ga.d||0)+' wk'):''; const bw=p.bw?(parseFloat(p.bw).toFixed(2)+' kg'):'';
        return { dob:p.birth?fmtDob(p.birth):'—', age:p.birth?fmtAge(p.birth):'', gaBw:[ga,bw].filter(Boolean).join(' · '), verdict:sm.verdict||'Screening in progress',
          verdictStyle:{fontSize:'12px',fontWeight:700,color:vc[0],background:vc[1],borderRadius:'999px',padding:'4px 10px',whiteSpace:'nowrap'},
          pathLabel:p.path==='gh'?(p.listId==='ghsmall'?'Golden Hour · small baby':'Golden Hour'):'HIE-NeuroSafe', pathStyle:{fontSize:'11px',fontWeight:800,letterSpacing:'.03em',color:p.path==='gh'?'#7a560a':'#2f5f8a',background:p.path==='gh'?'#f6ecd6':'#e6eef6',borderRadius:'999px',padding:'3px 9px',whiteSpace:'nowrap'},
          extra:[sm.worst||'',sm.extra||'',sm.sarnat!=null?('Mod. Sarnat '+sm.sarnat+(sm.trend?' ('+sm.trend+')':'')):''].filter(Boolean).join(' · '), updated:ago(p.updatedAt),
          onOpen:()=>self.openPatient(p.id), openLabel:st.opening===p.id?'Opening…':'Open →' }; });
      return { center:c?(c+(self.centerName(c)?' · '+self.centerName(c):'')):'Center not set', count:rows.length, rows }; }).filter(g=>g.count>0);
    const patientCount=plist.length;
    const containerStyle={display:'flex',flexDirection:'column',gap:'14px',maxWidth:'860px',margin:'10px auto 0',padding:'8px 22px 0'};
    const overallPct=reqTotal?Math.round(doneTotal/reqTotal*100):0;
    // ---- pathway, admit routing, role filter ----
    const plan=this.admitPlan(), GHC='#94680c', HIEC='#2f5f8a'; // Golden Hour = gold, HIE-NeuroSafe = blue
    const rOn={border:'2px solid #fdfbf7',background:'#fdfbf7',color:plan.path==='gh'?GHC:(plan.path==='hie'?HIEC:'#3f6b52'),borderRadius:'10px',padding:'9px 14px',fontSize:'14px',fontWeight:800,cursor:'pointer'};
    const rOff={border:'2px solid rgba(255,255,255,.45)',background:'transparent',color:'#fff',borderRadius:'10px',padding:'9px 14px',fontSize:'14px',fontWeight:700,cursor:'pointer'};
    const PN={gh:'Golden Hour',hie:'HIE-NeuroSafe'};
    const admitRouteOpts=[['gh','Golden Hour · preterm'],['hie','HIE-NeuroSafe · cooling screen']].map(p=>({label:p[1],onClick:()=>self.setState({admitPath:st.admitPath===p[0]?'':p[0],admitErr:''}),style:plan.path===p[0]?rOn:rOff}));
    let admitRouteWhy=st.admitPath?('Chosen by you'+(plan.auto&&plan.auto.path!==st.admitPath?' · GA / weight point to '+PN[plan.auto.path]:'')+' · tap again to go back to automatic'):(plan.auto?'Automatic: '+plan.auto.why:'Enter GA or weight and the pathway picks itself — or tap one');
    if(plan.path==='gh'&&plan.small) admitRouteWhy+=' · ≤ 27 6/7 wk or ≤ 1000 g: your site’s small-baby list opens if it has one';
    const ROLE_ORDER=['MD','RN 1','RN 2','PAC RN','GHR','RT','Admit RN','NRN','Charge RN','PRN','UA','ANM'];
    const rolesHere=[]; if(ghMode) SEC.forEach(sec=>sec.items.forEach(it=>(it.roles||[]).forEach(r=>{ if(rolesHere.indexOf(r)<0) rolesHere.push(r); })));
    rolesHere.sort((a,b)=>(ROLE_ORDER.indexOf(a)+99*(ROLE_ORDER.indexOf(a)<0))-(ROLE_ORDER.indexOf(b)+99*(ROLE_ORDER.indexOf(b)<0)));
    const rcOn={border:'1px solid '+GHC,background:GHC,color:'#fff',borderRadius:'999px',padding:'6px 12px',fontSize:'12.5px',fontWeight:700,cursor:'pointer'}, rcOff={border:'1px solid #d8cdbb',background:'#fdfbf7',color:'#4a443d',borderRadius:'999px',padding:'6px 12px',fontSize:'12.5px',fontWeight:600,cursor:'pointer'};
    const roleChips=[{label:'Everyone',onClick:()=>self.setRoleF(''),style:!st.roleF?rcOn:rcOff}].concat(rolesHere.map(r=>({label:r,onClick:()=>self.setRoleF(r),style:st.roleF===r?rcOn:rcOff})));
    const listName=ghMode?(st.listId==='ghsmall'?'Golden Hour · small baby':'Golden Hour'):'HIE-NeuroSafe';
    return { ...this.edView(), isHie:!ghMode, isGh:ghMode, appTitle:st.admitted?listName:'HIE-NeuroSafe · Golden Hour',
      appSub:ghMode?(st.listId==='ghsmall'?'Roseville small-baby checklist · ≤ 27 6/7 wk or ≤ 1000 g · tap the timeline to edit':'Preterm admission · first 60 minutes · tap the timeline to edit'):'First-hours checklist · therapeutic hypothermia · tap the timeline to edit',
      switchLabel:st.switchArm?'Tap again to switch':(ghMode?'Switch to HIE-NeuroSafe':'Switch to Golden Hour'), onSwitchPath:()=>self.switchPath(),
      switchStyle:{border:'1px solid '+(st.switchArm?'#b16a51':'#d8cdbb'),background:st.switchArm?'#b16a51':'#fdfbf7',color:st.switchArm?'#fff':'#4a443d',borderRadius:'10px',padding:'8px 13px',fontSize:'12.5px',fontWeight:600,cursor:'pointer'},
      pathPillStyle:{display:'inline-block',width:'10px',height:'10px',borderRadius:'3px',background:ghMode?GHC:HIEC,marginRight:'7px'},
      ageLabel:ghMode?'Minutes of life':'Age', verdictKicker,
      admitRouteOpts, admitRouteWhy, admitIsHie:plan.path!=='gh', admitGoLabel:plan.path==='gh'?'Start Golden Hour →':(plan.path==='hie'?'Start HIE-NeuroSafe →':'Tap to admit →'),
      admitCardStyle:{width:'100%',maxWidth:'560px',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'22px',padding:'34px 20px 28px',background:plan.path==='gh'?GHC:(plan.path==='hie'?HIEC:'#5f8d75'),color:'#fff',borderRadius:'30px',cursor:'pointer',boxShadow:'0 18px 40px -18px rgba(44,60,80,.55),0 2px 4px rgba(44,60,80,.18)',userSelect:'none',transition:'background .25s'},
      admitGoStyle:{fontSize:'15px',fontWeight:700,background:'#fdfbf7',color:plan.path==='gh'?GHC:(plan.path==='hie'?HIEC:'#3f6b52'),borderRadius:'999px',padding:'11px 26px'},
      hasRoleBar:ghMode&&rolesHere.length>0, roleChips, roleBarNote:st.roleF?'Showing '+st.roleF+' tasks plus shared ones · remembered on this device':'Pick your role to see only your tasks · remembered on this device',
      masterClock, birthTimeStr, onBirthTime:(e)=>self.onBirthTime(e), coolClock, coolLabel, coolBoxStyle,
      notAdmitted:!st.admitted&&!!st.authed, admitted:!!st.admitted&&!!st.authed, needLogin:!st.authed,
      isAdmin:this.isAdmin()&&!!st.authed, onSignOut:()=>self.signOut(),
      whoLabel:this.isAdmin()?'Admin · all centers':(this.myCenter()?this.myCenter()+(this.isLead()?' site lead':' team'):''),
      siteListLabel:this.isAdmin()?'Site lists':(this.myCenter()?this.myCenter()+' site list':'Site list'),
      hasSiteNote:!!(st.siteInfo&&(st.siteInfo.pending||st.siteInfo.req)),
      siteNote:st.siteInfo?((st.siteInfo.pending?('Update from the admin: '+st.siteInfo.pending+' checklist change'+(st.siteInfo.pending===1?'':'s')+' waiting for '+(this.isLead()?'your':'your site lead’s')+' review.'):'')+(st.siteInfo.req?((st.siteInfo.pending?' ':'')+'A required checklist update was applied this week.'):'')):'',
      siteLinkLabel:this.isLead()?'Review →':'See what changed →',
      hasNewVer:!!st.newVerAt, onReloadNow:()=>{ try{ location.reload(); }catch(_){} },
      newVerText:st.newVerAt?(Date.now()-st.newVerAt<30000?'A new version of HIE-NeuroSafe is ready — updating in '+Math.max(1,Math.ceil((30000-(Date.now()-st.newVerAt))/1000))+' s':(this.reloadBlocked()?'A new version of HIE-NeuroSafe is ready — it will update when you finish this entry':'Updating…')):'',
      whoStyle:{display:'inline-flex',alignItems:'center',fontSize:'12px',fontWeight:800,letterSpacing:'.03em',color:this.isAdmin()?'#4b4279':'#3f6b52',background:this.isAdmin()?'#eceaf6':'#e7efe9',border:'1px solid '+(this.isAdmin()?'#d9d5ee':'#cfe0d4'),borderRadius:'999px',padding:'5px 11px',whiteSpace:'nowrap'},
      loginTeam:st.loginMode!=='admin', loginAdmin:st.loginMode==='admin',
      onShowAdminLogin:()=>self.setState({loginMode:'admin',loginErr:'',loginCode:''}), onShowTeamLogin:()=>self.setState({loginMode:'team',loginErr:'',loginCode:''}),
      loginCenters:CEN.map(c=>{ const rd=((st.authStatus&&st.authStatus.centers)||[]).find(x=>x.center===c); const ready=!st.authStatus||!st.authStatus.centers||!!(rd&&rd.ready); const on=st.loginCenter===c;
        return { label:c, title:(self.centerName(c)?self.centerName(c)+(ready?'':' — '):'')+(ready?'':'Not set up yet — ask the admin'), onClick:()=>self.setState({loginCenter:c,loginErr:''}),
          style:{border:'1px solid '+(on?'#5f8d75':'#e0d6c5'),background:on?'#5f8d75':'#fff',color:on?'#fff':(ready?'#2c2825':'#bdb3a4'),borderRadius:'10px',padding:'11px 0',fontSize:'15px',fontWeight:800,cursor:'pointer',letterSpacing:'.03em'} }; }),
      loginCode:st.loginCode||'', onLoginCode:(e)=>self.setState({loginCode:e.target.value,loginErr:''}), onLoginKey:(e)=>{ if(e&&e.key==='Enter'){ e.preventDefault&&e.preventDefault(); self.signIn(); } },
      loginPlaceholder:st.loginCenter?(st.loginCenter+' team code'):'Team code', onSignIn:()=>self.signIn(),
      signInLabel:st.loginBusy?'Signing in…':(st.loginMode==='admin'?'Sign in as admin':(st.loginCenter?'Sign in to '+st.loginCenter:'Sign in')),
      signInStyle:{border:'none',background:'#5f8d75',color:'#fff',borderRadius:'11px',padding:'13px 16px',fontSize:'15px',fontWeight:700,cursor:'pointer'},
      hasLoginErr:!!st.loginErr, loginErr:st.loginErr||'', setupNeeded:!!(st.authStatus&&st.authStatus.adminConfigured===false),
      syncLabel: sm[0], syncStyle, syncDotStyle,
      admitTimeStr, admitBw:st.admitBw||'', onAdmitTime:(e)=>self.setState({admitTime:e.target.value}), onAdmitBw:(e)=>self.setState({admitBw:e.target.value}),
      admitGa:st.admitGa||'', onAdmitGa:(e)=>self.setState({admitGa:e.target.value}),
      admitSarRows, admitSarSummary, admitSarScore:aN?String(aTot):'—', admitSarScoreStyle, admitSarChevStyle,
      admitSarOpen:!!st.admitSarOpen,
      admitApgarRows, admitApgarTotals, admitApgarSummary, admitApgarChevStyle, admitApgarOpen:!!st.admitApgarOpen, onToggleAdmitApgar:()=>self.setState(s=>({admitApgarOpen:!s.admitApgarOpen})), onToggleAdmitSar:()=>self.setState(s=>({admitSarOpen:!s.admitSarOpen})), admitPreview,
      hdBw:(st.hd&&st.hd.bw!=null)?st.hd.bw:(st.bw||''), hdGa:(st.hd&&st.hd.ga!=null)?st.hd.ga:this.gaText(st.ga), hdBt:(st.hd&&st.hd.bt!=null)?st.hd.bt:birthTimeStr,
      onHdBw:(e)=>self.setDraft('bw',e.target.value), onHdGa:(e)=>self.setDraft('ga',e.target.value), onHdBt:(e)=>self.setDraft('bt',e.target.value),
      onHdCommit:()=>self.commitDrafts(), onHdKey:(e)=>self.onDraftKey(e), onHdCancel:()=>self.cancelDrafts(),
      hdPending:Object.keys(st.hd||{}).length>0, hdErrText:Object.keys(st.hdErr||{}).filter(k=>st.hdErr[k]).map(k=>({bw:'Weight: enter kg (3.45) or grams (3450)',ga:'GA: enter as 39+2, 39 2/7 or 39'}[k])).join(' · '), hdHasErr:Object.keys(st.hdErr||{}).some(k=>st.hdErr[k]),
      hdBwStyle:Object.assign({width:'92px',fontFamily:'inherit',fontSize:'15px',fontWeight:600,fontVariantNumeric:'tabular-nums',color:'#2c2825',background:'#fff',border:'1px solid #e6ddd0',borderRadius:'8px',padding:'5px 8px'},(st.hdErr&&st.hdErr.bw)?{border:'2px solid #b16a51',background:'#fbefe9'}:((st.hd&&st.hd.bw!=null)?{border:'2px solid #bf8f44',background:'#fdf6e7'}:{})),
      hdGaStyle:Object.assign({width:'82px',fontFamily:'inherit',fontSize:'15px',fontWeight:600,fontVariantNumeric:'tabular-nums',color:'#2c2825',background:'#fff',border:'1px solid #e6ddd0',borderRadius:'8px',padding:'5px 8px'},(st.hdErr&&st.hdErr.ga)?{border:'2px solid #b16a51',background:'#fbefe9'}:((st.hd&&st.hd.ga!=null)?{border:'2px solid #bf8f44',background:'#fdf6e7'}:{})),
      hdBtStyle:Object.assign({fontFamily:'inherit',fontSize:'15px',fontWeight:600,fontVariantNumeric:'tabular-nums',color:'#2c2825',background:'#fff',border:'1px solid #e6ddd0',borderRadius:'8px',padding:'4px 7px'},(st.hd&&st.hd.bt!=null)?{border:'2px solid #bf8f44',background:'#fdf6e7'}:{}),
      onAdmit:()=>self.admitWithList(), stop:(e)=>e.stopPropagation(), onResetData:()=>self.resetData(),
      showApgar:!!st.apgarDone||apgarCells.some(c=>c.val!=='—'), apgarCells,
      hasReminders:reminders.length>0, reminderCount:reminders.length, reminders,
      overallText:doneTotal+' of '+reqTotal+' tasks checked', overallPct,
      overallFillStyle:{height:'100%',width:overallPct+'%',background:'linear-gradient(90deg,#74a187,#5f8d75)',borderRadius:'999px',transition:'width .35s'},
      rows, containerStyle,
      bwValue:st.bw, onBW:(e)=>self.onBW(e), uvcDepth, uacDepth, ettDepth,
      gasPanel, admitGasPanel, sar:sarnatVals,
      gasCardOpen:!st.gasShut, onToggleGasCard:()=>self.setState({gasShut:!st.gasShut}), gasHeadNote, gasHeadNoteStyle, gasChevStyle:chev(!st.gasShut),
      sarCardOpen:!st.sarShut, onToggleSarCard:()=>self.setState({sarShut:!st.sarShut}), sarHeadNote, sarHeadNoteStyle, sarChevStyle:chev(!st.sarShut),
      tlOpen:!st.tlShut, onToggleTl:()=>self.setState({tlShut:!st.tlShut}), tlToggleLabel:st.tlShut?'Show ⌄':'Hide ⌃',
      hasTip:!!tipEv, tipStyle, tipDotStyle, tipTitle, tipLines,
      newCardValue:st.newCard||'', onNewCardInput:(e)=>self.setState({newCard:e.target.value}), onNewCardKey:(e)=>{ if(e&&e.key==='Enter'){ e.preventDefault&&e.preventDefault(); self.addCard(); } }, onAddCard:()=>self.addCard(),
      addCardBtnStyle:Object.assign({},btnBase,String(st.newCard||'').trim()?btnGo:btnOff),
      dataOpen, onToggleDataBand:()=>self.toggleDataBand(), dataChevStyle, gasChips, noGasChips:gasChips.length===0,
      phoneList,
      admitCenters, admitHasErr:!!st.admitErr, admitErr:st.admitErr||'', admitCenterChosen:!!st.admitCenter, admitCenterLabel:st.admitCenter?('Center of birth: '+st.admitCenter):'Choose the center of birth',
      centerOptions, centerValue:st.center||'', onCenterChange:(e)=>self.setCenter(e.target.value), centerLabel:st.center||'Set center',
      centerChipStyle:{display:'inline-flex',alignItems:'center',gap:'6px',fontSize:'12.5px',fontWeight:800,letterSpacing:'.04em',color:st.center?'#3f6b52':'#9c5238',background:st.center?'#e7efe9':'#f7ece6',border:'1px solid '+(st.center?'#cfe0d4':'#e0c9bd'),borderRadius:'10px',padding:'4px 6px 4px 10px'},
      onGoList:()=>self.goList(), onOpenList:()=>self.goList(), onCloseList:()=>self.closeList(), listOpen:!!st.listOpen, homeAdmit:!st.listOpen,
      patientGroups, hasPatients:patientCount>0, noPatients:patientCount===0&&!!st.listLoaded, listLoading:!st.listLoaded,
      activeButtonLabel:'Already entered a patient? View active patients'+(st.listLoaded?' ('+patientCount+')':''),
      hasVerdictEvent:!!verdictEvent, verdictEvent, verdictEventStyle:{alignSelf:'flex-start',marginTop:'4px',fontSize:'13px',fontWeight:700,lineHeight:1.35,color:vKey==='go'?'#ffffff':'#2c2825',background:vKey==='go'?'rgba(255,255,255,.16)':'rgba(255,255,255,.7)',border:'1px solid '+(vKey==='go'?'rgba(255,255,255,.3)':'#e0d6c5'),borderRadius:'9px',padding:'6px 10px'},
      verdictStyle, verdictKickerStyle, verdictTitleStyle, verdictDetailStyle, verdictTitle:vTitle, verdictDetail:vDetail, verdictSteps,
      stats, nextShown, hasNext:nextShown.length>0, nextMore, hasNextMore:nextMore>0, nextMoreText:'+ '+nextMore+' more in the cards below', goStyle,
      decShow:!ghMode, decNone:!dec, decHas:!!dec, decBtns, decBoxStyle, decKickerStyle, decHintStyle, decHint:'Logs to the timeline · not cooling starts hourly RN neuro checks until '+coolHrs+' h of life',
      decPill, decPillStyle, decWhen, decWhenStyle, decNcLine, hasDecNcLine:!!decNcLine, decChangeStyle, onDecChange:(ev)=>self.openEd({kind:'dec',isNew:true},ev),
      ncShow:!!nc, ncRows, hasNcRows:ncRows.length>0, ncCardStyle, ncCount, ncCountStyle, ncSub:'Not cooling · every hour from the decision until '+coolHrs+' h of life · anyone on the team can log',
      ncWhat:'Each check: '+this.NC_TODO+'. Any change → tell the neonatologist and repeat the modified Sarnat.', ncNone:!!(nc&&!nc.n), ncNoneText:'The decision was logged after the '+coolHrs+'-hour mark, so no hourly checks are scheduled — continue routine neuro monitoring.',
      toastShow:!!toast, toastStyle, toastKicker:toast?toast.kicker:'', toastKickerStyle:{fontSize:'10.5px',fontWeight:800,letterSpacing:'.09em',textTransform:'uppercase',color:TA},
      toastTitle:toast?toast.title:'', toastText:toast?toast.text:'', toastBtns:toast?toast.btns:[], onToastHide:toast?toast.onHide:(()=>{}),
      tl, tlLaneH, tlDueBoxStyle:{position:'relative',margin:'6px 6px 0',height:(Math.max(1,dLanes.length)*26)+'px'}, tlWindowStyle, tlAfterStyle, tlElapsedStyle, tlNowStyle, tlNowLabelStyle, tlBoxStyle, tlNowLabel, tlEventsH:{position:'relative'},
      tlLegendCool:'Cooling window '+coolHrs+' h', tlScaleNote:T>coolHrs?'first hour expanded':'first hour expanded',
      onOpenFeedback:()=>self.openFeedback(), onCloseFeedback:()=>self.closeFeedback(), fbOpen:!!st.fbOpen,
      fbText:st.fbText||'', onFbText:(e)=>self.setState({fbText:e.target.value,fbErr:'',fbState:st.fbState==='sent'?'':st.fbState}), fbName:st.fbName||'', onFbName:(e)=>self.setState({fbName:e.target.value}),
      fbCtx:!!st.fbCtx, onFbCtx:()=>self.setState({fbCtx:!st.fbCtx}), fbCtxGlyph:st.fbCtx?'✓':'', fbCtxBoxStyle:{width:'20px',height:'20px',borderRadius:'6px',border:'2px solid '+(st.fbCtx?'#5f8d75':'#d3c8b6'),background:st.fbCtx?'#5f8d75':'#fff',color:'#fff',fontSize:'12px',fontWeight:700,display:'inline-flex',alignItems:'center',justifyContent:'center',flex:'0 0 auto'},
      fbCtxText:this.fbContext(), onSendFeedback:()=>self.sendFeedback(), fbMailto:this.fbMailto(),
      fbSending:st.fbState==='sending', fbSent:st.fbState==='sent', fbFailed:st.fbState==='failed', fbHasErr:!!st.fbErr, fbErr:st.fbErr||'',
      fbSendLabel:st.fbState==='sending'?'Sending…':'Send feedback',
      onOpenHandoff:()=>self.openHandoff(), onCloseHandoff:()=>self.closeHandoff(), handoffOpen:!!st.handoffOpen, handoffText,
      onCopyHandoff:()=>self.copyText(handoffText,'hoCopied'), handoffCopyLabel:st.hoCopied?'Copied ✓':'Copy to clipboard',
      resetOpen:!!st.resetOpen, resetText:st.resetText||'', onResetText:(e)=>self.setState({resetText:e.target.value}), onCancelReset:()=>self.cancelReset(), onConfirmReset:()=>self.confirmReset(),
      resetReady:String(st.resetText||'').trim().toUpperCase()==='RESET',
      resetBtnStyle:Object.assign({border:'none',borderRadius:'10px',padding:'10px 16px',fontSize:'14px',fontWeight:700},String(st.resetText||'').trim().toUpperCase()==='RESET'?{background:'#9c5238',color:'#fff',cursor:'pointer'}:{background:'#efe8dc',color:'#bdb3a4',cursor:'not-allowed'}),
      goHeader:()=>self.goTo('header'), ...TL };
  }
}
