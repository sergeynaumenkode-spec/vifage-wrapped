import { normalizeRecap, readPeriod, storyOrder, posterData, mediaURL } from './core.js';
import { paintShape, paintPoster, shapeSeed } from './art.js';
import { vocabulary } from './i18n.js';
import { styles } from './styles.js';

// All text comes through textContent. No user-provided HTML or styles.
function el(tag, cls, text) {
  const item = document.createElement(tag);
  if (cls) item.className = cls;
  if (text !== undefined) item.textContent = text;
  return item;
}
const glyphs = {
  brand:'M1 3h7l4 10 4-10h7l-8 18H9z',
  star:'M12 0C11.3 8.6 8.6 11.3 0 12c8.6.7 11.3 3.4 12 12 .7-8.6 3.4-11.3 12-12C15.4 11.3 12.7 8.6 12 0Z',
  prev:'M20 12H4m7-7-7 7 7 7', next:'M4 12h16m-7-7 7 7-7 7',
  menu:'M4 6h16M4 12h16M4 18h16', close:'M5 5l14 14m0-14L5 19',
  replay:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'
};
function icon(key, cls='') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg'), path = document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class',cls);
  path.setAttribute('d',glyphs[key]);
  path.setAttribute('fill',['brand','star'].includes(key) ? 'currentColor':'none');
  if (!['star','brand'].includes(key)) {
    for (const [k,v] of Object.entries({stroke:'currentColor','stroke-width':'2.3','stroke-linecap':'round','stroke-linejoin':'round'})) {
      path.setAttribute(k,v);
    }
  }
  svg.append(path);
  return svg;
}
function action(label, cls, run, glyph, visible=false) {
  const button = el('button',cls);
  button.type = 'button';
  button.setAttribute('aria-label',label);
  if (visible) button.append(el('span','',label));
  if (glyph) button.append(icon(glyph));
  button.addEventListener('click',run);
  return button;
}
function label(node, text) {
  node.setAttribute('aria-label',text);
  return node;
}
function pad(n) { return String(n).padStart(2,'0'); }

function saveBlob(blob, filename) {
  const a = el('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const mounts = new WeakMap();

// Mount only inside your dedicated, explicitly sized container. No global listeners
// unless needed for the system motion preference. The host can always destroy it.
export function mountWrapped(target, raw, options = {}) {
  if (!target || target.nodeType !== 1) throw new TypeError('Expected a DOM container');
  const d = normalizeRecap(raw), info = readPeriod(d.period);
  const words = vocabulary(options.locale ?? 'ru');
  const order = storyOrder(d), snapshot = posterData(d);
  const title = id => id.startsWith('highlight:') ?
    d.highlights[Number(id.split(':')[1])].title : words.titles[id];
  const brand = [...String(options.brand ?? 'vifage').trim()].slice(0,20).join('') || 'vifage';
  for (const key of ['resolveMedia','onChange','onExport','onClose']) {
    if (options[key] !== undefined && typeof options[key] !== 'function') throw new TypeError('Expected function: '+key);
  }
  const seed = shapeSeed(d);
  const paintings = new Map();
  const system = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = Boolean(options.reducedMotion);
  let index = 0, destroyed = false, focusSource = null;
  let month = d.months ? d.months.indexOf(Math.max(...d.months.filter(n => n !== null))) : -1;
  let cardIndex = 0, back = false, unrevealed = true;
  let pointer = null, suppressClick = false;
  const host = el('div');
  host.style.cssText = 'height:100%;width:100%;min-width:0';
  const shadow = host.attachShadow({mode:'open'}), style = el('style');
  if (options.nonce) style.nonce = options.nonce;
  style.textContent = styles;
  const wrap = label(el('section','wrap'),brand+' Wrapped '+info.year);
  wrap.lang = words.locale;
  wrap.tabIndex = 0;
  const progress = el('div','progress');
  progress.setAttribute('aria-hidden','true');
  const top = el('header','top');
  const brandMark = el('div','brand');
  brandMark.append(icon('brand'),el('span','',brand));
  const tools = el('div','tools'), counter = el('span','counter');
  const openButton = action(words.chapters,'round',() => openMenu(),'menu');
  openButton.setAttribute('aria-expanded','false');
  tools.append(counter,openButton);
  if (options.onClose) tools.append(action(words.close,'round',() => options.onClose(),'close'));
  top.append(brandMark,tools);
  const live = el('div','visually');
  live.setAttribute('role','status');
  live.setAttribute('aria-atomic','true');
  const main = el('main');
  main.tabIndex = -1;
  const nav = label(el('nav','nav'),words.chapters);
  const menu = label(el('section','menu'),words.chapters);
  menu.hidden = true;
  menu.setAttribute('role','dialog');
  wrap.append(progress,top,live,main,nav,menu);
  shadow.append(style,wrap);

  function art(variant=0,interactive=false) {
    const node = interactive ? el('button','art') : el('div','art');
    const canvas = el('canvas');
    canvas.setAttribute('aria-hidden','true');
    node.append(canvas,icon('star','star'),icon('star','star small'),icon('star','star right'));
    const size = interactive ? 630 : 390;
    const cacheKey = variant+':'+size;
    const source = paintings.get(cacheKey);
    if (!source) {
      if (paintShape(canvas,{seed,variant,size})) paintings.set(cacheKey,canvas);
    } else {
      canvas.width=canvas.height=size;
      canvas.getContext('2d')?.drawImage(source,0,0);
    }
    if (interactive) {
      node.type='button';
      label(node,words.rotate);
      let turn = 0;
      node.addEventListener('click',() => {
        turn = (turn+1)%6;
        canvas.style.setProperty('--turn',turn*60+'deg');
      });
    } else node.setAttribute('aria-hidden','true');
    return node;
  }

  function photo(ref, variant=0) {
    const holder = el('div','photo');
    const fallback = art(variant);
    holder.append(fallback);
    const src = mediaURL(ref,window.location.href,options.resolveMedia);
    if (src) {
      const img = el('img');
      img.alt='';
      img.decoding='async';
      img.referrerPolicy='no-referrer';
      img.draggable=false;
      img.addEventListener('error',() => { img.remove(); fallback.hidden=false; },{once:true});
      img.addEventListener('load',() => { fallback.hidden=true; },{once:true});
      holder.append(img);
      img.src=src;
    }
    return holder;
  }

  function cover(stage) {
    const shape = art(0,true);
    const sticker = el('div','sticker');
    sticker.append(el('span','',String(info.year)));
    shape.append(sticker);
    stage.append(el('h1','','Wrapped'),shape,
      el('p','made',words.coverLine+(d.name?', '+d.name:'')),
      el('p','date',words.range(info.start,info.end)+' · '+info.year));
  }

  function first(stage) {
    const ticket = el('div','ticket'), row = el('div','date');
    row.append(el('span','badge',info.year),el('span','micro','№ '+d.firstDay.slice(5).replace('-',' · ')));
    ticket.append(row,art(1),el('p','dateBig',words.date(d.firstDay)),
      el('div','tear'),el('p','micro',words.stamp));
    stage.append(el('h2','',words.firstLine),ticket,el('p','micro',words.ticket));
  }

  function calendar(stage) {
    stage.append(el('h2','',words.calendarLine));
    if (d.activeDays !== undefined) {
      const total = el('div','legend');
      total.append(el('strong','hero',words.number(d.activeDays)),el('p','detail',words.dayWord(d.activeDays,true)));
      stage.append(total);
    }
    if (month < 0) {
      stage.append(art(3),el('p','detail',words.range(info.start,info.end)));
      return;
    }
    const chart = label(el('div','chart'),words.chooseMonth);
    chart.setAttribute('role','group');
    const max = Math.max(...d.months.filter(n => n !== null));
    const controls = el('div','selectRow');
    const selected = el('p','monthName');
    selected.setAttribute('role','status');
    const daysGrid = el('div','daysGrid');
    const row = el('div','legend');
    const hint = el('p','micro');
    row.append(selected,hint);
    const step = n => pick((month+n+d.months.length)%d.months.length);
    if (d.months.length > 1) {
      controls.append(action(words.back,'round',() => step(-1),'prev'),row,
        action(words.next,'round',() => step(1),'next'));
    } else {
      controls.append(row);
      controls.style.justifyContent='center';
    }
    function monthText(i) {
      const n = d.months[i];
      return words.month(i+info.first)+' · '+(n === null ? words.unknown : words.number(n)+' '+words.dayWord(n));
    }
    function pick(i) {
      month = i;
      [...chart.children].forEach((b,j) => b.setAttribute('aria-pressed',String(i===j)));
      selected.textContent = monthText(i);
      hint.textContent = max > 0 && d.months[i] === max ? words.peak : words.chooseMonth;
      if (!d.dates) return;
      const active = new Set(d.dates);
      const m = i+info.first;
      const offset = (new Date(Date.UTC(info.year,m,1)).getUTCDay()+6)%7;
      const last = new Date(Date.UTC(info.year,m+1,0)).getUTCDate();
      daysGrid.replaceChildren();
      daysGrid.setAttribute('role','img');
      const labels = [];
      for(let j=1-offset; j<=last; j++) {
        const iso = info.year+'-'+pad(m+1)+'-'+pad(j);
        const hidden = j < 1 || iso < info.start || iso > info.end;
        daysGrid.append(el('span', hidden?'out':active.has(iso)?'yes':''));
        if (active.has(iso)) labels.push(j);
      }
      label(daysGrid,monthText(i)+(labels.length?': '+labels.join(', '):''));
    }
    for (const [i,n] of d.months.entries()) {
      const button = action(monthText(i),'bar',() => pick(i));
      const outer = el('i'), inner = el('b');
      inner.style.height = !n?'0%': Math.max(3,100*n/max)+'%';
      outer.append(inner);
      button.append(outer,el('span','',n===null?'?':words.month(i+info.first)[0]));
      chart.append(button);
    }
    pick(month);
    stage.append(chart,controls);
    if (d.dates) stage.append(daysGrid);
  }

  function streak(stage) {
    const s = d.streak;
    stage.append(el('p','badge',words.streakLabel),art(2),
      el('h2','hero',words.number(s.length)),
      el('p','labelBig',words.dayWord(s.length)+' '+words.streakLine.toLowerCase()));
    if (s.start) stage.append(el('p','detail',words.range(s.start,s.end)));
  }

  function album(stage, rare) {
    const cards = d.cards;
    stage.append(el('h2','',rare?words.rareLine:words.albumLine));
    if (!rare) {
      const stats = el('dl','stats');
      for(const [key,caption] of [['received',words.collection],['distinct',words.unique]]) {
        if (cards[key] === undefined) continue;
        const line = el('div');
        line.append(el('dt','',caption),el('dd','stat'+(cards[key]>99999?' long':''),words.number(cards[key])));
        stats.append(line);
      }
      if (stats.childElementCount) stage.append(stats);
      if (!cards.items?.length) { stage.append(art(3)); return; }
    }
    const items = rare ? [cards.rarest] : cards.items;
    const frame = el('div','subnav'), note = el('p','cardNote'), detail = el('p','detail');
    note.setAttribute('role','status');
    const button = action(words.flip,'card',() => {
      if(rare) unrevealed=!unrevealed;
      else back=!back;
      showCard();
    });
    function cycle(dir) {
      cardIndex=(cardIndex+dir+items.length)%items.length;
      back=false;
      showCard();
    }
    function showCard() {
      const index = rare ? 0 : cardIndex;
      const c = items[index];
      const isBack = rare ? unrevealed : back;
      button.dataset.side=isBack?'back':'front';
      button.setAttribute('aria-pressed',String(isBack));
      button.replaceChildren();
      if (isBack) {
        const seal = el('div','seal');
        seal.append(icon('brand'));
        button.append(seal);
        if (c.backImage) button.append(photo(c.backImage,3));
        if (!rare && !c.backImage) button.append(el('div','backDetail',c.subtitle || c.title));
      } else {
        const caption = el('div','caption',c.title);
        if (c.subtitle) caption.append(el('small','',c.subtitle));
        button.append(photo(c.image,rare?4:(index+1)%4),caption);
      }
      const position = rare ? '' : (index+1)+' / '+items.length+' · ';
      const text = rare && isBack ? words.reveal : c.title+' · '+(isBack?words.reverse:words.front);
      label(button,words.flip+': '+text);
      note.textContent=position+text;
      detail.textContent=(!isBack && rare || isBack && !rare) && c.detail ? c.detail : '';
      detail.hidden=!detail.textContent;
    }
    if (items.length > 1) {
      frame.append(action(words.previousCard,'round',() => cycle(-1),'prev'),button,
        action(words.nextCard,'round',() => cycle(1),'next'));
    } else frame.append(button);
    showCard();
    stage.append(frame,note,detail);
  }

  function finale(stage) {
    stage.append(el('h2','',words.finalLine),art(0));
    const summary = el('div','summary');
    const metrics = [['activeDays',d.activeDays],['streak',d.streak?.length],
      ['received',d.cards?.received],['distinct',d.cards?.distinct]];
    for (const [key,value] of metrics) {
      if (value === undefined) continue;
      const row = el('div','metricRow');
      row.append(el('span','',words.metrics[key]),el('strong','',words.number(value)));
      summary.append(row);
    }
    if (summary.childElementCount) stage.append(summary);
    else stage.append(el('p','detail',words.range(info.start,info.end)+' · '+info.year));
    if (!snapshot) return;
    const message = el('p','smallPrint',words.safe);
    message.setAttribute('role','status');
    const save = action(words.download,'save',async () => {
      save.disabled=true;
      try {
        const blob = await paintPoster(snapshot,words);
        if (destroyed || !stage.isConnected) return;
        const filename = 'wrapped-'+info.year+'.png';
        if (options.onExport) await options.onExport(blob,filename);
        else saveBlob(blob,filename);
        message.textContent=words.saved;
      } catch {
        message.textContent=words.error;
      } finally { save.disabled=false; }
    },'save',true);
    stage.append(save,message);
  }

  function draw(stage,id) {
    const [page,n] = id.split(':');
    switch (page) {
      case 'cover': return cover(stage);
      case 'first': return first(stage);
      case 'calendar': return calendar(stage);
      case 'streak': return streak(stage);
      case 'album': return album(stage,false);
      case 'rare': return album(stage,true);
      case 'rank': {
        const r = d.rank;
        stage.append(el('h2','',r.label || words.rankLine), art(3),
          el('p','hero'+(r.place>999?' long':''),'#'+words.number(r.place)));
        if (r.total) stage.append(el('p','labelBig',words.outOf+' '+words.number(r.total)));
        return;
      }
      case 'highlight': {
        const h = d.highlights[Number(n)];
        const value = typeof h.value === 'number' ? words.number(h.value) : h.value;
        stage.append(el('h2','',h.title),h.image ? photo(h.image,1) : art((Number(n)+3)%4),
          el('p','hero'+(value.length>8?' long':''),value));
        if (h.detail) stage.append(el('p','detail',h.detail));
        return;
      }
      case 'empty': return stage.append(el('h2','',words.emptyLine),art(3),el('p','detail',words.emptyText));
      case 'final': return finale(stage);
    }
  }

  function syncMotion() {
    wrap.dataset.reduced=String(reduced || system.matches);
    const toggle=menu.querySelector('.toggle');
    if (!toggle) return;
    toggle.setAttribute('aria-pressed',wrap.dataset.reduced);
    toggle.disabled=system.matches;
    toggle.textContent=system.matches ? words.reducedSystem : words.reduce;
  }
  function closeMenu() {
    if(menu.hidden) return;
    menu.hidden=true;
    openButton.setAttribute('aria-expanded','false');
    top.inert=main.inert=nav.inert=false;
    (focusSource || openButton).focus({preventScroll:true});
  }
  function openMenu() {
    focusSource=shadow.activeElement || openButton;
    openButton.setAttribute('aria-expanded','true');
    top.inert=main.inert=nav.inert=true;
    const header=el('div','menuTop');
    const close=action(words.close,'round',closeMenu,'close');
    header.append(el('h2','labelBig',words.chapters),close);
    menu.replaceChildren(header);
    for(const [i,id] of order.entries()) {
      const jump=action(words.go+': '+title(id),'',() => {closeMenu();show(i);});
      jump.append(el('span','micro',pad(i+1)),el('span','',title(id)));
      if(i===index) jump.setAttribute('aria-current','step');
      menu.append(jump);
    }
    const toggle=action(words.reduce,'toggle',() => {reduced=!reduced;syncMotion();});
    menu.append(toggle,el('p','detail',words.controls));
    syncMotion();
    menu.hidden=false;
    menu.scrollTop=0;
    close.focus({preventScroll:true});
  }

  function show(n, initial=false) {
    if (destroyed || !Number.isInteger(n) || n<0 || n>=order.length) return false;
    const hadFocus = shadow.activeElement;
    if (!menu.hidden) closeMenu();
    index=n;
    const id=order[index], page=id.split(':')[0];
    const stage=el('article','stage '+page);
    wrap.dataset.page=page;
    draw(stage,id);
    main.replaceChildren(stage);
    main.scrollTop=0;
    label(main,title(id));
    counter.textContent=pad(index+1)+' / '+pad(order.length);
    live.textContent=title(id)+', '+counter.textContent;
    progress.replaceChildren(...order.map((_,i) => el('span',i<=index?'seen':'')));
    nav.replaceChildren();
    if (index>0) nav.append(action(words.back,'secondary',() => show(index-1),'prev'));
    const last=index===order.length-1;
    const next=last?words.again:index?words.next:words.start;
    const primary=action(next,'primary', () => {
      if(last) {cardIndex=0; back=false; unrevealed=true;}
      show(last?0:index+1);
    },last?'replay':'next',true);
    nav.append(primary);
    if (hadFocus && !initial && !hadFocus.isConnected) primary.focus({preventScroll:true});
    if (!initial) options.onChange?.({index,id,total:order.length});
    return true;
  }

  wrap.addEventListener('keydown',e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key==='Escape') {
      if (!menu.hidden) { e.preventDefault(); closeMenu(); }
      else options.onClose?.();
      return;
    }
    if (!menu.hidden) return;
    const to = { ArrowLeft:index-1, ArrowRight:index+1, Home:0, End:order.length-1 }[e.key];
    if (to !== undefined) { e.preventDefault(); show(to); }
  });
  main.addEventListener('pointerdown',e => {
    suppressClick=false;
    if(!e.isPrimary || e.button!==0) {pointer=null;return;}
    pointer={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  main.addEventListener('pointercancel',() => {pointer=null;});
  main.addEventListener('pointerup',e => {
    if(!pointer || e.pointerId!==pointer.id) return;
    const dx=e.clientX-pointer.x, dy=e.clientY-pointer.y;
    pointer=null;
    if (Math.abs(dx)<48 || Math.abs(dx)<Math.abs(dy)*1.5) return;
    suppressClick=true;
    show(index+(dx<0?1:-1));
  });
  main.addEventListener('click',e => {
    if(suppressClick && e.detail!==0) {
      e.preventDefault(); e.stopPropagation(); suppressClick=false;
    }
  },true);

  const handle = {
    get index(){ return index; },
    get scene(){ return order[index]; },
    get scenes(){ return [...order]; },
    go(destination) { return show(typeof destination==='string' ? order.indexOf(destination) : destination); },
    next() { return show(index+1); },
    prev() { return show(index-1); },
    focus() { if (!destroyed) wrap.focus({preventScroll:true}); },
    destroy() {
      if(destroyed) return;
      destroyed=true;
      system.removeEventListener('change',syncMotion);
      host.remove();
      paintings.clear();
      mounts.delete(target);
    }
  };
  syncMotion();
  show(0,true);
  mounts.get(target)?.destroy();
  mounts.set(target,handle);
  target.replaceChildren(host);
  system.addEventListener('change',syncMotion);
  options.onChange?.({index,id:order[index],total:order.length});
  return handle;
}
