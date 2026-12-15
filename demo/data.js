// Fictional examples only. No account data, API call, token or special embedding required.
export function sampleRecap(mode='full',locale='ru') {
  const ru=locale==='ru';
  const period={start:'2026-01-01',end:'2026-11-30'};
  if(mode==='empty') return {version:1,period};
  if(mode==='compact') return {
    version:1,period,activeDays:65,months:[0,0,3,7,9,10,9,6,6,3,12],
    streak:{length:6},cards:{received:52,distinct:24}
  };
  // Synthetic active days; the longest unbroken run crosses a month boundary.
  const dates=[];
  const daysPerMonth=[8,13,9,10,16,7,12,17,9,8,11];
  for (const [month,amount] of daysPerMonth.entries()) {
    for(let i=0;i<amount;i++) {
      const day=1+((i*11+month*5+5)%27);
      dates.push('2026-'+String(month+1).padStart(2,'0')+'-'+String(day).padStart(2,'0'));
    }
  }
  for(let n=23;n<=31;n++) dates.push('2026-07-'+n);
  for(let n=1;n<=8;n++) dates.push('2026-08-0'+n);
  const items = ru ? [
    {title:'Лунный сад',subtitle:'Орбита № 01',detail:'Первая карта серии. С неё началась коллекция.'},
    {title:'Нулевая точка',subtitle:'Орбита № 17',detail:'Выпала в самый активный месяц.'},
    {title:'Синий прилив',subtitle:'Орбита № 24',detail:'Последняя карта осени.'}
  ] : [
    {title:'Moon garden',subtitle:'Orbit no. 01',detail:'The first card in the series started your collection.'},
    {title:'Point zero',subtitle:'Orbit no. 17',detail:'Collected during your most active month.'},
    {title:'Blue tide',subtitle:'Orbit no. 24',detail:'The last card of autumn.'}
  ];
  return {
    version:1, period, dates:[...new Set(dates)].sort(),
    name:ru?'Мика':'Mika', privacy:{name:true,rank:true,export:true},
    cards:{received:187,distinct:72,items,rarest:{
      title:ru?'Солнечная вспышка':'Solar flare',
      subtitle:ru?'Затмение · 07 / 50':'Eclipse · 07 / 50',
      detail:ru?'Эта карта вышла тиражом всего 50 экземпляров.':'Only 50 copies of this card were made.'
    }},
    rank:{place:38,total:1200,label:ru?'В клубе коллекционеров':'Collectors’ club'},
    highlights:[{
      title:ru?'Любимая серия':'Favourite series',value:ru?'Орбита':'Orbit',
      detail:ru?'Все 24 карты собраны. Последняя пришла в ноябре.':'All 24 collected. The last one arrived in November.'
    }]
  };
}
