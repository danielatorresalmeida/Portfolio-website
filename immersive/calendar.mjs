// Civil-date calculations use UTC day numbers, avoiding DST errors.
// A decorative subset of the Roman calendar, not a complete Ordo.
const DAY = 86400000;
export const dateKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export function parseDate(value, fallback = new Date()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return new Date(fallback);
    const [y,m,d] = value.split('-').map(Number);
    const result = new Date(y,m-1,d,12);
    return y >= 1900 && y <= 2099 && dateKey(result) === value ? result : new Date(fallback);
}
const day = (y,m,d) => Date.UTC(y,m-1,d)/DAY;
const weekday = n => new Date(n*DAY).getUTCDay();
const sundayOnOrAfter = n => n+(7-weekday(n))%7;
export function easter(y) { // Gregorian computus
    const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),v=h+l-7*m+114;
    return day(y,Math.floor(v/31),v%31+1);
}
export function seasonFor(d,latitude,override='auto',hemisphere='auto') {
    if (['spring','summer','autumn','winter'].includes(override)) return override;
    const south = hemisphere==='south' || (hemisphere==='auto' && Number.isFinite(latitude) && latitude<0);
    return ['winter','spring','summer','autumn'][(Math.floor((d.getMonth()+1)%12/3)+(south?2:0))%4];
}
export const seasonNames={winter:['Winter','Inverno'],spring:['Spring','Primavera'],summer:['Summer','Verão'],autumn:['Autumn','Outono']};
export const seasonColors={winter:0x738477,spring:0x9ab780,summer:0x527d51,autumn:0xb97846};
export function lunarPhase(d) { // Mean lunation relative to new moon 2000-01-06 18:14 UTC; approximate.
    const period=29.530588853, age=((d.getTime()-Date.UTC(2000,0,6,18,14))/DAY%period+period)%period;
    const fraction=age/period, illumination=(1-Math.cos(2*Math.PI*fraction))/2;
    const names=[['New moon','Lua nova'],['Waxing crescent','Lua crescente'],['First quarter','Quarto crescente'],['Waxing gibbous','Lua gibosa crescente'],['Full moon','Lua cheia'],['Waning gibbous','Lua gibosa minguante'],['Last quarter','Quarto minguante'],['Waning crescent','Lua minguante']];
    return {fraction,illumination,name:names[Math.round(fraction*8)%8]};
}
const celebration=(id,en,pt,color,rank=1)=>({id,name:[en,pt],color,rank});
const white=0xffead0, purple=0x8c65ac, red=0xd35b50, green=0x658a64, rose=0xd990aa;
export function liturgicalCalendar(d,region='pt') {
    const y=d.getFullYear(), n=day(y,d.getMonth()+1,d.getDate()), e=easter(y), a=sundayOnOrAfter(day(y,11,27));
    const ep=region==='pt'?sundayOnOrAfter(day(y,1,2)):day(y,1,6);
    const baptism=region==='pt'&&[7,8].includes(new Date(ep*DAY).getUTCDate())?ep+1:sundayOnOrAfter(ep+1);
    const advent=n>=a&&n<day(y,12,25), christmas=n>=day(y,12,25)||n<=baptism, lent=n>=e-46&&n<e-3, triduum=n>=e-3&&n<e, paschal=n>=e&&n<=e+49;
    const weeks=advent?Math.min(4,Math.floor((n-a)/7)+1):0;
    const season=advent?celebration('advent','Advent','Advento',purple):christmas?celebration('christmas','Christmas season','Tempo do Natal',white):lent?celebration('lent','Lent','Quaresma',purple):triduum?celebration('triduum','Paschal Triduum','Tríduo Pascal',purple):paschal?celebration('easter','Easter season','Tempo Pascal',white):celebration('ordinary','Ordinary Time','Tempo Comum',green);
    const events=new Map();
    const add=(when,id,en,pt,color,rank=3)=>{if(!events.has(when)||events.get(when).rank<rank)events.set(when,celebration(id,en,pt,color,rank));};
    const fixed=(m,dt,...args)=>add(day(y,m,dt),...args);
    add(a+14,'gaudete','Gaudete Sunday','Domingo Gaudete',rose,5);
    add(e-21,'laetare','Laetare Sunday','Domingo Laetare',rose,5);
    add(e-46,'ash','Ash Wednesday','Quarta-feira de Cinzas',purple,9);
    add(e-7,'palms','Palm Sunday','Domingo de Ramos',red,9);
    add(e-3,'supper','Holy Thursday','Quinta-feira Santa',white,10);
    add(e-2,'cross','Good Friday','Sexta-feira Santa',red,10);
    add(e-1,'holy-saturday','Holy Saturday','Sábado Santo',purple,10);
    add(e,'easter','Easter Sunday','Domingo de Páscoa',white,10);
    add(e+(region==='pt'?42:39),'ascension','Ascension of the Lord','Ascensão do Senhor',white,8);
    add(e+49,'pentecost','Pentecost','Pentecostes',red,9);
    add(e+56,'trinity','Holy Trinity','Santíssima Trindade',white,8);
    add(e+60,'corpus','Corpus Christi','Corpo de Deus',white,8);
    add(e+68,'heart','Sacred Heart of Jesus','Sagrado Coração de Jesus',red,8);
    add(a-7,'christ-king','Christ the King','Cristo Rei',white,8);
    add(ep,'epiphany','Epiphany','Epifania do Senhor',white,8);
    add(baptism,'baptism','Baptism of the Lord','Batismo do Senhor',white,7);
    fixed(12,25,'christmas','Nativity of the Lord','Natal do Senhor',white,10);
    fixed(1,1,'mary','Mary, Mother of God','Santa Maria, Mãe de Deus',white,8);
    // Principal common transfers. Particular calendars can require additional exceptions.
    let joseph=day(y,3,19); if(joseph>=e-7&&joseph<=e-1) joseph=e-8; else if(weekday(joseph)===0) joseph++;
    add(joseph,'joseph','Saint Joseph','São José',white,7);
    let annunciation=day(y,3,25); if(annunciation>=e-7&&annunciation<=e+7) annunciation=e+8; else if(weekday(annunciation)===0) annunciation++;
    add(annunciation,'annunciation','Annunciation','Anunciação do Senhor',white,7);
    fixed(8,15,'assumption','Assumption','Assunção de Nossa Senhora',white,7);
    fixed(11,1,'saints','All Saints','Todos os Santos',white,7);
    fixed(11,2,'souls','All Souls','Fiéis Defuntos',purple,7);
    let immaculate=day(y,12,8); if(weekday(immaculate)===0) immaculate++;
    add(immaculate,'immaculate','Immaculate Conception','Imaculada Conceição',white,7);
    fixed(6,24,'john','Nativity of Saint John the Baptist','Nascimento de São João Batista',white,7);
    fixed(6,29,'peter-paul','Saints Peter and Paul','São Pedro e São Paulo',red,7);
    if(region==='pt') {fixed(5,13,'fatima','Our Lady of Fátima','Nossa Senhora de Fátima',white,2);fixed(6,13,'anthony','Saint Anthony','Santo António',white,2);}
    let event=events.get(n)||null;
    if(event?.rank<3&&(weekday(n)===0||n>=e-7&&n<=e+7)) event=null;
    return {season,event,weeks,color:event?.color||season.color};
}
export function culturalCalendar(d,region='pt') {
    const m=d.getMonth()+1,n=d.getDate();
    if(m===12&&n===31||m===1&&n===1)return celebration('new-year','New Year','Ano Novo',white);
    if(m===12)return celebration('christmas','Christmas decorations','Decoração natalícia',white);
    if(m===2&&n===14)return celebration('valentine','Valentine’s Day','São Valentim',rose);
    if(m===10&&n===31)return celebration('halloween','Halloween','Halloween',0xe8a04f);
    if(day(d.getFullYear(),m,n)===easter(d.getFullYear()))return celebration('easter','Easter','Páscoa',white);
    if(region==='pt'&&m===6&&n>=12&&n<=29)return celebration('popular','Popular Saints festivities','Santos Populares',green);
    return null;
}
// Approximate annual meteor shower peaks, not a prediction of visibility.
export function meteorWindow(d) {const m=d.getMonth()+1,n=d.getDate();return m===8&&n>=11&&n<=13?['Perseids','Perseidas']:m===12&&n>=13&&n<=15?['Geminids','Gemínidas']:m===1&&n>=3&&n<=4?['Quadrantids','Quadrântidas']:null;}
