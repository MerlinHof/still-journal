const palette=['#685887','#9d8db9','#c9afbe','#edab88','#db7459'];
const cool=['#cbdce5','#88abc1','#466b91'];
const purple=['#e2dce8','#b6a1c8','#836c9e'];
const yes=['#c9bdcf','#6f648f'];
const t=(id,group,name,question,opts,colors=palette,active=true)=>({id,group,name,question,options:opts.split('|').map((label,i)=>({label,color:colors[i]||palette[i%5]})),active,type:'choice'});
export const defaults=[
t('mood','Emotions','Mood','How did you feel today?','Terrible|Bad|Neutral|Good|Wonderful'),
{...t('lasting-emotions','Emotions','Lingering emotions','What emotions stayed with you the longest today?','Joy|Calm|Affection|Gratitude|Hope|Pride|Curiosity|Nostalgia|Tenderness|Relief|Sadness|Loneliness|Worry|Frustration|Anger|Grief|Numbness|Awe',['#dab777','#93a593','#c6909e','#b9ac79','#9dba92','#cf9b7c','#7fa8a7','#ac96b2','#d5a5ae','#a4bbad','#869fb8','#9e9ab3','#c5a187','#be8f80','#b27373','#97869d','#9ba5a5','#8c8cb5']),type:'multi'},
t('cry','Emotions','Crying','Did you cry today?','No|A little|A lot',cool),
t('stress','Emotions','Stress','How stressed were you?','Relaxed|A little|Stressed|Overwhelmed',['#83a491','#c2cba8','#d4b28e','#bf8b86']),
t('lonely','Emotions','Loneliness','Did you feel lonely?','Not at all|A little|Very',purple),
t('clarity','Emotions','Mental clarity','How mentally present were you?','Disconnected|Foggy|Normal|Present'),
t('laugh','Emotions','Laughter','How much did you laugh?','Not at all|A little|A lot',yes),
t('home','Everyday','Leaving the house','How did you split your time indoors and outdoors?','Entirely home|Mostly home|Half and half|Mostly out|Entirely out',['#ddd4c5','#b6c4ac','#9cb399','#81a38a','#46765d']),
t('shower','Everyday','Showering','Did you shower today?','No|Yes',yes),
t('food','Everyday','Eating habits','How did you eat today?','Mostly snacks|Convenience food|Mixed|Balanced|Fresh and varied'),
t('cook','Everyday','Cooking','Did you cook today?','No|Something simple|A proper meal',yes),
t('nature','Everyday','Nature','Did you spend time in nature?','No|A little|A lot',['#e0e1da','#a8baa1','#64917a']),
t('activity','Everyday','Movement','Were you physically active?','Barely|Lightly|Moderately|Very'),
t('read','Everyday','Reading','Did you read today?','No|A little|A lot',yes,false),
t('phone','Everyday','Phone time','How much time did you spend on your phone?','Very little|Normal|A lot',cool,false),
t('music','Everyday','Music','Did you listen to music?','No|A little|A lot',purple),
t('orgasm','Body & intimacy','Orgasms','Did you orgasm today?','No|Once|Multiple times',purple),
t('sex','Body & intimacy','Sex','Did you have sex today?','No|Yes',purple),
t('sleep','Body & intimacy','Sleep','How well did you sleep?','Terribly|Poorly|Okay|Well|Wonderfully'),
t('energy','Body & intimacy','Energy','How much energy did you have?','Exhausted|Low|Normal|High'),
t('body','Body & intimacy','Body comfort','Did you feel comfortable in your body?','Not really|Neutral|Yes',palette,false),
t('physical','Body & intimacy','Physical well-being','How physically well did you feel?','Sick|Unwell|Okay|Great',palette,false),
t('affection','Connection','Affection','Did you receive physical affection?','No|A little|A lot',purple),
t('connection','Connection','Connection','How socially connected did you feel?','Isolated|Somewhat connected|Very connected'),
t('partner','Connection','Quality time','Did you spend quality time with your partner?','No|A little|A lot',purple),
t('conversation','Connection','Meaningful conversation','Did you have a meaningful conversation?','No|Yes',yes),
t('argument','Connection','Disagreements','Did you argue with someone?','No|Minor disagreement|Argument',cool),
t('love','Connection','Feeling loved','Did you feel loved today?','Not really|Somewhat|Very',purple),
t('kind','Connection','Kindness','Did you do something kind for someone?','No|Yes',yes),
t('freedom','Life','Personal freedom','How much of today belonged to you?','None|A little|Most|All'),
t('rush','Life','Pace','Did you feel rushed?','Never|Occasionally|Constantly',cool),
t('create','Life','Creativity','Did you do something creative?','No|A little|A lot',purple,false),
t('new','Life','New experiences','Did you experience something new?','No|Yes',yes,false),
t('spend','Life','Spending','Did you spend money today?','None|A little|A lot',cool,false),
t('meaning','Life','Meaning','Did today feel meaningful?','Empty|Ordinary|Meaningful',palette),
t('memory','Life','Memorability','How memorable was today?','Forgettable|Ordinary|Special|Unforgettable'),
t('relive','Life','Relive the day','Would you like to relive today?','No|Maybe|Absolutely',palette,false),
t('outside','Everyday','Fresh air','Did you spend any time outdoors?','No|A few minutes|A while|Most of the day',palette,false),
t('work','Life','Work & study','How did work or study feel today?','Not applicable|Draining|Ordinary|Fulfilling',cool,false),
t('rest','Life','Rest','Did you have time to truly rest?','No|A little|Plenty',yes,false),
t('gratitude','Life','Gratitude','Did you notice something you were grateful for?','No|Yes',yes,false),
t('screenfree','Everyday','Screen-free time','Did you spend intentional time away from screens?','No|A little|A lot',cool,false),
t('daylight','Everyday','Daylight','How much daylight did you get?','Hardly any|A little|Plenty',yes,false),
t('water','Everyday','Water','How well did you stay hydrated?','Not much|Somewhat|Well',cool,false),
t('pace-walk','Everyday','Unhurried walk','Did you take a walk without rushing?','No|A short one|A long one',yes,false),
t('play','Life','Play','Did you do something just for fun?','No|A little|A lot',purple,false),
t('focus-time','Life','Deep focus','Did you get absorbed in something?','No|Briefly|For a while',cool,false),
t('boundaries','Life','Boundaries','How did it feel to protect your time?','Difficult|Mixed|Natural|Not applicable',palette,false),
t('ask-help','Connection','Asking for help','Did you ask for help when you needed it?','Not needed|No|Yes',purple,false),
t('shared-meal','Connection','Shared meals','Did you share a meal with someone?','No|Yes',yes,false),
t('quiet','Emotions','Quiet moments','Did you have a moment of quiet to yourself?','No|A brief moment|A long moment',cool,false),
t('outlook','Emotions','Outlook','How did the future feel today?','Uncertain|Mixed|Hopeful',purple,false),
t('pain','Body & intimacy','Physical discomfort','How much physical discomfort did you notice?','None|A little|Moderate|A lot',palette,false),
t('wake','Body & intimacy','Morning energy','How did you feel when you woke up?','Groggy|Okay|Rested',cool,false),
{id:'nature-minutes',group:'Everyday',name:'Minutes in nature',question:'How many minutes did you spend in nature?',type:'duration',options:[],active:false},
{id:'sleep-hours',group:'Body & intimacy',name:'Sleep duration',question:'How many hours did you sleep?',type:'number',options:[],active:false},
{id:'cry-reason',group:'Emotions',name:'Reason for crying',question:'What was behind the tears?',type:'choice',options:['Sadness','Overwhelm','Happiness','Relief','Other'].map((label,i)=>({label,color:['#a4b5c6','#b6a1c8','#a8baa1','#d8cba2','#b1b1aa'][i]})),active:true,condition:{tracker:'cry',values:['A little','A lot']}}

];
export const prompts=[
'What helped you feel grounded today?','What beautiful thing did you notice?','When did you feel most like yourself?','What felt particularly heavy today?','When did you feel most connected to someone?','What did you need but not receive?','How much of today actually belonged to you?','What little moment would you like to experience again?','Did you live in accordance with your values today?','What would otherwise be forgotten about today?','What gave you peace today?','Is there something you wish you had said?','What are you grateful for, without forcing an answer?','What surprised you today?','What would you tell your earlier self about today?'];
export const dateKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
export const dateObj=s=>new Date(s+'T12:00:00');
export const dateLabel=s=>dateObj(s).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
export const promptFor=(s,offset=0)=>prompts[((Math.floor(dateObj(s).getTime()/86400000)+offset)%prompts.length+prompts.length)%prompts.length];
export const emptyEntry=()=>({answers:{},notes:{},cursor:0,promptIndex:0,reflection:'',text:'',memory:'',grateful:'',intention:'',attachments:[],completed:false,updatedAt:Date.now()});

// Separate encrypted markers prevent built-in defaults and stale edits from
// recreating deleted trackers, without retaining their names or answers.
export const trackerDeletionPrefix = 'tracker-deletion:';
export function trackerCatalog(settings, deleted) {
 const stored = settings?.trackers || defaults, present = new Set(stored.map(t => t.id));
 return [...stored, ...defaults.filter(t => !present.has(t.id))]
   .filter(t => !deleted.has(t.id))
   .map(t => t.condition && deleted.has(t.condition.tracker) ? {...t,active:false,condition:null} : t);
}

export function forgetTrackers(key, data, deleted) {
 if (!deleted.size || !data || typeof data !== 'object') return data;
 if (key === 'settings') {
   const trackers = data.trackers?.filter(t => !deleted.has(t.id))
     .map(t => t.condition && deleted.has(t.condition.tracker) ? {...t,active:false,condition:null} : t);
   const plotOrder = data.plotOrder?.filter(id => !deleted.has(id));
   const hidden = data.hidden?.filter(id => !deleted.has(id));
   if (trackers?.length !== data.trackers?.length || trackers?.some((t,i) => t !== data.trackers[i]) ||
       plotOrder?.length !== data.plotOrder?.length || hidden?.length !== data.hidden?.length) {
     return {...data,...(trackers && {trackers}),...(plotOrder && {plotOrder}),...(hidden && {hidden})};
   }
 } else if (key.startsWith('entry:')) {
   const patch = {};
   for (const field of ['answers','notes']) {
     if (data[field] && Object.keys(data[field]).some(id => deleted.has(id))) {
       patch[field] = Object.fromEntries(Object.entries(data[field]).filter(([id]) => !deleted.has(id)));
     }
   }
   if (deleted.has(data.ritualPosition)) patch.ritualPosition = null;
   if (Object.keys(patch).length) return {...data,...patch};
 } else if (key.startsWith('recovery:')) {
   const record = forgetTrackers(data.recordId || '', data.record, deleted);
   if (record !== data.record) return {...data,record};
 }
 return data;
}
