/* ---- galeria de templates por categoria (mesmas categorias e nomes do Milanote; conteúdo próprio) + "Save as Template" ---- */
const TG_BC=['#4ebafd','#ad6fff','#ffd14d','#7cd651','#ff8d48','#ff6ed4'];
const TG_PAL=[['#0a84ff','#ffd60a','#1c1c1e'],['#e8dfcf','#b5651d','#2f3b2f'],['#ff6ed4','#ad6fff','#1e2a44'],['#7cd651','#f5f5f7','#3a3a3c'],['#ff8d48','#ffd14d','#3a1f2a']];
function tgHash(s){ let h=0; for(const c of s) h=(h*31+c.charCodeAt(0))>>>0; return h; }
function tgItem(s){ s=s.trim(); let m;
  if(s==='img') return T.img('');
  if((m=s.match(/^img:(.*)$/))) return T.img(m[1]);
  if((m=s.match(/^link:(.*)$/))) return T.link('https://',m[1]);
  if((m=s.match(/^sw:(#\w+)$/))) return T.sw(m[1]);
  if((m=s.match(/^@(.*)$/))){ const [n,ic]=m[1].split('~'); return T.board(n, ic||'clipboard-list', TG_BC[tgHash(n)%TG_BC.length]); }
  if((m=s.match(/^\[(.*?)\](.*)$/))) return T.tasks(m[1], m[2].split('/').map(x=>x.trim()));
  if((m=s.match(/^"(.*)$/))) return T.note(`<blockquote>${m[1]}</blockquote>`);
  if((m=s.match(/^#(.*?)>(.*)$/))) return T.note(`<h2>${m[1]}</h2><p>${m[2]}</p>`);
  if((m=s.match(/^#(.*)$/))) return T.note(`<h2>${m[1]}</h2><p>Write here.</p>`);
  return T.note(`<p>${s}</p>`); }
function tgItemH(it){ return it.type==='image'?210 : it.type==='tasks'?56+30*(it.items||[]).length : it.type==='board'?110 : it.type==='swatch'?150 : it.type==='link'?96 : /<h2>/.test(it.html||'')?100:70; }
function tgCols(spec, per=6){ const cols=spec.split('|').map(c=>{ const i=c.indexOf(':'); return {t:c.slice(0,i).trim(), items:c.slice(i+1).split(';').filter(x=>x.trim()).map(tgItem)}; });
  let y=0,rowH=0; return cols.map((c,i)=>{ if(i&&i%per===0){ y+=rowH+60; rowH=0; } rowH=Math.max(rowH, 70+c.items.reduce((a,it)=>a+tgItemH(it)+10,0)); return T.col(c.t,c.items,(i%per)*380,y); }); }
const tgRep=(names,items)=>names.map(n=>n+': '+items).join(' | ');
const tgNum=(word,n,items)=>tgRep(Array.from({length:n},(_,i)=>word+' '+(i+1)),items);
function tgMood(title, L){ L=L||['Color','Texture','Type','Layout','Detail']; const p=TG_PAL[tgHash(title)%TG_PAL.length];
  return [ {...T.head(title),x:0,y:0}, {...T.img(L[0]),x:0,y:80}, {...T.img(L[1]),x:380,y:80,w:520}, {...T.img(L[2]),x:940,y:80}, {...T.img(L[3]),x:0,y:420}, {...T.img(L[4]),x:380,y:420}, {...T.sw(p[0]),x:940,y:420}, {...T.sw(p[1]),x:1130,y:420}, {...T.sw(p[2]),x:940,y:600}, {...T.link('https://','Reference link'),x:1130,y:600}, {...T.note('<h2>Keywords</h2><p>Three or four words that sum up the mood.</p>'),x:380,y:760} ]; }
function tgGrid(title,n,per){ return [ {...T.head(title),x:0,y:0}, ...Array.from({length:n},(_,i)=>({...T.img('Frame '+(i+1)),x:(i%per)*380,y:80+Math.floor(i/per)*300})) ]; }
function tgBrain(q){ return [ {...T.note(`<h1>${q}</h1><p>Write the central question here.</p>`),x:400,y:260}, ...[[0,0],[400,0],[800,0],[0,300],[800,300],[0,560],[400,560],[800,560]].map(([x,y])=>({...T.note('<p>Idea</p>'),x,y})) ]; }
function tgMap(center, br){ const out=[{...T.note(`<h2>${center}</h2>`),x:620,y:380}]; const lines=[]; br.forEach((b,i)=>{ const a=-Math.PI/2+i*2*Math.PI/br.length; out.push({...T.note(`<p>${b}</p>`),x:Math.round(620+Math.cos(a)*520),y:Math.round(380+Math.sin(a)*330)}); lines.push([0,i+1]); }); out.lines=lines; return out; }
function tgTree(root, kids){ const W=380, out=[{...T.note(`<h2>${root}</h2>`),x:Math.round((kids.length-1)*W/2),y:0}], lines=[]; kids.forEach((k,i)=>{ let prev=out.length; out.push({...T.note(`<p><b>${k[0]}</b></p>`),x:i*W,y:200}); lines.push([0,prev]); k.slice(1).forEach((s,j)=>{ out.push({...T.note(`<p>${s}</p>`),x:i*W,y:340+j*120}); lines.push([prev,out.length-1]); prev=out.length-1; }); }); out.lines=lines; return out; }
function tgFlow(steps){ const out=steps.map((s,i)=>({...T.note(i===0||i===steps.length-1?`<h2>${s}</h2>`:`<p>${s}</p>`),x:i*440,y:0})); out.lines=steps.slice(1).map((_,i)=>[i,i+1]); return out; }
function tgPos(ax){ const out=[ {...T.note(`<p><b>${ax[0]}</b></p>`),x:520,y:0}, {...T.note(`<p><b>${ax[1]}</b></p>`),x:520,y:760}, {...T.note(`<p><b>${ax[2]}</b></p>`),x:0,y:380}, {...T.note(`<p><b>${ax[3]}</b></p>`),x:1040,y:380}, {...T.note('<p>Us</p>'),x:760,y:180}, {...T.note('<p>Competitor A</p>'),x:260,y:220}, {...T.note('<p>Competitor B</p>'),x:300,y:560}, {...T.note('<p>Competitor C</p>'),x:780,y:580} ]; out.lines=[{a:[690,90],b:[690,750]},{a:[350,420],b:[1030,420]}]; return out; }
const TG_ML=[[/photo|shoot/,['Light','Pose','Location','Styling','Color']],[/interior|room|renovation|home/,['Furniture','Materials','Lighting','Color','Plants']],[/fashion|lookbook/,['Silhouette','Fabric','Color','Styling','Details']],[/film|video|motion|animation|thumbnail/,['Lighting','Framing','Color grade','Movement','Texture']],[/architect/,['Form','Facade','Materials','Light','Landscape']],[/\bui\b|web|app/,['Layout','Type','Color','Components','Motion']],[/logo|brand|packag|graphic|marketing|campaign/,['Marks','Type','Color','Applications','Texture']],[/game|character|illustration|novel|art|craft/,['Characters','World','Props','Color','Mood']],[/event|wedding/,['Venue','Decor','Flowers','Table','Attire']],[/vision/,['Work','Health','Home','People','Places']]];
const TG_ST=[[/film|video|tvc|doc|animation|motion/,'@Script~file-pen-line;@Storyboard~clapperboard;@Shot list~film','Edit/Color/Sound/Export'],[/photo/,'@Shot list~film;@Call sheet~clipboard-list;@Selects~image','Cull/Retouch/Deliver'],[/web|site|app|\bui\b|\bux\b|product/,'@Sitemap~clipboard-list;@Content~file-pen-line;@Wireframes~image','Design/Build/Test/Launch'],[/novel|story|writing/,'@Characters~image;@Outline~file-pen-line;@Research~film','First draft/Revise/Proofread'],[/game/,'@Story~file-pen-line;@Characters~image;@Levels~clapperboard;@Mechanics~clipboard-list','Prototype/Playtest/Polish'],[/event|wedding/,'@Venue~image;@Run sheet~clipboard-list;@Suppliers~file-pen-line','Invitations/Catering/Setup'],[/interior|architect|renovation|room/,'@Floor plans~image;@Materials~palette;@Furniture~image','Quotes/Orders/Install'],[/podcast|youtube|content|channel/,'@Research~film;@Outline~file-pen-line;@Script~file-pen-line','Record/Edit/Publish'],[/campaign|marketing|launch|brand|logo/,'@Brief~clipboard-list;@Content plan~file-pen-line;@Assets~image','Approve/Schedule/Report'],[/academic|research|essay|lesson|study/,'@Sources~film;@Outline~file-pen-line;@Notes~clipboard-list','Draft/Review/Submit'],[/./,'@Brief~clipboard-list;@Concepts~image;@Presentation~clapperboard','Refine/Approve/Deliver']];
const tgPick=(tbl,k)=>tbl.find(r=>r[0].test(k));
const TG_W='What happens here.';
const TG_KAN=(st)=>st.map((s,i)=>s+': '+(i<2?'Card;Card':'Card')).join(' | ');
/* estruturas com nome próprio (chave em minúsculas) */
const TX={
 '5 whys':['Problem: #The problem>State it in one sentence. | '+tgNum('Why',5,'Because…')+' | Root cause: #Root cause>What we will change.;[Actions]Action/Action',7],
 'beat sheet':['Opening image: A snapshot of the world before. | Set-up: Who, where, what is missing. | Catalyst: The event that changes everything. | Debate: Should they go? | Break into two: The choice is made. | Midpoint: Stakes rise. A false win or loss. | All is lost: The lowest moment. | Finale: The lesson applied. | Final image: The opposite of the opening.',5],
 'film location scouting':[tgNum('Location',4,'img:Wide;img:Detail;#Address>Where and how to get there.;[Check]Power/Parking/Permit/Sound;#Light>Best time of day.')],
 'call sheet':['General: #Production>Title, date, call time.;#Location>Address, parking, nearest hospital.;#Weather>Forecast, sunrise, sunset. | Schedule: [Today]07:00 Crew call/08:00 First shot/12:30 Lunch/18:00 Wrap | Cast: #Name>Role, call time, contact.;#Name>Role, call time, contact. | Crew: #Name>Department, contact.;#Name>Department, contact. | Notes: #Safety>Risks and who to call.;#Catering>Dietary needs.'],
 'film equipment checklist':['Camera: [Camera]Body/Lenses/Batteries/Cards/Tripod | Lighting: [Lighting]Key/Fill/Stands/Diffusion/Flags | Sound: [Sound]Recorder/Boom/Lavs/Headphones | Grip: [Grip]Gimbal/Slider/Clamps/Tape | Other: [Other]Drives/Laptop/Permits/First aid'],
 'marketing plan':['Goals: #Objective>What success means this quarter.;[Targets]Metric/Metric/Metric | Audience: @Customer persona~image;#Insight>What they need that nobody gives them. | Channels: #Owned>Site, email, social.;#Paid>Ads, sponsorships.;#Earned>Press, partners. | Budget: #Total>How much and how it is split. | Timeline: [Milestones]Prepare/Launch/Review'],
 'one day doc':['Morning: img;What we film first and why. | Midday: img;Interviews and main scenes. | Afternoon: img;B-roll and details. | Evening: img;Closing scene. | Gear: [Pack]Camera/Audio/Lights/Cards | Questions: [Interview]Question/Question/Question'],
 'story map':['Beginning: #Scene>'+TG_W+';#Scene>'+TG_W+' | Middle: #Scene>'+TG_W+';#Scene>'+TG_W+';#Scene>'+TG_W+' | End: #Scene>'+TG_W+';#Scene>'+TG_W],
 'story outline':['Premise: #Logline>The story in one sentence.;#Theme>What it is really about. | '+tgNum('Chapter',4,'#Goal>What the hero wants.;#Conflict>What is in the way.;#Turn>How it ends.')],
 'three act structure':['Act I · Set-up: #Hook>Open with a question.;#Inciting incident>The world changes.;#First plot point>No going back. | Act II · Confrontation: #Rising action>Obstacles grow.;#Midpoint>Everything shifts.;#Crisis>The darkest moment. | Act III · Resolution: #Climax>The final confrontation.;#Falling action>The dust settles.;#Ending>The new normal.'],
 "hero's journey":[tgRep(['1 · Ordinary world','2 · Call to adventure','3 · Refusal of the call','4 · Meeting the mentor','5 · Crossing the threshold','6 · Tests, allies, enemies','7 · Approach','8 · The ordeal','9 · The reward','10 · The road back','11 · Resurrection','12 · Return with the elixir'],TG_W),6],
 'story arc':[tgRep(['Exposition','Rising action','Climax','Falling action','Resolution'],'#Scene>'+TG_W+';#Scene>'+TG_W)],
 'world building':['Geography: img:Map;#Places>Regions, cities, landmarks. | History: #Timeline>Key events that shaped the world. | Culture: #People>Customs, language, beliefs. | Rules: #Magic or technology>What is possible and what it costs. | Factions: #Group>Who they are and what they want.;#Group>Who they are and what they want.'],
 'persona':['Profile: img:Photo;#Name>Age, job, where they live.;"A quote that sounds like them. | Goals: [Wants]Goal/Goal/Goal | Frustrations: [Pain points]Frustration/Frustration/Frustration | Behavior: #A typical day>Tools, habits, channels.;#Brands they like>And why.'],
 'character profile':['Identity: img:Portrait;#Name>Age, role in the story.;#In one line>Who they are. | Inside: #Wants>The goal they chase.;#Needs>What they must learn.;#Fear>What stops them. | Outside: #Look>Clothes, posture, voice.;#Habits>What they always do. | Arc: #Start>Who they are at the beginning.;#End>Who they become.'],
 'photography workflow':[TG_KAN(['Enquiry','Planning','Shoot','Editing','Delivered'])],
 'travel photography plan':[tgNum('Destination',3,'img:Reference;#When>Best light and season.;[Shots]Wide/Detail/People;#Logistics>Transport, permits.')+' | Gear: [Pack]Camera/Lenses/Filters/Batteries'],
 'weekly plan':['Priorities: [This week]Priority/Priority/Priority | '+tgRep(['Monday','Tuesday','Wednesday','Thursday','Friday','Weekend'],'[]Task/Task'),7],
 'team planner':['Backlog: Task;Task;Task | '+tgNum('Person',3,'[Doing]Task/Task')+' | Done: Task'],
 'kanban board':[TG_KAN(['To do','Doing','Review','Done'])],
 'eisenhower matrix':['Do first · urgent and important: [Do]Task/Task | Schedule · important, not urgent: [Plan]Task/Task | Delegate · urgent, not important: [Hand over]Task/Task | Drop · neither: [Let go]Task/Task',2],
 'market research':['Industry: #Size and trends>What is growing, what is fading.;link:Report | Competitors: @Competitor analysis~clipboard-list;#Gaps>What nobody does well. | Customers: @Customer persona~image;#Interviews>What we heard. | Insights: [Top findings]Finding/Finding/Finding'],
 'calendar':[tgNum('Week',4,'[Monday]Post/Post;[Wednesday]Post;[Friday]Post')],
 'social media calendar':[tgRep(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],'img;#Caption>What the post says.;[Channels]Instagram/LinkedIn'),7],
 'content plan':[TG_KAN(['Ideas','Writing','Design','Scheduled','Published'])],
 'campaign strategy':['Insight: #Truth>What the audience feels. | Idea: #Big idea>One line.;img:Key visual | Channels: [Where]Channel/Channel/Channel | Measures: [KPIs]Reach/Engagement/Sales'],
 'assets':['Logos: img:Primary;img:Secondary;img:Icon | Colors: #Primary>Hex and where to use it.;#Secondary>Hex and where to use it. | Type: #Headline font>Name and weights.;#Body font>Name and weights. | Files: link:Download folder;[Formats]SVG/PNG/PDF | Guidelines: #Do>Clear space, contrast.;#Do not>Stretch, recolor.'],
 'report':['Goals: #What we set out to do>The objective and the target. | Results: [Numbers]Metric · result/Metric · result;img:Chart | Learnings: #Worked>What to repeat.;#Did not work>What to drop. | Next: [Actions]Action/Action'],
 'usability testing plan':['Goals: #What we want to learn>Two or three questions. | Participants: #Who>Criteria and how many.;[Recruit]Screener/Schedule/Incentive | Tasks: [Scenarios]Task 1/Task 2/Task 3 | Logistics: #Setup>Device, recording, location. | Script: #Intro>What we say first.;[Questions]Question/Question'],
 'user interview notes':['Participant: img:Photo;#Who>Name, role, context. | Notes: "In their words.;#Observation>What we saw. | Pains: Pain;Pain | Needs: Need;Need | Ideas: Idea'],
 'usability report':['Summary: #In short>What we tested and what we found. | Findings: #Finding>Severity and evidence.;#Finding>Severity and evidence.;img:Screenshot | Recommendations: [Fix first]Fix/Fix;[Then]Fix/Fix'],
 'day':[tgRep(['Morning','Midday','Afternoon','Evening'],'img;#What happened>Where, with whom, using what.;"How it felt.')+' | Patterns: [What repeats]Pattern/Pattern'],
 'run sheet':['Before: [Setup]Venue open/Sound check/Catering | '+tgRep(['Opening','Main moment','Closing'],'#Time>Start and end.;#Who>Host, crew.;#Cue>Music, lights.')+' | After: [Pack down]Thank-yous/Returns/Report'],
 'brand strategy':['Purpose: #Why we exist>Beyond making money. | Audience: @Customer persona~image;#Insight>What they are missing. | Positioning: #Only we>The one thing only this brand does.;@Positioning map~clipboard-list | Personality: #Voice>Three adjectives.;#Values>What we stand for. | Identity: @Moodboard~palette;@Brand assets~image'],
 'presentation':['Intro: #The brief, in short>What we were asked. | '+tgNum('Concept',3,'img;#Idea>Why it works.;img:In use')+' | Next steps: [To decide]Pick a direction/Feedback by Friday'],
 'website content':[tgRep(['Home','About','Services','Contact'],'#Headline>One clear promise.;#Body>Two short paragraphs.;#Call to action>What we want them to do.')],
 'competitor':[tgRep(['Us','Competitor 1','Competitor 2','Competitor 3'],'img:Screenshot;#Strengths>What they do well.;#Weaknesses>Where they fall short.;#Pricing>Plans and positioning.')],
 'game level design':[tgNum('Level',4,'img:Layout;#Goal>What the player must do.;#Obstacles>Enemies, puzzles, hazards.;#Reward>What they earn.')],
 'game design mechanics':['Core loop: #Do>The main action.;#Reward>What it gives.;#Repeat>Why they do it again. | Controls: [Actions]Move/Jump/Interact | Rules: #Win>How to succeed.;#Lose>How to fail. | Progression: #Unlocks>Skills, levels, items. | Economy: #Resources>What is earned and spent.'],
 'hub':['Start here: #Welcome>What this space is for.;[This week]Priority/Priority | Team: @People~image;#Rituals>Meetings and how we work. | Projects: @Project one~clipboard-list;@Project two~clipboard-list;@Project three~clipboard-list | Resources: @Brand assets~palette;link:Shared drive | Ideas: @Ideas~lightbulb'],
 'aarrr metrics':[tgRep(['Acquisition','Activation','Retention','Referral','Revenue'],'#Metric>How we measure it.;[Experiments]Test/Test')],
 'lean canvas':[tgRep(['Problem','Customer segments','Unique value proposition','Solution','Channels','Revenue streams','Cost structure','Key metrics','Unfair advantage'],'Write here.;Write here.'),5],
 'user story':['As a…: #Role>Who needs this. | I want…: #Action>What they need to do. | So that…: #Benefit>Why it matters. | Acceptance criteria: [Done when]Criterion/Criterion/Criterion'],
 'product launch plan':['Before: [Prepare]Messaging/Landing page/Beta testers | Launch day: [Ship]Announce/Email/Social | After: [Follow up]Support/Feedback/Report | Assets: @Assets~image | Risks: #What could go wrong>And the plan B.'],
 'product roadmap':[TG_KAN(['Now','Next','Later','Done'])],
 'project retrospective':[tgRep(['Went well','Could be better','Ideas','Actions'],'Card;Card')],
 'customer journey map':[tgRep(['Awareness','Consideration','Purchase','Onboarding','Loyalty'],'#Doing>Their actions.;#Thinking>Their questions.;#Feeling>Their mood.;#Opportunity>How we can help.')],
 "porter's five forces":[tgRep(['Rivalry among competitors','Threat of new entrants','Threat of substitutes','Power of suppliers','Power of buyers'],'#Level>Low, medium or high.;Why.')],
 'empathy map':[tgRep(['Says','Thinks','Does','Feels','Pains','Gains'],'Card;Card'),2],
 'value proposition canvas':[tgRep(['Customer jobs','Pains','Gains','Products & services','Pain relievers','Gain creators'],'Card;Card'),3],
 'swot':[tgRep(['Strengths','Weaknesses','Opportunities','Threats'],'Card;Card;Card'),2],
 'stakeholder mapping':[tgRep(['Keep satisfied · high power, low interest','Manage closely · high power, high interest','Monitor · low power, low interest','Keep informed · low power, high interest'],'Name;Name'),2],
 'brand personality':['Voice: #We sound>Three adjectives.;"A sentence only this brand would say. | Values: [We stand for]Value/Value/Value | Traits: #We are>Warm, direct, curious.;#We are not>Cold, vague, loud. | Archetype: img:Reference;#Like>The friend, the expert, the rebel.'],
 'brand audit':['Identity: img:Current logo;#Verdict>What still works. | Messaging: #Says>What the brand claims.;#Heard>What people repeat. | Channels: [Check]Site/Social/Packaging/Email | Competitors: img:Rival;#Difference>Where we stand apart. | Decisions: [Keep]Element/Element;[Change]Element/Element'],
 'development feedback':[tgRep(['Bugs','Improvements','Questions','Praise'],'Card;Card')],
 'research proposal plan':[tgRep(['Question','Background','Method','Timeline','Sources'],'#Notes>Write here.;link:Source')],
 'essay plan':['Thesis: #Claim>The argument in one sentence. | '+tgNum('Argument',3,'#Point>The idea.;#Evidence>Quote or data.;link:Source')+' | Conclusion: #So what>Why it matters.'],
 'lesson plan':[tgRep(['Objectives','Warm-up','Activity','Practice','Wrap-up'],'#Time>Minutes.;#What>Steps and materials.')],
 'podcast show plan':[tgRep(['Concept','Audience','Format','Distribution','Launch'],'#Notes>Write here.;[To do]Task/Task')],
 'podcast episode plan':['Idea: #Topic>What this episode answers.;#Guest>Name and why. | Research: link:Article;#Facts>What we know. | Outline: [Flow]Intro/Topic 1/Topic 2/Outro | Checklist: [Before recording]Questions sent/Gear tested/Room booked'],
 'podcast outline':[tgRep(['Intro','Topic 1','Topic 2','Topic 3','Outro'],'#Point>What we say.;#Time>Minutes.')],
 'script':[tgRep(['Hook','Intro','Part 1','Part 2','Call to action'],'"What is said, word for word.;#Visual>What is on screen.')],
 'podcast schedule':[TG_KAN(['Ideas','Researching','Recording','Editing','Published'])],
 'materials list':['Materials: [To buy]Item/Item/Item | Tools: [Need]Tool/Tool | Suppliers: link:Shop;#Contact>Name and phone. | Budget: #Total>How much and what is left.'],
 'renovation budget & tasks':[tgRep(['Kitchen','Bathroom','Living room','Outside'],'img:Before;[Tasks]Task/Task/Task;#Budget>Estimate and actual.')],
 'room plan':['Layout: img:Floor plan;#Measurements>Width, length, height. | Furniture: img;[Pieces]Sofa/Table/Shelves | Lighting: img;#Layers>Ambient, task, accent. | Finishes: img:Wall;img:Floor | To buy: [List]Item/Item/Item'],
 'art series plan':[tgRep(['Concept','Pieces','Materials','Exhibition'],'img;#Notes>Write here.;[To do]Task/Task')],
 'youtube channel plan':[tgRep(['Concept','Audience','Formats','Schedule','Growth'],'#Notes>Write here.;[To do]Task/Task')],
};
/* nome → construtor */
function tgBuild(name){ const k=name.toLowerCase(), subj=name.replace(/\s*(Project Plan|Plan|Moodboard|Brief|Storyboard|Brainstorming|Brainstorm|Template)\b/gi,'').trim()||name;
  const ex=(key)=>()=>tgCols(TX[key][0],TX[key][1]||6);
  if(k==='motion design project plan') return TEMPLATES.find(t=>t.id==='motion-plan').build;
  if(/style ?frames/.test(k)) return TEMPLATES.find(t=>t.id==='styleframes').build;
  if(/shot list/.test(k)) return TEMPLATES.find(t=>t.id==='shotlist').build;
  if(TX[k]) return ex(k);
  if(/contact sheet/.test(k)) return ()=>tgGrid(name,12,4);
  if(/moodboard|inspiration board|vision board|brand board|lookbook|inspiration library/.test(k)) return ()=>tgMood(name,(tgPick(TG_ML,k)||[])[1]);
  if(/storyboard/.test(k)){ const u=/app|\bux\b|web/.test(k)?'Screen':/podcast/.test(k)?'Segment':/photo|fashion/.test(k)?'Look':/event/.test(k)?'Moment':/game/.test(k)?'Scene':'Shot'; return ()=>tgCols(tgNum(u,8,'img;'+TG_W+';"Dialogue or voice-over.'),4); }
  if(/mind map|concept map/.test(k)) return ()=>tgMap('Main idea',['Branch','Branch','Branch','Branch','Branch','Branch']);
  if(/relationship/.test(k)) return ()=>tgMap('Protagonist',['Ally','Mentor','Rival','Love interest','Family','Antagonist']);
  if(/flow ?chart|flow diagram/.test(k)) return ()=>tgFlow(['Start','Step','Decision','Step','End']);
  if(/site ?map/.test(k)) return ()=>tgTree('Home',[['About','Team','Story'],['Work','Case study','Case study'],['Services','Service','Service'],['Contact','Form']]);
  if(/team structure/.test(k)) return ()=>tgTree('Director',[['Design','Designer','Designer'],['Production','Producer','Editor'],['Accounts','Manager']]);
  if(/positioning map|landscape map/.test(k)) return ()=>tgPos(['Premium','Affordable','Traditional','Modern']);
  if(/brainstorm|ideas$|exploration|name development/.test(k)) return ()=>tgBrain(/name/.test(k)?'What should we call it?':'What is the question?');
  for(const key of ['call sheet','marketing plan','story outline','world building','character profile','persona','swot','competitor','presentation','assets','report','calendar','content plan','materials list','script','hub','run sheet','day','market research']) if(k.includes(key)) return ex(key);
  if(/diary study/.test(k)) return ex('day');
  if(/study planner/.test(k)) return ex('weekly plan');
  if(/content ideas/.test(k)) return ex('content plan');
  if(/research/.test(k) && !/brief|proposal/.test(k)) return TEMPLATES.find(t=>t.id==='references').build;
  if(/brief/.test(k)) return ()=>tgCols(`About the project: img:Client or brand;#Background>What this ${subj.toLowerCase()} project is about and why now.;#Key contact>Name, role, email. | Goals: #Objective>The one thing this must achieve.;#Success looks like>How we will know it worked.;[Must-haves]Requirement/Requirement/Requirement | Audience: #Who>Age, context, what they care about.;#Tone>Three adjectives.;img:Audience reference | Deliverables: [Deliverables]Format/Format/Format;#Timeline>Key dates and milestones.;#Budget>Range and constraints. | References: img:Reference;link:Reference link;What we like about it.`);
  const st=tgPick(TG_ST,k); return ()=>tgCols(`Overview: img:Key visual;#About>What this ${subj.toLowerCase()} project is, in three lines.;#Key contact>Name, role, email.;#Dates>Kick-off, reviews, delivery. | Inspiration: img:Reference;@Moodboard~palette;@Ideas~lightbulb | The work: ${st[1]};[To try]A first direction/A bolder direction/A safe direction | Delivery: [Final steps]${st[2]};#Feedback>Notes from reviews go here.`); }
/* categorias: as do milanote.com/templates, na mesma ordem. approx = nomes que não consegui ler de lá e completei pelo padrão */
const TPL_CATS=[
 ['Moodboards','Graphic Design Moodboard;Photography Moodboard;Fashion Moodboard;Illustration Moodboard;Interior Design Moodboard;Film Moodboard;Architectural Moodboard;UI Moodboard;Inspiration Board;Motion Design Moodboard;Brand Board;Character Design Moodboard;Event Moodboard;Game Design Moodboard;Logo Moodboard;Marketing Campaign Moodboard;Packaging Design Moodboard;Vision Board;Web Design Moodboard;Wedding Moodboard;Novel Moodboard'],
 ['Creative Briefs','Advertising Campaign Brief;Design Brief;Brand Strategy Brief;Media Planning Brief;Digital Campaign Brief;Illustration Brief;Logo Brief;Marketing Brief;Social Media Brief;Website Design Brief;SEO Brief;Press Release Brief;Event Brief;UX Research Brief;UI Design Brief;App Design Brief;Video Brief;Motion Design Brief;Animation Brief;Photoshoot Brief;Interior Design Brief;Model Brief'],
 ['Storyboards','Film Storyboard;Motion Design Storyboard;Game Storyboard;Animation Storyboard;App Storyboard;Event Storyboard;Fashion Storyboard;Photography Storyboard;Podcast Storyboard;TVC Advertising Storyboard;UX Storyboard;Video Storyboard'],
 ['Brainstorming','Brainstorming;Mind Map;Flow Chart;Inspiration Library;Design Exploration;5 Whys;Concept Map'],
 ['Project Plans','Graphic Design Project Plan;Campaign Project Plan;Website Design Project Plan;Interior Design Project Plan;Illustration Project Plan;Motion Design Project Plan;Academic Project Plan;Novel Project Plan;Film Project Plan;Photoshoot Project Plan;Game Design Project Plan;Event Project Plan;Architecture Project Plan'],
 ['Filmmaking','Film Pre-Production;Film Moodboard;Film Brainstorming;Beat Sheet;Film Location Scouting;Film Storyboard;Film Call Sheet;Film Shot List;Film Equipment Checklist;Film Marketing Plan;One Day Doc'],
 ['Creative Writing','Novel Plan;Story Brainstorming;Novel Research;Story Map;Story Outline;Character Profile;Character Relationship Map;Three Act Structure;World Building;Hero\'s Journey;Novel Moodboard;Novel Marketing Plan'],
 ['Novel Outlines','Story Outline;Three Act Structure;Hero\'s Journey;Story Arc;Story Map'],
 ['Photography','Photoshoot Plan;Photoshoot Brief;Photography Moodboard;Photoshoot Shot List;Model Brief;Photography Workflow;Photoshoot Call Sheet;Photography Contact Sheet;Photography Storyboard;Travel Photography Plan'],
 ['Productivity','Weekly Plan;Team Planner;Kanban Board;Eisenhower Matrix'],
 ['Marketing Strategy','Marketing Plan;Customer Persona;Brand Positioning Map;Market Research'],
 ['Marketing Campaign','Marketing Campaign Brief;Campaign Plan;Marketing Calendar;Social Media Calendar;Marketing Content Plan;Campaign Strategy;Marketing Moodboard;Marketing Assets;Campaign Reports'],
 ['UX Research','UX Research Brief;Usability Testing Plan;User Interview Notes;Usability Report;Customer Persona;User Flow Diagram;UX Storyboard;Diary Study'],
 ['UX Design','Website Plan;Website Design Brief;Website Ideas;Site Map;User Interview Notes;Usability Report;Customer Persona;Website Design Moodboard;User Flow Diagram;UX Storyboard'],
 ['Graphic Design','Design Project Plan;Design Brief;Brainstorming;Graphic Design Moodboard;Brand Strategy;Customer Persona;Design Concept Presentation;Sitemap;Website Content;Brand Assets'],
 ['Logo Design','Logo Design Project Plan;Logo Design Brief;Brand Positioning Map;Logo Brainstorming;Logo Moodboard;Logo Design Presentation;Logo Design Assets Handover'],
 ['Website Design','Website Plan;Website Brief;Customer Persona;Website Competitor Analysis;UI Moodboard;Website Brainstorming;Sitemap;Website Content'],
 ['Motion Design','Motion Design Project Plan;Motion Design Brainstorming;Motion Design Brief;Motion Design Moodboard;Motion Design Storyboard;Motion Design Style Frames'],
 ['Game Design','Game Design Document;Game Design Brainstorming;Game Character Profile;Game Character Relationship;Game Design Story Outline;Game Design Moodboard;Game Design Storyboard;Game Level Design;World Building Game Design;Game Design Mechanics;Game Design Flow Chart;Game Marketing Plan'],
 ['Agencies','Agency Hub;Advertising Creative Brief;Marketing Campaign Moodboard;TVC Advertising Storyboard;Team Planner'],
 ['Startups','Startup Hub;AARRR Metrics;Lean Canvas'],
 ['Product Management','Product Hub;User Story;Kanban Board;Product Launch Plan;Product Roadmap;Project Retrospective;Customer Journey Map'],
 ['Strategy & Management','Porter\'s Five Forces;Stakeholder Mapping;Empathy Map;Value Proposition Canvas;Competitor Analysis;Team Structure'],
 ['Market Research','Market Research Brief;Brand Positioning Map;Customer Persona;Market Research;Brand SWOT Analysis;Logo Moodboard;Diary Study;Day In the Life Of'],
 ['Brand Strategy','Brand Strategy Project;Logo Brief;Brand Positioning Map;Customer Persona;Brand Personality;Market Research;Brand Name Development;Brand Moodboard;Brand Audit'],
 ['Brand Workshops','Logo Brief;Customer Persona;Market Research;Competitive Landscape Map;Brand Personality;Brand Moodboard;Brand SWOT Analysis',1],
 ['Events','Event Project Plan;Event Brief;Event Moodboard;Event Storyboard;Event Run Sheet;Wedding Moodboard',1],
 ['Software Development','Kanban Board;Project Retrospective;User Story;Development Feedback;Product Roadmap;User Flow Diagram',1],
 ['Education','Academic Project Plan;Research Proposal Plan;Essay Plan;Lesson Plan;Study Planner;Mind Map',1],
 ['Podcasting','Podcast Show Plan;Podcast Episode Plan;Podcast Research;Podcast Outline;Podcast Script;Podcast Schedule'],
 ['Architecture','Architecture Project Plan;Architecture Design Brief;Architecture Moodboard;Architecture Concept Presentation',1],
 ['Home Renovation & DIY','Renovation Project Plan;Renovation Design Brief;Renovation Moodboard;Materials List;Renovation Budget & Tasks',1],
 ['Interior Design','Interior Design Project Plan;Interior Design Brief;Interior Design Moodboard;Room Plan',1],
 ['Visual Art','Visual Art Plan;Visual Art Brief;Visual Art Brainstorming;Visual Art Moodboard;Art Series Plan',1],
 ['Craft & Makers','Craft Project Plan;Craft Brief;Craft Brainstorm;Craft Moodboard;Craft Materials List',1],
 ['Fashion','Fashion Project Plan;Fashion Design Brief;Fashion Brainstorm;Fashion Moodboard;Fashion Lookbook'],
 ['Content Creation','YouTube Channel Plan;Video Script;Content Calendar;Video Storyboard;Content Ideas;Thumbnail Moodboard',1],
].map(([name,list,approx])=>({name,approx:!!approx,items:list.split(';')}));
const tgCache={};
function tgTpl(name){ return tgCache[name]||(tgCache[name]={id:'g:'+name,name,desc:'',th:'',build:tgBuild(name)}); }
function tgAllNames(){ return [...new Set(TPL_CATS.flatMap(c=>c.items))]; }
/* miniatura esquemática a partir da própria estrutura */
function tgThumb(tpl){ let items; try{ items=tpl.els?tgMyRects(tpl):tpl.build(); }catch(e){ items=[]; } if(!items.length) return '<svg viewBox="0 0 160 100"></svg>';
  const R=items.map(it=>{ if(it.r) return it.r; const w=it.type==='swatch'?170:(it.w||340); const h=it.type==='column'?70+(it.items||[]).reduce((a,k)=>a+tgItemH(k)+10,0):tgItemH(it); return {x:it.x||0,y:it.y||0,w,h,t:it.type}; });
  const x1=Math.max(...R.map(r=>r.x+r.w)), y1=Math.max(...R.map(r=>r.y+r.h)), x0=Math.min(...R.map(r=>r.x)), y0=Math.min(...R.map(r=>r.y));
  return `<svg viewBox="${x0-30} ${y0-30} ${x1-x0+60} ${Math.max(y1-y0+60,(x1-x0+60)*.6)}" preserveAspectRatio="xMidYMin meet">${R.map(r=>`<rect class="t-${r.t}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="${r.t==='column'?16:10}"/>`).join('')}</svg>`; }
/* ---- meus templates: quadro salvo como modelo ---- */
function tgMy(){ return S.meta.myTpl||(S.meta.myTpl=[]); }
function tgInside(boardId){ const out=[]; const walk=pid=>Object.values(S.els).filter(e=>e.parentId===pid&&!e.trashed).forEach(e=>{ out.push(e); walk(e.id); }); walk(boardId); return out; }
function tplSaveBoard(boardId){ const b=S.els[boardId]; if(!b) return; const src=isAlias(b)?aliasTarget(b):b; if(!src) return; const els=JSON.parse(JSON.stringify(tgInside(src.id))); if(!els.length){ toast('This board is empty'); return; }
  const name=(src.content.title||'My template'); tgMy().unshift({id:'my:'+uid(),name,root:src.id,created:Date.now(),els}); save(); toast('Saved "'+name+'" to My templates'); }
function tgMyRects(tpl){ return tpl.els.filter(e=>e.parentId===tpl.root&&e.section==='canvas'&&e.type!=='line').map(e=>({r:{x:e.x||0,y:e.y||0,w:e.w||(e.type==='swatch'?170:340),h:e.type==='column'?70+70*tpl.els.filter(k=>k.parentId===e.id).length:e.type==='image'?210:100,t:e.type}})); }
function tgApplyMy(tpl, boardId, offset){ const map={}; tpl.els.forEach(e=>map[e.id]=uid()); const roots=tpl.els.filter(e=>e.parentId===tpl.root&&e.section==='canvas'&&e.type!=='line'); const mx=roots.length?Math.min(...roots.map(e=>e.x||0)):0, my=roots.length?Math.min(...roots.map(e=>e.y||0)):0; const dx=snap(offset.x-mx), dy=snap(offset.y-my); let z=maxZ(boardId);
  tpl.els.forEach(o=>{ const e=JSON.parse(JSON.stringify(o)); e.id=map[o.id]; const top=o.parentId===tpl.root; e.parentId=top?boardId:map[o.parentId]; e.created=e.modified=Date.now(); delete e.locked;
    if(top&&e.section==='canvas'){ if(e.type==='line'){ ['a','b'].forEach(k=>{ const p=e.content[k]; if(p){ if(p.el) p.el=map[p.el]||null; if(!p.el){ p.x+=dx; p.y+=dy; } } }); if(e.content.ctrl){ e.content.ctrl.x+=dx; e.content.ctrl.y+=dy; } } else { e.x=(e.x||0)+dx; e.y=(e.y||0)+dy; } e.z=++z; }
    else if(e.type==='line'){ ['a','b'].forEach(k=>{ const p=e.content[k]; if(p&&p.el) p.el=map[p.el]||null; }); }
    if(top&&e.section!=='canvas') return; S.els[e.id]=e; }); }
/* applyTemplate também entende linhas e "meus templates" */
applyTemplate=(f=>function(tpl, boardId, offset={x:40,y:40}){ if(tpl.els) return tgApplyMy(tpl, boardId, offset);
  const items=tpl.build(); const before=new Set(Object.keys(S.els)); f({...tpl,build:()=>items}, boardId, offset); if(!items.lines) return;
  const made=Object.values(S.els).filter(e=>!before.has(e.id)&&e.parentId===boardId&&e.section==='canvas').sort((a,b)=>a.z-b.z);
  items.lines.forEach(l=>{ const free=!Array.isArray(l); const A=free?{x:offset.x+l.a[0],y:offset.y+l.a[1],el:null}:{x:0,y:0,el:made[l[0]]?.id}, B=free?{x:offset.x+l.b[0],y:offset.y+l.b[1],el:null}:{x:0,y:0,el:made[l[1]]?.id}; if(!free&&(!A.el||!B.el)) return;
    const L=mk('line',{content:{a:A,b:B,startStyle:'none',endStyle:free?'none':'arrow',style:'solid',weight:2,label:'',ctrl:null}}); L.parentId=boardId; L.section='canvas'; L.x=0; L.y=0; L.z=maxZ(boardId)+1; S.els[L.id]=L; }); })(applyTemplate);
/* ---- a galeria ---- */
let galCat='Space', galQ='', tgFull=false;   // tgFull: a galeria antiga com as 37 categorias (fora da vista; só para teste)
function tplUse(tpl){ closeModal(); if(typeof tplClearPreview==='function') tplClearPreview(); commit(); const empty=tplBoardEmpty(); applyTemplate(tpl,S.cur,tplOffset()); const bd=S.els[S.cur]; if(empty && bd && !bd.content.title && S.cur!==S.root) bd.content.title=tpl.name; tplSel=null; tplForced=null; (S.meta.tplDismissed||(S.meta.tplDismissed={}))[S.cur]=1; $('#tplp')?.remove(); render(); save(); setTimeout(fitAll,30); toast('Template "'+tpl.name+'" added'); }
function galList(){ const q=galQ.trim().toLowerCase(); if(q){ const pool=tgFull ? [...TEMPLATES.filter(t=>t.id!=='blank'), ...tgMy(), ...tgAllNames().map(tgTpl)] : [...tplShown(), ...tgMy()]; return pool.filter(t=>t.name.toLowerCase().includes(q)); }
  if(galCat==='Space') return tgFull ? TEMPLATES.filter(t=>t.id!=='blank') : tplShown(); if(galCat==='My templates') return tgMy(); const c=TPL_CATS.find(c=>c.name===galCat); return c?c.items.map(tgTpl):[]; }
function galFind(id){ return TEMPLATES.find(t=>t.id===id)||tgMy().find(t=>t.id===id)||(id.startsWith('g:')?tgTpl(id.slice(2)):null); }
function galDraw(){ const list=galList(); const total=tgFull ? tgAllNames().length+TEMPLATES.length-1 : tplShown().length+tgMy().length;
  const nav=tgFull ? [['My templates',tgMy().length],['Space',TEMPLATES.length-1],...TPL_CATS.map(c=>[c.name,c.items.length])] : [['Space',tplShown().length],['My templates',tgMy().length]];
  $('#modal-box').innerHTML=`<div class="galh"><h2>Templates</h2><input id="galq" type="search" placeholder="Search ${total} templates" value="${esc(galQ)}" spellcheck="false"><button class="galx" title="Close">${ICONS.x}</button></div>
  <div class="galb"><nav class="galn">${nav.map(([n,k],i)=>`<button data-cat="${esc(n)}" class="${!galQ&&galCat===n?'on':''}">${esc(n==='Space'?'Goat Space':n)}<small>${k}</small></button>${tgFull&&i===1?'<hr>':''}`).join('')}</nav>
  <div class="galg">${list.length?list.map(t=>`<button class="galc" data-tid="${esc(t.id)}"><span class="galt">${tgThumb(t)}</span><b>${esc(t.name)}</b>${t.els?`<i class="gald" data-del="${esc(t.id)}" title="Delete this template">${ICONS.x}</i>`:''}</button>`).join(''):`<div class="gale">${galQ?'No template with that name.':galCat==='My templates'?'Nothing here yet. Right-click any board and choose <b>Save as Template</b>.':''}</div>`}</div></div>`;
  const q=$('#galq'); q.oninput=()=>{ galQ=q.value; const pos=q.selectionStart; galDraw(); const n=$('#galq'); n.focus(); n.setSelectionRange(pos,pos); }; }
function openGallery(){ modal('', 'gal'); galQ=''; galDraw(); $('#modal-box').onclick=ev=>{ if(ev.target.closest('.galx')){ closeModal(); return; }
  const d=ev.target.closest('[data-del]'); if(d){ ev.stopPropagation(); const a=tgMy(); const i=a.findIndex(t=>t.id===d.dataset.del); if(i>=0){ a.splice(i,1); save(); galDraw(); } return; }
  const c=ev.target.closest('[data-cat]'); if(c){ galCat=c.dataset.cat; galQ=''; galDraw(); return; }
  const b=ev.target.closest('[data-tid]'); if(b){ const t=galFind(b.dataset.tid); if(t) tplUse(t); } }; }
$('#templates').onclick=openGallery;
renderTplPicker=(f=>function(){ f(); const foot=$('#tplp .tpf'); if(!foot||foot.querySelector('.tpmore')) return; const m=document.createElement('button'); m.className='tpmore'; m.textContent='More templates'; m.onclick=openGallery; foot.appendChild(m); })(renderTplPicker);
window.__spaceTpl={full:v=>{ tgFull=!!v; }, shown:tplShown, cats:TPL_CATS, get:tgTpl, names:tgAllNames, apply:(t,b,o)=>applyTemplate(t,b,o), save:tplSaveBoard, my:tgMy, open:openGallery};
