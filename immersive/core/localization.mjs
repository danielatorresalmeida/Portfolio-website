// The two supported languages share the same state and identifiers.
export const localeFor = language => language === 'pt-PT' ? 'pt-PT' : 'en-GB';
export const pickLanguage = (language, en, pt) => language === 'pt-PT' ? pt : en;
export function translateText(root, language) {
    for (const element of root.querySelectorAll('[data-en][data-pt]')) {
        const value = pickLanguage(language, element.dataset.en, element.dataset.pt);
        if (element.textContent !== value) element.textContent = value;
    }
}
// Keep even asynchronous and error messages available in both languages.
export function setBilingualText(element, language, en, pt) {
    if (element.dataset.en !== en) element.dataset.en = en;
    if (element.dataset.pt !== pt) element.dataset.pt = pt;
    const value = pickLanguage(language, en, pt);
    if (element.textContent !== value) element.textContent = value;
}
const starNames = Object.freeze({Sirius:'Sírius', 'Alpha Centauri':'Alfa Centauri', Arcturus:'Arcturo', Procyon:'Prócion', Spica:'Espiga', Polaris:'Estrela Polar'});
export function starName(id, language) { return language === 'pt-PT' ? (Object.hasOwn(starNames,id) ? starNames[id] : id) : id; }
const imageDescriptions = Object.freeze({
    portfolio:'Captura local do portefólio imersivo em desenvolvimento, 4 de dezembro de 2026',
    todo:'Ecrã de apresentação da aplicação To-Do List',
    penguin:'Ecrã de terminal do Penguin Fishing Game',
    webclient:'Símbolo das tecnologias do Web Client — ilustração, não uma captura de ecrã'
});
export function projectImageAlt(projectId, fallback, language) {
    return language === 'pt-PT' && Object.hasOwn(imageDescriptions,projectId) ? imageDescriptions[projectId] : fallback;
}
const numberFormatters = new Map();
export function formatAngle(value, language) {
    const locale = localeFor(language);
    if (!numberFormatters.has(locale)) numberFormatters.set(locale, new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1,useGrouping:false}));
    return numberFormatters.get(locale).format(value) + '°';
}
export function positionSummary(positions, language) {
    const pt = language === 'pt-PT';
    const {sun,moon} = positions;
    const pair = body => `${formatAngle(body.azimuth,language)} az / ${formatAngle(body.altitude,language)} alt`;
    return `${pt?'Sol':'Sun'}: ${pair(sun)} · ${pt?'Lua':'Moon'}: ${pair(moon)}` + (sun.altitude>=-.833 && moon.altitude>=0 ? (pt?' · Ambos acima do horizonte':' · Both above horizon') : '');
}
