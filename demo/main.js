import { mountWrapped } from '../src/player.js';
import { sampleRecap } from './data.js';

const byId=id=>document.getElementById(id);
const choice=byId('sample'), language=byId('language');
let locale='ru';
const description=byId('description').textContent;
const disclosure=byId('disclosure').textContent;

function start() {
  const ru=locale==='ru';
  document.documentElement.lang=locale;
  byId('tag').textContent=ru?'Демо':'Demo';
  byId('description').textContent=ru?description:'A year in your bot. Swipe through chapters, select a month and flip your cards.';
  byId('disclosure').textContent=ru?disclosure:'This is a fictional example. No Telegram account or bot token required.';
  choice.setAttribute('aria-label',ru?'Пример данных':'Sample data');
  const labels=ru?['Полная история','Только цифры','Нет данных']:['Full story','Numbers only','No data'];
  [...choice.options].forEach((option,i)=>{option.textContent=labels[i];});
  language.textContent=ru?'EN':'RU';
  language.lang=ru?'en':'ru';
  language.setAttribute('aria-label',ru?'Switch to English':'Перейти на русский');
  mountWrapped(byId('viewer'),sampleRecap(choice.value,locale),{locale});
}
choice.addEventListener('change',start);
language.addEventListener('click',()=>{locale=locale==='ru'?'en':'ru';start();});
start();
