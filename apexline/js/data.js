/* APEXLINE data: cars, parts, paint, tracks, career, quests, achievements.
   Plain UMD so the balance sim in /apexline/sim can import it in Node. */
(function (root, factory) {
  var D = factory();
  if (typeof module === 'object' && module.exports) module.exports = D;
  root.ApexData = D;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var GAME = {
    title: 'Apexline',
    tagline: 'Night runs. Deep tuning.',
    version: '1.3.0',
    saveKey: 'apexline.save.v1',
    adminCode: 'LEONLINK-ADMIN',
    glowReason: 'apexline',
    chromeName: 'Chrome'
  };

  /* ---------------- cars ----------------
     power hp, weight kg, grip 0..1, brake 0..1, price in Chrome.
     body drives the drawn silhouette. */
  var VEHICLES = [
    { id: 'sable', name: 'Sable 1.6', year: 1991, klass: 'D', power: 105, weight: 940, grip: 0.56, brake: 0.50, drive: 'FWD', body: 'hatch', paint: { color: '#2c3a52', accent: '#c9c3b2', rim: '#8a8f98', finish: 'matte' }, look: { shape: { roofY: 34, roofB: 214, belt: 62, hood: 66, deck: 288 }, wheels: 'steel', wing: 'lip', parts: ['rails','hatchlip'], lights: 'square', exhaust: 'single' }, price: 0, blurb: 'Your first car. Light, loud, and honest about its limits.' },
    { id: 'dustline', name: 'Dustline 88', year: 1988, klass: 'D', power: 120, weight: 1080, grip: 0.54, brake: 0.48, drive: 'RWD', body: 'sedan', paint: { color: '#7a4a2c', accent: '#e9e2d0', rim: '#d8d2c2', finish: 'metallic' }, look: { shape: { roofY: 36, roofF: 96, roofB: 196, belt: 60, hood: 64, back: 302 }, wheels: 'dish', wing: 'none', parts: ['vinylroof','chrome'], lights: 'round', exhaust: 'single' }, price: 12000, blurb: 'A rear-drive brick that will teach you about weight transfer.' },
    { id: 'kite', name: 'Kite E', year: 2024, klass: 'D', power: 150, weight: 1500, grip: 0.60, brake: 0.60, drive: 'FWD', body: 'ev', paint: { color: '#cfc7b4', accent: '#1c8a96', rim: '#3f4652', finish: 'gloss', glow: '#1c8a96' }, look: { shape: { roofY: 42, roofF: 110, roofB: 210, belt: 66, hood: 70 }, wheels: 'aero', wing: 'lip', parts: ['blackroof','chargeport'], lights: 'strip', exhaust: 'none' }, price: 24000, blurb: 'Silent, cheap to run, and heavier than it looks.' },
    { id: 'ridgeback', name: 'Ridgeback 240', year: 1995, klass: 'C', power: 205, weight: 1210, grip: 0.64, brake: 0.60, drive: 'RWD', body: 'coupe', paint: { color: '#7a1016', accent: '#d8a13a', rim: '#b08a3a', finish: 'metallic', livery: 'stripes', number: '24' }, look: { shape: { roofY: 36, roofF: 108, roofB: 186, belt: 64, hood: 62 }, wheels: 'mesh', wing: 'duck', parts: ['popups','intake'], lights: 'popups', exhaust: 'dual' }, price: 34000, blurb: 'The night-runner classic. Balance first, power second.' },
    { id: 'comet', name: 'Comet Sprint', year: 2004, klass: 'C', power: 230, weight: 1150, grip: 0.65, brake: 0.62, drive: 'FWD', body: 'hatch', paint: { color: '#d8a33a', accent: '#14181f', rim: '#14181f', finish: 'gloss', livery: 'checker', number: '7' }, look: { shape: { roofY: 36, roofB: 206, belt: 60, hood: 64, deck: 286 }, wheels: 'multi', wing: 'roof', parts: ['flares','blackroof','scoop'], lights: 'square', exhaust: 'center' }, price: 36000, blurb: 'A hot hatch that lifts a wheel and grins about it.' },
    { id: 'warden', name: 'Warden 4x4', year: 2019, klass: 'C', power: 260, weight: 2100, grip: 0.52, brake: 0.62, drive: 'AWD', body: 'suv', paint: { color: '#2f4a3a', accent: '#b99a6b', rim: '#2b2f36', finish: 'matte' }, look: { shape: { roofY: 26, roofF: 94, roofB: 224, belt: 54, hood: 66, back: 300, wr: 24, ride: -4 }, wheels: 'beadlock', wing: 'none', parts: ['bullbar','roofrack','snorkel','spare','flares'], lights: 'vertical', exhaust: 'single' }, price: 42000, blurb: 'Two tonnes of grip. Corners are a negotiation.' },
    { id: 'baja', name: 'Dustline Baja', year: 2016, klass: 'C', power: 300, weight: 1900, grip: 0.60, brake: 0.55, drive: 'AWD', body: 'truck', paint: { color: '#a35f2a', accent: '#f4f1e6', rim: '#14181f', finish: 'matte', livery: 'rally', number: '88' }, look: { shape: { roofY: 28, roofF: 96, roofB: 168, belt: 56, hood: 64, back: 302, wr: 25, ride: -6 }, wheels: 'beadlock', wing: 'none', parts: ['lightbar','bedspare','flares','mudflaps','bed'], lights: 'vertical', exhaust: 'dual' }, price: 58000, blurb: 'Built for the dirt roads that other cars avoid.' },
    { id: 'nightjar', name: 'Nightjar V8', year: 1970, klass: 'B', power: 340, weight: 1580, grip: 0.55, brake: 0.50, drive: 'RWD', body: 'muscle', paint: { color: '#1b1f2a', accent: '#c62828', rim: '#d8d2c2', finish: 'gloss', livery: 'flames' }, look: { shape: { roofY: 38, roofF: 104, roofB: 196, belt: 58, hood: 58, back: 304 }, wheels: 'dish', wing: 'lip', parts: ['blower','sidepipes','chrome'], lights: 'round', exhaust: 'sidepipes' }, price: 76000, blurb: 'Straight-line violence in a long, flat body.' },
    { id: 'tanto', name: 'Tanto RS', year: 1998, klass: 'B', power: 310, weight: 1230, grip: 0.70, brake: 0.68, drive: 'AWD', body: 'rally', paint: { color: '#a31621', accent: '#f4f1e6', rim: '#d8a13a', finish: 'gloss', livery: 'rally', number: '22' }, look: { shape: { roofY: 34, roofB: 200, belt: 60, hood: 62, wr: 22 }, wheels: 'gravel', wing: 'gt', parts: ['roofscoop','mudflaps','flares','lightpod'], lights: 'round', exhaust: 'single' }, price: 96000, blurb: 'Rally bred. It likes the loose stuff more than the tarmac.' },
    { id: 'tempest', name: 'Tempest R', year: 2012, klass: 'B', power: 360, weight: 1180, grip: 0.75, brake: 0.78, drive: 'RWD', body: 'coupe', paint: { color: '#2b6f8f', accent: '#f4f1e6', rim: '#14181f', finish: 'metallic', livery: 'stripes', number: '12' }, look: { shape: { roofY: 38, roofF: 112, roofB: 188, belt: 64, hood: 66 }, wheels: 'multi', wing: 'swan', parts: ['splitter','canards','vents'], lights: 'slit', exhaust: 'center' }, price: 124000, blurb: 'A track car with plates. Stiff, sharp, unforgiving.' },
    { id: 'lyra', name: 'Lyra Spyder', year: 2021, klass: 'B', power: 330, weight: 1320, grip: 0.72, brake: 0.70, drive: 'RWD', body: 'super', paint: { color: '#8a2f45', accent: '#e9e2d0', rim: '#c9c3b2', finish: 'metallic' }, look: { shape: { roofY: 52, roofF: 118, roofB: 188, belt: 66, hood: 60 }, wheels: 'five', wing: 'lip', parts: ['opentop','intake'], lights: 'slit', exhaust: 'dual' }, price: 138000, blurb: 'Open top, mid engine, all noise.' },
    { id: 'mako', name: 'Mako SV', year: 2015, klass: 'A', power: 480, weight: 1420, grip: 0.78, brake: 0.78, drive: 'RWD', body: 'super', paint: { color: '#3c4a63', accent: '#4de1ff', rim: '#14181f', finish: 'metallic', livery: 'fade', number: '5' }, look: { shape: { roofY: 46, roofF: 120, roofB: 192, belt: 68, hood: 60 }, wheels: 'aero', wing: 'duck', parts: ['blade','splitter'], lights: 'slit', exhaust: 'center' }, price: 210000, blurb: 'The first car here that feels faster than your hands.' },
    { id: 'ironclad', name: 'Ironclad Dually', year: 2003, klass: 'A', power: 420, weight: 2400, grip: 0.50, brake: 0.55, drive: 'RWD', body: 'truck', paint: { color: '#4a4a42', accent: '#a35a2a', rim: '#6b6f66', finish: 'matte' }, look: { shape: { roofY: 26, roofF: 92, roofB: 162, belt: 54, hood: 62, back: 306, wr: 24, ride: -3 }, wheels: 'steel', wing: 'none', parts: ['stacks','duallie','bed','bullbar','bedrails'], lights: 'vertical', exhaust: 'stacks' }, price: 178000, blurb: 'Diesel torque and a rear axle that loves to slide.' },
    { id: 'vesper', name: 'Vesper GT3', year: 2019, klass: 'A', power: 500, weight: 1240, grip: 0.86, brake: 0.88, drive: 'RWD', body: 'coupe', paint: { color: '#1f6b54', accent: '#d8a13a', rim: '#14181f', finish: 'gloss', livery: 'center', number: '91' }, look: { shape: { roofY: 40, roofF: 114, roofB: 190, belt: 64, hood: 64 }, wheels: 'multi', wing: 'swanbig', parts: ['splitter','canards','vents','flares'], lights: 'slit', exhaust: 'center' }, price: 320000, blurb: 'A GT3 car for the road. Wing included.' },
    { id: 'vanta', name: 'Vanta GTR', year: 2020, klass: 'A', power: 560, weight: 1550, grip: 0.82, brake: 0.80, drive: 'AWD', body: 'super', paint: { color: '#4a2f6b', accent: '#c9c3b2', rim: '#8a8f98', finish: 'metallic', livery: 'stripes', number: '23' }, look: { shape: { roofY: 44, roofF: 116, roofB: 194, belt: 66, hood: 60 }, wheels: 'five', wing: 'gt', parts: ['flares','intake'], lights: 'quad', exhaust: 'quad' }, price: 360000, blurb: 'All-wheel drive, all-weather confidence.' },
    { id: 'razor', name: 'Razorback 69', year: 1969, klass: 'A', power: 520, weight: 1450, grip: 0.58, brake: 0.50, drive: 'RWD', body: 'muscle', paint: { color: '#c25a1f', accent: '#14181f', rim: '#d8d2c2', finish: 'gloss', livery: 'center', number: '69' }, look: { shape: { roofY: 36, roofF: 100, roofB: 200, belt: 58, hood: 56, back: 306 }, wheels: 'dish', wing: 'duck', parts: ['shaker','chrome','sidepipes'], lights: 'round', exhaust: 'dual' }, price: 480000, blurb: 'A museum piece that refuses to be careful.' },
    { id: 'halcyon', name: 'Halcyon 900', year: 2022, klass: 'S', power: 780, weight: 1400, grip: 0.88, brake: 0.86, drive: 'AWD', body: 'super', paint: { color: '#e8a33d', accent: '#14181f', rim: '#14181f', finish: 'chrome', livery: 'fade', number: '9', glow: '#e8a33d' }, look: { shape: { roofY: 50, roofF: 124, roofB: 196, belt: 68, hood: 58 }, wheels: 'aero', wing: 'lip', parts: ['blade','finlets','splitter'], lights: 'slit', exhaust: 'quad' }, price: 720000, blurb: 'Nine hundred horsepower, delivered like a polite threat.' },
    { id: 'osprey', name: 'Osprey LM', year: 2018, klass: 'S', power: 700, weight: 900, grip: 0.92, brake: 0.92, drive: 'RWD', body: 'proto', paint: { color: '#d8d2c2', accent: '#c62828', rim: '#14181f', finish: 'gloss', livery: 'rally', number: '64' }, look: { shape: { roofY: 52, roofF: 128, roofB: 198, belt: 70, hood: 56, back: 304 }, wheels: 'aero', wing: 'swanbig', parts: ['fin','roofscoop','splitter','canards'], lights: 'slit', exhaust: 'center' }, price: 980000, blurb: 'A prototype racer. No carpet, no radio, no excuses.' },
    { id: 'nova', name: 'Nova Prime', year: 2025, klass: 'S', power: 1000, weight: 1500, grip: 0.86, brake: 0.88, drive: 'AWD', body: 'hyper', paint: { color: '#2a3f6b', accent: '#4de1ff', rim: '#14181f', finish: 'chrome', livery: 'fade', number: '1', glow: '#4de1ff' }, look: { shape: { roofY: 54, roofF: 126, roofB: 204, belt: 70, hood: 58 }, wheels: 'aero', wing: 'lip', parts: ['canopy','fin','blade'], lights: 'strip', exhaust: 'center' }, price: 1250000, blurb: 'A hypercar with too many computers and no manners.' },
    { id: 'nightline', name: 'Nightline One', year: 2026, klass: 'S', power: 1100, weight: 1380, grip: 0.90, brake: 0.90, drive: 'AWD', body: 'hyper', paint: { color: '#5a0f14', accent: '#d8a13a', rim: '#d8a13a', finish: 'chrome', livery: 'flames', number: '00', glow: '#ff4d6d' }, look: { shape: { roofY: 52, roofF: 122, roofB: 200, belt: 68, hood: 56, back: 304 }, wheels: 'mesh', wing: 'swanbig', parts: ['fin','splitter','canards','blade'], lights: 'strip', exhaust: 'quad' }, price: 0, prize: true, blurb: 'The house car. Won, never bought. It has your name on the wing.' }
  ];

  var CLASSES = [
    { id: 'D', name: 'Street', color: '#8fa3bf' },
    { id: 'C', name: 'Club', color: '#5ee0a0' },
    { id: 'B', name: 'Sport', color: '#e8a33d' },
    { id: 'A', name: 'Pro', color: '#ff7b54' },
    { id: 'S', name: 'Apex', color: '#ff4d6d' }
  ];
  var CLASS_MULT = { D: 1, C: 1.18, B: 1.4, A: 1.7, S: 2.05 };

  /* ---------------- parts ----------------
     Six levels each (0 = stock). Cost multiplied by class. */
  var UPGRADES = [
    { id: 'engine', name: 'Engine', note: 'Cams, head work, exhaust. More peak power.', cost: [4500, 9000, 16000, 28000, 46000, 72000] },
    { id: 'turbo', name: 'Forced induction', note: 'Turbo or supercharger. Power across the range.', cost: [6000, 12000, 20000, 33000, 52000, 80000] },
    { id: 'tires', name: 'Tyres', note: 'Stickier rubber. More cornering grip.', cost: [3000, 6500, 12000, 20000, 32000, 50000] },
    { id: 'brakes', name: 'Brakes', note: 'Bigger discs, better pads. Shorter stops.', cost: [2800, 6000, 11000, 18000, 29000, 44000] },
    { id: 'suspension', name: 'Suspension', note: 'Coilovers and bars. Less body roll.', cost: [3200, 7000, 13000, 21000, 34000, 52000] },
    { id: 'weight', name: 'Weight', note: 'Strip the car. Every kilo counts twice.', cost: [5000, 10000, 17000, 29000, 45000, 68000] },
    { id: 'gearbox', name: 'Gearbox', note: 'Close ratios. Faster shifts, harder launch.', cost: [4000, 8500, 15000, 25000, 40000, 62000] },
    { id: 'nitro', name: 'Nitrous', note: 'One more bottle per race.', cost: [3500, 7500, 14000, 24000, 38000, 58000] }
  ];

  var PAINT_COLORS = [
    { name: 'Midnight', hex: '#121a2b' },
    { name: 'Gunmetal', hex: '#3f4652' },
    { name: 'Parchment', hex: '#e9e2d0' },
    { name: 'Gold Leaf', hex: '#d8a13a' },
    { name: 'Oxblood', hex: '#6d1a22' },
    { name: 'Signal Red', hex: '#c62828' },
    { name: 'Copper', hex: '#a35a2a' },
    { name: 'Forest', hex: '#26523c' },
    { name: 'Petrol', hex: '#1c5a63' },
    { name: 'Cobalt', hex: '#234f9b' },
    { name: 'Plum', hex: '#4a2a52' },
    { name: 'Bone', hex: '#cfc7b4' },
    { name: 'Sand', hex: '#b99a6b' },
    { name: 'Ink Black', hex: '#0b0d12' },
    { name: 'Track White', hex: '#f4f1e6' },
    { name: 'Sage', hex: '#7d8c6a' }
  ];
  var FINISHES = [
    { id: 'gloss', name: 'Gloss', shine: 1 },
    { id: 'metallic', name: 'Metallic', shine: 0.85 },
    { id: 'matte', name: 'Matte', shine: 0.3 },
    { id: 'chrome', name: 'Chrome', shine: 1.4 }
  ];
  var LIVERIES = [
    { id: 'none', name: 'Clean' },
    { id: 'stripes', name: 'Twin stripes' },
    { id: 'center', name: 'Centre stripe' },
    { id: 'rally', name: 'Rally blocks' },
    { id: 'splash', name: 'Splash' },
    { id: 'checker', name: 'Checker' },
    { id: 'fade', name: 'Fade' },
    { id: 'flames', name: 'Flames' }
  ];
  var RIMS = ['#0b0d12', '#c9c3b2', '#d8a13a', '#6d1a22', '#3f4652', '#f4f1e6'];
  var GLOWS = ['#000000', '#e8a33d', '#ff4d6d', '#4de1ff', '#7dff8e', '#c07bff'];
  var AVATAR = {
    skin: ['#f3d0ad', '#e0b189', '#b57b52', '#8a5a35', '#5e3a22'],
    hair: ['#0b0d12', '#3a2416', '#7a5a2a', '#c9c3b2', '#c62828', '#6d1a22'],
    suit: ['#121a2b', '#3f4652', '#c62828', '#d8a13a', '#26523c', '#cfc7b4'],
    trim: ['#e8a33d', '#f4f1e6', '#4de1ff', '#ff4d6d', '#7dff8e'],
    helm: ['#e9e2d0', '#121a2b', '#c62828', '#d8a13a', '#3f4652']
  };

  /* ---------------- tracks ----------------
     seed sets the road shape. Length in km (used for distance and payout). */
  var TRACKS = [
    { id: 'blackwater', name: 'Blackwater Run', region: 'Kentucky backroads', km: 3.2, laps: 2, seed: 1207, diff: 1, class: 'D', reward: 1200, entry: 0, time: 'dusk',
      pal: { sky1: '#2b2a4a', sky2: '#c98a4a', far: '#1a2334', road: '#3a3a42', rumble: '#b3232a', grass: '#1d3326', tree: '#16281c', fog: '#2a2a3a' },
      blurb: 'Barbed wire, barns and one long straight. The first road everyone learns.' },
    { id: 'oldmill', name: 'Old Mill Circuit', region: 'Farm country', km: 3.0, laps: 3, seed: 2044, diff: 1, class: 'D', reward: 1400, entry: 0, time: 'day',
      pal: { sky1: '#8ab4d8', sky2: '#dfe9f2', far: '#6f8a6a', road: '#4a4a4e', rumble: '#d8d2c0', grass: '#5b7a44', tree: '#3b5a30', fog: '#c8d6dd' },
      blurb: 'Four right-handers and a mill pond. Simple until it is not.' },
    { id: 'harbor', name: 'Harbor Lights', region: 'Dock district', km: 3.6, laps: 2, seed: 3311, diff: 2, class: 'C', reward: 2200, entry: 400, time: 'night',
      pal: { sky1: '#080d1a', sky2: '#1d2a44', far: '#0d1524', road: '#2e3038', rumble: '#e8a33d', grass: '#1b2029', tree: '#131923', fog: '#101726' },
      blurb: 'Wet concrete between containers. The walls are close and they are real.' },
    { id: 'switchback', name: 'Switchback Ridge', region: 'Tennessee mountains', km: 4.6, laps: 2, seed: 4520, diff: 2, class: 'C', reward: 2800, entry: 500, time: 'night',
      pal: { sky1: '#0a1424', sky2: '#28406b', far: '#111d31', road: '#35363d', rumble: '#c9c3b2', grass: '#16281c', tree: '#0f1c14', fog: '#152234' },
      blurb: 'Twelve hairpins and no run-off. Brake early, or meet the guardrail.' },
    { id: 'neon', name: 'Neon Bypass', region: 'City ring road', km: 2.8, laps: 3, seed: 5108, diff: 2, class: 'B', reward: 3200, entry: 700, time: 'night',
      pal: { sky1: '#07060f', sky2: '#2a0b45', far: '#12081f', road: '#2b2637', rumble: '#ff3df2', grass: '#150c22', tree: '#0d0817', fog: '#1a0b2b' },
      blurb: 'Under the overpasses and past the signs. Fast, flat, unforgiving of a missed apex.' },
    { id: 'copper', name: 'Copper Coast', region: 'Pacific coast', km: 5.1, laps: 2, seed: 6233, diff: 3, class: 'B', reward: 3600, entry: 800, time: 'dusk',
      pal: { sky1: '#3a2a52', sky2: '#e9a15a', far: '#2a2a44', road: '#3c3940', rumble: '#e9e2d0', grass: '#4a5a3a', tree: '#2c3a26', fog: '#b08a6a' },
      blurb: 'Cliff on one side, sea on the other. The sun sets right in your eyes.' },
    { id: 'dustbowl', name: 'Dust Bowl Loop', region: 'High desert', km: 4.0, laps: 3, seed: 7401, diff: 3, class: 'B', reward: 3800, entry: 800, time: 'day',
      pal: { sky1: '#7fb4d4', sky2: '#f2e2c4', far: '#a98a63', road: '#5a5048', rumble: '#c9a06a', grass: '#b09068', tree: '#7a6a4a', fog: '#ddc7a3' },
      blurb: 'Loose edges, blind crests, and a horizon that does not end.' },
    { id: 'pine', name: 'Pine Needle', region: 'Forest rally stage', km: 6.2, laps: 1, seed: 8166, diff: 3, class: 'B', reward: 4200, entry: 900, time: 'rain',
      pal: { sky1: '#2b3540', sky2: '#5d6b74', far: '#26332c', road: '#3e3b34', rumble: '#8a7a5a', grass: '#2a3a24', tree: '#16240f', fog: '#4a5a52' },
      blurb: 'Trees, mud, and a co-driver you do not have. Just you and the road.' },
    { id: 'rimrock', name: 'Rimrock Pass', region: 'Canyon road', km: 4.4, laps: 2, seed: 9032, diff: 4, class: 'A', reward: 5400, entry: 1200, time: 'dawn',
      pal: { sky1: '#27314f', sky2: '#f0b47a', far: '#5a3a34', road: '#463c38', rumble: '#e9e2d0', grass: '#8a5a3a', tree: '#5a3a2a', fog: '#c99a7a' },
      blurb: 'Red rock walls, tight chicanes, and a climb that never ends.' },
    { id: 'salt', name: 'Salt Flats Sprint', region: 'Salt basin', km: 8.0, laps: 1, seed: 10111, diff: 4, class: 'A', reward: 5800, entry: 1200, time: 'day',
      pal: { sky1: '#8fc0dd', sky2: '#f7f2e2', far: '#cfd4d2', road: '#b6b0a2', rumble: '#8a8478', grass: '#d8d2c2', tree: '#b8b2a2', fog: '#eee8d8' },
      blurb: 'One long run, flat out, in fifth. Top speed is the whole game.' },
    { id: 'apexspeedway', name: 'Apex Speedway', region: 'Tri-oval speedway', km: 2.4, laps: 4, seed: 11250, diff: 4, class: 'A', reward: 6000, entry: 1100, time: 'night',
      pal: { sky1: '#070b14', sky2: '#18253c', far: '#0c1320', road: '#2f3138', rumble: '#e9e2d0', grass: '#1a2a20', tree: '#111c15', fog: '#0f1826' },
      blurb: 'Banked, bright, and faster than it looks. Traffic is the real enemy.' },
    { id: 'gauntlet', name: 'The Gauntlet', region: 'Closed mountain pass', km: 7.4, laps: 2, seed: 13477, diff: 5, class: 'S', reward: 9000, entry: 2200, time: 'storm',
      pal: { sky1: '#05070d', sky2: '#16203a', far: '#0a111c', road: '#2b2c33', rumble: '#ff4d6d', grass: '#111a16', tree: '#0a120e', fog: '#0b1220' },
      blurb: 'Storm, night, and the best drivers in the game. The last road.' }
  ];

  /* ---------------- career: six series, three events each ---------------- */
  var SERIES = [
    { id: 's1', name: 'First Licence', class: 'D', note: 'Learn the line.', reward: 12000, glow: 10, events: [
      { track: 'blackwater', laps: 2, rivals: 5, place: 3, name: 'First light' },
      { track: 'oldmill', laps: 3, rivals: 5, place: 3, name: 'Mill loop' },
      { track: 'blackwater', laps: 2, rivals: 6, place: 1, name: 'Home straight', reverse: true }
    ] },
    { id: 's2', name: 'Dock Season', class: 'C', note: 'Tight walls, wet ground.', reward: 28000, glow: 15, events: [
      { track: 'harbor', laps: 2, rivals: 6, place: 3, name: 'Container run' },
      { track: 'switchback', laps: 2, rivals: 6, place: 2, name: 'Ridge climb' },
      { track: 'harbor', laps: 3, rivals: 7, place: 1, name: 'Harbor final' }
    ] },
    { id: 's3', name: 'City Lights', class: 'B', note: 'Fast and flat.', reward: 52000, glow: 20, events: [
      { track: 'neon', laps: 3, rivals: 7, place: 3, name: 'Bypass' },
      { track: 'copper', laps: 2, rivals: 7, place: 2, name: 'Coast run' },
      { track: 'dustbowl', laps: 3, rivals: 7, place: 1, name: 'Dust final' }
    ] },
    { id: 's4', name: 'Loose Ground', class: 'B', note: 'Rally and rain.', reward: 76000, glow: 25, events: [
      { track: 'pine', laps: 1, rivals: 7, place: 3, name: 'Stage one' },
      { track: 'dustbowl', laps: 2, rivals: 7, place: 2, name: 'Dust sprint' },
      { track: 'pine', laps: 1, rivals: 8, place: 1, name: 'Stage final', reverse: true }
    ] },
    { id: 's5', name: 'Pro Card', class: 'A', note: 'Big power, small margins.', reward: 140000, glow: 35, events: [
      { track: 'rimrock', laps: 2, rivals: 8, place: 3, name: 'Canyon' },
      { track: 'salt', laps: 1, rivals: 8, place: 2, name: 'Salt run' },
      { track: 'apexspeedway', laps: 4, rivals: 8, place: 1, name: 'Speedway final' }
    ] },
    { id: 's6', name: 'The Apex', class: 'S', note: 'Everything you have learned.', reward: 400000, glow: 60, events: [
      { track: 'rimrock', laps: 2, rivals: 9, place: 3, name: 'Rimrock night' },
      { track: 'apexspeedway', laps: 4, rivals: 9, place: 2, name: 'Traffic' },
      { track: 'gauntlet', laps: 2, rivals: 9, place: 1, name: 'The Gauntlet' }
    ] }
  ];

  /* ---------------- side quests ----------------
     Each one reads a stat from the save. reward: chrome, glow. */
  var QUESTS = [
    { id: 'q1', name: 'Learn the road', note: 'Finish any race.', target: 1, stat: 'races', reward: 1500, glow: 2 },
    { id: 'q2', name: 'Overtake twenty', note: 'Pass 20 rivals in total.', target: 20, stat: 'overtakes', reward: 3000, glow: 3 },
    { id: 'q3', name: 'Drift a kilometre', note: 'Hold a slide for 1000 m in total.', target: 1000, stat: 'driftM', reward: 5000, glow: 4 },
    { id: 'q4', name: 'Catch air', note: 'Get all four wheels off the ground 60 times.', target: 60, stat: 'jumps', reward: 4000, glow: 3 },
    { id: 'q5', name: 'Clean run', note: 'Win a race without touching a wall or a rival.', target: 1, stat: 'cleanWins', reward: 8000, glow: 5 },
    { id: 'q6', name: 'No boost, no problem', note: 'Win a race without using nitrous.', target: 1, stat: 'noNitroWins', reward: 7000, glow: 5 },
    { id: 'q7', name: 'Three in a row', note: 'Win three races back to back.', target: 3, stat: 'bestStreak', reward: 9000, glow: 6 },
    { id: 'q8', name: 'Top speed club', note: 'Reach 340 km/h in a race.', target: 340, stat: 'topSpeed', reward: 12000, glow: 8 },
    { id: 'q9', name: 'Garage hand', note: 'Fully upgrade one car.', target: 1, stat: 'maxedCars', reward: 15000, glow: 8 },
    { id: 'q10', name: 'Painter', note: 'Buy 8 paint colours.', target: 8, stat: 'paintsOwned', reward: 6000, glow: 4 },
    { id: 'q11', name: 'Long night', note: 'Drive 100 km in total.', target: 100, stat: 'km', reward: 14000, glow: 8 },
    { id: 'q12', name: 'Every road', note: 'Race on all 12 tracks.', target: 12, stat: 'tracksSeen', reward: 20000, glow: 12 }
  ];

  /* ---------------- achievements ---------------- */
  var ACHIEVEMENTS = [
    { id: 'a01', name: 'Keys in hand', note: 'Complete the intro and enter the garage.', glow: 1 },
    { id: 'a02', name: 'First start', note: 'Start your first race.', glow: 1 },
    { id: 'a03', name: 'Podium', note: 'Finish a race in the top three.', glow: 2 },
    { id: 'a04', name: 'Winner', note: 'Win a race.', glow: 3 },
    { id: 'a05', name: 'Home roads', note: 'Win on Blackwater Run.', glow: 2 },
    { id: 'a06', name: 'Dock worker', note: 'Win on Harbor Lights.', glow: 2 },
    { id: 'a07', name: 'City speed', note: 'Win on Neon Bypass.', glow: 2 },
    { id: 'a08', name: 'Cliff line', note: 'Win on Copper Coast.', glow: 3 },
    { id: 'a09', name: 'Mud and pine', note: 'Win on Pine Needle.', glow: 3 },
    { id: 'a10', name: 'Salt runner', note: 'Win on Salt Flats Sprint.', glow: 3 },
    { id: 'a11', name: 'Storm rider', note: 'Win on The Gauntlet.', glow: 6 },
    { id: 'a12', name: 'Tuned', note: 'Install your first part.', glow: 1 },
    { id: 'a13', name: 'Full build', note: 'Max every part on one car.', glow: 5 },
    { id: 'a14', name: 'Collector', note: 'Own five cars.', glow: 3 },
    { id: 'a15', name: 'Showroom', note: 'Own ten cars.', glow: 6 },
    { id: 'a16', name: 'Painted', note: 'Change the paint on a car.', glow: 1 },
    { id: 'a17', name: 'Livery artist', note: 'Fit a livery and a number.', glow: 2 },
    { id: 'a18', name: 'Copy that', note: 'Win a reverse-layout race.', glow: 3 },
    { id: 'a19', name: 'Drifter', note: 'Drift 500 m in one race.', glow: 2 },
    { id: 'a20', name: 'Air time', note: 'Jump 3 hills in one race.', glow: 2 },
    { id: 'a21', name: 'Nitrous junkie', note: 'Use all nitrous in one race.', glow: 2 },
    { id: 'a22', name: 'Series one', note: 'Finish a career series.', glow: 5 },
    { id: 'a23', name: 'Series all', note: 'Finish every career series.', glow: 15 },
    { id: 'a24', name: 'Apex driver', note: 'Reach 250 km/h in any car.', glow: 4 },
    { id: 'a25', name: 'Glow linked', note: 'Connect your Glow account.', glow: 2 },
    { id: 'a26', name: 'Side work', note: 'Finish five side quests.', glow: 5 },
    { id: 'a27', name: 'Admin keys', note: 'Open the admin panel.', glow: 0 },
    { id: 'a28', name: 'Nightline', note: 'Unlock the Nightline One.', glow: 20 }
  ];

  /* ---------------- online pace markers ---------------- */
  var RIVAL_NAMES = ['Mushroom', 'Soot', 'Pip', 'Whiz', 'Stonewall', 'Inspectra', 'Brains', 'Pizzapan', 'Field Marshall', 'Nightjar', 'Copper', 'Salt', 'Rimrock', 'Halyard', 'Osprey'];
  var WEEKLY = {
    name: 'Weekly Night Run',
    note: 'One track, one week, same rivals for everybody. Glow pays out once per week.',
    trackRotate: ['neon', 'copper', 'switchback', 'harbor', 'rimrock', 'dustbowl'],
    payout: [30, 18, 10, 6, 3, 0] // by finishing place, P1 first
  };

  return {
    GAME: GAME, VEHICLES: VEHICLES, CLASSES: CLASSES, CLASS_MULT: CLASS_MULT,
    UPGRADES: UPGRADES, PAINT_COLORS: PAINT_COLORS, FINISHES: FINISHES, LIVERIES: LIVERIES,
    RIMS: RIMS, GLOWS: GLOWS, AVATAR: AVATAR, TRACKS: TRACKS, SERIES: SERIES,
    QUESTS: QUESTS, ACHIEVEMENTS: ACHIEVEMENTS, RIVAL_NAMES: RIVAL_NAMES, WEEKLY: WEEKLY
  };
});
