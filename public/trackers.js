const palette=['#c08c85','#d6ae88','#d8cba2','#a8baa1','#64917a'];
const cool=['#dce4e5','#a0bacd','#6d8fac'];
const purple=['#e2dce8','#b6a1c8','#836c9e'];
const yes=['#e0e1da','#83a491'];
const t=(id,group,name,question,opts,colors=palette,active=true)=>({id,group,name,question,options:opts.split('|').map((label,i)=>({label,color:colors[i]||palette[i%5]})),active,type:'choice'});
export const defaults=[
t('mood','Emotions','Mood','How did you feel today?','Terrible|Bad|Neutral|Good|Wonderful'),
t('cry','Emotions','Crying','Did you cry today?','No|A little|A lot',cool),
t('stress','Emotions','Stress','How stressed were you?','Relaxed|A little|Stressed|Overwhelmed',['#83a491','#c2cba8','#d4b28e','#bf8b86']),
t('lonely','Emotions','Loneliness','Did you feel lonely?','Not at all|A little|Very',purple),
t('clarity','Emotions','Mental clarity','How mentally present were you?','Disconnected|Foggy|Normal|Present'),
t('laugh','Emotions','Laughter','How much did you laugh?','Not at all|A little|A lot',yes),
t('home','Everyday','Leaving the house','Did you leave the house today?','Entirely home|Mostly home|Mostly out|Entirely out',['#ddd4c5','#b6c4ac','#81a38a','#46765d']),
t('shower','Everyday','Showering','Did you shower today?','No|Yes',yes),
t('food','Everyday','Eating habits','How did you eat today?','Mostly snacks|Convenience food|Mixed|Balanced|Fresh and varied'),
t('cook','Everyday','Cooking','Did you cook today?','No|Something simple|A proper meal',yes),
t('nature','Everyday','Nature','Did you spend time in nature?','No|A little|A lot',['#e0e1da','#a8baa1','#64917a']),
t('activity','Everyday','Movement','Were you physically active?','Barely|Lightly|Moderately|Very'),
t('read','Everyday','Reading','Did you read today?','No|A little|A lot',yes,false),
t('phone','Everyday','Phone time','How much time did you spend on your phone?','Very little|Normal|A lot',cool,false),
t('music','Everyday','Music','Did you listen to music?','No|A little|A lot',purple,false),
t('orgasm','Body & intimacy','Orgasms','Did you orgasm today?','No|Once|Multiple times',purple),
t('sex','Body & intimacy','Sex','Did you have sex today?','No|Yes',purple),
t('sleep','Body & intimacy','Sleep','How well did you sleep?','Terribly|Poorly|Okay|Well|Wonderfully'),
t('energy','Body & intimacy','Energy','How much energy did you have?','Exhausted|Low|Normal|High'),
t('body','Body & intimacy','Body comfort','Did you feel comfortable in your body?','Not really|Neutral|Yes',palette,false),
t('physical','Body & intimacy','Physical well-being','How physically well did you feel?','Sick|Unwell|Okay|Great',palette,false),
t('affection','Connection','Affection','Did you receive physical affection?','No|A little|A lot',purple),
t('connection','Connection','Connection','How socially connected did you feel?','Isolated|Somewhat connected|Very connected'),
t('partner','Connection','Quality time','Did you spend quality time with your partner?','No|A little|A lot',purple),
t('conversation','Connection','Meaningful conversation','Did you have a meaningful conversation?','No|Yes',yes,false),
t('argument','Connection','Disagreements','Did you argue with someone?','No|Minor disagreement|Argument',cool,false),
t('love','Connection','Feeling loved','Did you feel loved today?','Not really|Somewhat|Very',purple),
t('kind','Connection','Kindness','Did you do something kind for someone?','No|Yes',yes,false),
t('freedom','Life','Personal freedom','How much of today belonged to you?','None|A little|Most|All'),
t('rush','Life','Pace','Did you feel rushed?','Never|Occasionally|Constantly',cool),
t('create','Life','Creativity','Did you do something creative?','No|A little|A lot',purple,false),
t('new','Life','New experiences','Did you experience something new?','No|Yes',yes,false),
t('spend','Life','Spending','Did you spend money today?','None|A little|A lot',cool,false),
t('meaning','Life','Meaning','Did today feel meaningful?','Empty|Ordinary|Meaningful',palette),
t('memory','Life','Memorability','How memorable was today?','Forgettable|Ordinary|Special|Unforgettable'),
t('relive','Life','Relive the day','Would you like to relive today?','No|Maybe|Absolutely',palette,false),
t('outside','Everyday','Fresh air','Did you spend any time outdoors?','No|A few minutes|A while|Most of the day',palette,false),
t('work','Life','Work & study','How did work or study feel today?','Not applicable|Draining|Ordinary|Fulfiling',cool,false),
t('rest','Life','Rest','Did you have time to truly rest?','No|A little|Plenty',yes,false),
t('gratitude','Life','Gratitude','Did you notice something you were grateful for?','No|Yes',yes,false),
t('screenfree','Everyday','Screen-free time','Did you spend intentional time away from screens?','No|A little|A lot',cool,false),
{id:'nature-minutes',group:'Everyday',name:'Minutes in nature',question:'How many minutes did you spend in nature?',type:'duration',options:[],active:false},
{id:'sleep-hours',group:'Body & intimacy',name:'Sleep duration',question:'How many hours did you sleep?',type:'number',options:[],active:false},
{id:'cry-reason',group:'Emotions',name:'Reason for crying',question:'What was behind the tears?',type:'choice',options:['Sadness','Overwhelm','Happiness','Relief','Other'].map((label,i)=>({label,color:['#a4b5c6','#b6a1c8','#a8baa1','#d8cba2','#b1b1aa'][i]})),active:true,condition:{tracker:'cry',values:['A little','A lot']}}

];
export const prompts=[
'What emotion stayed with you the longest today?','What beautiful thing did you notice?','When did you feel most like yourself?','What felt particularly heavy today?','When did you feel most connected to someone?','What did you need but not receive?','How much of today actually belonged to you?','What little moment would you like to experience again?','Did you live in accordance with your values today?','What would otherwise be forgotten about today?','What gave you peace today?','Is there something you wish you had said?','What are you grateful for, without forcing an answer?','What surprised you today?','What would you tell your earlier self about today?'];
export const dateKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
export const dateObj=s=>new Date(s+'T12:00:00');
export const dateLabel=s=>dateObj(s).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
export const promptFor=(s,offset=0)=>prompts[((Math.floor(dateObj(s).getTime()/86400000)+offset)%prompts.length+prompts.length)%prompts.length];
export const emptyEntry=()=>({answers:{},notes:{},cursor:0,promptIndex:0,reflection:'',text:'',memory:'',intention:'',attachments:[],completed:false,updatedAt:Date.now()});
