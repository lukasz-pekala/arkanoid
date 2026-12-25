  // Paint both menu scenes once. Keep the star positions independent from the
  // gameplay random stream, including when a daily seed is active.
  function paintMenuSky(canvas) {
    const c = canvas.getContext('2d');
    const {width:w, height:h} = canvas;
    const glow = (x, y, radius, color) => {
      const g = c.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0,7) + '00');
      c.fillStyle = g;
      c.fillRect(x-radius, y-radius, radius*2, radius*2);
    };
    c.fillStyle = '#030c1c';
    c.fillRect(0, 0, w, h);
    glow(350, 520, 800, '#14578680');
    glow(1450, 330, 700, '#67418970');
    glow(890, 120, 450, '#1a768368');
    c.save();
    c.translate(w/2, h/2);
    c.rotate(-.27);
    for (let i = 0; i < 125; i++) {
      const x = (i * 347 % 2000) - 1000;
      const y = 110 * Math.sin(x/260) + 60 * Math.cos(i * 5);
      glow(x, y, 70 + (i*19 % 120), x < 0 ? '#31bbe713' : '#9669dd12');
    }
    for (const radius of [700, 802, 846]) {
      c.beginPath();
      c.ellipse(0,0,radius,radius*.46,0,0,Math.PI*2);
      c.strokeStyle = '#87c8ef24';
      c.stroke();
    }
    c.restore();
    for (let i = 1; i < 1000; i++) {
      const x = (Math.sin(i*37.7)*43758.5453 % 1 + 1) % 1 * w;
      const y = (Math.cos(i*17.9)*23257.726 % 1 + 1) % 1 * h;
      c.fillStyle = i % 4 ? '#b9dbff88' : '#f7fbffcd';
      if (i % 43 === 0) {
        glow(x, y, 16, '#6dd9ff62');
        c.fillStyle = '#d7faffdb';
        c.fillRect(x-5,y-.5,10,1);
        c.fillRect(x-.5,y-5,1,10);
      }
      c.beginPath();
      c.arc(x, y, i % 8 ? .75 : 1.65, 0, 2*Math.PI);
      c.fill();
    }
  }
  paintMenuSky(document.getElementById('menuSky'));
  paintChapterScene(document.getElementById('menuVillage'), 1, false);
