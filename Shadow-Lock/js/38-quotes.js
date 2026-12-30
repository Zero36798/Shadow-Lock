/* Quotes — anime / manga / manhwa, novels, real people, and straight talk. Shows on the Dashboard. */
(function(){'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* cat: anime | book | real | talk   ·   tag: start grind fall doubt rest focus study */
const Q=[
/* ---- anime · manga · manhwa ---- */
['Hard work is worthless for those that don\'t believe in themselves.','Naruto Uzumaki','Naruto','anime','doubt'],
['Set your heart ablaze.','Kyojuro Rengoku','Demon Slayer','anime','start'],
['If you don\'t fight, you can\'t win!','Eren Yeager','Attack on Titan','anime','start'],
['If you give up, the game is over at that moment.','Coach Anzai','Slam Dunk','anime','fall'],
['Humankind cannot gain anything without first giving something in return.','Alchemy\'s first law','Fullmetal Alchemist','anime','grind'],
['A lesson without pain is meaningless.','Edward Elric','Fullmetal Alchemist','anime','fall'],
['Fear is not evil. It tells you what your weakness is.','Gildarts','Fairy Tail','anime','doubt'],
['People\'s lives don\'t end when they die. It ends when they lose faith.','Itachi Uchiha','Naruto','anime','doubt'],
['Surpass your limits! Right here, right now!','Asta','Black Clover','anime','grind'],
['Go beyond! Plus Ultra!','U.A. High motto','My Hero Academia','anime','grind'],
['100 push-ups, 100 sit-ups, 100 squats, 10 km run. Every day.','Saitama','One-Punch Man','anime','grind'],
['Arise.','Sung Jin-Woo','Solo Leveling','anime','start'],
['I alone level up.','','Solo Leveling','anime','grind'],
/* ---- novels & books ---- */
['Fear is the mind-killer.','Frank Herbert','Dune','book','focus'],
['It\'s the possibility of having a dream come true that makes life interesting.','Paulo Coelho','The Alchemist','book','start'],
['What is essential is invisible to the eye.','Antoine de Saint-Exupéry','The Little Prince','book','rest'],
['You fall to the level of your systems.','James Clear','Atomic Habits','book','grind'],
['All human wisdom is contained in these two words: wait and hope.','Alexandre Dumas','The Count of Monte Cristo','book','fall'],
['I can think. I can wait. I can fast.','Hermann Hesse','Siddhartha','book','focus'],
['A man can be destroyed but not defeated.','Ernest Hemingway','The Old Man and the Sea','book','fall'],
['It does not do to dwell on dreams and forget to live.','Albus Dumbledore','Harry Potter','book','rest'],
['It\'s the job that\'s never started as takes longest to finish.','Sam Gamgee','The Lord of the Rings','book','start'],
['You have a right to action alone, never to its fruits.','Bhagavad Gita 2.47','Bhagavad Gita','book','focus'],
['Ever tried. Ever failed. No matter. Try again. Fail again. Fail better.','Samuel Beckett','Worstward Ho','book','fall'],
['He who has a why to live can bear almost any how.','Friedrich Nietzsche','Twilight of the Idols','book','doubt'],
/* ---- real life ---- */
['What stands in the way becomes the way.','Marcus Aurelius','Meditations','real','fall'],
['Waste no more time arguing what a good man should be. Be one.','Marcus Aurelius','Meditations','real','start'],
['We suffer more often in imagination than in reality.','Seneca','Letters','real','doubt'],
['No man is free who is not master of himself.','Epictetus','','real','grind'],
['We are what we repeatedly do.','Will Durant','The Story of Philosophy','real','grind'],
['A journey of a thousand miles begins with a single step.','Lao Tzu','Tao Te Ching','real','start'],
['Do nothing that is of no use.','Miyamoto Musashi','Dokkōdō','real','focus'],
['Today is victory over yourself of yesterday.','Miyamoto Musashi','','real','grind'],
['Arise, awake, and stop not till the goal is reached.','Swami Vivekananda','','real','start'],
['If you want to shine like a sun, first burn like a sun.','A. P. J. Abdul Kalam','','real','grind'],
['Excellence is a continuous process and not an accident.','A. P. J. Abdul Kalam','','real','grind'],
['I have not failed. I\'ve just found 10,000 ways that won\'t work.','Thomas Edison','','real','fall'],
['Do what you can, with what you have, where you are.','Theodore Roosevelt','','real','start'],
['It always seems impossible until it\'s done.','Nelson Mandela','','real','doubt'],
['Discipline is the bridge between goals and accomplishment.','Jim Rohn','','real','grind'],
['The first principle is that you must not fool yourself.','Richard Feynman','','real','study'],
['Nothing in life is to be feared, it is only to be understood.','Marie Curie','','real','doubt'],
['Absorb what is useful, discard what is not.','Bruce Lee','','real','study'],
['The future depends on what you do today.','Mahatma Gandhi','','real','start'],
['Nothing will work unless you do.','Maya Angelou','','real','grind'],
['I can\'t accept not trying.','Michael Jordan','','real','fall'],
['No human is limited.','Eliud Kipchoge','','real','doubt'],
['Rest at the end, not in the middle.','Kobe Bryant','','real','grind'],
/* ---- straight talk (written for Shadow) ---- */
['You don\'t need motivation. You need the next five minutes.','','Shadow','talk','start'],
['Open the book. That\'s the whole first step.','','Shadow','talk','start'],
['A messy start beats a perfect plan you never begin.','','Shadow','talk','start'],
['Do the smallest version today. Tomorrow\'s version gets easier.','','Shadow','talk','start'],
['Boring consistency beats brilliant bursts.','','Shadow','talk','grind'],
['Nobody feels like it. The ones who win do it anyway.','','Shadow','talk','grind'],
['Your rank is decided by the effort nobody sees.','','Shadow','talk','grind'],
['Discipline is a promise you keep when nobody is checking.','','Shadow','talk','grind'],
['One focused hour is worth three scattered ones.','','Shadow','talk','focus'],
['Missed a day? Fine. Missing two is the real problem.','','Shadow','talk','fall'],
['A bad session still beats no session.','','Shadow','talk','fall'],
['Falling behind is a position, not a verdict. Move from here.','','Shadow','talk','fall'],
['Your streak broke. Your ability didn\'t.','','Shadow','talk','fall'],
['A bad test is data about what to fix, not about who you are.','','Shadow','talk','fall'],
['Comparing your chapter 3 to someone\'s chapter 20 is a trap.','','Shadow','talk','doubt'],
['You can be scared and still sit down and start.','','Shadow','talk','doubt'],
['Progress feels invisible until it suddenly isn\'t. Keep stacking.','','Shadow','talk','doubt'],
['Confidence is built from evidence. Go collect some today.','','Shadow','talk','doubt'],
['Slow progress is still progress. Standing still is the only loss.','','Shadow','talk','doubt'],
['Rest is part of the plan, not a reward for finishing it.','','Shadow','talk','rest'],
['Sleep is a study technique. Protect it.','','Shadow','talk','rest'],
['Burnt-out you studies worse than rested you. Take the break.','','Shadow','talk','rest'],
['Close the laptop. Tomorrow\'s you needs tonight\'s sleep.','','Shadow','talk','rest'],
['Water, food, sleep, a walk. Boring, and they all raise your marks.','','Shadow','talk','rest'],
['Phone in another room. That\'s most of the trick.','','Shadow','talk','focus'],
['Attention is the real currency. Spend it on one thing.','','Shadow','talk','focus'],
['Revise before you forget, not after. That\'s why the schedule exists.','','Shadow','talk','study'],
['Understanding beats memorising. Memorising beats rereading.','','Shadow','talk','study'],
['Test yourself. Rereading feels productive; recall actually is.','','Shadow','talk','study'],
['Struggling to remember it is exactly how it sticks.','','Shadow','talk','study'],
['Try the problem first. Look at the solution second.','','Shadow','talk','study'],
/* ---- more ---- */
["I never go back on my word. That's my ninja way.","Naruto Uzumaki","Naruto","anime","grind"],
["If you don't take risks, you can't create a future.","Monkey D. Luffy","One Piece","anime","start"],
["Stand up and walk. Keep moving forward. You've got two good legs.","Edward Elric","Fullmetal Alchemist","anime","fall"],
["Someone who can't sacrifice anything can never change anything.","Armin Arlert","Attack on Titan","anime","grind"],
["Don't believe in yourself. Believe in me who believes in you!","Kamina","Tengen Toppa Gurren Lagann","anime","doubt"],
["Whatever happens, happens.","Spike Spiegel","Cowboy Bebop","anime","rest"],
["So we beat on, boats against the current.","F. Scott Fitzgerald","The Great Gatsby","book","grind"],
["A process cannot be understood by stopping it.","Frank Herbert","Dune","book","study"],
["When you want something, all the universe conspires in helping you achieve it.","Paulo Coelho","The Alchemist","book","start"],
["Tell your heart that the fear of suffering is worse than the suffering itself.","Paulo Coelho","The Alchemist","book","doubt"],
["In the midst of winter, I found there was within me an invincible summer.","Albert Camus","Summer","book","fall"],
["One must imagine Sisyphus happy.","Albert Camus","The Myth of Sisyphus","book","grind"],
["Pain is inevitable. Suffering is optional.","Haruki Murakami","What I Talk About When I Talk About Running","book","fall"],
["Life before death. Strength before weakness. Journey before destination.","The Radiant Ideals","The Stormlight Archive","book","grind"],
["The soul becomes dyed with the color of its thoughts.","Marcus Aurelius","Meditations","book","focus"],
["Very little is needed to make a happy life.","Marcus Aurelius","Meditations","book","rest"],
["Well begun is half done.","Aristotle","","real","start"],
["The beginning is the most important part of the work.","Plato","The Republic","real","start"],
["Difficulties strengthen the mind, as labor does the body.","Seneca","Letters","real","grind"],
["While we are postponing, life speeds by.","Seneca","Letters","real","start"],
["It's not what happens to you, but how you react that matters.","Epictetus","","real","fall"],
["I know that I know nothing.","Socrates","","real","study"],
["Real knowledge is to know the extent of one's ignorance.","Confucius","","real","study"],
["He who learns but does not think is lost.","Confucius","Analects","real","study"],
["Every battle is won before it is ever fought.","Sun Tzu","The Art of War","real","study"],
["Think lightly of yourself and deeply of the world.","Miyamoto Musashi","Dokkōdō","real","focus"],
["Do not regret what you have done.","Miyamoto Musashi","Dokkōdō","real","fall"],
["Knowing is not enough; we must apply.","Johann Wolfgang von Goethe","","real","study"],
["I have no special talents. I am only passionately curious.","Albert Einstein","","real","doubt"],
["If I have seen further, it is by standing on the shoulders of giants.","Isaac Newton","","real","study"],
["Genius is one percent inspiration, ninety-nine percent perspiration.","Thomas Edison","","real","grind"],
["What I cannot create, I do not understand.","Richard Feynman","","real","study"],
["Dream, dream, dream. Dreams transform into thoughts, and thoughts result in action.","A. P. J. Abdul Kalam","","real","start"],
["Take up one idea. Make that one idea your life.","Swami Vivekananda","","real","focus"],
["All power is within you. You can do anything and everything.","Swami Vivekananda","","real","doubt"],
["You can't cross the sea merely by standing and staring at the water.","Rabindranath Tagore","","real","start"],
["Don't count the days, make the days count.","Muhammad Ali","","real","grind"],
["The way to get started is to quit talking and begin doing.","Walt Disney","","real","start"],
["Whether you think you can or you think you can't, you're right.","Henry Ford","","real","doubt"],
["Never give in.","Winston Churchill","Harrow School, 1941","real","fall"],
["I am a slow walker, but I never walk back.","Abraham Lincoln","","real","grind"],
["Well done is better than well said.","Benjamin Franklin","","real","start"],
["By failing to prepare, you are preparing to fail.","Benjamin Franklin","","real","study"],
["Perfect is the enemy of good.","Voltaire","","real","start"],
["Stay hungry. Stay foolish.","Steve Jobs","Stanford, 2005","real","grind"],
["Your time is limited, so don't waste it living someone else's life.","Steve Jobs","Stanford, 2005","real","focus"],
["Ten minutes now beats the hour you keep promising yourself later.","","Shadow","talk","start"],
["Don't wait to feel ready. Ready shows up after you begin.","","Shadow","talk","start"],
["Start badly. Fix it on the way.","","Shadow","talk","start"],
["The hardest part of studying is the five minutes before you open the book.","","Shadow","talk","start"],
["Make it so easy you can't say no: one question, one page, one timer.","","Shadow","talk","start"],
["The first question you solve changes your whole mood.","","Shadow","talk","start"],
["Put the timer on. Everything else can wait twenty-five minutes.","","Shadow","talk","start"],
["If you can't do an hour, do ten minutes. Then see how you feel.","","Shadow","talk","start"],
["The person you want to become is built from small starts.","","Shadow","talk","start"],
["You are one session away from feeling better about today.","","Shadow","talk","start"],
["Plan tomorrow tonight. Wake up with the decision already made.","","Shadow","talk","start"],
["Begin with the chapter you're avoiding. The dread is bigger than the work.","","Shadow","talk","start"],
["Nobody ever regretted the study session they started.","","Shadow","talk","start"],
["Action first. Motivation follows.","","Shadow","talk","start"],
["The best time to start was last month. The second best is now.","","Shadow","talk","start"],
["Show up on the days you don't want to. Those days count double.","","Shadow","talk","grind"],
["Everyone loves the goal. Few love the Tuesday.","","Shadow","talk","grind"],
["Ordinary effort, repeated for a year, looks like talent.","","Shadow","talk","grind"],
["You're not tired of the goal. You're tired of the middle. Keep going.","","Shadow","talk","grind"],
["The middle is where most people quit. Stay.","","Shadow","talk","grind"],
["Don't break the chain. Even a tiny link keeps it alive.","","Shadow","talk","grind"],
["You will never feel 100% ready. Do it at 60%.","","Shadow","talk","grind"],
["Every question you solve is a deposit. The exam is the withdrawal.","","Shadow","talk","grind"],
["The gap between you and who you want to be is just days of effort.","","Shadow","talk","grind"],
["Consistency is boring. That's exactly why it works.","","Shadow","talk","grind"],
["The people ahead of you aren't smarter. They've just shown up more.","","Shadow","talk","grind"],
["Hard now, easy later. Easy now, hard later. Pick one.","","Shadow","talk","grind"],
["Your habits are voting for the person you'll become.","","Shadow","talk","grind"],
["Be proud of the work nobody applauds.","","Shadow","talk","grind"],
["Do one thing today that future you will thank you for.","","Shadow","talk","grind"],
["You didn't fail. You found out what doesn't work yet.","","Shadow","talk","fall"],
["A setback is a plot twist, not the ending.","","Shadow","talk","fall"],
["Cry if you need to. Then open the book.","","Shadow","talk","fall"],
["One bad day doesn't erase fifty good ones.","","Shadow","talk","fall"],
["Restart without the guilt. Guilt is not a study method.","","Shadow","talk","fall"],
["Don't punish yourself. Plan the comeback instead.","","Shadow","talk","fall"],
["The comeback starts with one question solved.","","Shadow","talk","fall"],
["You're allowed to restart as many times as it takes.","","Shadow","talk","fall"],
["Look at what you did well. Then fix one thing.","","Shadow","talk","fall"],
["Wrong answers show you exactly where to look next.","","Shadow","talk","fall"],
["Lower the bar today. Just don't skip the day.","","Shadow","talk","fall"],
["Falling isn't the failure. Staying down is.","","Shadow","talk","fall"],
["Everyone you admire has a pile of failed attempts you never saw.","","Shadow","talk","fall"],
["Yesterday is a lesson, not a debt. Start fresh.","","Shadow","talk","fall"],
["Mistakes in practice are cheap. Mistakes in the exam are expensive. Make them now.","","Shadow","talk","fall"],
["You don't have to believe in yourself yet. Just keep doing the work.","","Shadow","talk","doubt"],
["Self-doubt is normal. It just isn't a reason to stop.","","Shadow","talk","doubt"],
["Feeling behind means you care. That's a good sign.","","Shadow","talk","doubt"],
["Other people's highlight reels are not your standard.","","Shadow","talk","doubt"],
["You've survived every hard day so far. That's a perfect record.","","Shadow","talk","doubt"],
["You're closer than it feels. Most progress happens out of sight.","","Shadow","talk","doubt"],
["Doubt tells you to wait. Evidence says: try one question.","","Shadow","talk","doubt"],
["Not knowing yet is the starting line, not a flaw.","","Shadow","talk","doubt"],
["Your worth isn't your rank. Your effort is still yours to be proud of.","","Shadow","talk","doubt"],
["You've already done more than you give yourself credit for.","","Shadow","talk","doubt"],
["Stop asking \"what if I fail?\" Ask \"what if this works?\"","","Shadow","talk","doubt"],
["Being nervous means it matters to you. Use it.","","Shadow","talk","doubt"],
["The exam measures one day. You are far more than one day.","","Shadow","talk","doubt"],
["It's okay to be unsure. Do the next small thing anyway.","","Shadow","talk","doubt"],
["A tired brain remembers less. Rest is not laziness.","","Shadow","talk","rest"],
["Go outside for ten minutes. Your brain will thank you.","","Shadow","talk","rest"],
["Take one full evening off each week, guilt-free. It makes the other six better.","","Shadow","talk","rest"],
["Eat properly. Your brain runs on it.","","Shadow","talk","rest"],
["Stretch. Breathe. Drink water. Then back to it.","","Shadow","talk","rest"],
["You can't pour from an empty cup, or solve from an empty brain.","","Shadow","talk","rest"],
["Sleep is when yesterday's study turns into memory.","","Shadow","talk","rest"],
["Breaks aren't wasted time. They're part of the session.","","Shadow","talk","rest"],
["If you're too tired to think, sleep first. Study after.","","Shadow","talk","rest"],
["Rest hard, work hard. Both on purpose.","","Shadow","talk","rest"],
["A walk can fix a problem your desk couldn't.","","Shadow","talk","rest"],
["Switch off after your last block. Your future self needs a clean slate.","","Shadow","talk","rest"],
["Silence the notifications. Nothing in there beats your future.","","Shadow","talk","focus"],
["One tab. One subject. One hour.","","Shadow","talk","focus"],
["Multitasking is just switching badly. Pick one thing.","","Shadow","talk","focus"],
["Deep focus is a skill. Every session trains it.","","Shadow","talk","focus"],
["When your mind wanders, bring it back. That is the rep.","","Shadow","talk","focus"],
["The scroll will always be there. This hour won't.","","Shadow","talk","focus"],
["Clear the desk, clear the head.","","Shadow","talk","focus"],
["Finish this problem before you reach for your phone.","","Shadow","talk","focus"],
["Distraction is the price of comfort. Pay it later, not now.","","Shadow","talk","focus"],
["Your attention is being fought over. Guard it.","","Shadow","talk","focus"],
["Fifty minutes of real focus beats three hours of half-attention.","","Shadow","talk","focus"],
["Decide what matters today. Then ignore the rest.","","Shadow","talk","focus"],
["Don't just read it. Close the book and explain it out loud.","","Shadow","talk","study"],
["If you can't explain it simply, you don't know it yet.","","Shadow","talk","study"],
["Spaced repetition beats cramming. The revision plan is your friend.","","Shadow","talk","study"],
["Do more questions. Reading about it isn't the same as solving it.","","Shadow","talk","study"],
["Review your mistakes. They're the most valuable page in your notebook.","","Shadow","talk","study"],
["Revision is not repeating. It's retrieving.","","Shadow","talk","study"],
["Teach it to someone, or to the wall. It works either way.","","Shadow","talk","study"],
["Weak topics improve fastest. Go where it's uncomfortable.","","Shadow","talk","study"],
["Keep a mistake log. Read it before the exam.","","Shadow","talk","study"],
["Rewrite the formula from memory. Check it. Repeat.","","Shadow","talk","study"],
["Mock tests teach you what studying can't: how you act under pressure.","","Shadow","talk","study"],
["Don't skip the topics you hate. That's where the marks hide.","","Shadow","talk","study"],
["Short daily revision beats one heroic weekend.","","Shadow","talk","study"],
["Quality of focus matters more than the number of hours logged.","","Shadow","talk","study"]
].map((a,i)=>({id:i,t:a[0],who:a[1],src:a[2],cat:a[3],tag:a[4]}));
const CATS=[['all','All'],['anime','Anime & Manga'],['book','Books'],['real','Real life'],['talk','Straight talk'],['fav','♥ Saved']];
const LS='shadow_quotes_v1';
let S={cat:'all',fav:[],cur:null,law:null};try{S=Object.assign(S,JSON.parse(localStorage.getItem(LS)||'{}'))}catch(e){}
if(S.cat==='law')S.cat='all';
const save=()=>{try{localStorage.setItem(LS,JSON.stringify({cat:S.cat,fav:S.fav,cur:S.cur,law:S.law}))}catch(e){}};
const pool=()=>S.cat==='all'?Q:S.cat==='fav'?Q.filter(q=>S.fav.includes(q.id)):Q.filter(q=>q.cat===S.cat);
/* "for right now": pick the kind of line you most likely need */
function wantedTags(){const h=new Date().getHours();let done=0,tot=0;try{const l=A.data.log[(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()]||{};done=Object.values(l).filter(Boolean).length;tot=(A.data.habits||[]).length}catch(e){}
  if(h>=23||h<5)return['rest'];if(done===0&&h>=11)return['start','fall'];if(tot&&done/tot<.5)return['grind','focus','start'];if(tot&&done===tot)return['rest','doubt'];return['grind','focus','study','doubt']}
function pick(smart){let p=pool();if(smart){const w=wantedTags(),f=p.filter(q=>w.includes(q.tag));if(f.length)p=f}
  if(!p.length)return null;let q,n=0;do{q=p[Math.floor(Math.random()*p.length)]}while(p.length>1&&q.id===S.cur&&++n<8);return q}
function daily(){const d=new Date(),k=d.getFullYear()*372+d.getMonth()*31+d.getDate();return Q[(k*7)%Q.length]}
const byId=id=>Q.find(q=>q.id===id);
/* ---- 48 Laws mode ---- */
const LW=()=>null;
const lawIdx=()=>{const W=LW();if(!W)return 1;const n=S.law==null?W.today():S.law;return Math.min(48,Math.max(1,n))};
function paintLaw(c,anim){const W=LW(),body=c.querySelector('.qt-b');
  if(!W){body.innerHTML='<div class="qt-empty">Laws are unavailable.</div>';return}
  const n=lawIdx(),l=W.get(n),isToday=n===W.today(),inRev=W.inRevision(n);
  c.classList.add('is-law');c.querySelector('.qt-eb').textContent=isToday?'LAW OF THE DAY':'48 LAWS · BROWSING';
  body.innerHTML=`<blockquote class="qt-t lw-t"><span class="lw-n">LAW ${n}</span>${esc(l.t)}</blockquote><p class="lw-m">${esc(l.m)}</p><p class="lw-e"><b>Example</b> ${esc(l.e)}</p>`;
  const r=c.querySelector('.lw-rev');r.textContent=inRev?'✓ In revision':'＋ Revise this law';r.classList.toggle('on',inRev);r.disabled=inRev;
  r.title=inRev?'Find it on the Revision page':'Add to the Revision planner (Smart Adapt)';
  const a=c.querySelector('.lw-auto');a.classList.toggle('on',W.auto());a.textContent='Auto-revise: '+(W.auto()?'on':'off');
  c.querySelector('.lw-pos').textContent=n+' / 48';c.querySelector('.lw-today').style.visibility=isToday?'hidden':'visible';
  c.querySelectorAll('.qt-cats button').forEach(b=>b.classList.toggle('on',b.dataset.c==='law'));
  if(anim){body.classList.remove('in');void body.offsetWidth;body.classList.add('in')}}
function paint(anim){const c=$('qt-card');if(!c)return;
  if(S.cat==='law'&&LW()){paintLaw(c,anim);return}
  c.classList.remove('is-law');const eb=c.querySelector('.qt-eb');if(eb)eb.textContent='WORDS FOR TODAY';
  let q=byId(S.cur);if(!q||(S.cat!=='all'&&S.cat!=='law'&&!pool().includes(q))){q=pool().length?(S.cat==='all'?daily():pool()[0]):null}
  const body=c.querySelector('.qt-b');
  if(!q){body.innerHTML='<div class="qt-empty">No saved quotes yet — tap ♡ on a line you want to keep.</div>';c.querySelector('.qt-fav').style.visibility='hidden';return}
  c.querySelector('.qt-fav').style.visibility='visible';S.cur=q.id;
  const lab={anime:'Anime · Manga · Manhwa',book:'Books',real:'Real life',talk:'Straight talk'}[q.cat];
  body.innerHTML=`<blockquote class="qt-t${q.t.length>70?' long':''}">“${esc(q.t)}”</blockquote><div class="qt-w">${q.who?`<b>${esc(q.who)}</b>`:''}${q.who&&q.src?'<i>·</i>':''}${q.src?`<span>${esc(q.src)}</span>`:''}<em class="qt-chip c-${q.cat}">${lab}</em></div>`;
  const f=c.querySelector('.qt-fav'),on=S.fav.includes(q.id);f.classList.toggle('on',on);f.textContent=on?'♥':'♡';f.title=on?'Remove from saved':'Save this quote';
  c.querySelectorAll('.qt-cats button').forEach(b=>b.classList.toggle('on',b.dataset.c===S.cat));
  if(anim){body.classList.remove('in');void body.offsetWidth;body.classList.add('in')}}
function build(){const dash=$('page-dashboard');if(!dash||$('qt-card'))return;const hero=dash.querySelector('.mg-hero');if(!hero||!hero.parentNode)return;
  const c=document.createElement('div');c.id='qt-card';c.className='card mg12 qt-card';
  c.innerHTML=`<div class="qt-top"><span class="qt-eb">WORDS FOR TODAY</span><div class="qt-cats">${CATS.map(x=>`<button type="button" data-c="${x[0]}">${x[1]}</button>`).join('')}</div></div>
  <div class="qt-b"></div>
  <div class="qt-act"><button type="button" class="qt-fav" title="Save">♡</button><button type="button" class="qt-now" title="A line picked for the time of day and how your day is going">For right now</button><button type="button" class="qt-new" title="Another quote">↻ Another</button>
  <div class="lw-act"><button type="button" class="lw-auto" title="Automatically add each day's law to Revision">Auto-revise: on</button><span class="lw-sp"></span><button type="button" class="lw-today" title="Back to today's law">Today</button><button type="button" class="lw-prev" title="Previous law" aria-label="Previous law">‹</button><span class="lw-pos">1 / 48</span><button type="button" class="lw-next" title="Next law" aria-label="Next law">›</button><button type="button" class="lw-rev">＋ Revise this law</button></div></div>`;
  const jr=dash.querySelector('.study-journey');(jr&&jr.parentNode?jr.parentNode:hero.parentNode).insertBefore(c,(jr&&jr.parentNode?jr:hero).nextSibling);
  c.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.classList.contains('lw-prev')||b.classList.contains('lw-next')){const n=lawIdx()+(b.classList.contains('lw-next')?1:-1);S.law=n>48?1:n<1?48:n;save();paint(true)}
    else if(b.classList.contains('lw-today')){S.law=null;save();paint(true)}
    else if(b.classList.contains('lw-rev')){const W=LW();if(W&&W.add(lawIdx())){try{window.toast&&window.toast('Added to Revision','Law '+lawIdx()+' will come back tomorrow.','green')}catch(e){}}paint(false)}
    else if(b.classList.contains('lw-auto')){const W=LW();if(W){W.setAuto(!W.auto());paint(false)}}
    else if(b.dataset.c==='law'){S.cat='law';S.law=null;save();paint(true)}
    else if(b.dataset.c){S.cat=b.dataset.c;const q=pick(false);S.cur=q?q.id:null;save();paint(true)}
    else if(b.classList.contains('qt-new')){const q=pick(false);if(q){S.cur=q.id;save();paint(true)}}
    else if(b.classList.contains('qt-now')){const q=pick(true);if(q){S.cur=q.id;save();paint(true)}}
    else if(b.classList.contains('qt-fav')&&S.cur!=null){const i=S.fav.indexOf(S.cur);if(i<0)S.fav.push(S.cur);else S.fav.splice(i,1);save();paint(false)}});
  /* fresh line each new day, otherwise keep the one you were reading */
  const today=new Date().toDateString();let seen='';try{seen=localStorage.getItem(LS+'_day')}catch(e){}
  if(seen!==today){S.cur=daily().id;if(LW()){S.cat='law';S.law=null}try{localStorage.setItem(LS+'_day',today)}catch(e){}save()}
  paint(false)}
window.ShadowQuotes={all:()=>Q.slice(),random:()=>pick(false),forNow:()=>pick(true)};
function boot(){if(!document.body||!$('page-dashboard'))return setTimeout(boot,400);build();
  try{const W=LW();if(W&&W.autoAdd())paint(false)}catch(e){}
  try{let t=0;new MutationObserver(()=>{if($('qt-card')||t)return;t=setTimeout(()=>{t=0;build()},80)}).observe($('page-dashboard'),{childList:true,subtree:true})}catch(e){}}
window.addEventListener('load',()=>setTimeout(boot,900));
})();
