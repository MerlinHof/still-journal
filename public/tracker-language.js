import {locale} from './i18n.js';
import {defaults,prompts} from './trackers.js';

// Keys and option positions match the English defaults. Only display labels
// change; stored answers, condition values and custom tracker text do not.
const groups={
 'Emotions':['Gefühle','Émotions'],'Everyday':['Alltag','Quotidien'],'Body & intimacy':['Körper & Intimität','Corps et intimité'],
 'Connection':['Verbundenheit','Liens'],'Life':['Leben','Vie'],'Personal':['Persönlich','Personnel']
};
const rows={
 mood:['Stimmung;Wie hast du dich heute gefühlt?;Schrecklich|Schlecht|Neutral|Gut|Wunderbar','Humeur;Comment te sens-tu aujourd’hui ?;Très mal|Mal|Neutre|Bien|À merveille'],
 'lasting-emotions':['Anhaltende Gefühle;Welche Gefühle sind heute am längsten geblieben?;Freude|Ruhe|Zuneigung|Dankbarkeit|Hoffnung|Stolz|Neugier|Nostalgie|Zärtlichkeit|Erleichterung|Traurigkeit|Einsamkeit|Sorge|Frust|Wut|Trauer|Gefühllosigkeit|Staunen','Émotions persistantes;Quelles émotions t’ont accompagné le plus longtemps aujourd’hui ?;Joie|Calme|Affection|Gratitude|Espoir|Fierté|Curiosité|Nostalgie|Tendresse|Soulagement|Tristesse|Solitude|Inquiétude|Frustration|Colère|Chagrin|Engourdissement|Émerveillement'],
 cry:['Weinen;Hast du heute geweint?;Nein|Ein bisschen|Viel','Pleurs;As-tu pleuré aujourd’hui ?;Non|Un peu|Beaucoup'],
 stress:['Stress;Wie gestresst warst du?;Entspannt|Etwas|Gestresst|Überfordert','Stress;As-tu ressenti du stress ?;Détente|Un peu|Beaucoup|Trop'],
 lonely:['Einsamkeit;Hast du dich einsam gefühlt?;Gar nicht|Ein bisschen|Sehr','Solitude;As-tu ressenti de la solitude ?;Pas du tout|Un peu|Beaucoup'],
 clarity:['Klarheit;Wie präsent warst du heute?;Abwesend|Benebelt|Normal|Präsent','Clarté d’esprit;À quel point étais-tu dans le moment présent ?;Ailleurs|Dans le brouillard|Comme d’habitude|Dans le moment'],
 laugh:['Lachen;Wie viel hast du gelacht?;Gar nicht|Ein bisschen|Viel','Rires;As-tu beaucoup ri ?;Pas du tout|Un peu|Beaucoup'],
 home:['Drinnen & draußen;Wie hast du deine Zeit drinnen und draußen verbracht?;Nur drinnen|Überwiegend drinnen|Halb und halb|Überwiegend draußen|Nur draußen','Dedans et dehors;Comment as-tu partagé ton temps entre dedans et dehors ?;Tout dedans|Surtout dedans|Moitié-moitié|Surtout dehors|Tout dehors'],
 shower:['Duschen;Hast du heute geduscht?;Nein|Ja','Douche;As-tu pris une douche ?;Non|Oui'],
 food:['Ernährung;Wie hast du heute gegessen?;Vor allem Snacks|Fertiggerichte|Gemischt|Ausgewogen|Frisch und vielseitig','Alimentation;Comment as-tu mangé aujourd’hui ?;Surtout du grignotage|Plats préparés|Varié|Équilibré|Frais et varié'],
 cook:['Kochen;Hast du heute gekocht?;Nein|Etwas Einfaches|Eine richtige Mahlzeit','Cuisine;As-tu cuisiné ?;Non|Quelque chose de simple|Un vrai repas'],
 nature:['Natur;Warst du heute in der Natur?;Nein|Ein bisschen|Viel','Nature;As-tu passé du temps dans la nature ?;Non|Un peu|Beaucoup'],
 activity:['Bewegung;Wie viel hast du dich bewegt?;Kaum|Leicht|Mäßig|Viel','Activité;As-tu bougé aujourd’hui ?;À peine|Un peu|Modérément|Beaucoup'],
 read:['Lesen;Hast du heute gelesen?;Nein|Ein bisschen|Viel','Lecture;As-tu lu aujourd’hui ?;Non|Un peu|Beaucoup'],
 phone:['Handyzeit;Wie viel Zeit warst du am Handy?;Sehr wenig|Wie üblich|Viel','Téléphone;Combien de temps as-tu passé sur ton téléphone ?;Très peu|Comme d’habitude|Beaucoup'],
 music:['Musik;Hast du Musik gehört?;Nein|Ein bisschen|Viel','Musique;As-tu écouté de la musique ?;Non|Un peu|Beaucoup'],
 orgasm:['Orgasmus;Hattest du heute einen Orgasmus?;Nein|Einmal|Mehrmals','Orgasmes;As-tu eu un orgasme aujourd’hui ?;Non|Une fois|Plusieurs fois'],
 sex:['Sex;Hattest du heute Sex?;Nein|Ja','Sexualité;As-tu eu un rapport sexuel aujourd’hui ?;Non|Oui'],
 sleep:['Schlaf;Wie gut hast du geschlafen?;Schrecklich|Schlecht|Okay|Gut|Wunderbar','Sommeil;As-tu bien dormi ?;Très mal|Mal|Moyennement|Bien|Très bien'],
 energy:['Energie;Wie viel Energie hattest du?;Erschöpft|Wenig|Normal|Viel','Énergie;Combien d’énergie avais-tu ?;Épuisement|Peu|Comme d’habitude|Beaucoup'],
 body:['Körpergefühl;Hast du dich in deinem Körper wohlgefühlt?;Nicht wirklich|Neutral|Ja','Rapport au corps;Étais-tu à l’aise dans ton corps ?;Pas vraiment|Neutre|Oui'],
 physical:['Körperliches Wohlbefinden;Wie ging es dir körperlich?;Krank|Nicht gut|Okay|Sehr gut','Bien-être physique;Comment te sentais-tu physiquement ?;Malade|Mal|Assez bien|Très bien'],
 affection:['Zuneigung;Hast du körperliche Zuneigung erfahren?;Nein|Ein bisschen|Viel','Affection;As-tu reçu des gestes d’affection ?;Non|Un peu|Beaucoup'],
 connection:['Verbundenheit;Wie verbunden hast du dich mit anderen gefühlt?;Isoliert|Etwas verbunden|Sehr verbunden','Lien social;T’es-tu senti en lien avec les autres ?;Pas du tout|Un peu|Beaucoup'],
 partner:['Zeit zu zweit;Hattet ihr bewusst Zeit füreinander?;Nein|Ein bisschen|Viel','Temps à deux;As-tu passé du temps de qualité en couple ?;Non|Un peu|Beaucoup'],
 conversation:['Gute Gespräche;Hattest du ein Gespräch, das dir etwas bedeutet?;Nein|Ja','Échanges profonds;As-tu eu une conversation qui comptait pour toi ?;Non|Oui'],
 argument:['Meinungsverschiedenheiten;Hast du dich mit jemandem gestritten?;Nein|Kleine Meinungsverschiedenheit|Streit','Désaccords;As-tu eu un désaccord avec quelqu’un ?;Non|Un petit désaccord|Une dispute'],
 love:['Sich geliebt fühlen;Hast du dich heute geliebt gefühlt?;Nicht wirklich|Ein bisschen|Sehr','Se sentir aimé;As-tu ressenti de l’amour autour de toi ?;Pas vraiment|Un peu|Beaucoup'],
 kind:['Freundlichkeit;Hast du jemandem etwas Gutes getan?;Nein|Ja','Bienveillance;As-tu fait un geste gentil pour quelqu’un ?;Non|Oui'],
 freedom:['Freiraum;Wie viel vom heutigen Tag hat dir selbst gehört?;Nichts|Ein bisschen|Das meiste|Alles','Liberté;Quelle part de cette journée t’appartenait vraiment ?;Aucune|Un peu|La plupart|Toute'],
 rush:['Tempo;Hast du dich gehetzt gefühlt?;Nie|Ab und zu|Ständig','Rythme;As-tu eu l’impression de courir partout ?;Jamais|Par moments|Sans arrêt'],
 create:['Kreativität;Hast du etwas Kreatives gemacht?;Nein|Ein bisschen|Viel','Créativité;As-tu fait quelque chose de créatif ?;Non|Un peu|Beaucoup'],
 new:['Neues erleben;Hast du etwas Neues erlebt?;Nein|Ja','Découvertes;As-tu découvert quelque chose de nouveau ?;Non|Oui'],
 spend:['Ausgaben;Hast du heute Geld ausgegeben?;Nichts|Ein bisschen|Viel','Dépenses;As-tu dépensé de l’argent ?;Pas du tout|Un peu|Beaucoup'],
 meaning:['Sinn;Hat sich der Tag sinnvoll angefühlt?;Leer|Alltäglich|Sinnvoll','Sens;Cette journée avait-elle du sens pour toi ?;Vide|Ordinaire|Pleine de sens'],
 memory:['Erinnerungswert;Wie sehr wird dir der Tag in Erinnerung bleiben?;Vergesslich|Alltäglich|Besonders|Unvergesslich','Souvenir;Cette journée restera-t-elle dans ta mémoire ?;Oubliable|Ordinaire|Spéciale|Inoubliable'],
 relive:['Tag wiederholen;Würdest du den Tag noch einmal erleben wollen?;Nein|Vielleicht|Auf jeden Fall','Revivre la journée;Aimerais-tu revivre cette journée ?;Non|Peut-être|Certainement'],
 outside:['Frische Luft;Hast du Zeit im Freien verbracht?;Nein|Ein paar Minuten|Eine Weile|Den Großteil des Tages','Air frais;As-tu passé du temps dehors ?;Non|Quelques minutes|Un moment|La majeure partie de la journée'],
 work:['Arbeit & Studium;Wie hat sich die Arbeit oder das Lernen angefühlt?;Nicht zutreffend|Anstrengend|Alltäglich|Erfüllend','Travail et études;Comment as-tu vécu le travail ou les études ?;Sans objet|Épuisant|Ordinaire|Épanouissant'],
 rest:['Erholung;Hattest du Zeit, dich richtig auszuruhen?;Nein|Ein bisschen|Reichlich','Repos;As-tu eu le temps de vraiment te reposer ?;Non|Un peu|Beaucoup'],
 gratitude:['Dankbarkeit;Ist dir etwas aufgefallen, wofür du dankbar warst?;Nein|Ja','Gratitude;As-tu remarqué quelque chose qui t’inspire de la gratitude ?;Non|Oui'],
 screenfree:['Zeit ohne Bildschirm;Hast du dir bewusst Zeit ohne Bildschirm genommen?;Nein|Ein bisschen|Viel','Temps sans écran;As-tu pris du temps pour toi sans écran ?;Non|Un peu|Beaucoup'],
 daylight:['Tageslicht;Wie viel Tageslicht hast du bekommen?;Kaum|Ein bisschen|Reichlich','Lumière du jour;As-tu profité de la lumière du jour ?;À peine|Un peu|Beaucoup'],
 water:['Wasser;Hast du genug getrunken?;Eher wenig|Einigermaßen|Gut','Eau;As-tu bu assez d’eau ?;Pas vraiment|Assez|Oui'],
 'pace-walk':['Spaziergang;Warst du ohne Eile spazieren?;Nein|Kurz|Ausgiebig','Promenade;As-tu pris le temps de marcher sans te presser ?;Non|Un peu|Longuement'],
 play:['Spaß;Hast du etwas einfach nur zum Spaß gemacht?;Nein|Ein bisschen|Viel','Plaisir;As-tu fait quelque chose juste pour t’amuser ?;Non|Un peu|Beaucoup'],
 'focus-time':['Vertiefung;Bist du ganz in einer Sache versunken?;Nein|Kurz|Eine Weile','Concentration;Une activité t’a-t-elle complètement absorbé ?;Non|Brièvement|Un bon moment'],
 boundaries:['Grenzen;Wie hat es sich angefühlt, deine Zeit zu schützen?;Schwierig|Gemischt|Natürlich|Nicht zutreffend','Limites;Comment as-tu vécu le fait de protéger ton temps ?;Difficile|Mitigé|Naturel|Sans objet'],
 'ask-help':['Um Hilfe bitten;Hast du um Hilfe gebeten, als du sie brauchtest?;Nicht nötig|Nein|Ja','Demander de l’aide;As-tu demandé de l’aide quand tu en avais besoin ?;Pas nécessaire|Non|Oui'],
 'shared-meal':['Gemeinsames Essen;Hast du mit jemandem gegessen?;Nein|Ja','Repas partagé;As-tu partagé un repas ?;Non|Oui'],
 quiet:['Stille;Hattest du einen ruhigen Moment für dich?;Nein|Einen kurzen|Einen längeren','Moments de calme;As-tu eu un moment de calme pour toi ?;Non|Un court instant|Un long moment'],
 outlook:['Ausblick;Wie hat sich die Zukunft heute angefühlt?;Ungewiss|Gemischt|Hoffnungsvoll','Perspective;Comment envisageais-tu l’avenir aujourd’hui ?;Incertain|Mitigé|Plein d’espoir'],
 pain:['Körperliche Beschwerden;Wie stark waren deine körperlichen Beschwerden?;Keine|Ein bisschen|Mäßig|Stark','Inconfort physique;As-tu ressenti une gêne physique ?;Aucune|Légère|Modérée|Importante'],
 wake:['Morgenenergie;Wie hast du dich beim Aufwachen gefühlt?;Müde|Okay|Ausgeruht','Énergie au réveil;Comment te sentais-tu au réveil ?;Dans le brouillard|Bien|En pleine forme'],
 'nature-minutes':['Minuten in der Natur;Wie viele Minuten hast du in der Natur verbracht?','Minutes dans la nature;Combien de minutes as-tu passées dans la nature ?'],
 'sleep-hours':['Schlafdauer;Wie viele Stunden hast du geschlafen?','Durée de sommeil;Combien d’heures as-tu dormi ?'],
 'cry-reason':['Grund für die Tränen;Was steckte hinter deinen Tränen?;Traurigkeit|Überforderung|Freude|Erleichterung|Anderes','Raison des pleurs;Qu’est-ce qui a provoqué ces larmes ?;Tristesse|Trop-plein|Joie|Soulagement|Autre']
};
const reflections=[
 ['Was hat dich heute geerdet?','Qu’est-ce qui t’a aidé à revenir à l’essentiel aujourd’hui ?'],
 ['Was Schönes ist dir aufgefallen?','Qu’as-tu remarqué de beau ?'],
 ['Wann warst du ganz du selbst?','À quel moment t’es-tu senti pleinement toi-même ?'],
 ['Was hat dich heute besonders belastet?','Qu’est-ce qui t’a particulièrement pesé ?'],
 ['Wann hast du dich jemandem besonders nah gefühlt?','Quand t’es-tu senti le plus proche de quelqu’un ?'],
 ['Was hättest du gebraucht, aber nicht bekommen?','De quoi avais-tu besoin sans l’avoir reçu ?'],
 ['Wie viel vom Tag hat wirklich dir gehört?','Quelle part de cette journée t’appartenait vraiment ?'],
 ['Welchen kleinen Moment würdest du gern noch einmal erleben?','Quel petit moment aimerais-tu revivre ?'],
 ['Hast du heute nach deinen Werten gelebt?','As-tu vécu en accord avec tes valeurs aujourd’hui ?'],
 ['Was würdest du von heute sonst vergessen?','Que risquerais-tu d’oublier de cette journée ?'],
 ['Was hat dir heute Ruhe geschenkt?','Qu’est-ce qui t’a apporté de la paix ?'],
 ['Hättest du gern etwas gesagt, das du nicht ausgesprochen hast?','Y a-t-il quelque chose que tu aurais aimé dire ?'],
 ['Wofür bist du dankbar, ohne eine Antwort erzwingen zu müssen?','Pour quoi éprouves-tu de la gratitude, sans forcer la réponse ?'],
 ['Was hat dich heute überrascht?','Qu’est-ce qui t’a surpris aujourd’hui ?'],
 ['Was würdest du deinem früheren Ich über heute erzählen?','Que dirais-tu à ton toi d’avant sur cette journée ?']
];
const bases=new Map(defaults.map(d=>[d.id,d]));
const at=()=>({de:0,fr:1})[locale()];
const record=d=>d&&Object.hasOwn(rows,d.id)?rows[d.id][at()]?.split(';'):undefined;
const baseLabel=(d,key,index)=>d?.[key]===bases.get(d?.id)?.[key]?record(d)?.[index]??d?.[key]:d?.[key];
export const trackerName=d=>baseLabel(d,'name',0);
export const trackerQuestion=d=>baseLabel(d,'question',1);
export const trackerGroup=g=>Object.hasOwn(groups,g)?groups[g][at()]??g:g;
export function trackerOption(d,value){
 const i=bases.get(d?.id)?.options?.findIndex(o=>o.label===value)??-1;
 return i<0?value:record(d)?.[2]?.split('|')[i]??value;
}
export function answerLabel(d,value){
 if(Array.isArray(value))return value.map(v=>trackerOption(d,v)).join(', ');
 if(typeof value==='number')return new Intl.NumberFormat(locale()).format(value);
 return trackerOption(d,value);
}
export const reflectionLabel=s=>reflections[prompts.indexOf(s)]?.[at()]??s;
