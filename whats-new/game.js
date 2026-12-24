(function(){
'use strict';
const main=document.querySelector('main'), header=document.querySelector('header');
const paths={
 previous:'<path d="M20 12H4m7-7-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
 home:'<path d="M2 11 12 3l10 8M5 10v10h5v-6h4v6h5V10"/>',
 album:'<rect x="2" y="5" width="17" height="16" rx="2" fill="#f49672" transform="rotate(-10 10 13)"/><g transform="rotate(7 13 11)"><rect x="5" y="3" width="17" height="16" rx="2" fill="#fff9ec"/><path d="m6 16 5-6 3 3 2-2 5 5" fill="#75c8bd"/><circle cx="17" cy="7" r="1.2" fill="#ffbc39"/></g>',
 chat:'<path d="M21.5 11.3c0 4.6-4.2 8.2-9.4 8.2a11 11 0 0 1-3.2-.5L3 21l1.3-5C-1.1 9 5.3 3 12 3c5.3 0 9.5 3.6 9.5 8.3Z"/><path stroke-width="2.7" d="M8 11.5h.01m4 0h.01m4 0h.01"/>',
 two:'<circle cx="9" cy="7" r="3.4"/><path d="M2 20v-2c0-7 14-7 14 0v2zM15 4c4 0 4 6 0 6m3 3q5 1 4 7h-2"/>',
 replay:'<path d="M4 11a8.2 8.2 0 1 1 2 7M4 4v7h7"/>',
 tick:'<path d="m4 13 5 5L21 6"/>',
 camera:'<rect x="2" y="6" width="20" height="15" rx="3"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13" r="4"/>',
 heart:'<path d="M12 21 3 12C-3 4 7 0 12 7c5-7 15-3 9 5z" fill="#fa7367"/>'
};
function icon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+paths[k]+'</svg>'}
const key='mapleBay5';
let saved={};
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
let laughs=saved.laughs!==false,waves=saved.waves!==false;
let photoEditions=saved.photoEditions||{},photos=saved.photos||{}, sound=saved.sound!==false, progress=saved.progress||[0,0,0,0];
let resumes=saved.resumes||{}, canStore=true;
function save(){try{localStorage.setItem(key,JSON.stringify({photoEditions,photos,progress,sound,laughs,waves,resumes,histories}))}catch{canStore=false}}
let last=[],page='',state,busyUntil=0,highlight=null,sequence=0;
const player=new Audio();
player.preload='auto';
const voiceKey=(text,person=4)=>voiceIndex[person+'|'+text];
const smiling={"504": 802, "507": 803, "511": 804, "691": 805, "515": 806, "517": 807, "521": 808, "527": 809, "528": 810, "532": 811, "534": 812, "543": 813, "545": 814, "759": 815};
const takeID=id=>laughs?(smiling[id]??id):id;
// Current chats use offline ElevenLabs v4 recordings. In speaker order:
// Lena, Kru Mike, Ashley, Duncan, Catherine. See casting/lines.cjs.
// Remaining clips were made with Kyutai Pocket TTS (English), using Supertonic 3 stock
// synthetic voice prompts. Local edits include level, tempo and pause changes.
// KevinAHM's ONNX export https://huggingface.co/KevinAHM/pocket-tts-onnx
// https://creativecommons.org/licenses/by/4.0/ — shorter cache for this render.
const voiceURL=i=>'voices/'+String(i).padStart(3,'0')+'.mp3?cast=12';
const preloaded=new Map();
function warm(text,person){
 const id=takeID(voiceKey(text,person));
 if(id==null||preloaded.has(id)||!sound)return;
 const clip=new Audio();clip.preload='auto';clip.src=voiceURL(id);
 preloaded.set(id,clip);if(preloaded.size>12)preloaded.delete(preloaded.keys().next().value)
}
// Lake Ontario at Colonel Samuel Smith Park, recorded by TRP. CC0.
// https://freesound.org/people/TRP/sounds/717838/ — filtered, levelled and crossfaded.
const lakeURL='lake.mp3';
let shore=null,shoreGain=null,shoreLoop=null,loadingShore=false,interacted=false;
function wantsShore(){return interacted&&sound&&waves&&!document.hidden&&(page==='chat'||page==='home'||page==='groups')}
function mixShore(){
 if(!shoreGain)return;
 const gain=shoreGain.gain,now=shore.currentTime;
 const level=wantsShore()?((finishLine||waiting) ? .42 : 1):0;
 gain.cancelScheduledValues(now);
 gain.setTargetAtTime(level,now,level===0 ? .032 : level===1 ? .30 : .055)
}
function syncShore(){
 if(!wantsShore()){mixShore();return}
 const AudioEngine=window.AudioContext||window.webkitAudioContext;
 if(!AudioEngine)return;
 try{
  if(!shore){
   shore=new AudioEngine();shoreGain=shore.createGain();
   shoreGain.gain.value=0;shoreGain.connect(shore.destination)
  }
  if(shore.state!=='running')shore.resume().catch(()=>{});
  if(shoreLoop){mixShore();return}
  if(loadingShore)return;
  loadingShore=true;
  fetch(lakeURL).then(res=>{if(!res.ok)throw Error('shore');return res.arrayBuffer()})
   .then(bytes=>shore.decodeAudioData(bytes)).then(track=>{
    shoreLoop=shore.createBufferSource();shoreLoop.buffer=track;shoreLoop.loop=true;
    shoreLoop.connect(shoreGain);shoreLoop.start();mixShore()
   }).catch(()=>{loadingShore=false})
 }catch{/* The voices and the game still work without Web Audio. */}
}
function clearLight(){highlight?.classList.remove('speaking');highlight=null}
// One audio element keeps iOS playback attached to the original tap.
let timer=0,watchdog=0,finishLine=null,waiting=false;
function stopSpeech(){
 sequence++;clearTimeout(laughTimer);clearTimeout(timer);clearTimeout(watchdog);
 finishLine=null;player.onended=player.onerror=null;player.pause();clearLight();mixShore()
}
function later(fn,ms){
 const token=sequence;
 clearTimeout(timer);
 timer=setTimeout(()=>{if(token===sequence)fn()},ms)
}
function playClip(src,done,timeout){
 const token=sequence;
 function finish(ok){
  if(token!==sequence||finishLine!==finish)return;
  finishLine=null;clearTimeout(watchdog);player.onended=player.onerror=null;
  if(!ok)player.pause();
  clearLight();done(ok);mixShore()
 }
 finishLine=finish;mixShore();
 player.onended=()=>finish(true);player.onerror=()=>finish(false);
 watchdog=setTimeout(()=>finish(false),timeout);
 player.src=src;
 try{player.play()?.catch(()=>finish(false))}catch{finish(false)}
}
function readLine(line,next,reading=false){
 const [text,who=4,target]=line,id=voiceKey(text,who);
 const readTime=reading?Math.min(3400,Math.max(720,310+text.length*37)):0;
 last=[line];
 if(!sound||id==null||document.hidden){later(next,readTime);return}
 const rows=main.querySelectorAll('[data-voice="'+id+'"]');
 highlight=target||rows[rows.length-1];highlight?.classList.add('speaking');
 playClip(voiceURL(takeID(id)),ok=>ok?next():later(next,readTime),Math.max(4200,2000+text.length*122))
}
function speak(...lines){
 stopSpeech();last=lines;if(!sound)return;
 function run(i){
  if(lines[i+1])warm(...lines[i+1]);
  readLine(lines[i],()=>{if(i+1<lines.length)later(()=>run(i+1),460)})
 }
 if(lines.length)run(0)
}
document.addEventListener('visibilitychange',()=>{
 syncShore();
 if(!document.hidden)return;
 clearTimeout(laughTimer);
 if(waiting)finishLine?.(false);else stopSpeech()
});
// Quiet, brief shared laughter, timed to the reveal. Never score a choice.
// Edited, layered CC0 audio by sagetyrtle, https://commons.wikimedia.org/wiki/File:Laughter(s).ogg
const laughURL=i=>'chuckle'+i+'.mp3';
// Each tuple is [recording, anchor, delay in ms]. Voice tracks have 110–160 ms
// of trailing silence. The laugh itself takes 10–95 ms to become audible.
const laughsAt={
 0:[[4,'word',150],[5,'word',170],[0,'word',165]],
 1:[[6,'photo',235],[5,'word',160]],
 2:[[0,'word',120],[1,'word',190],[6,'word',145]],
 3:[[3,'word',135],[1,'word',160],[0,'word',135]],
 4:[[4,'photo',285],[2,'word',205]],
 5:[[1,'word',165],[5,'word',165]],
 6:[[0,'word',125],[2,'photo',335]],
 7:[[1,'word',140],[3,'word',165],[1,'photo',280]],
 8:[[2,'photo',340],[5,'photo',260]],
 9:[[4,'photo',225],[7,'word',165],[6,'word',190]],
 10:[[3,'word',95],[0,'word',145]],
 11:[[4,'photo',320],[6,'photo',265],[5,'photo',320]],
 12:[[7,'photo',255],[4,'photo',285]],
 13:[[0,'photo',185],[1,'word',205],[2,'photo',225]],
 14:[[2,'word',205],[5,'photo',255]],
 15:[[7,'photo',270],[0,'photo',205]],
 16:[[4,'photo',230],[6,'word',175]],
 17:[[5,'word',145],[7,'photo',265],[1,'word',185]],
 18:[[6,'photo',295],[4,'photo',295]],
 19:[[7,'photo',245],[5,'word',170]],
 20:[[6,'photo',260],[4,'word',190]],
 21:[[0,'photo',210],[2,'photo',335],[1,'photo',280]],
 22:[[2,'photo',410],[7,'photo',410]],
 23:[[1,'word',165],[0,'word',135],[5,'photo',280]]
};
let laughTimer=0;
function queueLaugh(cue,anchor){
 if(!cue||cue[1]!==anchor||!sound||!laughs||document.hidden)return;
 const token=sequence;
 laughTimer=setTimeout(()=>{
  if(sequence===token&&sound&&laughs&&!document.hidden&&!finishLine)
   playClip(laughURL(cue[0]),()=>{},2600)
 },cue[2])
}
function takeTurn(spoken,n,step,b,box){
 const tray=main.querySelector('.tray'),rows=box.querySelectorAll('.current .row');
 const incoming=spoken.length===2?rows[rows.length-1]:null;
 const photo=step===3?box.querySelector('.current .photoLink'):null;
 const dots=box.querySelector('.typing');
 const cue=photo?laughsAt[n]?.[b]:null;
 if(cue&&sound&&laughs){
  const src=laughURL(cue[0]);
  if(!preloaded.has(src)){const clip=new Audio();clip.preload='auto';clip.src=src;preloaded.set(src,clip)}
 }
 const scroll=()=>{box.scrollTop=box.scrollHeight};
 const hide=(el,on)=>{if(el)el.hidden=on};
 waiting=true;mixShore();hide(incoming,true);hide(photo,true);
 tray.classList.add('waiting');tray.inert=true;
 if(incoming)warm(...spoken[1]);
 scroll();
 function ready(){
  waiting=false;tray.inert=false;tray.classList.remove('waiting');scroll();mixShore()
 }
 function showPhoto(visible=true){
  hide(photo,false);scroll();
  photos[n]=b;photoEditions[n]=state.edition||6;save();drawHeader();
  const visual=visible&&cue?.[1]==='photo'&&sound&&laughs&&!document.hidden;
  if(visual)queueLaugh(cue,'photo');
  later(ready,visual?cue[2]+520:cue&&sound&&laughs?500:270)
 }
 function finishTurn(){
  if(!photo){later(ready,170);return}
  queueLaugh(cue,'word');
  const pointsAtPhoto=/^(Here|Look|Have a look|This seagull)|Look!/.test(spoken.at(-1)[0]);
  const wait=pointsAtPhoto?260:cue?.[1]==='photo'?400:620;
  later(()=>{
   const image=photo.querySelector('img');
   if(!image||image.complete!==false){showPhoto(image?.naturalWidth!==0);return}
   // Don't cue a visual gag while its picture is still loading.
   const token=sequence;
   const reveal=()=>{if(sequence===token&&photo.hidden){clearTimeout(timer);showPhoto(image.complete&&image.naturalWidth>0)}};
   image.addEventListener('load',reveal,{once:true});
   image.addEventListener('error',reveal,{once:true});
   later(reveal,1250)
  },wait)
 }
 function answer(){
  hide(dots,true);hide(incoming,false);scroll();
  readLine(spoken[1],finishTurn,true)
 }
 readLine(spoken[0],()=>{
  if(!incoming){finishTurn();return}
  hide(dots,false);scroll();
  later(answer,step===3?590:470)
 },!!incoming)
}
const face=i=>'art/face'+i+'.webp', picture=i=>'art/pic'+i+'.webp';
const btn=(act,label,cls='',aria='')=>'<button type="button" data-do="'+act+'" class="'+cls+'" '+(aria?'aria-label="'+aria+'"':'')+'>'+label+'</button>';
// Only navigation belongs on the trail. Sound settings and earned photos persist.
const trail=[];
let duoScreen,detailScreen;
function remember(action){
 // Never put a secret on the trail. Its handoff screen is already there.
 if(page==='duo'&&duoScreen.stage==='peek')return;
 const entry={page,scroll:main.scrollTop};
 if(page==='chat'){
  entry.chat={...state};
  entry.offset=main.querySelector('.messages').scrollTop;
  entry.interrupted=waiting;
  if(action==='close'||action==='retry'){
   const slot=channel(state.n);
   entry.undo={slot,log:histories[slot].slice(),progress:progress[state.n%4]};
  }
 }
 if(page==='detail'){
  entry.detail=detailScreen;
  if(detailScreen.fromChat)entry.chat={...state};
 }
 if(page==='duo')entry.duo={...duoScreen,group,nameIndex,questionIndex,guesser,secret,suggestions,idea,deck:deck.slice()};
 trail.push(entry);
 if(trail.length>100)trail.shift()
}
function previous(){
 const entry=trail.pop();
 if(!entry)return;
 busyUntil=0;
 switch(entry.page){
  case 'home':home();break;
  case 'groups':groupList();break;
  case 'album':album();break;
  case 'detail':if(entry.chat)state=entry.chat;show(entry.detail.n,entry.detail.fromChat);break;
  case 'duo':{
   const d=entry.duo;
   ({group,nameIndex,questionIndex,guesser,secret,suggestions,idea,deck}=d);
   duo(d.stage,d.x,true);break
  }
  case 'chat':{
   state=entry.chat;
   if(entry.undo){
    const {slot,log}=entry.undo;
    histories[slot]=log;progress[state.n%4]=entry.undo.progress;
    if(state.closing!=null)delete resumes[slot];
    save()
   }
   // A turn interrupted by Home or the album still needs its reveal and timer.
   talk(!entry.interrupted,entry.offset);break
  }
 }
 main.scrollTop=entry.scroll
}
function drawHeader(){
 const count=Object.keys(photos).length;
 const water=page==='home'?btn('waves','Waves '+(waves?'on':'off'),'tool laughToggle','Waves '+(waves?'on':'off')):'';
 const effect=page==='home'?btn('laughs','Laughs '+(laughs?'on':'off'),'tool laughToggle','Laughs '+(laughs?'on':'off')):'';
 const ribbon=page==='chat'&&isGroup(state.n)?'<span class="groupBadge">'+roomName(state.n)+'</span>':'';
 const audio=btn('sound',icon(sound?'sound':'mute'),'tool audio',sound?'Turn sound off':'Turn sound on');
 const backButton='<button class="tool backBtn" aria-label="Back" data-do="previous"'+(trail.length?'':' disabled')+'>'+icon('previous')+'<span>Back</span></button>';
 header.innerHTML='<div>'+backButton+(page==='home'?'':btn('home',icon('home')+'<span>Home</span>','tool homeBtn','Home'))+audio+effect+water+'</div>'+ribbon+
 (page==='album'?'':btn('album',icon('album')+'My album <b>'+count+'</b>','tool albumBtn','My album, '+count+(count===1?' photo':' photos')));
}
function render(which,html,title){
 stopSpeech();waiting=false;last=[];page=which;syncShore();document.body.dataset.page=which;drawHeader();main.innerHTML=html;main.scrollTop=0;
 document.title=(title?title+' · ':'')+'What’s New? · Voices by elevenlabs.io';
 const content=main.firstElementChild;
 content.tabIndex=-1;content.focus({preventScroll:true});
}
function logo(){
 const word='<text x="356" y="140" text-anchor="middle" textLength="640" lengthAdjust="spacingAndGlyphs">What’s <tspan>New?</tspan></text>';
 return '<h1 aria-label="What’s New?"><svg viewBox="0 0 712 190" aria-hidden="true" class="logo"><g transform="rotate(-4 356 95)" stroke-linejoin="round" stroke-linecap="round"><g stroke="#183552" stroke-width="26" transform="translate(0 8)">'+word+'</g><g stroke="#22415f" stroke-width="25">'+word+'</g><g stroke="#fff8df" fill="#fff8df" stroke-width="8">'+word+'</g><g stroke="#ffcf47" stroke-width="10"><path d="M25 66 9 57m34-12-9-18m637 8 12-17m5 37 16-6"/></g></g></svg></h1>';
}
function home(){
 const group=btn('groups','<span class="groupFaces"><img alt="" src="'+face(0)+'"><img alt="" src="'+face(1)+'"></span><span class="tag">Group chats</span><i>'+icon('chat')+'</i>','friend groupFriend','Group chats');
 render('home','<section class="home">'+logo()+'<h2>Who would you like to chat with?</h2><div class="friends">'+people.map((name,i)=>{
 let count=Object.keys(photos).filter(n=>!isGroup(+n)&&n%4===i).length;
 return btn('visit:'+i,'<img alt="" src="'+face(i)+'"><span class="tag">'+name+'</span><i class="'+(resumes[i]?.step?'resume':'')+'">'+icon(count===5?'tick':'chat')+'</i>','friend f'+i,'Chat with '+name+(resumes[i]?', continue conversation':''));
 }).join('')+group+'</div><div class="homeActions">'+btn('together',icon('two')+'Play with someone here','tool together')+'</div></section>');
}
function groupList(){
 const rooms=groups.map(({p},i)=>{
  const slot=i+4,n=i+16;
  const faces='<span class="duet"><img alt="" src="'+face(i)+'"><img alt="" src="'+face(p)+'"></span>';
  const status=resumes[slot]?'Continue chat':histories[slot].length?'Chat again':'Join chat';
  return btn('visit:'+slot,faces+'<span>'+roomName(n)+'</span><small>'+status+'</small>','room')
 }).join('');
 render('groups','<section class="groupList"><h2>Group chats</h2><p>Pick two friends to chat with.</p><div class="rooms">'+rooms+'</div></section>','Group chats')
}
function isGroup(n){return n>=16&&n<20}
function channel(n){return isGroup(n)?n-12:n%4}
function roomName(n){return people[n%4]+' &amp; '+people[groups[n-16].p]}
function photo(n){return '<figure><img src="'+picture(n)+'" alt="'+stories[n][1]+'"><figcaption>'+stories[n][0]+'</figcaption></figure>'}
function balloon(txt,who){
 return btn('hear','<span class="who">'+(people[who]||'You')+'</span><span>'+txt+'</span>'+(sound?'<small>'+icon('sound')+'</small>':''),'bubble'+(who===4?' mine':''),'Hear question. '+txt)
}
function scene(left,right,buttons){
 return '<section class="play"><div class="stage">'+left+'<div class="words">'+right+'</div></div><div class="controls">'+buttons+'</div></section>'
}
function visit(p){
 const n=p>=4?p+12:p+4*(progress[p]===4?5:progress[p]%6);
 state=resumes[p]||{n,step:0};
 talk();
}
const join=[
 [1,'Doris, did you fill the bird feeder?'],
 [3,'George, did you get out before the rain?'],
 [0,'I’m growing flowers. What about you, Maria?'],
 [2,'Frank, are you going for a drive this weekend?']
];
const oldChat={"stories":[["Lunch for two","A seagull takes off with a huge sandwich.","Who would you invite on a picnic?",["My brother Craig.","A friend of mine."],"I’d invite my sister. Last time I had a picnic, I had a very quiet lunch guest.",["What did your guest eat?","My sandwich. Both halves!"],["Who was it?","This fellow. He didn’t even offer to pay!"],"I have wings. I love picnics."],["A call for Buddy","Buddy holds a red telephone receiver in his mouth.","Who do you like talking to on the phone?",["My friends.","My family."],"I like talking to my dog, Buddy. He can answer the phone now.",["Can I say hello?","Hang on. Buddy, it’s for you!"],["What does he say?","Woof! It’s a very short conversation."],"I have four paws. Someone is calling me."],["Home sweet home","A full-sized house made of gingerbread and sweets.","What’s your favourite Christmas treat?",["I like cookies.","I like chocolate."],"I like gingerbread. I made a little gingerbread house.",["How little?","Just two bedrooms and a garage."],["Can I see it?","Here it is. We’re moving in on Monday."],"I have windows and a door. You can eat my roof."],["A little gas money","Frank is squeezed into a tiny red pedal car.","What do you think of the price of gas?",["It’s too high!","I’m glad I don’t have to pay."],"I got tired of paying so much. So I bought a smaller car.",["How much smaller?","Well, my knees are higher than the roof."],["Is it good on gas?","I haven’t bought gas in a month. I just pedal!"],"I have wheels. A grown man barely fits in me."],["Room to let","A robin has built a nest in a boot.","What do you like doing outside?",["I like going for walks.","I like taking pictures."],"I love watching birds. A robin moved into one of my boots!",["Did she lay any eggs?","Yes. Now I have to wait for them to hatch before I go hiking."],["What about your other boot?","Still available. One bedroom, lovely view."],"I usually go on a foot. A bird lives in me."],["The good seat","Buddy lounges on the sofa with the remote.","Where do you like to sit when you watch TV?",["On the couch.","In a comfy chair."],"I used to sit on the couch. Now Buddy gets there first.",["So where do you sit now?","On the floor. Right beside his empty dog bed."],["What does he watch?","Whatever he likes. He’s got the remote!"],"I’m on the couch. I choose the TV show with my paw."],["Breakfast is up","A tower of pancakes drips with syrup.","What do you usually have for breakfast?",["Eggs and toast.","Pancakes with syrup."],"I always make pancakes. Today I made a few extra.",["How many?","I lost count when I had to get a ladder."],["Can I have one?","Of course! Help yourself to the top one, if you can reach it!"],"I come in a stack. I taste good with syrup."],["Bubble trouble","Only the headlights show through a mountain of suds.","What do you do on Saturday mornings?",["Brett takes me to the movies.","Sometimes I sleep in."],"I usually wash my car. Last Saturday I tried a new soap.",["Did it work?","I’ll tell you when I find the car."],["How much did you use?","It said one capful. I thought it said one cupful!"],"I have headlights. I’m covered in bubbles."],["Full cheeks","A chipmunk has stuffed both cheeks with seeds.","Someone’s been eating the seeds in my garden.",["Maybe it’s a bird.","Did you catch them?","Tell me more."],"I caught the little rascal on camera. He swears he hasn’t eaten a thing.",["Do you believe him?","No. I told him to say that again with his mouth empty."],["Can I see him?","Here he is. He’s carrying lunch for the whole week."],"I’m small and striped. I carry food in my cheeks."],["Movie night","Buddy wears 3D glasses with a tub of popcorn.","I took Buddy to a movie on Saturday.",["I go to the movies on Saturdays!","Did he enjoy it?","Tell me more."],"He seemed to like it. Then a squirrel came running straight at him.",["Was it a 3D movie?","Yes! Buddy jumped right out of his seat."],["What did he do?","He chased it all the way to the screen!"],"I’m wearing special glasses. I bark at the screen."],["Make a wish","A birthday cake is blazing with dozens of candles.","I made a birthday cake for my older brother.",["I’ve got three older brothers!","What kind of cake did you make?","Tell me more."],"It was a chocolate cake. I put a candle on it for every year. We had to open the windows.",["Did he blow them all out?","Yes. With a leaf blower."],["Was it hot?","We turned the heat off for the whole weekend."],"You can make a wish. You need to blow very hard."],["Morning traffic","A mother duck leads her ducklings across the street.","I got stuck in traffic this morning.",["What held you up?","Was there a long wait?","Tell me more."],"I had to wait ten minutes for a family to cross the road.",["What took so long?","They waddled the whole way!"],["How big was the family?","One mum and a whole parade of little ones."],"We’re crossing the road. We all say quack."],["In the pink","A whole flock of pink plastic flamingos on the lawn.","My neighbours gave me a surprise for my birthday.",["What did they do?","Was it something for your garden?"],"They put something pink on my lawn. I’d told them I wanted a flamingo.",["Was it a flamingo?","A whole flock of them! I think they bought the whole shop."],["Can I see?","Look! These flamingos won’t fly south for the winter."],"We’re pink. We stand on the lawn and never fly."],["All tied up","Buddy wears several neckties at once.","Buddy’s coming to a wedding with me.",["What’s he going to wear?","I’d love to see him dressed up!","Tell me more."],"I let him pick a tie. He couldn’t make up his mind.",["Which did he choose?","All of them."],["Can I see?","Here he is. It was a three-way tie!"],"I wag my tail. I’m dressed for a wedding."],["Just a taste","An enormous ice cream sundae with cherries.","What flavour of ice cream would you pick, chocolate or vanilla?",["Chocolate for me.","I’d have both."],"I wanted both. Then I found out the shop had twelve flavours!",["Which did you get?","All twelve. I didn’t want any of them to feel left out!"],["Could you pick just one?","No! I got a scoop of every flavour."],"I’m cold, sweet and piled up in scoops."],["A cool ride","A snowman rides on a snowy red car.","I gave somebody a lift in the snow today.",["Where did you find them?","Was it someone you knew?","Tell me more."],"A stranger was standing in the snow outside my house. He wanted a ride to the North Pole!",["What did he look like?","He had a carrot for a nose and a very cold handshake."],["Did he get in?","No, he sat on the hood. He said it was too warm inside."],"I’m made of snow. I got a lift on a red car."],["A very odd bird","A raccoon is eating from a bird feeder.","I did. There’s already a visitor!",["What does the visitor look like?","Is it a little bird?","Tell me more."],"It’s much bigger than a bird, and it’s got a striped tail.",["Is it a raccoon?","It is! He thinks that mask will fool me."],["Did you take a picture?","I did. I don’t think he knows he’s not a bird."],"I have a striped tail. I’m eating the birds’ breakfast."],["Bath time","Buddy is covered in mud from nose to paws.","Just barely! I’ve just got back from a walk.",["Did Buddy go too?","How’s Buddy today?","Tell me more."],"Buddy came along and found the only puddle in the park. He’s a different colour now.",["What colour?","Mud brown. I’m pretty sure he was golden when we left."],["Can I see him?","He’s covered in mud, from the tip of his nose to the end of his tail."],"I found a puddle. Now I need a bath and a brush."],["Love grows","A big red heart-shaped tomato on the vine.","I’ve been growing vegetables this year.",["What did you plant?","How’s your garden doing?","Tell me more."],"My tomatoes are doing beautifully. One of them sent me a valentine.",["What did it say?","I love you from my head to my tomatoes!"],["How did it do that?","It grew into a heart. Look!"],"I’m red and grow on a vine. I look like a valentine."],["Three for the road","An extra-long bicycle with room for three riders.","No, I’m going for a bike ride on Sunday.",["Who’s going with you?","Are you going on your own?","Tell me more."],"Two friends are coming. We’ve only got one bike between us.",["How will you all fit?","It’s a bicycle built for three!"],["Who gets to steer?","I do. The other two are in charge of getting us up hills."],"We all pedal together. There’s a seat for each of us."],["Somewhere over the pond","A little green frog sits under a rainbow.","Hello! What’s new?",["It’s sunny here. I might send Michael a picture of the sky.","The sun’s finally out here!"],"The sun came out here too. I took a picture of a rainbow, and someone got in the picture.",["Who was it?","A little fellow in a green suit."],["Did they pose for you?","He gave me a big grin and said, “Ribbit!”"],"I sit on a lily pad. There’s a rainbow over my head."],["Fetch!","Buddy carries an enormous stick on the beach.","Good morning! It’s a lovely day.",["How’s Buddy?","It’s a great day to go to the beach."],"Buddy had a wonderful time at the beach. I asked him to fetch a little stick.",["Did he find one?","He brought back half a tree."],["Can I see it?","Here it is. Now he wants me to throw it!"],"I’m a dog on a beach. I’ve got a huge piece of wood."],["Save me a slice","A huge pizza with a tiny sliver cut out.","Hi! Would you like some pizza?",["Yes, I’d love a slice.","Is there enough to share?"],"There’s lots left. I told my brother he could have a little piece. He took me very seriously.",["How little?","I think he cut it with a pair of nail scissors."],["Can I see where he cut it?","Have a look. See if you can spot the bit that’s missing."],"I’m round and covered in cheese. A tiny slice is gone."],["Carry-on cat","An orange cat sleeps inside a suitcase.","Hi there! I’m off on holiday.",["Are you all packed?","Are you taking your little car?","Tell me more."],"I’m taking the train. I’m still packing. My smallest suitcase is full, and I haven’t put any clothes in it yet!",["What’s in it?","A very furry pair of pyjamas. With whiskers."],["Did you pack it yourself?","No, my cat packed himself!"],"I’m in a suitcase. I purr when you scratch my chin."]],"endings":[["Next time, pack him his own lunch!","I’d keep an eye on my fries, too."],["Hi, Buddy! It’s Alana!","Woof, woof, Buddy!"],["I’d eat the roof first!","Save me a room!"],["That’s one way to save on gas!","I’ll walk. I might get there first!"],["That’s a cosy little nest!","You’ll need a new pair of boots!"],["Buddy looks very comfortable!","I think you’ll need a bigger couch."],["Save me the one on the bottom!","Now that’s a big breakfast!"],["I can still see the headlights!","That car’s having a bubble bath!"],["Look at those cheeks!","I think I know where the seeds went!"],["I’d love to go to the movies with Buddy.","Those glasses look great on him!"],["Happy birthday to your brother!","I’d keep a fire extinguisher handy!"],["I’d have stopped for them, too.","Look at all those little feet!"],["I can see why your lawn looks pink!","I’d love to see those from the street."],["He’s going to be the best dressed guest!","He’s got a tie for every occasion!"],["I’d help you finish that!","That’s enough for the whole family!"],["He’d better stay out of the sun!","He’d melt in the front seat!"],["He looks like he owns the place!","I bet the birds are waiting for their turn."],["I’d get the hose out!","I hope you’ve got a big towel."],["That’s the sweetest tomato I’ve ever seen.","I’d send a picture of that to my family."],["I’d want the middle seat!","Have a great ride on Sunday!"],["That frog’s got a lovely smile.","Now that’s a picture worth keeping!"],["You’ll need both hands for that one!","That’s quite a stick, Buddy!"],["I can barely see where he cut it!","I’ll have a bigger slice than that!"],["He’s ready for a holiday, too!","I hope he saved you room for a toothbrush!"]],"goodbyes":{"0":["It was lovely to see you, too!","See you later, Doris!"],"3":["Bye, Frank!","Enjoy the ride!"],"5":["Enjoy your show!","Bye, George!"],"7":["You too, Frank!","See you next week!"],"14":["Enjoy your ice cream!","Bye, Maria!"]},"invitations":{"0":"He grabbed my whole sandwich and flew off with it!","2":"It’s got two bedrooms. You can eat the front door!","3":"It runs on two feet. Both of them mine!","7":"I put in a whole cup of soap. Now I can’t find the car!","9":"Buddy tried to catch the squirrel. It was part of the movie!","11":"A mother duck was teaching her little ones to cross the street.","13":"Buddy liked all three ties. So he wore all three!","17":"He rolled in the mud. Twice. And now he wants a hug!","21":"He brought me half a tree, then sat down and waited for me to throw it.","23":"I left my suitcase open for a minute. My cat took that as an invitation!"},"follow":{"0":{"details":[["I’d bring some sandwiches.","I’d pack us a picnic."],["We could sit right by the water.","We’d get sandwiches."]],"bye":"Well, I’d better go. It was lovely to see you!"},"1":{"details":[["We talk about our plans.","We talk about movies."],["We talk about our day.","We make plans for the weekend."]],"prompt":["What do you talk about?","What do you talk about?"]},"2":{"details":[["Especially chocolate chip cookies.","I love shortbread."],["I like dark chocolate best.","I like milk chocolate best."]],"prompt":["What kind of cookies?","What kind of chocolate?"]},"3":{"details":[["It was cheaper last week.","I check the price every day."],["It costs a lot to fill up.","I’d rather spend my money on movies."]],"bye":"There’s my bus. See you later!"},"4":{"details":[["I like walking by the lake.","I like walking in the park."],["I take pictures of the sky.","I like taking pictures of birds."]],"prompt":["Where do you like to walk?","What do you take pictures of?"]},"5":{"details":[["I like the end by the window.","I like to stretch out."],["I put my feet up.","I like to sit by the window."]],"bye":"Oh, my show’s starting. Talk to you later!"},"6":{"details":[["I like my eggs scrambled.","I like fried eggs."],["I like blueberries on top.","I like strawberries on mine."]],"prompt":["How do you like your eggs?","What else do you like on your pancakes?"]},"7":{"details":[["I always look forward to it.","I go every weekend."],["Then I have a late breakfast.","I like a lazy Saturday."]],"bye":"I’d better get going. Have a good weekend!"},"14":{"details":[["I like it in a cone.","I like it with chocolate sauce."],["I’d have a scoop of each.","I’d put them both in a cone."]],"bye":"I’m going to get some now. See you later!"}},"join":[[1,"Doris, did you fill the bird feeder?"],[3,"George, did you get out before the rain?"],[0,"I’m growing flowers. What about you, Maria?"],[2,"Frank, are you going for a drive this weekend?"]]};
const groups=[
 {
  "p": 1,
  "ask": "George, what birds do you see at your place?",
  "answer": "Mostly blue jays. My dog Buddy loves to watch them!",
  "turns": [
   "Doris, what does your visitor look like?",
   "Doris, is your visitor a little bird?",
   "Doris, tell me more about your visitor."
  ]
 },
 {
  "p": 3,
  "ask": "Frank, did you get caught in the rain?",
  "answer": "I did! I’m still drying out.",
  "turns": [
   "George, did Buddy go on the walk with you?",
   "George, how’s Buddy today?",
   "George, tell me about your walk."
  ]
 },
 {
  "p": 0,
  "ask": "Doris, what flowers are you growing?",
  "answer": "Sunflowers! They’re taller than I am.",
  "turns": [
   "Maria, what vegetables did you plant?",
   "Maria, how’s your garden doing?",
   "Maria, tell me more about your garden."
  ]
 },
 {
  "p": 2,
  "ask": "Maria, what are you doing this weekend?",
  "answer": "I’m taking my niece to the park on Saturday.",
  "turns": [
   "Frank, is anyone riding with you?",
   "Frank, where are you riding?",
   "Frank, tell me about your ride."
  ]
 }
];

// Refile group conversations saved before they had separate threads.
const histories=Array.from({length:8},()=>[]);
for(const log of saved.histories||[])for(const item of log)histories[channel(item.n)].push(item);
for(let i=0;i<4;i++){
 if(isGroup(resumes[i]?.n)){resumes[i+4]=resumes[i];delete resumes[i]}
 if(progress[i]===4)progress[i]=5
}

const previousStories=[["Who would you invite for lunch?",["My brother Craig.","A friend of mine."],"A fellow joined me for lunch by the lake. He didn’t say a word!",["What did he have?","My sandwich. Both halves!"],["Who was it?","This fellow. He didn’t even offer to pay!"]],["Who do you like talking to on the phone?",["My friends.","My family."],"I like talking to my dog, Buddy. He can answer the phone now.",["Can I talk to him?","Hang on. Buddy, it’s for you!"],["What does he say?","Woof! It’s a very short conversation."]],["What’s your favourite Christmas treat?",["I like cookies.","I like chocolate."],"I like gingerbread. I made a little gingerbread house.",["How little?","Just two bedrooms and a garage."],["Can I see it?","Here it is. We’re moving in on Monday."]],["What do you think of the price of gas?",["It’s too high!","I’m glad I don’t have to pay."],"I got tired of paying so much. So I bought a smaller car.",["How much smaller?","Well, my knees are higher than the roof."],["Is it good on gas?","I haven’t bought gas in a month. I just pedal!"]],["What do you like doing outside?",["I like going for walks.","I like taking pictures."],"I love watching birds. A robin moved into one of my boots!",["Did she lay any eggs?","Yes. Now I have to wait for them to hatch before I go hiking."],["What about your other boot?","Still available. One bedroom, lovely view."]],["Where do you like to sit when you watch TV?",["On the couch.","In a comfy chair."],"I used to sit on the couch. Now Buddy gets there first.",["Where do you sit?","On the floor. Right beside his empty dog bed."],["What does he watch?","Whatever he likes. He’s got the remote!"]],["What would you like for breakfast?",["Eggs and toast.","Pancakes with syrup."],"I always make pancakes. Today I made a few extra.",["How many?","I lost count when I had to get a ladder."],["Can I have one?","Of course! Can you reach the top?"]],["What do you do on Saturday mornings?",["Brett takes me to the movies.","Sometimes I sleep in."],"I wash my car. Today I tried a new soap.",["Did it work?","I’ll tell you when I find the car."],["How much did you use?","It said one capful. I thought it said one cupful!"]],["Someone’s been eating the seeds in my garden.",["Maybe it’s a bird.","Did you catch them?"],"I took a picture of the little rascal. He said he hadn’t had a bite.",["Do you believe him?","No. I told him to say that again with his mouth empty."],["Can I see him?","Here he is. He’s carrying lunch for the whole week."]],["I took Buddy to a movie on Saturday.",["I go to the movies on Saturdays!","I hope he got some popcorn!"],"He sat very still until a squirrel came running straight at him.",["Was it a 3D movie?","Yes! Buddy jumped right out of his seat."],["What did he do?","He chased it all the way to the screen!"]],["I made a birthday cake for my older brother.",["I’ve got three older brothers!","I’m the youngest in my family."],"I put a candle on it for every year. We had to open the windows.",["Did he blow them all out?","Yes. With a leaf blower."],["Was it hot?","We turned the heat off for the whole weekend."]],["I got stuck in traffic this morning.",["Oh dear. Were you late?","That happened to me once."],"I had to wait ten minutes for a family to cross the road.",["What took so long?","They waddled the whole way!"],["How big was the family?","One mum and a whole parade of little ones."]],["My neighbours gave me a surprise for my birthday.",["Happy birthday, Doris!","Was it a present?"],"I told them I’d love to see a flamingo in my garden.",["Did you get one?","One? I think they bought the whole shop!"],["Are they still there?","Yes. These ones don’t fly south."]],["Buddy’s coming to a wedding with me.",["What’s he going to wear?","I’d love to see him dressed up!"],"I let him pick a tie. He couldn’t make up his mind.",["Which did he choose?","All of them."],["Can I see?","Here he is. It was a three-way tie!"]],["What flavour of ice cream would you pick, chocolate or vanilla?",["Chocolate for me.","I’d have both."],"I had trouble deciding. The shop had twelve flavours.",["Which did you get?","I asked for a little taste of each one!"],["Did you share?","With everyone at the table. And the next table."]],["What do you say when you’ve had enough snow?",["Stop snowing!","Bring on the sunshine!"],"I say, “Anybody need a lift?” Someone took me up on it.",["Who did you pick up?","A fellow who asked me to turn the heat off."],["Where did he sit?","On the hood. He said it was too warm inside."]],["I did. There’s already a visitor!",["How are the birds?","Did you see any visitors?"],"There’s a big one at the bird feeder. It’s got a striped tail.",["What kind of bird is that?","The kind that has four paws and wears a mask."],["Did you take a picture?","I did. I don’t think he knows he’s not a bird."]],["Just barely! I’ve just got back from a walk.",["Did Buddy go too?","How’s Buddy today?"],"Buddy found the only puddle in the park. He’s a different colour now.",["What colour?","Mud brown. I’m pretty sure he was golden when we left."],["Did he get dirty?","Just a little. From the tip of his nose to the end of his tail."]],["I’ve been growing vegetables this year.",["What did you plant?","How’s your garden doing?"],"My tomatoes are doing beautifully. One of them sent me a valentine.",["What did it say?","I love you from my head to my tomatoes!"],["How did it do that?","It grew into a heart. Look!"]],["No, I’m going for a bike ride on Sunday.",["Who’s going with you?","Do you ride with friends?"],"Two friends are coming. We’ve only got one bike between us.",["How will you all fit?","It’s a bicycle built for three!"],["Who gets to steer?","I do. The other two are in charge of getting us up hills."]],["Hello! What’s new?",["I might send Michael a picture of the sky.","I’m glad the rain stopped."],"I took a picture of a rainbow. Someone else got in the picture.",["Who was it?","A little fellow in a green suit."],["Did he smile?","He gave me a big grin and said, “Ribbit!”"]],["Good morning! It’s a lovely day.",["How’s Buddy?","Did you go to the beach?"],"Buddy had a wonderful time at the beach. I asked him to fetch a little stick.",["Did he find one?","He brought back half a tree."],["Can I see it?","Here it is. Now he wants me to throw it!"]],["Hi! Would you like some pizza?",["Yes, I’d love a slice.","Is there enough to share?"],"Plenty! I told my brother he could have a little piece. He took me very seriously.",["How little?","I think he cut it with a pair of nail scissors."],["How much is left?","See if you can spot the bit that’s missing."]],["Hi there! I’m off on holiday.",["Are you all packed?","Are you taking your little car?"],"I’m taking the train. I’ve got my smallest suitcase packed, but there’s no room for my clothes.",["What’s in it?","A very furry pair of pyjamas. With whiskers."],["Who packed it?","My cat. He packed himself!"]]];
const previousFollow={"0":{"details":[["I’d take him to the lake.","I’d pack us a picnic."],["We could sit by the water.","We’d get sandwiches."]],"bye":"Well, I’d better go. It was lovely to see you!"},"1":{"details":[["We talk about our plans.","We talk about movies."],["We talk about our day.","We make plans for the weekend."]],"prompt":["What do you talk about?","What do you talk about?"]},"2":{"details":[["Especially chocolate chip cookies.","I love shortbread."],["I like dark chocolate best.","I like milk chocolate best."]],"prompt":["What kind of cookies?","What kind of chocolate?"]},"3":{"details":[["It was cheaper last week.","I check the price every day."],["It costs a lot to fill up.","I’d rather spend my money on movies."]],"bye":"Well, there’s my bus. See you later!"},"4":{"details":[["I like walking by the lake.","I like walking in the park."],["I take pictures of the sky.","I like taking pictures of birds."]],"prompt":["Where do you like to walk?","What do you take pictures of?"]},"5":{"details":[["I like the end by the window.","I like to stretch out."],["I put my feet up.","I like to sit by the window."]],"bye":"Oh, my show’s starting. Talk to you later!"},"6":{"details":[["I like my eggs scrambled.","I like fried eggs."],["I like blueberries on top.","I like strawberries on mine."]],"prompt":["How do you like your eggs?","What else do you like on your pancakes?"]},"7":{"details":[["We go in the morning.","I go every weekend."],["Then I have a late breakfast.","I like a lazy Saturday."]],"bye":"I’d better get going. Have a good weekend!"},"14":{"details":[["I like it in a cone.","I like it with chocolate sauce."],["I’d have a scoop of each.","I’d put them both in a cone."]],"bye":"I’m going to get some now. See you later!"}};
function message([text,who],img,summary){
 const me=who===4;
 const author=me?'Alana':people[who];
 const id=voiceKey(text,who);
 const head=me?'':'<img class="avatar" src="'+face(who)+'" alt="">';
 const say='<button type="button" data-do="listen:'+id+'" data-voice="'+id+'" class="line" aria-label="'+author+'. '+text+' Hear again."><span>'+text+'</span>'+icon('sound')+'</button>';
 const card=img==null?'':btn('enlarge:'+img,photo(img),'photoLink','Enlarge '+stories[img][0]);
 return '<div class="row '+(me?'out':'in')+'">'+head+'<div class="stack"><span class="author">'+author+'</span>'+say+card+(summary||'')+'</div></div>'
}
// The two details for each initial answer also serve as replies to the neighbour's prompt.
const follow={"0":{"details":[["I’d bring some sandwiches.","I’d pack us a picnic."],["We could sit right by the water.","We’d get sandwiches."]],"bye":"Well, I’d better go. It was lovely to see you!"},"1":{"details":[["We talk about our plans.","We talk about movies."],["We talk about our day.","We make plans for the weekend."]],"prompt":["What do you talk about?","What do you talk about?"]},"2":{"details":[["Especially chocolate chip cookies.","I love shortbread."],["I like dark chocolate best.","I like milk chocolate best."]],"prompt":["What kind of cookies?","What kind of chocolate?"]},"3":{"details":[["It was cheaper last week.","I check the price every day."],["It costs a lot to fill up.","I’m saving my money for the movies."]],"bye":"There’s my bus. See you later!"},"4":{"details":[["I like walking by the lake.","I like walking in the park."],["I take pictures of the sky.","I like taking pictures of birds."]],"prompt":["Where do you like to walk?","What do you take pictures of?"]},"5":{"details":[["I like the end by the window.","I like to stretch out."],["I put my feet up.","I like to sit by the window."]],"bye":"Oh, my show’s starting. Talk to you later!"},"6":{"details":[["I like my eggs scrambled.","I like fried eggs."],["I like blueberries on top.","I like strawberries on mine."]],"prompt":["How do you like your eggs?","What else do you like on your pancakes?"]},"7":{"details":[["I always look forward to it.","I go every weekend."],["Then I have a late breakfast.","I like a lazy Saturday."]],"bye":"I’d better get going. Have a good weekend!"},"14":{"details":[["I like it in a cone.","I like it with chocolate sauce."],["I’d have a scoop of each.","I’d put them both in a cone."]],"bye":"I’m going to get some now. See you later!"}};
const oldOutdoors=follow[4];
follow[4]={...oldOutdoors,details:[["Especially by the lake.", "Usually in the park."], ["Mostly the sky.", "I love getting pictures of birds."]]};
const invitations={"0":"I looked away for a second. There went my sandwich, flying over the lake!","2":"It’s got two bedrooms. You can eat the front door!","3":"It runs on two feet. Both of them mine!","7":"I put in a whole cup of soap. Now I can’t find the car!","9":"Buddy tried to catch the squirrel. It was part of the movie!","11":"A mother duck was teaching her little ones to cross the street.","13":"Buddy liked all three ties. So he wore all three!","17":"He rolled in the mud. Twice. And now he wants a hug!","21":"He brought me half a tree, then sat down and waited for me to throw it.","23":"I was about to close it when I heard purring!"};
function option(action,text,kind=''){
 if(/^(reply:|aside$|ask:|detail:|answer:|back:|close:)/.test(action)){
  const tag='<small>Say more</small>';
  text=text.startsWith(tag)?tag+wording(state,text.slice(tag.length)):wording(state,text)
 }
 return btn(action,'<span>'+text+'</span>','pick '+kind)
}
function choices(list,action){
 return list.map((line,i)=>option(action+':'+i,line)).join('')
}
function occasion(n,b){return b===2?['Tell me more.',invitations[n]]:stories[n][5+b]}
// The first line of each branch answers "How about you?". The rest respond
// to the details Alana can offer, either freely or after a friend's prompt.
const reactions={
 "0": [
  [
   "I’d invite my sister. We could make it a family picnic! Last time I had an unexpected guest.",
   "Tell your brother to guard those sandwiches! I had a surprise guest at my last picnic."
  ],
  [
   "I’d take a friend too. Last time I had a picnic, a guest turned up uninvited!",
   "Right by the water? That’s where we had a surprise guest at our last picnic!"
  ]
 ],
 "1": [
  [
   "I call my friends too. But my favourite call is to my dog, Buddy. He answers the phone!",
   "Who usually makes the plans?",
   "My dog Buddy loves movies too. You could tell him about the last one you saw. He answers the phone!"
  ],
  [
   "My family too. Even my dog Buddy answers the phone now!",
   "I tell my dog Buddy about my day. Now when I call home, he answers the phone!",
   "I call home to make weekend plans too. Sometimes my dog Buddy answers the phone!"
  ]
 ],
 "2": [
  [
   "Cookies for me too! I like gingerbread. This year I made a little gingerbread house.",
   "I love chocolate chips! I used them for the path to my little gingerbread house.",
   "I love shortbread! This year I tried making a little gingerbread house."
  ],
  [
   "I love chocolate too, but gingerbread’s my favourite. I made a little gingerbread house!",
   "Dark chocolate! That’s what I used for the roof of my little gingerbread house.",
   "I used milk chocolate for the windows of my little gingerbread house!"
  ]
 ],
 "3": [
  [
   "I agree! That’s why I bought a smaller car.",
   "I wish I’d filled up last week! I got so fed up with the price, I bought a smaller car."
  ],
  [
   "I wish I didn’t have to pay! I bought a smaller car to save on gas.",
   "It sure does! That’s why I bought a smaller car."
  ]
 ],
 "4": [
  [
   "I like walks too! I was just about to go for one when I found a robin’s nest in my boot.",
   "What do you like about walking by the lake?",
   "The park’s a lovely place to watch birds. I found a robin’s nest even closer to home. It’s in my boot!"
  ],
  [
   "I love taking pictures too! You should see the one I took of a robin nesting in my boot.",
   "When do you get the best sky pictures?",
   "Then you’d love the robin at my place. She’s built a nest in one of my boots!"
  ]
 ],
 "5": [
  [
   "The couch was my favourite spot too. Now Buddy gets there first!",
   "Buddy loves to sit by the window too. He’s taken my spot on the couch!"
  ],
  [
   "I could use a chair like yours. My dog Buddy’s taken over the couch!",
   "Feet up, nice and comfy! I used to do that on the couch. Now Buddy gets there first."
  ]
 ],
 "6": [
  [
   "Eggs and toast sound good. I usually have pancakes. Today I made a few extra!",
   "Scrambled eggs would go nicely with my pancakes. I made a few extra today!",
   "Fried eggs and toast sound good. I made pancakes today. A few extra, actually!"
  ],
  [
   "Pancakes for me too! Today I made a few extra.",
   "I wish I’d thought of blueberries! I made a few extra pancakes this morning.",
   "Save me a few strawberries! I made a few extra pancakes this morning."
  ]
 ],
 "7": [
  [
   "You get a movie and I get a dirty car! I wash it every Saturday. Last week I tried a new soap.",
   "What do you look forward to most?"
  ],
  [
   "Sleeping in sounds good to me! I’m usually up early washing my car. Last Saturday I tried a new soap.",
   "I like a late breakfast too. I have mine after I wash the car. Last Saturday I tried a new soap."
  ]
 ],
 "14": [
  [
   "I was going to get chocolate too. Then I saw all twelve flavours!",
   "I wanted a cone too. Then I saw all twelve flavours and wondered how many scoops would fit!"
  ],
  [
   "That was my plan too. Then I saw all twelve flavours!",
   "A scoop of each was my plan too. Then I saw all twelve flavours!"
  ]
 ]
};
const directAnswers={
 "9": [
  "Maybe we were at the same show! A squirrel came running straight at Buddy."
 ],
 "10": [
  "Three brothers! Imagine all those birthday candles. Just my brother’s cake made us open the windows!"
 ],
 "11": [
  "A whole family took ten minutes to cross the street.",
  "Ten minutes! I was waiting for a family to cross the street."
 ],
 "13": [
  "He’s wearing a tie. I showed him three, and he couldn’t make up his mind.",
  "Wait till you see him! I showed Buddy three ties and he couldn’t make up his mind."
 ],
 "15": [
  "Right outside my house, in the snow. He wanted a ride to the North Pole!",
  "No, a complete stranger! He was standing in the snow, asking for a ride to the North Pole."
 ],
 "18": [
  "Tomatoes! One of them even sent me a valentine.",
  "So well that one of my tomatoes sent me a valentine!"
 ]
};
const farewells={
 "0": [
  "Your brother sounds like good company. It was lovely to see you!",
  "It’s nice to share a picnic with a friend. It was lovely to see you!"
 ],
 "3": [
  "It sure is! Oh, there’s my bus. See you later!",
  "I wish I didn’t have to pay either. Oh, there’s my bus! See you later!"
 ],
 "5": [
  "I like the couch too. My show’s starting. Talk to you later!",
  "That sounds cosy. My show’s starting. Talk to you later!"
 ],
 "7": [
  "Enjoy the movie! Have a good weekend.",
  "Enjoy your sleep-in! Have a good weekend."
 ],
 "14": [
  "Now I feel like chocolate too. I’m going to get some ice cream. See you later!",
  "Why choose, eh? I’m going to get some ice cream now. See you later!"
 ]
};
// A few details invite a real question back. Each pair is [Alana, friend].
const questionsBack={
 "4.0.0": [
  [
   "Watching the ducks.",
   "I love watching birds too! A robin’s built a nest in one of my boots."
  ],
  [
   "The sound of the water.",
   "I love that sound too. I usually hear birds on my walks. Today I found a robin nesting in my boot!"
  ]
 ],
 "4.1.0": [
  [
   "Early in the morning.",
   "You’re an early bird! I’m up early too, thanks to a robin nesting in my boot."
  ],
  [
   "I like taking pictures at sunset.",
   "I’d love to see one of your sunsets! I took a picture today of a robin nesting in my boot."
  ]
 ],
 "1.0.0": [
  [
   "Sometimes I do.",
   "You could call me next time you’re making plans. Don’t be surprised if my dog Buddy answers!"
  ],
  [
   "My friends usually do.",
   "My friends call me with their plans too. Lately my dog Buddy’s been answering the phone!"
  ]
 ],
 "7.0.0": [
  [
   "Seeing the movie on the big screen.",
   "You get the big screen and I get a dirty windscreen! I washed my car on Saturday with a new soap."
  ],
  [
   "Going out with Brett.",
   "I’m glad you get that time with Brett. My brother and I wash the car together. Last week we tried a new soap."
  ]
 ]
};
function moreTurns(n,a,detail){return questionsBack[[n,a,detail].join('.')]}
function respond(n,a,detail){
 const replies=reactions[n]?.[a];
 return replies?.[detail==null?0:detail+1]??directAnswers[n]?.[a]??news(n,a,detail)
}
// Keep the wording of earlier saved conversations. Use one source of text
// for choice buttons, audio, transcript, enlarged pictures and the album.
const dialogueChanges = {
 "0": {
  "always": {
   "Your brother sounds like good company. It was lovely to see you!": "A picnic with Craig sounds nice. I’d better go. Talk to you later!",
   "It’s nice to share a picnic with a friend. It was lovely to see you!": "A picnic with a friend sounds lovely. I’d better go. Talk to you later!",
   "It was lovely to see you, too!": "It was nice chatting with you!"
  }
 },
 "1": {
  "always": {
   "You could call me next time you’re making plans. Don’t be surprised if my dog Buddy answers!": "You’d have to get past my dog Buddy to make plans with me. He answers the phone!",
   "Hang on. Buddy, it’s for you!": "Sure! Buddy, Alana’s got a message for you!",
   "Just one word. Woof! Here, I’ll put him on.": "Just one word. Woof! I’ll read him your message if you say hi."
  }
 },
 "2": {
  "quiet": {
   "Especially chocolate chip cookies.": "Chocolate chip cookies."
  },
  "always": {
   "I love shortbread! This year I tried making a little gingerbread house.": "I love shortbread too! I usually bake some, but this year I made a little gingerbread house."
  }
 },
 "3": {
  "always": {
   "I wish I’d filled up last week! I got so fed up with the price, I bought a smaller car.": "I paid less last week too. I’m glad I bought a smaller car."
  }
 },
 "4": {
  "quiet": {
   "Especially by the lake.": "By the lake."
  },
  "always": {
   "I love that sound too. I usually hear birds on my walks. Today I found a robin nesting in my boot!": "I love that sound too. I heard chirping by my front door today. A robin’s nesting in my boot!",
   "I’d love to see one of your sunsets! I took a picture today of a robin nesting in my boot.": "I love sunset pictures! My best shot today was a robin nesting in my boot.",
   "Yes. Now I have to wait for them to hatch before I go hiking.": "Yes! Looks like I’ll be hiking in my slippers."
  }
 },
 "5": {
  "always": {
   "The couch was my favourite spot too. Now Buddy gets there first!": "I like the couch too. Trouble is, Buddy always gets there first!",
   "I could use a chair like yours. My dog Buddy’s taken over the couch!": "I’d pick a comfy chair too. Buddy’s taken over the couch!"
  }
 },
 "6": {
  "always": {
   "Scrambled eggs would go nicely with my pancakes. I made a few extra today!": "I love scrambled eggs! I usually have them with pancakes. Today I made a few extra pancakes!",
   "Save me a few strawberries! I made a few extra pancakes this morning.": "Strawberries would be perfect on my pancakes. I made a few extra this morning!",
   "Of course! Help yourself to the top one, if you can reach it!": "Of course! I’ll save you the top one, if I can reach it!"
  }
 },
 "7": {
  "always": {
   "I’ll tell you when I find the car.": "It was hard to tell. I couldn’t even find the car!",
   "I put in a whole cup of soap. Now I can’t find the car!": "I put in a whole cup of soap. My car disappeared!",
   "Enjoy the movie! Have a good weekend.": "Saturday movies with Brett sound like fun. Have a good weekend!",
   "Enjoy your sleep-in! Have a good weekend.": "I love sleeping in too. Have a good weekend!"
  }
 },
 "10": {
  "always": {
   "Three brothers! Imagine all those birthday candles. Just my brother’s cake made us open the windows!": "Three older brothers! I put a candle for every year on just one cake and we had to open the windows!",
   "Did it get hot in there?": "How hot did it get?"
  }
 },
 "12": {
  "always": {
   "Did they get you just one?": "How many did they give you?",
   "No, a whole flock! I think they bought the whole shop.": "A whole flock! I think they bought the whole shop.",
   "I’d love to see those from the street.": "I bet people stop to take pictures!"
  }
 },
 "13": {
  "always": {
   "He’s wearing a tie. I showed him three, and he couldn’t make up his mind.": "I thought he could wear a tie. I showed him three and he couldn’t make up his mind.",
   "Which one did he pick?": "So what did he pick?",
   "Buddy liked all three ties. So he wore all three!": "He liked all three, so he’s going to wear them all!"
  }
 },
 "14": {
  "always": {
   "I wanted a cone too. Then I saw all twelve flavours and wondered how many scoops would fit!": "I wanted a cone too. Then I saw all twelve flavours and asked for a bowl!",
   "I’d have a scoop of each.": "Chocolate on top and vanilla underneath.",
   "A scoop of each was my plan too. Then I saw all twelve flavours!": "That’s just what I was going to order. Then I saw all twelve flavours!"
  }
 },
 "16": {
  "aside": {
   "Doris, what does your visitor look like?": "I love blue jays! Doris, what does your visitor look like?",
   "Doris, is your visitor a little bird?": "Buddy’s a birdwatcher! Doris, have you got a blue jay too?",
   "Doris, tell me more about your visitor.": "I’d love to watch them with Buddy! Doris, tell me about your visitor."
  }
 },
 "17": {
  "always": {
   "George, did you get out before the rain?": "George, did you make it home before the rain?",
   "He’s delighted! He found a puddle in the park. He’s a different colour now.": "No, he found a puddle in the park. He’s a different colour now!"
  },
  "aside": {
   "George, did Buddy go on the walk with you?": "I hope you dry off soon! George, did Buddy go with you?",
   "George, how’s Buddy today?": "Oh, poor Frank! George, did Buddy stay dry?",
   "George, tell me about your walk.": "Oh dear, Frank! George, how was your walk?"
  }
 },
 "18": {
  "aside": {
   "Maria, what vegetables did you plant?": "Wow, those are tall! Maria, what vegetables did you plant?",
   "Maria, how’s your garden doing?": "You’ve got a green thumb! Maria, how’s your garden doing?",
   "Maria, tell me more about your garden.": "Those are some tall sunflowers! Maria, tell me more about your garden."
  }
 },
 "19": {
  "aside": {
   "Frank, is anyone riding with you?": "That sounds like a fun day out! Frank, is anyone riding with you?",
   "Frank, where are you riding?": "I love the park! Frank, are you riding there too?",
   "Frank, tell me about your ride.": "Have fun with your niece! Frank, tell me about your ride."
  },
  "always": {
   "We’re riding to the lake. There are three of us and only one bike!": "No, we’re riding to the lake. There are three of us and only one bike!",
   "Who gets to steer?": "Will you take turns riding it?",
   "I do. The other two are in charge of getting us up hills.": "No, we all ride together. I steer and my friends help me pedal!"
  }
 },
 "22": {
  "always": {
   "Help yourself! I told my brother he could have a little piece. He took me very seriously.": "I’ll save you a slice! I told my brother he could cut himself a little piece. He took me very seriously.",
   "There’s lots left. I told my brother he could have a little piece. He took me very seriously.": "There’s lots left. I told my brother he could cut himself a little piece. He took me very seriously."
  }
 },
 "23": {
  "always": {
   "Not yet! My smallest suitcase is full, and I haven’t put any clothes in it yet!": "Not yet! My smallest suitcase is full and I’ve still got half my clothes to pack!",
   "Are you taking your little car?": "Are you going by car?",
   "No, I’m taking the train. My suitcase is full, and I haven’t put any clothes in it yet!": "No, I’m taking the train. My suitcase is full and I’ve still got half my clothes to pack!",
   "My smallest suitcase is already full, and I haven’t put any clothes in it yet!": "I’m taking the train to the lake. My suitcase is full and I’ve still got half my clothes to pack!",
   "What’s in it?": "What’s taking up all the room?",
   "How did it get full?": "How did that happen?",
   "I was about to close it when I heard purring!": "I went to put in my socks and heard purring!"
  }
 }
};
function wording({n,edition,aside,quiet},text){
 if(edition!==7)return text;
 const edits=dialogueChanges[n];
 return (aside&&edits?.aside?.[text])||(quiet&&edits?.quiet?.[text])||edits?.always?.[text]||text
}
function chatLines({n,step,a,b,back,quiet,detail,closing,edition,aside,room,answer},past=false){
 const current=edition>=6;
 const classic=past&&!edition;
 const legacy=classic&&closing==null;
 const source=classic?oldChat.stories:stories;
 const s=legacy?[null,null,...previousStories[n]]:source[n],p=n%4,lines=[];
 const branch=legacy?previousFollow[n]:classic?oldChat.follow[n]:!current&&n===4?oldOutdoors:follow[n];
 if(n>=16&&n<20){const [other,opening]=join[n-16];lines.push([opening,other])}
 lines.push([s[2],p]);
 if(aside){
  const g=groups[n-16];
  lines.push([g.ask,4],[g.answer,g.p])
 }
 if(step>=1&&step!==7)lines.push([room?groups[n-16].turns[a]:s[3][a],4]);
 if(quiet){
  lines.push(['A pause…',-1]);
  if(step!==6)lines.push([(current&&farewells[n]?.[a])||branch.bye||branch.prompt[a],p])
 }
 if(detail!=null)lines.push([branch.details[a][detail],4]);
 if(back)lines.push(['How about you?',4]);
 if(step===2||step===3||step===8){
  lines.push([current?respond(n,a,detail):classic?s[4]:news(n,a,detail),p]);
  if(answer!=null){
   const [reply,reaction]=moreTurns(n,a,detail)[answer];
   lines.push([reply,4],[reaction,p])
  }
 }
 if(step===3){const [q,j]=classic?(b===2?['Tell me more.',oldChat.invitations[n]]:s[5+b]):occasion(n,b);lines.push([q,4],[j,p])}
 if(closing!=null)lines.push([(step===5?goodbyes[n]:(classic?oldChat.endings:endings)[n])[closing],4])
 return lines.map(([text,who])=>[wording({n,edition,aside,quiet},text),who])
}
function transcript(item,summary='',past=false){
 const lines=chatLines(item,past);
 const photoAt=lines.length-(item.closing==null?1:2);
 return lines.map((line,i)=>line[1]===-1?'<div class="silence">A pause…</div>':i===photoAt&&item.step===3?message(line,item.n,summary):message(line)).join('')
}
function talk(returning=false,savedScroll=null){
 const {n,step,a,b,replay}=state,p=n%4,s=stories[n],slot=channel(n),group=isGroup(n);
 // Keep completed chats and in-progress conversations on their original script.
 // With the opening still on screen it's safe to start the new branches.
 if(step===0)state.edition=7;
 else if((step===1||step===4||step===7)&&!state.edition)state.edition=6;
 const prepare=(t,who)=>warm(wording(state,t),who);
 const lines=chatLines(state);
 let buttons='',summary='',spoken=step===0?lines:step===6?[]:lines.slice(step===1||step===4||step===5?-1:-2);
 const closingTurn=step===3||step===5;
 const ended=closingTurn&&state.closing!=null;
 if(ended)spoken=lines.slice(-1);
 if(!ended&&!replay&&step!==6){resumes[slot]={...state};save()}
 const chats=histories[slot];
 let label='Choose a reply';
 if(group&&(step===0||step===7)){
  const g=groups[n-16];
  label=step===0?'Join the conversation':'Ask '+people[p];
  buttons=step===0?option('reply:0',g.turns[0])+option('aside',g.ask)+option('reply:2',g.turns[2]):choices(g.turns,'reply');
  for(const t of [...g.turns,g.ask])prepare(t,4);
  prepare(g.answer,g.p);
  const pic=new Image();pic.src=picture(n)
 }else if(step===0){
  const pic=new Image();pic.src=picture(n);
  buttons=choices(s[3],'reply');
  s[3].forEach(text=>prepare(text,4))
 }else if(step===1){
  label='Choose a follow-up';
  const extra=follow[n].details[a][0];
  buttons=option('back:0','How about you?')+option('detail:0','<small>Say more</small>'+extra)+option('quiet','Say nothing','quiet');
  prepare('How about you?',4);prepare(extra,4);prepare(respond(n,a),p);prepare(respond(n,a,0),p)
 }else if(step===8){
  const exchange=moreTurns(n,a,state.detail);
  buttons=choices(exchange.map(pair=>pair[0]),'answer');
  for(const [reply,reaction] of exchange){prepare(reply,4);prepare(reaction,p)}
 }else if(step===2){
  label='Choose a follow-up';
  buttons=choices([s[5][0],s[6][0],...(invitations[n]&&a!==2?['Tell me more.']:[])],'ask');
  for(const [q,j] of [s[5],s[6]]){prepare(q,4);prepare(j,p)}
 }else if(step===4){
  buttons=choices(follow[n].details[a],'detail')
 }else if(step===6){
  // The pause lasts longer than a normal turn.
 }else if(!ended){
  label=step===3?'Choose a reaction':'Say goodbye';
  const endingsHere=step===3?endings[n]:goodbyes[n];
  buttons=choices(endingsHere,'close');
  endingsHere.forEach(t=>prepare(t,4));

 }else{
  if(!returning){
   if(!replay){
    delete resumes[slot];
    if(!group)progress[p]=n>=20?0:n>=12?5:Math.floor(n/4)+1
   }
   chats.push({edition:5,...state});save()
  }
  if(step===3)summary='<div class="saved">'+icon('tick')+'In my album'+'</div>';
  buttons=(step===5?btn('retry',icon('replay')+'Try a follow-up','tool'):btn('again',icon('replay')+'Play again','tool'))+(group?btn('groups',icon('chat')+'Group chats','answer'):btn('visit:'+p,icon('chat')+'Another chat','answer'))
 }
 const past=chats.slice(0,ended?-1:chats.length).map(item=>transcript(item,'',true)+'<div class="break" aria-hidden="true"></div>').join('');
 const controls=step===6?'':ended?'<div class="replyZone done">'+buttons+'</div>':'<div class="tray" role="group" aria-label="'+label+'"><div class="trayTitle">'+label+'</div><div class="picks">'+buttons+'</div></div>';
 const dots='<div hidden class="typing" role="status" aria-label="'+(people[spoken.at(-1)?.[1]]??people[p])+' is typing"><i></i><i></i><i></i></div>';
 const body='<section class="thread"><div class="messages" tabindex="0" aria-label="Conversation with '+(group?roomName(n):people[p])+'">'+past+'<div class="current">'+transcript(state,summary)+dots+'</div></div>'+controls+'</section>';
 render('chat',body,group?roomName(n).replace('&amp;', '&'):people[p]);
 const box=main.querySelector('.messages');
 if(step===6){waiting=true;later(()=>{state.step=follow[n].bye?5:4;talk()},1800)}
 if(returning&&savedScroll!=null)box.scrollTop=savedScroll;
 else box.scrollTop=box.scrollHeight;
 if(!returning&&spoken.length){
  if(ended)speak(...spoken);
  else takeTurn(spoken,n,step,b,box)
 }
}

function album(){
 const nums=Object.keys(photos).map(Number);
 let inside=nums.length?'<div class="grid">'+nums.map(n=>btn('show:'+n,photo(n),'tile',stories[n][0])).join('')+'</div>':
 '<div class="empty">'+icon('album')+'<p>Chat with a friend to get your first photo.</p>'+btn('home','Pick a friend','answer')+'</div>';
 render('album','<section class="book"><h2>My album</h2><p>'+nums.length+' of '+stories.length+' photos</p>'+inside+(!canStore?'<p>Photos are only saved until you close the game.</p>':'')+'</section>','My album')
}
function show(n,fromChat=false){
 detailScreen={n,fromChat};
 const s=stories[n],p=n%4,joke=occasion(n,photos[n]).map(t=>wording({n,edition:fromChat?state.edition:photoEditions[n]},t));
 const buttons=btn('previous',fromChat?'Back to chat':icon('album')+'My album','tool')+btn('repeat:'+n,icon('replay')+'Play this chat','answer');
 render('detail',scene(photo(n),'<div class="previous">'+joke[0]+'</div>'+balloon(joke[1],p),buttons),s[0]);speak([joke[0],4],[joke[1],p])
}
const topics=[
 ['Family',[
 ['Brett','What movie would you like to see with Brett?'],
 ['Craig','Where would you take Craig for lunch?'],
 ['Michael','What photo would you show Michael?'],
 ['Barb','What would you like to tell Barb?'],
 ['Jenny','When did you last see Jenny?'],
 ['Yoko','What would you like to do with Yoko?'],
 ['Mia','What would you like to do with Mia?'],
 ['Tomo','What would you like to do with Tomo?'],
 ['Timothy','What would you like to do with Craig and Barb’s son Timothy?'],
 ['Kaiya','What would you like to do with Kaiya?'],
 ['Matthew','When did you last see Matthew?'],
 ['Syth','Which photo would you show Syth?'],
 ['Rue','What would you like to tell Rue?']
 ]],
 ['Work',['Mrutika','Suve','Pierette','Tharan','Loida','Genifer','Luisa'].map((name,i)=>[name,[
 'What do you remember doing with Mrutika at work?',
 'What would you ask Suve about the weekend?',
 'What’s a nice memory of living with Pierette?',
 'What would you like to tell Tharan?',
 'What picture would you show Loida?',
 'What would you like to learn from Genifer?',
 'What would you ask Luisa about lunch?'][i]])],
 ['Friends & outings',[
 ['Kelly','What would you like to ask Kelly next time she calls?'],
 ['Timothy','What do you remember about the trip where you met Timothy?'],
 ['John','What do you like doing with John’s group?']
 ]],
 ['Dogs',[
 ['Chibi','Where would you take Brett’s dog Chibi for a walk?'],
 ['Goose','What’s something funny Michael’s dog Goose might do?'],
 ['Goose and Chibi','Who would get to a sandwich first, Goose or Chibi?']
 ]],
 ['More names',['Gillian','Mike','Geoff','Nigel'].map(name=>[name,'What would you like to ask '+name+'?'])]
];
// Each pair is an invitation aimed at the partner followed by an optional question.
const bridges=[
 [
 ['What kind of movie do you like?','What’s a good one I could watch?','Do you like watching movies at home or at the theatre?','What do you like to snack on?'],
 ['Where do you like to go for lunch?','What would you order?','What’s your favourite sandwich?','What would you have with it?'],
 ['What do you like taking pictures of?','What would you like to photograph next?','What’s a picture that makes you smile?','What’s the story behind it?'],
 ['Who do you like sharing good news with?','How do you usually get in touch?','What’s some good news you’ve had lately?','How did you find out?'],
 ['Who would you like to see again?','What would you do together?','What do you like to do when people visit?','Who would you like to invite next?'],
 ['What do you like to do on a day off?','What would make it even better?','Where would you like to go this weekend?','Who would you invite?'],
 ['What do you like to do with your family?','What’s fun about that?','What would you like to learn to do?','Who could teach you?'],
 ['What do you like doing for fun?','What do you like about it?','What music do you like?','What’s a song you like?'],
 ['What did you like to do growing up?','How did you get interested in that?','What’s a fun thing to do with family?','What makes it fun?'],
 ['What are you looking forward to?','What are you most excited about?','Where would you like to go for a day out?','What would you do there?'],
 ['Who do you wish you saw more often?','What would you like to do together?','How do you keep in touch with people?','What do you like about doing it that way?'],
 ['What’s a place you’d love a picture of?','What makes it special?','What do you like taking pictures of?','What would you like to photograph next?'],
 ['Who makes you laugh?','What do they do that makes you laugh?','What made you smile today?','What else makes you smile?']
 ],
 [
 ['What’s a job you’d like to try?','What sounds fun about it?','What do you like doing with other people?','Who do you like doing that with?'],
 ['What did you do last weekend?','What was the best part?','What would you do on a perfect Saturday?','How would you spend the evening?'],
 ['What’s a place you remember living in?','What do you remember about the neighbourhood?','What’s your favourite spot at home?','What do you like doing there?'],
 ['What’s new with you?','What’s coming up next?','What do you like chatting about on a break?','What else do you talk about?'],
 ['What would you take a picture of today?','Who would you show it to?','What’s a picture that makes you smile?','What’s the story behind it?'],
 ['What’s something you’ve learned from someone else?','Who taught you?','What’s a job you’d like to try?','What sounds fun about it?'],
 ['What do you usually have for lunch?','What do you like to drink with it?','Where do you like to go for lunch?','What would you order?']
 ],
 [
 ['Who do you like talking to on the phone?','What do you talk about?','Do you like calls or text messages better?','What do you like about them?'],
 ['Have you ever made a friend on a trip?','Where do you usually meet new people?','Where would you like to go on a trip?','What would you like to do there?'],
 ['What do you like doing with a group?','What do you enjoy about it?','What’s a fun place to go with friends?','What would you do there?']
 ],
 [
 ['Where do you like to go for a walk?','What can you see along the way?','What kind of dog would you take for a walk?','What would you call it?'],
 ['What’s the funniest thing you’ve seen an animal do?','What happened next?','What’s your favourite animal?','What do you like about it?'],
 ['What food would you keep away from a hungry dog?','Where would you hide it?','What’s your favourite sandwich?','What would you have with it?']
 ],
 [
 ['What are you looking forward to?','What are you most excited about?','What do you do on Saturday mornings?','What do you do after that?'],
 ['What’s a good place to eat around here?','What would you order?','What’s a job you’d like to try?','What sounds fun about it?'],
 ['Where would you like to go on a trip?','What would you like to do there?','What kind of movie do you like?','What’s a good one I could watch?'],
 ['What music do you like?','What’s a song you like?','What’s your favourite spot at home?','What do you like doing there?']
 ]
];
const followUps=['What was that like?','What do you like about it?','How did that happen?','Can you give me an example?','What happened next?','What would you like to do next?'];
const photoIdeas=['Is there an animal?','Is there something to eat?','Is it outside?','What colour stands out?','Is there a person in it?','Is there a dog?','Is there something with wheels?','Can you see any water?','Is anything moving?','Is there anything bigger than a chair?','What can you see in the background?','Is anything funny about it?','Is there anything red?','Can you see a tree?','Is there something you could pick up?','What’s the smallest thing you can see?'];
let group=0,nameIndex=0,deck=[],secret,guesser=0,suggestions=[],idea=-1,questionIndex=0;
function shuffle(list){for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
const roles=['Alana','Partner'];
const role=(i,job)=>'<span class="role role'+i+'">'+roles[i]+'</span>'+(job.startsWith(',')?'':' ')+job;
const quote=t=>btn('read:'+voiceKey(t),t+icon('sound'),'readLine','Hear question. '+t);
const go=(a,t)=>btn(a,t,'answer');
const small=(a,t)=>btn(a,t,'tool');
function newSecret(){
 if(!deck.length)deck=shuffle(stories.map((_,i)=>i));
 secret=deck.pop();suggestions=shuffle(photoIdeas.slice());idea=-1
}
function duo(stage,x,returning=false){
 duoScreen={stage,x};
 let title='',text='',content='',buttons='',visual='',sub='Two players',say='';
 const name=roles[guesser],pair=topics[group][1][nameIndex],prompts=bridges[group][nameIndex];
 switch(stage){
 case 'together':
  title='Play with someone here';text='Sit together and take turns talking. You only need one screen.';
  content='<div class="modeList">'+btn('start',icon('camera')+'<span><strong>Guess the photo</strong>One of you looks at a secret photo. The other asks questions to figure out what’s in it. Then switch roles.</span>','mode')+btn('topics',icon('two')+'<span><strong>Have a chat</strong>Find out something new about each other. Your partner asks the first question. Then it’s Alana’s turn to ask at least three.</span>','mode')+'</div>';
  sub='';break;
 case 'start':guesser=0;newSecret();duo('ready');return;
 case 'swap':guesser=1-guesser;newSecret();duo('ready');return;
 case 'ready':
  title=role(1-guesser,', take the screen');text=name+', look away.';buttons=go('peek','Show me the secret photo')+small('reverse','Switch roles');break;
 case 'reverse':guesser=1-guesser;duo('ready');return;
 case 'peek':
  title=role(1-guesser,', remember this photo');text='Hide it before you hand the screen back.';
  visual=photo(secret);buttons=go('hide','Hide the photo');break;
 case 'hide':
  title=role(guesser,', what’s in the photo?');text='Ask '+(guesser?'Alana':'your partner')+' questions out loud. '+(guesser?'Alana':'Your partner')+' gives clues without naming the answer.';
  buttons=(idea+1<suggestions.length?small('idea','I need a question'):'')+go('reveal','Show us the answer');break;
 case 'idea':
  if(idea>=suggestions.length){
   title='That’s all the ideas!';text='Keep guessing out loud, or take a look at the photo.';
   buttons=go('hide','Keep guessing')+small('reveal','Show the photo');break
  }
  title=role(guesser,'could ask');content=quote(suggestions[idea]);
  buttons=small('idea','I already asked that')+go('hide','Keep guessing')+small('reveal','Show the photo');break;
 case 'reveal':
  title='The secret photo';text=stories[secret][0];visual=photo(secret);
  buttons=go('swap','Swap roles and play again')+small('together','Choose a game');break;
 case 'topics':
  title='Have a chat';text='Choose a topic together.';
  content='<div class="names">'+topics.map(([topic],i)=>small('choose:'+i,topic)).join('')+'</div>';
  buttons=small('together','Choose a game');break;
 case 'choose':group=x;nameIndex=0;duo('people');return;
 case 'people':
  title=topics[group][0];text='Choose who to talk about together.';
  content='<div class="names">'+topics[group][1].map(([n],i)=>small('discuss:'+i,n)).join('')+'</div>';
  buttons=small('topics','Other topics');break;
 case 'discuss':nameIndex=x;duo('begin');return;
 case 'begin':
  sub=topics[group][0]+' · '+pair[0];
  title=role(1,', ask Alana');content=quote(pair[1])+
   '<div class="askThree"><h2>'+role(0,', answer, then ask your partner at least three questions.')+'</h2><p>Listen to each answer. A question about what your partner just said counts too.</p><p>Your partner keeps count. You can put the screen aside.</p></div>';
  buttons=small('partner','I need a question')+small('finish','I’ve asked three');break;
 case 'partner':
  title=role(0,'can ask');sub=topics[group][0]+' · '+pair[0];
  content='<div class="pairPicks">'+option('hearPartner:0',prompts[0])+option('hearPartner:2',prompts[2])+'</div>';
  buttons=go('general:0','Help me follow up')+small('begin','Back to our chat');break;
 case 'hearPartner':
  questionIndex=x;title=role(0,'asks');content=quote(prompts[x]);say=prompts[x];
  buttons=go('hearNext','I need a follow-up')+small('partner','Another idea')+small('begin','Back to our chat')+small('finish','I’ve asked three');break;
 case 'hearNext':
  title='A follow-up for Alana';text='Does this fit what your partner said?';content=quote(prompts[questionIndex+1]);
  buttons=go('general:0','Another follow-up')+small('begin','Back to our chat')+small('finish','I’ve asked three');break;
 case 'general':
  title='A follow-up for Alana';text='Does this fit what your partner said?';content=quote(followUps[x]);
  buttons=go('general:'+((x+1)%followUps.length),'Another follow-up')+small('partner','A new question')+small('begin','Back to our chat')+small('finish','I’ve asked three');break;
 case 'finish':
  title='Three or more!';text='You can keep talking as long as you like.';
  buttons=go('begin','Keep chatting')+small('people','Another person')+small('topics','Another topic')+small('together','Choose a game');break;
 default:return home()
 }
 const controls=buttons?'<div class="pairButtons">'+buttons+'</div>':'';
 const panel='<div class="partnerPanel">'+(sub?'<div class="pairBadge">'+icon('two')+' '+sub+'</div>':'')+'<h2>'+title+'</h2>'+(text?'<p>'+text+'</p>':'')+content+controls+'</div>';
 render('duo','<section class="twoGame '+(visual?'sideBy':'')+'">'+visual+panel+'</section>','Two players');
 if(say&&!returning)speak([say])
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');if(!b)return;
 const [action,x]=b.dataset.do.split(':'),i=Number(x);
 interacted=true;
 if(action==='previous'){previous();return}
 if(action==='waves'){waves=!waves;save();drawHeader();syncShore();return}
 if(action==='laughs'){laughs=!laughs;save();drawHeader();syncShore();return}
 if(action==='sound'){
  sound=!sound;save();drawHeader();syncShore();
  if(waiting){if(!sound)finishLine?.(false);return}
  if(sound)speak(...(last.length?last:[['Sound on.']]));else stopSpeech();
  document.querySelectorAll('.bubble').forEach(el=>{el.querySelector('small')?.remove();if(sound)el.insertAdjacentHTML('beforeend','<small>'+icon('sound')+'</small>')});return
 }
 if(waiting&&!['album','home','enlarge'].includes(action))return;
 if(['listen','hear','read'].includes(action)&&!sound){sound=true;save();drawHeader();syncShore()}
 if(action==='listen'){
  speak([...voiceLines[i],b]);return
 }
 if(action==='hear'){if(!b.querySelector('small')){b.insertAdjacentHTML('beforeend','<small>'+icon('sound')+'</small>')}speak([b.children[1].textContent,people.includes(b.children[0].textContent)?people.indexOf(b.children[0].textContent):4]);return}
 if(performance.now()<busyUntil&&['reply','aside','ask','back','swap','detail','answer','quiet','retry','close'].includes(action))return;
 if(action!=='read')remember(action);
 if(action==='idea')idea++;
 busyUntil=performance.now()+225;
 switch(action){
  case 'home':home();break;
  case 'album':album();break;
  case 'groups':groupList();break;
  case 'visit':visit(i);break;
  case 'aside':state.aside=true;state.room=true;state.step=7;talk();break;
  case 'reply':state.room=isGroup(state.n);state.a=i;state.step=follow[state.n]?1:2;talk();break;
  case 'quiet':state={...state,quiet:true,step:6};talk();break;
  case 'retry':{const p=state.n%4;histories[p].pop();state={n:state.n,a:state.a,edition:7,step:1,replay:!!state.replay};if(!state.replay)progress[p]=Math.floor(state.n/4);save();talk();break}
  case 'detail':
   state.detail=i;
   state.step=moreTurns(state.n,state.a,i)?8:2;
   talk();break;
  case 'answer':state.answer=i;state.step=2;talk();break;
  case 'back':state.back=true;state.step=2;talk();break;
  case 'close':state.closing=i;talk();break;
  case 'ask':state.b=i;state.step=3;talk();break;
  case 'again':case 'repeat':state={n:action==='again'?state.n:i,step:0,replay:true};talk();break;
  case 'enlarge':show(i,true);break;
  case 'show':show(i);break;
  case 'read':speak(voiceLines[i]);break;
  default:duo(action,i)
 }
});
window.addEventListener('resize',()=>{if(page==='chat'){const el=main.querySelector('.messages');if(el)el.scrollTop=el.scrollHeight}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')previous()});
home();
})();
