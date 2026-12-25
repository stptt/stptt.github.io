// Four atmospheric effects shared by the cover illustrations.
(() => {
  const canvas = document.getElementById('air');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const {sin, cos, PI, min, max} = Math;
  const tau = PI * 2;
  const phase = v => v - Math.floor(v);
  const fade = u => min(1, u * 8, (1 - u) * 8);
  let width = 0, height = 0, scale = 1, scene = 0, t = 0;

  // Orthographic view of a gull, just below and behind it. The wrists
  // follow the shoulders, while the outer primaries lag on each downbeat.
  function gull(x, y, size, clock) {
    const bank = .23 * sin(clock * .92) + .08;
    const yaw = .53 + .23 * sin(clock * .55);
    const beat = clock * 11.5;
    const burst = max(0, cos(clock * .98)) ** 3;
    const elbow = .37 + .66 * burst * sin(beat);
    const tip = -.29 + .11 * sin(clock) + .94 * burst * sin(beat - .92);
    const view = (forward, lift, span) => [
      forward * sin(yaw) + span * cos(yaw),
      .27 * (span * sin(yaw) - forward * cos(yaw)) - lift
    ];
    function wing(side) {
      const a = elbow + side * bank, b = tip + side * bank;
      const point = (forward, inner, outer = 0, rise = 0) =>
        view(forward, inner*sin(a) + outer*sin(b) + rise, side*(inner*cos(a) + outer*cos(b)));
      ctx.beginPath();
      ctx.moveTo(...point(.09, 0));
      ctx.quadraticCurveTo(...point(.17, .25, 0, .04), ...point(.15, .47));
      ctx.quadraticCurveTo(...point(.16, .47, .24, .03), ...point(-.15, .47, .57));
      ctx.quadraticCurveTo(...point(-.11, .47, .25, -.08), ...point(-.07, .47, 0, -.07));
      ctx.lineTo(...point(-.15, 0, 0, -.05));
      ctx.closePath();
      ctx.fillStyle = side < 0 ? '#fff6df' : '#e3ecf4';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(...point(.016, .47, .36));
      ctx.lineTo(...point(-.15, .47, .57));
      ctx.lineTo(...point(-.11, .47, .32, -.04));
      ctx.fillStyle = 'rgba(51, 87, 136, .64)';
      ctx.fill();
    }
    ctx.save();
    ctx.translate(x, y - size * burst * .035 * sin(beat));
    ctx.scale(size, size);
    wing(-1);
    ctx.beginPath();
    ctx.moveTo(...view(-.39, .03, -.13));
    ctx.quadraticCurveTo(...view(.28, .09, 0), ...view(.33, .01, 0));
    ctx.lineTo(...view(.4, 0, 0));
    ctx.quadraticCurveTo(...view(.03, -.24, 0), ...view(-.39, .03, .13));
    ctx.fillStyle = '#fff4da';
    ctx.fill();
    wing(1);
    ctx.restore();
  }

  // Each petal curls around a central vein as it catches the wind.
  function petal(x, y, size, angle) {
    const curl = .34 * sin(angle);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(.64 * angle + .46 * sin(angle * 1.3));
    ctx.scale(size, size * (.2 + .8 * Math.abs(cos(angle))));
    if (size > 12) ctx.filter = 'blur(1.1px)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-1, .1);
      ctx.bezierCurveTo(-.26, side*.47, .87, side*.93, 1, 0);
      ctx.quadraticCurveTo(.58, curl, -1, .1);
      ctx.fillStyle = side*cos(angle) > 0 ? '#ff6632' : '#e93319';
      ctx.fill();
    }
    ctx.restore();
  }

  const flights = [
    // duration, phase, baseline, half-span
    [11, .36, .271, 22], [14, .62, .206, 15], [16, .18, .32, 11]
  ];
  const breeze = [
    // start x, travel x, start y, travel y, radius, phase, duration
    [-.03, .22, .66, .32, 12, .31, 8],
    [.76, .29, .11, .23, 8, .67, 10],
    [.29, .29, .81, .15, 7, .47, 11],
    [.87, .18, .40, .30, 15, .19, 6],
    [.38, .19, .11, .14, 5, .02, 12],
    [.44, .22, .73, .28, 18, .91, 7]
  ];
  function summer() {
    const mobile = width <= 780;
    for (const [duration, offset, y, span] of flights) {
      const u = phase(t/duration + offset), clock = t + offset * 19 + 1.4;
      ctx.globalAlpha = fade(u);
      // Keep the flock above the long desktop title and the painted seagulls.
      gull(width*(mobile ? .01 + .2*u : .47 + .07*u), height*(y - (mobile ? 0 : .075) + .03*sin(tau*u + offset*8)),
        span*scale, clock);
    }
    for (const [x, dx, y, dy, radius, offset, duration] of breeze) {
      if (width < 580 && x > .2 && x < .8) continue;
      const u = phase(t/duration + offset);
      ctx.globalAlpha = fade(u) * (radius > 12 ? .74 : .94);
      petal(width*(x + dx*u + .015*sin(u*12)), height*(y + dy*u + .042*sin(u*9 + offset*15)),
        radius*scale, u*13 + 2*sin(u*4) + 12*offset);
    }
  }

  // Uniform, deterministic initial phases keep the still frame balanced too.
  const specks = Array.from({length: 112}, (_, i) => ({
    x: phase(i*.618034), y: phase(i*.414214), z: phase(i*.754878), a: i*2.23
  }));
  function particles(snow) {
    const count = min(specks.length, Math.ceil(width * height / 11000));
    for (let i = 0; i < (snow ? count : count/5); i++) {
      const {x, y, z, a} = specks[i];
      const depth = z*z;
      const left = phase(x + .018*sin(t*.7 + a) - (snow ? t*(.011 + depth*.02) : 0));
      const top = snow ? phase(y + t*(.042 + depth*.08)) : .24 + .71*y + .034*sin(t*.94 + a);
      const px = left*(width + 34) - 17, py = top*(height + 34) - 17;
      const r = scale * (snow ? 1.3 + 4.8*depth : 6 + 14*depth);
      const glow = ctx.createRadialGradient(px, py, 0, px, py, r);
      if (snow) {
        ctx.globalAlpha = .75 - .34*depth;
        glow.addColorStop(.5*(1-depth), left > .72 ? '#ffdeba' : '#fff');
        glow.addColorStop(1, 'rgba(235,248,255,0)');
      } else {
        ctx.globalAlpha = .25 + .7 * (.5 + .5*sin(t*(1.7+z) + a))**2;
        glow.addColorStop(0, '#fffbd5');
        glow.addColorStop(.12, '#ffe8a7');
        glow.addColorStop(.23, 'rgba(255,185,78,.35)');
        glow.addColorStop(1, 'rgba(255,161,40,0)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(px-r, py-r, 2*r, 2*r);
    }
  }

  // A small constellation in the empty sky beside the headphones.
  function starlight(){
    const mobile=width<=780;
    ctx.save();
    ctx.fillStyle='#ffe5a2';
    for(let n=0;n<18;n++){
      const {x,y,z,a}=specks[n];
      const px=width*(mobile ? .01+.25*x:.35+.22*x);
      const py=height*(mobile ? .18+.42*y:.14+.62*y);
      const u=.5+.5*sin(t*1.7+a);
      const r=(2.5+7*z)*scale*(.67+.4*u);
      ctx.globalAlpha=.22+.75*u*u;
      ctx.beginPath();
      ctx.moveTo(px-r,py);
      ctx.quadraticCurveTo(px,py,px,py-1.35*r);
      ctx.quadraticCurveTo(px,py,px+r,py);
      ctx.quadraticCurveTo(px,py,px,py+1.35*r);
      ctx.quadraticCurveTo(px,py,px-r,py);
      ctx.fill();
    }
    const v=phase(t/5.5);
    if(v<.23){
      const u=v/.23,span=width*(mobile ? .17:.10);
      const x=width*(mobile ? .35:.56)-span*u*1.8;
      const y=height*.17+span*.82*u;
      const tail=ctx.createLinearGradient(x,y,x+span,y-span*.45);
      tail.addColorStop(0,'#fffbe1');
      tail.addColorStop(.3,'#ffdfa1');
      tail.addColorStop(1,'#ffdfa100');
      ctx.globalAlpha=fade(u)*.9;
      ctx.strokeStyle=tail;
      ctx.lineWidth=1.7*scale;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+span,y-span*.45);ctx.stroke();
      ctx.beginPath();ctx.arc(x,y,2.5*scale,0,tau);ctx.fill();
    }
    ctx.restore();
  }


  function draw() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    if (scene === 0) summer();
    else if (scene === 3) starlight();
    else particles(scene === 2);
    ctx.globalAlpha = 1;
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = min(window.devicePixelRatio || 1, 2, Math.sqrt(2400000 / (width*height)));
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    ctx.setTransform(canvas.width/width, 0, 0, canvas.height/height, 0, 0);
    scale = min(1.3, max(.58, width/1440));
    draw();
  }

  let frame = 0, last = 0, next = 0;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now < next) return;
    if (last) t += min(now - last, 80) / 1000;
    last = now;
    next = max(next, now - 16) + 1000/30;
    draw();
  }
  function setActive(active) {
    if (active && !frame) {
      last = next = 0;
      frame = requestAnimationFrame(tick);
    } else if (!active && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  function setScene(index) {
    if (index === scene || ![0, 1, 2, 3].includes(index)) return;
    scene = index;
    draw();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  window.BlizheAir = {setActive, setScene};
  setActive(!matchMedia('(prefers-reduced-motion: reduce)').matches);
})();
