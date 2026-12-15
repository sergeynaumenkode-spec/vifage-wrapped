export const styles = `
:host{display:block;width:100%;height:100%;min-width:0;color-scheme:light;isolation:isolate}
*{box-sizing:border-box}
[hidden]{display:none!important}
.wrap{--bg:#ffe37e;--ink:#191522;--accent:#6742ec;--pop:#ff6043;--pill:rgba(255,255,255,.39);
 position:relative;display:flex;flex-direction:column;container-type:size;
 width:100%;height:100%;background:var(--bg);color:var(--ink);overflow:hidden;
 transition:background .28s,color .24s;isolation:isolate;touch-action:pan-y pinch-zoom;
 font:500 16px/1.26 Arial,"Helvetica Neue",sans-serif;text-align:left;letter-spacing:-.02em;
 -webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%}
.wrap[data-page=first],.wrap[data-page=rank]{--bg:#c9b8ff;--pop:#fff4d8}
.wrap[data-page=calendar],.wrap[data-page=rare]{--bg:#211d35;--ink:#fff8e6;--pill:#3a354e;--pop:#d3fc83}
.wrap[data-page=streak],.wrap[data-page=highlight]{--bg:#ff8569;--pop:#fff3d1}
.wrap[data-page=album]{--bg:#e0f6d5;--pop:#e8cfff}
.wrap[data-page=empty]{--bg:#f4efe6}
.wrap[data-page=final]{--bg:#ffe37e;--pop:#ebe3ff}
h1,h2,p,ol,ul,li,figure,dl,dd,dt{margin:0;padding:0}
button{color:inherit;font:inherit;line-height:1.15;letter-spacing:inherit;border:0;background:none;padding:0;cursor:pointer;touch-action:manipulation;border-radius:12px}
button:active{scale:.97}
button:disabled{opacity:.5;cursor:default}
button:focus-visible,main:focus-visible{outline:3px solid currentColor;outline-offset:3px}
svg{display:block;width:22px;height:22px;flex-shrink:0}
button svg{pointer-events:none}
.wrap:focus{outline:none}
.visually{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(100%);white-space:nowrap}
.wrap .progress{display:flex;gap:4px;padding:clamp(10px,2.1cqh,20px) 5.5cqw 0}
.progress span{height:3px;border-radius:5px;flex:1;background:currentColor;opacity:.16}
.progress .seen{opacity:1}
.top,.brand,.tools,.date,.nav,.stats,.subnav,.metricRow,.menuTop,.menu button,.counter,.selectRow{display:flex;align-items:center}
.top{justify-content:space-between;padding:clamp(4px,1.3cqh,12px) 4.5cqw 0 5.5cqw;gap:12px}
.brand{font-size:clamp(20px,6cqw,30px);letter-spacing:-.066em;font-weight:900;line-height:1;gap:6px;max-width:50%;overflow-wrap:anywhere}
.brand svg{height:1.14em;width:1.14em}
.tools{gap:5px;flex-shrink:0}
.round,.primary,.secondary,.save,.counter{display:flex;align-items:center;justify-content:center;gap:9px;font-weight:700}
.round,.secondary{width:44px;height:44px;border-radius:50%;background:var(--pill);flex-shrink:0}
.tools .round{background:none}
.tools .round:hover{background:var(--pill)}
.counter{font:700 clamp(12px,3.3cqw,15px)/1.2 ui-monospace,monospace;letter-spacing:.01em}
main{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}
.stage{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100%;text-align:center;
 padding:max(8px,2.5cqh) 5.5cqw;gap:clamp(10px,2.2cqh,22px);animation:VW-enter .4s cubic-bezier(.14,.66,.23,1) both}
.stage>*{max-width:100%;flex-shrink:0}
h1,h2,.hero,.stat,.dateBig,.labelBig,.metricRow strong{font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:-.075em;line-height:.96;overflow-wrap:anywhere}
h1{font-size:18.5cqw}
h2{font-size:clamp(29px,11cqw,64px);text-wrap:balance}
.hero{font-size:clamp(50px,min(22cqw,14cqh),95px)}
.labelBig{font-size:clamp(24px,7cqw,35px);line-height:1.08;letter-spacing:-.055em}
.detail{max-width:34ch;font-size:clamp(15px,4.35cqw,20px);line-height:1.27;letter-spacing:-.024em;text-wrap:pretty;overflow-wrap:anywhere}
.micro,.badge{font:700 clamp(11px,3.05cqw,15px)/1.25 ui-monospace,monospace;letter-spacing:.05em;text-transform:uppercase}
.badge{display:inline-flex;align-items:center;gap:8px;justify-content:center;padding:.53em .95em;border:1.5px solid;border-radius:99px}
.nav{flex:none;padding:clamp(7px,1.5cqh,18px) 5.5cqw clamp(14px,3.35cqh,30px);gap:10px}
.primary,.secondary,.save{font-size:clamp(17px,4.65cqw,22px);letter-spacing:-.03em;height:clamp(50px,7.6cqh,68px);border-radius:100px}
.primary{flex:1;background:var(--ink);color:var(--bg)}
.primary:focus-visible{outline-color:var(--ink)}
.primary svg{width:1.4em;height:1.4em}
.primary:hover,.save:hover{filter:brightness(.91)}
.secondary{width:auto;aspect-ratio:1}
.cover{gap:clamp(8px,1.35cqh,18px);padding-top:1.55cqh}
.cover .made{font-size:clamp(22px,6.6cqw,36px);font-weight:700;letter-spacing:-.06em;line-height:1.1;overflow-wrap:anywhere}
.cover .date{font-size:clamp(13px,3.55cqw,17px);font-weight:600;letter-spacing:-.014em}
.art{display:block;width:min(78cqw,43cqh);min-width:157px;aspect-ratio:1;position:relative;flex-shrink:0;isolation:isolate}
.art canvas{width:100%;height:100%;display:block;filter:drop-shadow(0 10px 6px rgba(34,8,66,.13));transform:rotate(var(--turn,0deg));transition:transform .65s cubic-bezier(.14,.66,.23,1)}
.art .star{position:absolute;color:inherit;width:12%;height:12%;top:23%;left:-1%;transform:rotate(-9deg)}
.art .star.small{width:7%;height:7%;top:35%;left:-3%}
.art .star.right{width:10%;height:10%;top:auto;bottom:15%;left:auto;right:5%;transform:rotate(15deg)}
.cover .art{width:min(82cqw,44cqh);min-width:165px;margin-top:-.6cqh;margin-bottom:.6cqh}
.cover .art .star{left:7%;top:16%}
.cover .art .small{left:3%;top:28%}
.cover .art .right{left:13%;top:auto;bottom:9%}
.sticker{position:absolute;bottom:5%;right:2%;display:grid;place-items:center;aspect-ratio:1;width:32%;background:#c9fa78;color:#191522;
 transform:rotate(12deg);clip-path:polygon(50% 0,58% 7%,68% 3%,73% 13%,83% 12%,85% 22%,96% 26%,93% 37%,100% 45%,94% 54%,99% 64%,89% 70%,88% 81%,77% 82%,71% 94%,61% 90%,52% 100%,43% 93%,33% 97%,27% 87%,16% 87%,15% 76%,4% 72%,7% 61%,0 53%,6% 45%,1% 35%,10% 29%,11% 18%,22% 16%,28% 6%,39% 10%)}
.sticker span{font-size:clamp(20px,min(8cqw,4.4cqh),41px);font-weight:900;letter-spacing:-.095em;padding-right:.09em}
.ticket{width:min(74cqw,43cqh);min-width:175px;transform:rotate(-6deg);color:#191522;background:#fff9de;border-radius:22px;
 box-shadow:0 12px 0 #191522;margin:3.3cqh auto 3.2cqh;padding:clamp(14px,3cqh,27px) 12px;display:grid;justify-items:center;gap:1.8cqh;position:relative}
.ticket .tear{width:calc(100% + 24px);position:relative;border-top:2px dashed #19152277}
.tear:before,.tear:after{content:'';position:absolute;top:-11px;width:21px;height:21px;background:var(--bg);border-radius:50%}
.tear:before{left:-10px}.tear:after{right:-10px}
.ticket .art{width:min(46cqw,23cqh);min-width:92px}
.ticket .dateBig{font-size:clamp(24px,min(10.5cqw,5.6cqh),59px)}
.ticket .micro{font-size:clamp(10px,min(3cqw,1.8cqh),14px)}
.ticket .date{width:95%;justify-content:space-between;gap:10px}
.ticket .badge{background:#ff8569;font-size:clamp(11px,2.75cqw,13px)}
.calendar{gap:clamp(12px,2.5cqh,23px)}
.chart{width:100%;padding:0 3px;display:flex;gap:clamp(2px,1cqw,8px);align-items:flex-end;justify-content:center}
.bar{flex:1 1 auto;min-width:0;max-width:52px;display:flex;flex-direction:column;align-items:center;gap:11px;padding:6px 0;min-height:44px}
.bar>i{display:flex;align-items:flex-end;width:100%;height:clamp(78px,17cqh,155px);background:#38324c;border-radius:99px;overflow:hidden}
.bar i b{width:100%;background:#b4a1f4;border-radius:inherit;animation:VW-rise .48s both;transform-origin:bottom}
.bar[aria-pressed=true] i b{background:#ccff82}
.bar[aria-pressed=true] i{outline:2px solid #ccff82;outline-offset:2px;overflow:visible}
.bar span{font:600 clamp(11px,3.6cqw,16px)/1.2 ui-monospace,monospace;text-transform:uppercase}
.bar[aria-pressed=true] span{color:#ccff82}
.monthName{font-size:clamp(20px,5.65cqw,29px);font-weight:750;letter-spacing:-.045em;line-height:1.2}
.monthName::first-letter{text-transform:uppercase}
.selectRow{gap:10px;justify-content:space-between;width:100%}
.daysGrid{display:grid;grid-template-columns:repeat(7,1fr);justify-items:center;width:min(65cqw,265px);gap:5px}
.daysGrid span{width:100%;height:clamp(9px,1.7cqh,18px);border-radius:10px;background:#423b57}
.daysGrid .yes{background:#ccff82}
.daysGrid .out{visibility:hidden}
.legend{display:flex;flex-direction:column;align-items:center;gap:5px}
.legend strong{font-size:clamp(42px,13cqw,70px)}
.streak .art,.rank .art,.highlight .art{width:min(72cqw,36cqh)}
.streak .hero,.rank .hero{font-size:clamp(42px,min(25cqw,15cqh),116px)}
.stats{gap:6cqw;justify-content:center}
.stats>div{display:grid;gap:4px;justify-items:center;min-width:0}.stats dd{max-width:100%;overflow-wrap:anywhere}
.stats dt{font-size:clamp(12px,3.6cqw,17px)}
.stats dd{font-size:clamp(22px,7.4cqw,42px);order:-1}
.album,.rare{gap:clamp(10px,1.9cqh,18px)}
.subnav{width:100%;justify-content:space-evenly;gap:5px}
.card{display:block;position:relative;isolation:isolate;aspect-ratio:3/4;width:min(56cqw,34cqh);min-width:122px;
 transform:rotate(-4deg);margin:1cqh 0 1.5cqh;color:#fdf8e3;background:#2c2442;border-radius:clamp(14px,4cqw,22px);
 box-shadow:0 7px 0 #15101f,0 13px 22px #15101f30;overflow:hidden}
.card[data-side=back]{transform:rotate(4deg);background:#614ce0}
.card[data-side=front]{animation:VW-open .42s both}
.card[data-side=back]{animation:VW-flip .42s both}
.card .art{width:89%;min-width:0;margin:0 auto}
.card img,.card .photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.card .photo{display:grid;place-items:center;background:radial-gradient(ellipse at 50% 90%,#61367d,#211935)}
.card .photo .art{position:absolute;left:5%;top:13%}
.card .caption{overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.card .caption{position:absolute;inset:auto 0 0;padding:12% 9% 9%;background:linear-gradient(transparent,#191522ef);font-weight:700;font-size:clamp(12px,4.8cqw,23px);text-align:left;overflow-wrap:anywhere}
.card .caption small{font-weight:500;display:block;margin-top:3px;font-size:.7em}
.card .seal{position:absolute;inset:0;background:repeating-radial-gradient(circle at 50% 41%,transparent 0 9px,#caebff30 10px 11px);display:grid;place-items:center}
.card .seal svg{width:44%;height:auto;color:#c9fa78}
.card .backDetail{position:absolute;display:flex;align-items:center;justify-content:center;inset:0;padding:11px;color:#fff8e6;
 background:#211d35e0;overflow-wrap:anywhere;font-weight:600;font-size:clamp(13px,min(4.5cqw,2.5cqh),21px);line-height:1.13}
.rare .card{width:min(66cqw,38cqh)}
.cardNote{font-size:clamp(12px,3.6cqw,17px);font-weight:600;line-height:1.25;overflow-wrap:anywhere}
.album .detail,.rare .detail{font-size:clamp(15px,4.6cqw,21px)}
.highlight .photo{width:min(68cqw,34cqh);aspect-ratio:1;border-radius:50%;overflow:hidden;position:relative}
.highlight .photo .art{width:100%;min-width:0}
.highlight .photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.highlight .hero{font-size:clamp(34px,min(17.6cqw,11cqh),84px)}
.long{font-size:clamp(22px,7.8cqw,43px)!important;letter-spacing:-.045em;line-height:1.03}
.save{background:#191522;color:#fff5e3;width:100%;padding:8px 18px;font-size:clamp(15px,4.3cqw,20px)}
.save:focus-visible{outline-color:var(--ink)}
.summary{width:100%;text-align:left;border-top:2px solid var(--ink)}
.metricRow{justify-content:space-between;gap:10px;padding:clamp(8px,1.65cqh,18px) 0;border-bottom:1px solid #19152266}
.metricRow strong{font-size:clamp(21px,7.3cqw,40px);max-width:58%}
.metricRow span{font-size:clamp(14px,4.3cqw,20px);font-weight:600}
.final .art{width:min(45cqw,20cqh);min-width:75px}
.final{gap:clamp(8px,1.65cqh,20px)}
.final .smallPrint{max-width:38ch;text-wrap:balance;min-height:2.6em;font-size:clamp(12px,3.55cqw,16px);line-height:1.29}
.menu{position:absolute;inset:0;padding:4cqw 5.5cqw;border:none;background:#191522;color:#fff9e6;z-index:3;overflow:auto;letter-spacing:-.02em;overscroll-behavior:contain}
.menu[hidden]{display:none}
.menuTop{justify-content:space-between;margin-bottom:12px}
.menu button{width:100%;padding:12px 0;gap:14px;min-height:49px;justify-content:flex-start;border-radius:0;text-align:left;border-bottom:1px solid #fff9e63b;font-size:clamp(16px,4.9cqw,23px);font-weight:600;overflow-wrap:anywhere}
.menu .round{width:44px;min-height:44px;justify-content:center;border:none;padding:0;border-radius:50%;background:#ffffff18}
.menu [aria-current=step],.menu button:hover{color:#ccff82}
.menu .micro{min-width:27px}
.menu .detail{font-size:15px;margin-top:24px}
.menu .toggle{border:0;font-size:16px;justify-content:space-between}
.toggle::after{content:'';display:block;flex-shrink:0;width:40px;height:24px;border-radius:24px;background:radial-gradient(circle at 12px 12px,#fff9e6 0 8px,transparent 9px),#625978}
.toggle[aria-pressed=true]::after{background:radial-gradient(circle at 28px 12px,#191522 0 8px,transparent 9px),#ccff82}
@keyframes VW-enter{from{transform:translateY(14px);opacity:0}to{transform:none;opacity:1}}
@keyframes VW-rise{from{transform:scaleY(.04)}to{transform:scaleY(1)}}
@keyframes VW-open{from{transform:perspective(450px) rotateY(75deg)}to{transform:rotate(-4deg)}}
@keyframes VW-flip{from{transform:perspective(450px) rotateY(-75deg)}to{transform:rotate(4deg)}}
@container (height < 630px){.stage{gap:10px;padding-block:10px}.art{min-width:116px}.top{padding-top:2px}.wrap .progress{padding-top:8px}
 .nav{padding-block:5px 12px}.primary,.secondary,.save{height:48px}
 .cover .art{min-width:130px;width:min(70cqw,38cqh)}.cover h1{font-size:min(18cqw,11.5cqh)}
 .calendar{gap:9px}.ticket{margin-block:2.1cqh}.album h2,.rare h2,.final h2{font-size:9cqw}
 .hero{font-size:min(20cqw,11cqh)}.metricRow{padding-block:5px}.final .art{width:min(29cqw,17cqh)}}
@container (width < 340px){.subnav{justify-content:space-between}.subnav .round{width:40px;height:40px}.bar{gap:8px}.chart{gap:3px}.counter{font-size:11px}}
.wrap[data-reduced=true],.wrap[data-reduced=true] *{animation:none!important;transition:none!important}
@media (prefers-reduced-motion:reduce){.wrap,.wrap *{animation:none!important;transition:none!important}}
@media (forced-colors:active){.progress span,.daysGrid span,.bar i,.bar b{border:1px solid ButtonText}.bar[aria-pressed=true],.daysGrid .yes{outline:2px solid Highlight}.round,.primary,.secondary,.save{border:2px solid ButtonText}}
`;
