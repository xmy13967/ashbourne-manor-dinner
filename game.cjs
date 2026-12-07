'use strict';

const MAXP=3,W=1000,H=640;
const BL={x1:200,y1:195,x2:800,y2:455};
const WALK={x1:50,y1:140,x2:950,y2:535};
const LANE={top:180,bottom:474};
const CORNERS=[[183,180],[817,180],[183,472],[817,472]];
const COURSES=[
  {name:'清炖牛尾汤',pat:60,wineChance:0.7},
  {name:'烟熏三文鱼',pat:57,wineChance:1},
  {name:'香煎多佛鲽鱼',pat:55,wineChance:1},
  {name:'烤牛肉配约克郡布丁',pat:52,wineChance:1.25},
  {name:'烤雉鸡配野菌',pat:50,wineChance:1.25},
  {name:'奶酪拼盘',pat:48,wineChance:1.4},
  {name:'夏洛特蛋糕',pat:46,wineChance:0.8},
  {name:'时令水果与雪酪',pat:44,wineChance:0.7},
];
const STATIONS=[{key:'hatch',x:300},{key:'wine',x:500},{key:'wash',x:700}];
const GUEST_DEFS=[
  {name:'老伯爵夫人',x:290,side:'top',rank:1},{name:'伯爵',x:430,side:'top',rank:5},
  {name:'伊迪丝小姐',x:570,side:'top',rank:3},{name:'上校',x:710,side:'top',rank:7},
  {name:'牧师',x:290,side:'bottom',rank:8},{name:'伯爵夫人',x:430,side:'bottom',rank:2},
  {name:'子爵',x:570,side:'bottom',rank:6},{name:'玛格丽特小姐',x:710,side:'bottom',rank:4}
];
// 顺序写好的餐桌对话。说话人编号对应宾客的 rank。
const TABLE_TALK=[
  [1,"昨晚威克姆小姐跟同一位先生跳了三支舞。她母亲假装没数。"],
  [4,"她母亲的确没数。是我替她数的。"],
  [7,"第三支是临时加的。那位先生贿赂了小提琴手。"],
  [6,"上校，您听见他出价了？"],
  [7,"我就是替他讲价的人。"],
  [3,"难怪第二天的订婚启事连小提琴手都谢到了。"],
  [5,"订婚了？他周二才找我借的礼服。"],
  [2,"礼服已经还了，亲爱的。袖口里还有一张当票。"],
  [8,"倘若那是我的当票，能劳驾晚饭后还给我吗？"],
  [2,"谁从花房端走了那把银汤勺？它不在清单上。"],
  [5,"我只借去挖了一株兰花。明早就能还。"],
  [1,"劳驾把兰花也请来，叫它解释为什么银器少了一套。"],
  [3,"那恐怕得请六株兰花。父亲每次都带一把新的。"],
  [8,"有一把在教区义卖上。我出价时还夸它成色好。"],
  [4,"您跟谁竞的价？"],
  [8,"跟台上的伯爵阁下。"],
  [4,"费尔法克斯夫人的珍珠在烛光下看着像玻璃。"],
  [2,"那串真珍珠还在她姐姐手上。姐妹俩已经十年没说话。"],
  [6,"我上周见她们在伦敦一起喝茶。"],
  [2,"她们订了同一张桌子，各自同女招待说话。"],
  [3,"而女招待刚好是我从前的同学。她们点了两份一模一样的蛋糕。"],
  [1,"瞧，这便是双胞胎。连怄气都得穿得一样。"],
  [6,"村里有人说我开车掉进了溪里。是时候澄清了。"],
  [7,"那么，究竟是谁的车？"],
  [6,"我的车。至于司机，我答应过不说名字。"],
  [4,"可你早上还来问我，泥点怎么从裙边洗掉。"],
  [8,"没关系。我布道时会把地点改成另一条溪。"],
  [5,"村里只有一条溪。"],
  [1,"那就把布道改成如何保守秘密，牧师。"],
  [3,"姨妈来信问我，报上那位专爱打听婚事的夫人是谁。"],
  [2,"你会告诉她吗？"],
  [3,"当然。我告诉她虚构人物通常有许多原型。"],
  [4,"她怎么回的？"],
  [3,"她问其他原型都结婚了没有。"],
  [7,"有些人受了讽刺，先忙着打听邻居有没有一同被讽刺。"],
  [1,"只要把她写得比邻居高两英寸，她就会续订。"],
  [7,"猎狐会把周六的集合改到铁门外了。"],
  [5,"因为他们请的那位勋爵上次骑进了寡妇的菜地？"],
  [8,"他登门赔礼时，又问她能不能送两棵卷心菜。"],
  [4,"她给了吗？"],
  [8,"她把账单寄给了他的母亲。"],
  [2,"真体贴。那位勋爵从小就没见过自己的账单。"],
  [6,"如今见过了。他托我问，能不能用猎狐会会费报销。"],
  [8,"义卖会上，匿名捐来的那只陶瓷花瓶卖了两次。"],
  [4,"第一次是谁买的？"],
  [8,"沃里克太太。她拿到手才认出是自己捐的。"],
  [1,"于是她又悄悄捐了一回？"],
  [8,"她说这回务必写上她的名，免得丈夫再买回来。"],
  [6,"那样的好花瓶，多买两次也不算冤枉。"],
  [2,"子爵，你这是在夸你的花瓶。沃里克先生是替你捐的。"],
  [5,"邮局送来一封求婚信，上头写着我的名字。"],
  [2,"多稀罕。这一次至少记得署名吗？"],
  [5,"署了名，偏偏信里说“你父亲大概会同意”。"],
  [6,"那也许是我写给银行经理的信。"],
  [3,"所以银行经理收到了你的求婚信？"],
  [6,"他回信说，得先看看我的存款。"],
  [1,"这位经理倒比多半做父亲的有礼貌。他至少肯先看你的账本。"],
  [4,"我听说五月的舞会上，布莱克小姐要戴一顶没有羽毛的帽子。"],
  [1,"倒不如说她要在舞会上戴一整只鸟。"],
  [3,"女帽店老板跟我说她各订了一顶。"],
  [2,"她会等威克姆小姐先进门，再决定戴哪顶。"],
  [7,"穿衣能有这样的战略，交给她一个步兵团又何妨？"],
  [4,"她会先打听隔壁步兵团的制服是什么颜色。"],
  [3,"我听说布里奇顿将军在伦敦租了套公寓，说是为了读书。"],
  [7,"他从军三十年，从没在同一天打开过两本书。"],
  [8,"他刚从教区借走了《如何教鹦鹉说话》。"],
  [4,"那公寓里住着谁？"],
  [8,"一只鹦鹉。他太太不准它留在家里。"],
  [5,"它都说什么？"],
  [2,"它管他叫弗雷迪。他太太一直以为是个女人。"],
  [2,"宾客名单上有人拿铅笔加了一个名字。"],
  [4,"是休爵士吗？他这星期突然变得爱做客。"],
  [6,"他厨子辞职了。据说最后一顿是烧糊的水煮蛋。"],
  [3,"听说厨子被他未婚妻雇走了。"],
  [1,"那孩子很聪明。婚事倘若办不成，至少还有好饭吃。"],
  [5,"所以休爵士今晚来了吗？"],
  [2,"他来了三次。我每次都叫他明晚再来。"],
  [1,"画廊那位戴红帽子的曾祖母是谁挂上去的？"],
  [5,"古董商说她是家族失散多年的一位堂亲。"],
  [8,"那位堂亲也挂在我姑母的客房。帽子都是一样的红。"],
  [6,"古董商还说她有三位富有的求婚者。"],
  [3,"那她现在至少有三户肯为她付费的亲戚了。"],
  [7,"要我说，能靠一顶帽子攀这么多门亲，也是门本事。"],
  [4,"下次画师来，记得让他给我也画一顶。"],
];

const TOPIC_LENGTHS=[9,7,6,7,7,7,7,7,6,7,7,7];
const TALK_TOPICS=TOPIC_LENGTHS.map((length,index)=>{
  const start=TOPIC_LENGTHS.slice(0,index).reduce((sum,n)=>sum+n,0);
  return TABLE_TALK.slice(start,start+length);
});

function shuffledTopics(previous){
  const topics=TALK_TOPICS.slice();
  for(let i=topics.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [topics[i],topics[j]]=[topics[j],topics[i]];
  }
  if(topics[0]===previous)[topics[0],topics[1]]=[topics[1],topics[0]];
  return topics;
}

function advanceTableTalk(game){
  if(!game.topic||game.talkIndex===game.topic.length){
    if(!game.topics.length)game.topics=shuffledTopics(game.topic);
    game.topic=game.topics.shift();game.talkIndex=0;
  }
  const [rank,line]=game.topic[game.talkIndex++];
  game.talk={rank,line};
  game.talkNextAt=game.t+Math.max(3.6,Math.min(6.5,1.6+line.length*0.12));
}

const SAY={
  lobby:['人到齐了就开席。别让我等。'],
  start:['挺直腰板，脚步要轻。','记住：左上菜，右斟酒，右撤盘。'],
  wrongServe:['上菜要从左手边！你是在哪家酒馆学的规矩？','左边，左边！别让我说第三遍。'],
  wrongWine:['斟酒从右侧，小子。','酒是从右手边倒的。'],
  wrongClear:['撤盘从右侧。','盘子要从右边撤走。'],
  late:['让贵客久等，是这座宅子最大的耻辱。','动作快些，但不许失态！'],
  spill:['天哪！那可是家传的瓷器！','……明早来我办公室一趟。'],
  good:['不错。','这才像阿什伯恩的人。','保持这个水准。'],
  rank:['很好，尊卑有序。','礼数周全。'],
  course:['下一道，准备。','厨房出菜了，去上菜口。']
};
const NAMES=['男仆甲','男仆乙','男仆丙'];
const RANKS=[14000,11000,8000];
const SERVICE_POINTS=100;
const COMBO_STEP=5, MAX_COMBO_BONUS=20, PRIORITY_BONUS=25;
const TICK_MS=33;

function createGame(){
  let players=[],nextId=1,easy=true,ev=[],G=newG(),lastOpening;
  let stateDirty=false,motionDirty=false,lastSentPhase,networkTick=0;

  function rnd(a,b){return a+Math.random()*(b-a);}
  function pick(a){return a[Math.floor(Math.random()*a.length)];}
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function CAP(){return easy?3:2;}
  function WINE(){return easy?50:24;}

  function newG(){
    return {t:0,score:0,combo:0,maxCombo:0,hearts:5,good:0,bad:0,course:-1,phase:'lobby',introT:0,over:false,
      guests:GUEST_DEFS.map(d=>({name:d.name,x:d.x,side:d.side,rank:d.rank,state:'idle',pat:0,maxPat:1,eatT:0,eatMax:1,
        wine:false,winePat:0,wineAt:-1,mood:0,moodT:0})),
      pops:[],shake:0,talk:null,talkIndex:0,talkNextAt:.7,topics:[],topic:null,
      scores:new Map(),recovery:null,say:pick(SAY.lobby),result:null};
  }
  function resetPlayers(){
    for(const p of players){
      p.x=400+p.slot*100;p.y=505;p.tray=[];p.steady=1;p.path=[];p.after=false;p.dir=1;
      p.moving=false;p.run=false;
      if(!playing())p.in={mx:0,my:0,run:false};
    }
  }
  function say(t){G.say=t;}
  function hint(p,t){p.conn.send(JSON.stringify({t:'hint',text:t}));}
  function sfx(s,p,x,y){ev.push({s,to:p?p.id:0,x,y});}
  function pop(x,y,text,color){G.pops.push({x:x,y:y,text:text,color:color||'#ffe9a8',t:0});}
  function addScore(n,x,y,label,color,p){
    G.score=Math.max(0,G.score+n);
    if(p)G.scores.get(p.id).score+=n;
    pop(x,y,(n>=0?'+':'')+n+(label?' '+label:''),color||(n>=0?'#ffe9a8':'#ff8f7a'));
  }
  function loseHeart(){
    G.hearts--;G.combo=0;G.shake=.35;
    if(G.hearts<=0){endGame(false);return;}
    if(!G.recovery)G.recovery={done:0,left:30};
  }
  function hit(){
    G.combo++;G.maxCombo=Math.max(G.maxCombo,G.combo);G.good++;
    if(G.recovery&&++G.recovery.done===3){
      G.hearts=Math.min(5,G.hearts+1);
      G.recovery=null;
      pop(500,300,'♥ 管家耐心 +1','#ffaaa0');
      sfx('recover');
    }
  }

  function scoreService(p,x,y,label,count=1,priority=false){
    let comboBonus=0;
    for(let i=0;i<count;i++){
      hit();
      comboBonus+=Math.min((G.combo-1)*COMBO_STEP,MAX_COMBO_BONUS);
    }
    const priorityBonus=priority?PRIORITY_BONUS:0;
    if(priority)label+=' ★+'+priorityBonus;
    if(comboBonus)label+=' 连击+'+comboBonus;
    addScore(SERVICE_POINTS*count+priorityBonus+comboBonus,x,y,label,null,p);
  }

  function startGame(mode){
    easy=mode;G=newG();resetPlayers();
    G.topics=shuffledTopics(lastOpening);lastOpening=G.topics[0];
    for(const p of players)trackPlayer(p);
    nextCourse();say(pick(SAY.start));
    console.log('开席：'+(easy?'见习':'正式')+'模式，'+players.length+' 人');
  }
  function nextCourse(){
    G.course++;
    if(G.course>=COURSES.length){endGame(true);return;}
    G.phase='intro';G.introT=2.6;
    for(const p of players)p.tray=p.tray.filter(i=>i.t!=='dish');
    sfx('bell');
  }
  function beginService(){
    G.phase='serve';
    const n=clamp(players.length,1,3);
    const m=COURSES[G.course].pat*(easy?1.8:1)*[1,0.8,0.7][n-1];
    for(const g of G.guests){g.state='waiting';g.maxPat=g.pat=m;g.wineAt=-1;}
    say(pick(SAY.course));
  }
  function endGame(win){
    G.over=true;G.phase='end';G.recovery=null;
    let rank,quote;
    if(!win){rank='卷铺盖回村';quote='“阿什伯恩不需要毛手毛脚的人。”——哈德森先生';}
    else if(G.score>=RANKS[0]){rank='★★★ 擢升首席男仆';quote='“我在这宅子里三十年，很少说这句话：干得漂亮。”——哈德森先生';}
    else if(G.score>=RANKS[1]){rank='★★ 称职的男仆';quote='“尚可。明早六点擦银器，别迟到。”——哈德森先生';}
    else if(G.score>=RANKS[2]){rank='★ 勉强留用';quote='“老夫人今晚只皱了四次眉，算你们走运。”——哈德森先生';}
    else{rank='调去厨房削土豆';quote='“你们或许更适合与土豆打交道。”——哈德森先生';}
    G.result={win:win,rank:rank,quote:quote,title:win?'晚宴圆满结束':'你们被辞退了',sub:win?'宾客移步客厅，女士们先行。':'管家的耐心已经耗尽。'};
    for(const p of players){p.tray=[];p.path=[];p.after=false;p.moving=false;p.run=false;}
    console.log('晚宴结束：'+rank+'，评分 '+G.score);
  }

  function inBlocked(x,y){return x>BL.x1&&x<BL.x2&&y>BL.y1&&y<BL.y2;}
  function segHits(ax,ay,bx,by){
    const x1=BL.x1+2,y1=BL.y1+2,x2=BL.x2-2,y2=BL.y2-2;
    let t0=0,t1=1;const dx=bx-ax,dy=by-ay;
    const P=[-dx,dx,-dy,dy],Q=[ax-x1,x2-ax,ay-y1,y2-ay];
    for(let i=0;i<4;i++){
      if(P[i]===0){if(Q[i]<0)return false;}
      else{const r=Q[i]/P[i];if(P[i]<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}}
    }
    return t1-t0>1e-6;
  }
  function findPath(sx,sy,tx,ty){
    if(!segHits(sx,sy,tx,ty))return [[tx,ty]];
    const nodes=[[sx,sy]].concat(CORNERS,[[tx,ty]]);
    const n=nodes.length,dist=new Array(n).fill(Infinity),prev=new Array(n).fill(-1),done=new Array(n).fill(false);
    dist[0]=0;
    for(let k=0;k<n;k++){
      let u=-1;for(let i=0;i<n;i++)if(!done[i]&&(u<0||dist[i]<dist[u]))u=i;
      if(u<0||dist[u]===Infinity)break;done[u]=true;
      for(let v=0;v<n;v++){
        if(done[v])continue;
        if(segHits(nodes[u][0],nodes[u][1],nodes[v][0],nodes[v][1]))continue;
        const d=dist[u]+Math.hypot(nodes[u][0]-nodes[v][0],nodes[u][1]-nodes[v][1]);
        if(d<dist[v]){dist[v]=d;prev[v]=u;}
      }
    }
    const out=[];let c=n-1;if(prev[c]<0)return [[tx,ty]];
    while(c>0){out.unshift(nodes[c]);c=prev[c];}
    return out;
  }
  function clampWalk(x,y){
    x=clamp(x,WALK.x1,WALK.x2);y=clamp(y,WALK.y1,WALK.y2);
    if(inBlocked(x,y)){
      const d=[x-BL.x1,BL.x2-x,y-BL.y1,BL.y2-y],m=Math.min.apply(null,d);
      if(m===d[0])x=BL.x1-2;else if(m===d[1])x=BL.x2+2;else if(m===d[2])y=BL.y1-2;else y=BL.y2+2;
    }
    return [x,y];
  }
  function leftSign(g){return g.side==='top'?1:-1;}
  function spotFor(g,which){const s=leftSign(g)*(which==='left'?1:-1);return [g.x+s*36,g.side==='top'?LANE.top:LANE.bottom];}
  function nearestGuest(p){
    const side=p.y<325?'top':'bottom';
    if(side==='top'&&p.y>BL.y1+2)return null;
    if(side==='bottom'&&(p.y<BL.y2-2||p.y>=500))return null;
    let best=null,bd=75;
    for(const g of G.guests){if(g.side!==side)continue;const d=Math.abs(p.x-g.x);if(d<bd){bd=d;best=g;}}
    return best;
  }
  function standSide(p,g){const s=(p.x-g.x)>=0?1:-1;return s===leftSign(g)?'left':'right';}
  function nextRank(){let m=99;for(const g of G.guests)if(g.state==='waiting'&&g.rank<m)m=g.rank;return m;}
  function trayIdx(p,t){return p.tray.findIndex(i=>i.t===t);}
  function playing(){return !G.over&&G.phase!=='lobby'&&G.phase!=='end';}

  function interact(p){
    if(!playing())return;
    if(p.y>=500){
      let st=null,bd=80;for(const s of STATIONS){const d=Math.abs(p.x-s.x);if(d<bd){bd=d;st=s;}}
      if(st)useStation(p,st);
      return;
    }
    const g=nearestGuest(p);
    if(!g)return;
    const side=standSide(p,g);
    const di=trayIdx(p,'dish'),wi=trayIdx(p,'wine');
    const gy=g.side==='top'?150:430,plateY=g.side==='top'?282:366;
    if(easy){
      let need=null;
      if(g.state==='waiting'&&di>=0)need='left';
      else if(g.wine&&wi>=0&&p.tray[wi].pours>0)need='right';
      else if(g.state==='done'&&p.tray.length<CAP())need='right';
      if(need&&need!==side){const s=spotFor(g,need);p.path=findPath(p.x,p.y,s[0],s[1]);p.after=true;return;}
    }
    if(g.state==='waiting'&&di>=0){
      const starred=g.rank===nextRank();
      p.tray.splice(di,1);
      g.state='eating';g.eatMax=g.eatT=rnd(9,16);
      g.wineAt=Math.random()<(easy?0.3:0.5)*COURSES[G.course].wineChance?g.eatT*rnd(.3,.85):-1;
      if(side==='left'){
        scoreService(p,g.x,gy,'上菜',1,starred);
        g.mood=1;g.moodT=1.6;sfx('serve',p,g.x,plateY);
        if(starred)say(pick(SAY.rank));else if(G.combo%4===0)say(pick(SAY.good));
      }else{
        G.combo=0;G.bad++;pop(g.x,gy,'失礼','#ff8f7a');
        g.mood=-1;g.moodT=1.6;sfx('bad',p,g.x,plateY);say(p.name+'！'+pick(SAY.wrongServe));
      }
    }else if(g.wine&&wi>=0){
      const w=p.tray[wi];
      if(w.pours<=0){hint(p,'酒瓶空了，回酒柜换一瓶。');sfx('bad',p);return;}
      w.pours--;g.wine=false;
      if(side==='right'){
        scoreService(p,g.x,gy,'斟酒');g.mood=1;g.moodT=1.6;
        sfx('pour',p,g.x-26*leftSign(g),plateY+(g.side==='top'?12:-12));
      }else{G.combo=0;G.bad++;pop(g.x,gy,'失礼','#ff8f7a');g.mood=-1;g.moodT=1.6;sfx('bad',p,g.x,plateY);say(p.name+'！'+pick(SAY.wrongWine));}
      checkCourseDone();
    }else if(g.state==='done'){
      if(p.tray.length>=CAP()){hint(p,'托盘满了，先把手上的东西处理掉。');sfx('bad',p);return;}
      const proper=side==='right';
      p.tray.push({t:'dirty',rank:g.rank,proper});g.state='cleared';
      if(proper)sfx('clear',p,g.x,plateY);
      else{G.combo=0;G.bad++;pop(g.x,gy,'失礼','#ff8f7a');sfx('bad',p,g.x,plateY);say(p.name+'！'+pick(SAY.wrongClear));}
    }else if(g.state==='waiting'){hint(p,'先去上菜口取菜。');
    }else if(g.wine){hint(p,g.name+'想添酒，去酒柜取醒酒瓶。');
    }else if(g.state==='eating'){hint(p,'别打扰宾客用餐。');}
  }
  function useStation(p,st){
    if(st.key==='hatch'){
      if(G.phase!=='serve'){hint(p,'厨房还没出菜，等一等。');return;}
      let onTrays=0;for(const q of players)onTrays+=q.tray.filter(i=>i.t==='dish').length;
      let need=G.guests.filter(g=>g.state==='waiting').length-onTrays;
      let took=0;
      while(p.tray.length<CAP()&&need>0){p.tray.push({t:'dish'});need--;took++;}
      if(took)sfx('take',p,st.x,587);
      else if(need<=0)hint(p,'这道菜已经有人端齐了。');
      else hint(p,'托盘满了。');
    }else if(st.key==='wine'){
      const wi=trayIdx(p,'wine');
      if(wi>=0){p.tray.splice(wi,1);sfx('clear',p,st.x,587);hint(p,'醒酒瓶放回去了。');}
      else if(p.tray.length<CAP()){p.tray.push({t:'wine',pours:4});sfx('take',p,st.x,587);}
      else hint(p,'托盘满了。');
    }else{
      const dirty=p.tray.filter(i=>i.t==='dirty');
      if(!dirty.length){hint(p,'没有要送洗的盘子。');return;}
      const proper=dirty.filter(item=>item.proper).length;
      p.tray=p.tray.filter(i=>i.t!=='dirty');
      if(proper)scoreService(p,st.x,520,'送洗',proper);
      sfx('wash',p,st.x,587);checkCourseDone();
    }
  }
  function checkCourseDone(){
    if(G.phase!=='serve')return;
    if(G.guests.every(g=>g.state==='cleared'&&!g.wine)&&!players.some(p=>trayIdx(p,'dirty')>=0)){
      G.phase='between';G.introT=1.4;addScore(150,500,300,'本道圆满');
    }
  }
  function returnDirtyPlates(p){
    for(const item of p.tray){
      if(item.t!=='dirty')continue;
      const guest=G.guests.find(g=>g.rank===item.rank);
      if(guest?.state==='cleared')guest.state='done';
    }
  }
  function spill(p){
    returnDirtyPlates(p);p.tray=[];p.steady=1;G.bad++;
    pop(p.x,p.y-70,'哗啦——！','#ff8f7a');sfx('crash',null,p.x,p.y-32);say(p.name+'！'+pick(SAY.spill));
    addScore(-80,p.x,p.y-45,'',null,p);
    loseHeart();
  }
  function goTo(p,x,y){
    if(!isFinite(x)||!isFinite(y))return;
    let tx,ty,act=false;
    if(y>=540){
      let st=STATIONS[0];for(const s of STATIONS)if(Math.abs(x-s.x)<Math.abs(x-st.x))st=s;
      tx=clamp(x,st.x-40,st.x+40);ty=522;act=Math.abs(x-st.x)<90;
    }else if(x>=BL.x1&&x<=BL.x2&&y>=110&&y<=520){
      const side=y<325?'top':'bottom';
      let g=null;for(const q of G.guests)if(q.side===side&&(!g||Math.abs(x-q.x)<Math.abs(x-g.x)))g=q;
      let sd=x>=g.x?1:-1;
      if(easy){if(g.state==='waiting')sd=leftSign(g);else if(g.wine||g.state==='done')sd=-leftSign(g);}
      tx=g.x+sd*36;ty=LANE[side];act=true;
    }else{const q=clampWalk(x,y);tx=q[0];ty=q[1];}
    const already=Math.hypot(tx-p.x,ty-p.y)<1;
    p.path=already?[]:findPath(p.x,p.y,tx,ty);
    p.after=act&&!already;
    if(already&&act)interact(p);
  }
  function movePlayer(p,dt){
    if(!playing()){p.moving=false;p.run=false;return;}
    let mx=p.in.mx,my=p.in.my;const run=!!p.in.run;
    const sp=(run?285:(easy?215:175))*dt;
    let moved=false;
    if(mx||my){
      p.path=[];p.after=false;
      const l=Math.max(1,Math.hypot(mx,my));mx=mx/l*sp;my=my/l*sp;
      const nx=clamp(p.x+mx,WALK.x1,WALK.x2),ny=clamp(p.y+my,WALK.y1,WALK.y2);
      if(!inBlocked(nx,p.y)){if(nx!==p.x)moved=true;p.x=nx;}
      if(!inBlocked(p.x,ny)){if(ny!==p.y)moved=true;p.y=ny;}
      if(mx)p.dir=mx>0?1:-1;
    }else if(p.path.length){
      let left=sp;
      while(left>0&&p.path.length){
        const tx=p.path[0][0],ty=p.path[0][1],d=Math.hypot(tx-p.x,ty-p.y);
        if(d<=left){p.x=tx;p.y=ty;left-=d;p.path.shift();}
        else{if(Math.abs(tx-p.x)>1)p.dir=tx>p.x?1:-1;p.x+=(tx-p.x)/d*left;p.y+=(ty-p.y)/d*left;left=0;}
        moved=true;
      }
      if(!p.path.length&&p.after){p.after=false;interact(p);}
    }
    p.moving=moved;p.run=moved&&run;
    if(playing()&&p.run&&p.tray.length&&!easy){p.steady-=dt/1.4;if(p.steady<=0)spill(p);}
    else p.steady=Math.min(1,p.steady+dt*0.9);
  }
  function update(dt){
    if(!players.length){if(G.phase!=='lobby'){G=newG();console.log('所有人都离开了，回到大厅。');}return;}
    if(!playing())return;
    G.t+=dt;if(G.shake>0)G.shake-=dt;
    if(G.recovery){
      G.recovery.left-=dt;
      if(G.recovery.left<=0){G.recovery=null;stateDirty=true;}
    }
    for(const p of players){
      const {moving,run}=p;
      movePlayer(p,dt);
      if(p.moving||p.moving!==moving||p.run!==run)motionDirty=true;
    }
    if(G.pops.length){
      for(const f of G.pops)f.t+=dt;
      G.pops=G.pops.filter(f=>f.t<1.6);
    }
    if(!playing())return;
    if(G.phase==='intro'){G.introT-=dt;if(G.introT<=0)beginService();}
    else if(G.phase==='between'){G.introT-=dt;if(G.introT<=0){nextCourse();if(!playing())return;}}
    for(const g of G.guests){
      if(g.moodT>0){g.moodT-=dt;if(g.moodT<=0)g.mood=0;}
      if(G.phase!=='serve')continue;
      if(g.state==='waiting'){
        g.pat-=dt;
        if(g.pat<=0){
          g.pat=g.maxPat*0.55;g.mood=-1;g.moodT=2.5;G.bad++;
          pop(g.x,g.side==='top'?150:430,g.name+'等得不耐烦了','#ff8f7a');
          sfx('bad');say(pick(SAY.late));loseHeart();
          if(!playing())return;
        }
      }else if(g.state==='eating'){
        g.eatT-=dt;
        if(g.wineAt>0&&g.eatT<=g.wineAt){g.wineAt=-1;g.wine=true;g.winePat=WINE();stateDirty=true;}
        if(g.eatT<=0){g.state='done';stateDirty=true;}
      }
      if(g.wine){
        g.winePat-=dt;
        if(g.winePat<=0){
          g.wine=false;G.combo=0;G.bad++;g.mood=-1;g.moodT=2;
          addScore(-50,g.x,g.side==='top'?150:430,'酒杯空着','#ff8f7a');sfx('bad');
          checkCourseDone();
        }
      }
    }
    if(playing()&&G.t>=G.talkNextAt){advanceTableTalk(G);stateDirty=true;}
  }
  function snapshot(){
    return {t:G.t,score:G.score,combo:G.combo,maxCombo:G.maxCombo,hearts:G.hearts,good:G.good,bad:G.bad,
      course:G.course,phase:G.phase,introT:G.introT,over:G.over,shake:G.shake,say:G.say,easy:easy,result:G.result,
      guests:G.guests,pops:G.pops,talk:G.talk,recovery:G.recovery,
      scores:Array.from(G.scores.values(),({id,name,score,online})=>({id,name,score,online})).sort((a,b)=>b.score-a.score||a.id-b.id),
      players:players.map(p=>({id:p.id,name:p.name,slot:p.slot,x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10,
        tray:p.tray,steady:p.steady,dir:p.dir,moving:p.moving,run:p.run,seq:p.seq}))};
  }
  function broadcast(){
    if(!players.length){ev=[];return;}
    if(!playing()&&!stateDirty&&G.phase===lastSentPhase&&!ev.length)return;
    const s=JSON.stringify({t:'s',g:snapshot(),ev:ev});ev=[];
    stateDirty=false;motionDirty=false;lastSentPhase=G.phase;
    for(const p of players)p.conn.send(s);
  }
  function broadcastMotion(){
    if(ev.length||stateDirty||G.phase!==lastSentPhase){broadcast();return;}
    if(!playing()||!players.length||!motionDirty)return;
    motionDirty=false;
    const positions=players.map(p=>[p.id,Math.round(p.x*10),Math.round(p.y*10),p.dir,p.moving,p.run,p.seq]);
    const message=JSON.stringify({t:'motion',positions});
    for(const p of players)p.conn.send(message);
  }
  function syncClients(){
    networkTick=(networkTick+1)%30;
    // A full update each second anchors timers. Keep the finer cadence for
    // tray balance and course introductions, and send service events immediately.
    if(networkTick===0||networkTick%5===0&&(G.phase==='intro'||players.some(p=>p.steady<1)))broadcast();
    else broadcastMotion();
  }
  function cleanName(n,slot){
    n=String(n==null?'':n).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,8);
    return n||NAMES[slot];
  }
  function trackPlayer(p){
    const old=G.scores.get(p.id);
    G.scores.set(p.id,{id:p.id,key:p.key,name:p.name,score:old?.score??0,online:true});
  }
  function onMsg(c,m){
    if(m.t==='join'){
      if(c.player)return;
      if(players.length>=MAXP){c.send(JSON.stringify({t:'full'}));return;}
      let slot=0;while(players.some(p=>p.slot===slot))slot++;
      const key=typeof m.key==='string'&&/^[a-f0-9]{32}$/.test(m.key)?m.key:null;
      const returning=key&&Array.from(G.scores.values()).find(item=>item.key===key&&!item.online);
      const p={id:returning?.id??nextId++,key,conn:c,slot:slot,name:cleanName(m.name,slot),x:400+slot*100,y:505,tray:[],steady:1,path:[],after:false,
        dir:1,moving:false,run:false,seq:0,in:{mx:0,my:0,run:false}};
      c.player=p;players.push(p);stateDirty=true;
      if(playing()||returning)trackPlayer(p);
      c.send(JSON.stringify({t:'hello',id:p.id,name:p.name}));
      console.log(p.name+' 进来了（'+players.length+'/'+MAXP+'）');
      return;
    }
    const p=c.player;if(!p)return;
    if(m.t==='name'){
      const name=cleanName(m.name,p.slot);
      if(name===p.name)return;
      p.name=name;stateDirty=true;
      const score=G.scores.get(p.id);if(score)score.name=p.name;
    }
    else if(m.t==='in'){
      p.seq=Number.isSafeInteger(m.seq)?m.seq:p.seq;
      p.in={mx:Number.isFinite(m.mx)?clamp(m.mx,-1,1):0,my:Number.isFinite(m.my)?clamp(m.my,-1,1):0,run:!!m.run};
      motionDirty=true;
    }
    else if(m.t==='act'){interact(p);}
    else if(m.t==='go'&&playing()){
      p.seq=Number.isSafeInteger(m.seq)?m.seq:p.seq;
      goTo(p,Number(m.x),Number(m.y));
      motionDirty=true;
    }
    else if(m.t==='start'){if(G.phase==='lobby')startGame(!!m.easy);}
    else if(m.t==='lobby'){if(G.phase==='end'){G=newG();resetPlayers();}}
  }

  function disconnect(c){
    if(!c.player)return;
    if(playing())returnDirtyPlates(c.player);
    const score=G.scores.get(c.player.id);
    if(score)score.online=false;
    players=players.filter(p=>p!==c.player);stateDirty=true;
    console.log(c.player.name+' 离开了（'+players.length+'/'+MAXP+'）');
    c.player=null;
    if(!players.length)update(0);
  }

  return {receive:onMsg,disconnect,update,broadcast,broadcastMotion,syncClients,get size(){return players.length;}};
}

module.exports={createGame,MAXP,TICK_MS};
