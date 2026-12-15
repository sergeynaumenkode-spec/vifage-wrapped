const en = {
  chapters:'Chapters', close:'Close', back:'Back', next:'Next', start:'Play recap',
  again:'Replay', controls:'Use the arrow keys or swipe to move between chapters.',
  reduce:'Reduce motion', reducedSystem:'Reduced by device', go:'Jump to', rotate:'Rotate artwork',
  firstLine:'It started on', stamp:'First active day', ticket:'One of one',
  coverLine:'Your year', calendarLine:'Your rhythm', chooseMonth:'Select a month', unknown:'No data',
  peak:'Most active month', 
  streakLine:'In a row', streakLabel:'Longest streak', day:'day', dayPlural:'days',
  albumLine:'Your collection', rareLine:'The rare find', previousCard:'Previous card',
  nextCard:'Next card', flip:'Flip this card', reveal:'Tap to reveal', reverse:'Reverse',
  front:'Front', collection:'Collected', unique:'Unique', rankLine:'Your place', outOf:'of',
  finalLine:'What a year.', download:'Save poster', saved:'PNG prepared', error:'Could not save. Try again.',
  safe:'Only dates of the period and the counters below. No names, photos or rank.',
  emptyLine:'A blank canvas', emptyText:'No activity has been shared for this period.',
  metrics:{activeDays:'Active days',streak:'Longest streak',received:'Cards received',distinct:'Unique cards'},
  titles:{cover:'Wrapped',first:'First day',calendar:'Activity',streak:'Best streak',album:'Collection',
    rare:'Rarest card',rank:'Ranking',final:'Summary',empty:'No activity'}
};
const ru = {
  chapters:'Главы', close:'Закрыть', back:'Назад', next:'Дальше', start:'Смотреть',
  again:'Сначала', controls:'Стрелки и свайпы переключают главы.',
  reduce:'Меньше движения', reducedSystem:'Как на устройстве', go:'Открыть', rotate:'Повернуть фигуру',
  firstLine:'Всё началось', stamp:'Первый день активности', ticket:'В одном экземпляре',
  coverLine:'Твой год', calendarLine:'Твой ритм', chooseMonth:'Выбери месяц', unknown:'Нет данных',
  peak:'Пик активности', 
  streakLine:'Подряд', streakLabel:'Самая длинная серия', day:'день', dayPlural:'дней',
  albumLine:'Твоя коллекция', rareLine:'Редкая находка', previousCard:'Предыдущая карточка',
  nextCard:'Следующая карточка', flip:'Перевернуть карточку', reveal:'Нажми, чтобы открыть', reverse:'Оборот',
  front:'Лицевая сторона', collection:'Получено', unique:'Разных', rankLine:'Твоё место', outOf:'из',
  finalLine:'Вот такой год.', download:'Сохранить постер', saved:'PNG подготовлен', error:'Не удалось сохранить. Попробуй ещё.',
  safe:'На постере только период и эти числа. Без имени, фото и места в рейтинге.',
  emptyLine:'Чистый лист', emptyText:'За этот период данных об активности пока нет.',
  metrics:{activeDays:'Активных дней',streak:'Лучшая серия',received:'Карт получено',distinct:'Разных карт'},
  titles:{cover:'Wrapped',first:'Первый день',calendar:'Активность',streak:'Лучшая серия',
    album:'Коллекция',rare:'Редкая карта',rank:'Рейтинг',final:'Итоги',empty:'Нет активности'}
};

export function vocabulary(locale='ru') {
  if (!['ru','en'].includes(locale)) throw new RangeError('Supported locales: ru, en');
  const copy = locale === 'ru' ? ru : en;
  const number = new Intl.NumberFormat(locale);
  const plural = new Intl.PluralRules(locale);
  const fmt = options => new Intl.DateTimeFormat(locale,{...options,timeZone:'UTC'});
  const full = fmt({month:'long',day:'numeric'}), short = fmt({month:'short',day:'numeric'});
  const month = fmt({month:'long'});
  const when = iso => new Date(iso+'T00:00:00Z');
  return {
    ...copy, locale, number:n => number.format(n),
    date:iso => full.format(when(iso)),
    range:(a,b) => short.format(when(a))+' – '+short.format(when(b)),
    month:m => month.format(new Date(Date.UTC(2020,m,1))),
    dayWord(n,active=false) {
      const form = plural.select(n);
      let unit = form==='one' ? copy.day : copy.dayPlural;
      if (locale==='ru' && form==='few') unit='дня';
      return active ? (locale==='ru' ? unit+' активности' : 'active '+unit) : unit;
    }
  };
}
