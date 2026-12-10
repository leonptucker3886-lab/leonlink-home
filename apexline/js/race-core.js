/* APEXLINE race core: physics, track building, rivals, payouts.
   No DOM. Shared by the game and by /apexline/sim/balance-sim.mjs. */
(function (root, factory) {
  var D = factory();
  if (typeof module === 'object' && module.exports) module.exports = D;
  root.RaceCore = D;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SEG_LEN = 200;           // renderer segment length (world units)
  var KMH_TO_SEG = 0.135;      // segments per second per km/h
  var STEP = 1 / 60;
  var ROAD_EDGE = 1;           // half road width in lateral units

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------------- performance ---------------- */
  function perf(vehicle, upgrades) {
    upgrades = upgrades || {};
    function lv(id) { return clamp(Number(upgrades[id]) || 0, 0, 6); }
    var engine = lv('engine'), turbo = lv('turbo'), tires = lv('tires'),
      brakes = lv('brakes'), susp = lv('suspension'), weight = lv('weight'),
      gearbox = lv('gearbox'), nitro = lv('nitro');

    var power = Math.round(vehicle.power * (1 + 0.06 * engine + 0.045 * turbo));
    var mass = Math.round(vehicle.weight * (1 - 0.018 * weight));
    var pwr = power / mass * 1000;
    var grip = Math.min(1.06, vehicle.grip + 0.022 * tires + 0.012 * susp);
    var brake = Math.min(1.12, vehicle.brake + 0.06 * brakes);
    var topKmh = clamp((75 + 140 * (1 - Math.exp(-pwr / 300))) * 1.609, 150, 360);
    var zeroTo100 = clamp(13.2 - pwr * 0.0165 - gearbox * 0.17, 2.4, 14.5);
    var handling = grip * 0.62 + brake * 0.38;
    return {
      power: power, mass: mass, pwr: Math.round(pwr), grip: grip, brake: brake,
      topKmh: topKmh, topMph: topKmh / 1.609, zeroTo100: zeroTo100,
      handling: handling, nitroMax: 1 + nitro,
      // km/h gained per second at low speed
      accelRate: clamp((100 / Math.max(1.6, zeroTo100)) * 2.2, 18, 165),
      brakeRate: clamp(28 + brake * 46, 28, 90),
      gripFactor: 0.55 + grip * 0.75
    };
  }

  /* ---------------- track ---------------- */
  function buildTrack(def, opts) {
    opts = opts || {};
    var reverse = !!opts.reverse;
    var rnd = mulberry32((def.seed || 1) + (reverse ? 7777 : 0));
    var count = Math.max(420, Math.round((def.km || 3) * 240));
    var segments = [];
    var curve = 0, hill = 0;
    var curveTarget = 0, hillTarget = 0;
    var curLen = 0, hillLen = 0;

    for (var i = 0; i < count; i++) {
      if (curLen <= 0) {
        // pick a corner or a straight: straights matter as much as curves
        var roll = rnd();
        if (roll < 0.3) curveTarget = 0;
        else if (roll < 0.66) curveTarget = (rnd() * 1.5 + 0.7) * (rnd() < 0.5 ? -1 : 1);
        else if (roll < 0.93) curveTarget = (rnd() * 1.6 + 1.9) * (rnd() < 0.5 ? -1 : 1);
        else curveTarget = (rnd() * 1.4 + 3.1) * (rnd() < 0.5 ? -1 : 1);
        curLen = Math.round(30 + rnd() * (curveTarget === 0 ? 90 : 50));
      }
      if (hillLen <= 0) {
        hillTarget = (rnd() - 0.5) * (def.diff >= 4 ? 26 : 18);
        hillLen = Math.round(40 + rnd() * 90);
      }
      var ease = 0.055;
      curve = lerp(curve, curveTarget, ease);
      hill = lerp(hill, hillTarget, ease * 0.7);
      curLen--; hillLen--;

      var seg = {
        index: i,
        curve: curve,
        hill: hill,
        y: 0,
        sprites: []
      };
      segments.push(seg);
    }

    // Hills as an integrated height, wrapping gently.
    var y = 0;
    for (var j = 0; j < segments.length; j++) {
      y = y * 0.94 + segments[j].hill;
      segments[j].y = y;
    }
    // Normalise height so the loop is level enough to read.
    var sum = 0;
    segments.forEach(function (s) { sum += s.y; });
    var mean = sum / segments.length;
    segments.forEach(function (s) { s.y -= mean; });

    // Roadside furniture. Trees/rocks on both sides, boards now and then.
    var r2 = mulberry32((def.seed || 1) * 3 + 11);
    var sprites = [];
    for (var k = 12; k < segments.length - 12; k += 1) {
      if (r2() < 0.16) {
        var side = r2() < 0.5 ? -1 : 1;
        var type = r2();
        sprites.push({
          seg: k, offset: side * (1.35 + r2() * 1.9),
          type: type < 0.62 ? 'tree' : type < 0.86 ? 'rock' : 'post',
          scale: 0.7 + r2() * 0.8
        });
      }
      if (k % 90 === 0) {
        sprites.push({ seg: k, offset: (r2() < 0.5 ? -1 : 1) * 1.5, type: 'board', scale: 1 });
      }
    }

    if (reverse) {
      segments.reverse();
      segments.forEach(function (s, idx) { s.index = idx; s.curve = -s.curve; });
      sprites.forEach(function (s) { s.seg = segments.length - 1 - s.seg; s.offset = -s.offset; });
    }

    return {
      def: def, reverse: reverse, segments: segments, sprites: sprites,
      lengthSegs: segments.length, metersPerSeg: (def.km * 1000) / segments.length
    };
  }

  /* ---------------- race setup ---------------- */
  function rivalPace(playerPerf, index, total, difficulty) {
    // Rivals bracket the player's car so any healthy build can win.
    var spread = [-0.08, -0.045, -0.01, 0.02, 0.04, 0.06, 0.075, 0.09, 0.1];
    var s = spread[Math.min(index, spread.length - 1)] || 0;
    var d = { 1: -0.075, 2: -0.03, 3: 0.01, 4: 0.05, 5: 0.085 }[clamp(difficulty || 2, 1, 5)];
    var factor = 0.94 + s * 0.6 + d + (0.5 - (index / Math.max(1, total))) * 0.02;
    return {
      topKmh: playerPerf.topKmh * clamp(factor, 0.72, 1.16),
      accel: playerPerf.accelRate * clamp(factor * 1.02, 0.7, 1.2),
      grip: clamp(playerPerf.grip * (0.94 + (index % 3) * 0.02), 0.5, 1)
    };
  }

  function createRace(cfg) {
    var track = cfg.track;
    var playerPerf = cfg.perf || perf(cfg.vehicle, cfg.upgrades);
    // Rivals read the stock car, not just your build, so upgrades actually pay off.
    var stockPerf = cfg.stockPerf || playerPerf;
    var paceRef = {
      topKmh: stockPerf.topKmh * 0.6 + playerPerf.topKmh * 0.4,
      accelRate: stockPerf.accelRate * 0.6 + playerPerf.accelRate * 0.4,
      grip: stockPerf.grip * 0.6 + playerPerf.grip * 0.4
    };
    var laps = cfg.laps || track.def.laps || 2;
    var rivalCount = clamp(cfg.rivals == null ? 6 : cfg.rivals, 0, 9);
    var seed = cfg.seed || (Date.now() % 100000);
    var rnd = mulberry32(seed);
    var names = cfg.rivalNames || [];

    var opponents = [];
    for (var i = 0; i < rivalCount; i++) {
      var pace = rivalPace(paceRef, i, rivalCount, cfg.difficulty);
      var lane = [-0.62, -0.24, 0.12, 0.5, -0.45, 0.3, 0.66, -0.12, 0.42][i % 9];
      opponents.push({
        id: 'r' + i,
        name: names[i % names.length] || ('Rival ' + (i + 1)),
        pace: pace,
        kmh: 0,
        lateral: lane,
        targetLateral: lane,
        progress: 4 + i * 3.2 - rnd() * 1.0,   // grid ahead of the player, who starts last
        finishTime: null,
        car: (cfg.rivalCars && cfg.rivalCars.length) ? cfg.rivalCars[(i * 3 + 1) % cfg.rivalCars.length] : null,
        color: ['#c62828', '#d8a13a', '#26523c', '#234f9b', '#4a2a52', '#7d8c6a', '#e9e2d0', '#a35a2a', '#1c5a63'][i % 9]
      });
    }

    return {
      track: track,
      mode: cfg.mode || 'quick',
      laps: laps,
      difficulty: clamp(cfg.difficulty || 2, 1, 5),
      assist: cfg.assist !== false,
      perf: playerPerf,
      vehicle: cfg.vehicle,
      upgrades: cfg.upgrades || {},
      player: {
        progress: 0, kmh: 0, lateral: 0, drift: 0, label: 'YOU',
        lap: 1, finished: false, finishTime: null, totalKm: 0,
        nitro: playerPerf.nitroMax, boosting: 0, offroad: false,
        jump: 0, airborne: false, pendingJump: 0
      },
      opponents: opponents,
      elapsed: 0,
      countdown: 3.2,
      started: false,
      finished: false,
      bestLap: null,
      lastLapAt: 0,
      stats: {
        overtakes: 0, driftM: 0, jumps: 0, topSpeed: 0, nitroUsed: 0,
        crashes: 0, wallHits: 0, clean: true, boostKmH: 0
      },
      place: rivalCount + 1,
      events: []
    };
  }

  function trackSegment(track, p) {
    var n = track.lengthSegs;
    var i = Math.floor(((p % n) + n) % n);
    return track.segments[i];
  }

  function raceProgress(race, who) {
    if (who === 'player') return race.player.progress;
    return 0;
  }

  function placeOf(race) {
    var mine = race.player.progress;
    var ahead = 0;
    race.opponents.forEach(function (o) { if (o.progress > mine) ahead++; });
    return ahead + 1;
  }

  /* ---------------- physics step ---------------- */
  function step(race, input, dt) {
    dt = Math.min(dt || STEP, 0.05);
    var p = race.player, pr = race.perf, tr = race.track;

    if (!race.started) {
      race.countdown -= dt;
      if (race.countdown <= 0) { race.started = true; race.countdown = 0; }
      return race; // rivals hold on the grid until GO
    }
    if (race.finished) return race;
    race.elapsed += dt;

    var seg = trackSegment(tr, p.progress);
    var speedPct = clamp(p.kmh / pr.topKmh, 0, 1.2);
    var curve = seg.curve;
    var steer = clamp(input && input.steer || 0, -1, 1);
    // Driving assist: with no steering input, ease the car back toward the road.
    if (race.assist && Math.abs(steer) < 0.05) {
      steer = clamp(-p.lateral * 1.1, -0.7, 0.7);
      if (Math.abs(p.lateral) > ROAD_EDGE) steer = clamp(-Math.sign(p.lateral) * 0.9, -1, 1);
    }
    var throttle = !!(input && input.throttle);
    var brake = !!(input && input.brake);
    var wantBoost = !!(input && input.boost);
    p.offroad = Math.abs(p.lateral) > ROAD_EDGE;

    // Nitrous
    if (wantBoost && p.nitro > 0) {
      p.nitro -= dt * 0.7;
      p.boosting = 0.35;
      if (p.nitro <= 0) { p.nitro = 0; race.stats.nitroUsed++; }
    } else {
      p.boosting = Math.max(0, p.boosting - dt);
    }

    var top = pr.topKmh * (p.boosting > 0 ? 1.09 : 1);
    if (p.offroad) top = Math.min(top, pr.topKmh * 0.5);

    // Speed
    if (brake) p.kmh -= pr.brakeRate * dt;
    else if (throttle || p.boosting > 0) {
      var pull = pr.accelRate * (1 - Math.pow(clamp(p.kmh / top, 0, 1), 1.7));
      p.kmh += Math.max(2, pull) * dt * (p.boosting > 0 ? 1.5 : 1);
    } else {
      p.kmh -= 22 * dt;
    }
    if (p.offroad) p.kmh -= 45 * dt;
    // corner drag: a fast car in a tight corner scrubs speed
    p.kmh -= Math.abs(curve) * speedPct * 1.7 * dt / pr.gripFactor;
    p.kmh = clamp(p.kmh, 0, top);

    // Lateral: steering fights the corner. Grip is how much the corner pushes.
    var steerRate = 1.25 * pr.gripFactor;
    var push = curve * 0.03 * (0.35 + speedPct) / Math.max(0.45, pr.gripFactor);
    p.lateral += steer * steerRate * dt * (0.45 + speedPct * 0.8);
    p.lateral -= push * dt * 4;
    p.lateral *= 0.995;

    // Drift: high corner load with the wheel held into it
    var load = Math.abs(curve) * speedPct;
    if (load > 2.1 && speedPct > 0.42 && Math.abs(steer) > 0.25 && Math.sign(steer) === Math.sign(curve)) {
      p.drift += dt;
      race.stats.driftM += p.kmh / 3.6 * dt * 0.55;
    } else {
      p.drift = Math.max(0, p.drift - dt);
    }

    // Walls
    if (Math.abs(p.lateral) > 1.22) {
      p.lateral = Math.sign(p.lateral) * 1.22;
      if (speedPct > 0.18) {
        p.kmh *= 0.82;
        race.stats.wallHits++;
        race.stats.clean = false;
        if (race.elapsed - (race.lastWall || 0) > 0.6) {
          race.stats.crashes++;
          race.lastWall = race.elapsed;
          race.events.push({ type: 'wall', at: race.elapsed });
        }
      }
    }

    // Hills: a crest at speed lifts the car
    if (seg.hill < -11 && speedPct > 0.6 && !p.airborne) p.pendingJump += dt * 1.4;
    if (p.pendingJump > 0.5 && !p.airborne && race.elapsed - (p.lastJump || -9) > 2.5) {
      p.airborne = true;
      p.lastJump = race.elapsed;
      race.stats.jumps++;
      p.pendingJump = 0;
      race.events.push({ type: 'jump' });
    }
    if (p.airborne) {
      p.jump = Math.min(1, p.jump + dt * 1.9);
      if (p.jump >= 1) { p.airborne = false; }
    } else {
      p.pendingJump = Math.max(0, p.pendingJump - dt);
      p.jump = Math.max(0, p.jump - dt * 2.5);
    }

    // Progress
    var segPerSec = p.kmh * KMH_TO_SEG * (p.airborne ? 0.75 : 1);
    p.progress += segPerSec * dt;
    p.totalKm += p.kmh * dt / 3600;

    // Lap counting
    var lapNow = Math.floor(p.progress / tr.lengthSegs) + 1;
    if (lapNow !== p.lap) {
      var lapTime = race.elapsed - race.lastLapAt;
      race.lastLapAt = race.elapsed;
      if (p.lap >= 1 && lapTime > 5) {
        race.bestLap = race.bestLap == null ? lapTime : Math.min(race.bestLap, lapTime);
      }
      p.lap = lapNow;
      race.events.push({ type: 'lap', lap: lapNow });
      if (p.lap > race.laps) {
        p.finished = true;
        p.finishTime = race.elapsed;
        race.finished = true;
        race.finishTime = race.elapsed;
      }
    }

    race.stats.topSpeed = Math.max(race.stats.topSpeed, p.kmh);
    stepOpponents(race, dt, false);
    handleTraffic(race, dt);

    var before = race.place;
    race.place = placeOf(race);
    if (race.place < before) race.events.push({ type: 'pass', place: race.place });
    if (race.place < before && race.started) race.stats.overtakes += (before - race.place);
    return race;
  }

  function stepOpponents(race, dt, grid) {
    var curveFactor;
    race.opponents.forEach(function (o) {
      if (o.finishTime != null) return;
      var seg = trackSegment(race.track, o.progress + 4);
      var corner = Math.abs(seg.curve) / 6;
      var target = o.pace.topKmh * (1 - corner * 0.34);
      if (o.kmh < target) o.kmh += o.pace.accel * dt * 0.8;
      else o.kmh -= 40 * dt;
      o.kmh = clamp(o.kmh, 0, o.pace.topKmh * 1.02);
      o.progress += o.kmh * KMH_TO_SEG * dt;
      // hold a lane, drift gently toward the inside of a corner
      var inside = -Math.sign(seg.curve) * 0.22;
      o.targetLateral = clamp(o.targetLateral * 0.98 + inside * 0.02, -0.72, 0.72);
      o.lateral += (o.targetLateral - o.lateral) * Math.min(1, dt * 1.5);
      if (o.progress > race.laps * race.track.lengthSegs) {
        o.finishTime = race.elapsed;
      }
    });
  }

  function handleTraffic(race, dt) {
    var p = race.player;
    race.opponents.forEach(function (o) {
      var gap = o.progress - p.progress;
      if (gap > -1.6 && gap < 2.6 && Math.abs(o.lateral - p.lateral) < 0.46 && o.finishTime == null) {
        if (gap > 0) {
          // rear-end: you lose speed, they hold their line
          p.kmh = Math.min(p.kmh, o.kmh * 0.94);
          p.lateral += (p.lateral < o.lateral ? -1 : 1) * dt * 2.4;
          race.stats.clean = false;
          if (race.elapsed - (race.lastBump || 0) > 0.5) {
            race.lastBump = race.elapsed;
            race.events.push({ type: 'bump' });
          }
        } else {
          // side by side: nudge apart, no big speed loss
          p.lateral += (p.lateral < o.lateral ? -1 : 1) * dt * 1.1;
        }
      }
    });
  }

  /* ---------------- auto driver (simulation + attract mode) ---------------- */
  function aiInput(race) {
    var p = race.player, tr = race.track;
    var look = 6 + Math.round(p.kmh * 0.06);
    var ahead = trackSegment(tr, p.progress + look);
    var speedPct = clamp(p.kmh / race.perf.topKmh, 0, 1.2);
    // aim at a lane that keeps the car inside on corners
    var aim = clamp(-ahead.curve * 0.11 * speedPct, -0.5, 0.5);
    // pull to the open side if a rival is close ahead
    var avoid = 0;
    race.opponents.forEach(function (o) {
      var gap = o.progress - p.progress;
      if (o.finishTime == null && gap > 0 && gap < 8 && Math.abs(o.lateral - p.lateral) < 0.62) {
        avoid = o.lateral > 0 ? -1 : 1;
      }
    });
    aim = clamp(aim + avoid * 0.55, -0.75, 0.75);
    var steer = clamp((aim - p.lateral) * 3.0, -1, 1);
    var cornerLoad = Math.abs(ahead.curve) * speedPct;
    var limit = 2.4 + race.perf.grip * 3.4;
    var brake = cornerLoad > limit;
    var boost = !brake && speedPct > 0.5 && Math.abs(ahead.curve) < 1.3 && p.nitro > 0.05;
    return { steer: steer, throttle: !brake, brake: brake, boost: boost };
  }

  function simulateRace(cfg) {
    var race = createRace(cfg);
    var guard = 0;
    while (!race.finished && guard < 60 * 60 * 12) {
      step(race, aiInput(race), STEP);
      guard++;
    }
    return finishRace(race);
  }

  function finishRace(race) {
    var place = placeOf(race);
    race.place = place;
    race.finished = true;
    var clean = race.stats.clean && race.stats.wallHits === 0;
    return {
      place: place,
      fieldSize: race.opponents.length + 1,
      time: race.finishTime || race.elapsed,
      bestLap: race.bestLap,
      stats: race.stats,
      clean: clean,
      laps: race.laps,
      trackId: race.track.def.id,
      mode: race.mode
    };
  }

  /* ---------------- money ---------------- */
  function payoutFor(result, trackDef, difficulty) {
    var field = Math.max(1, result.fieldSize || 1);
    var base = trackDef.reward || 3000;
    var placeMul = [1.6, 1.0, 0.68, 0.46, 0.32, 0.22, 0.16, 0.12, 0.09, 0.07];
    var mul = placeMul[Math.min(result.place - 1, placeMul.length - 1)] || 0.05;
    var diffMul = 0.45 + (difficulty || 2) * 0.19;
    // A real field and a full-distance race pay full. Solo time trials pay
    // nothing; short fields and short races scale down in proportion.
    var fieldFactor = clamp((field - 1) / 5, 0, 1);
    var lapsFactor = clamp((result.laps || trackDef.laps || 1) / (trackDef.laps || 1), 0.34, 1.25);
    var bonus = 0;
    if (result.place === 1) bonus += base * 0.25;
    if (result.clean) bonus += base * 0.2;
    var total = (base * mul * diffMul + bonus) * fieldFactor * lapsFactor;
    return { chrome: Math.round(total), bonus: Math.round(bonus * fieldFactor * lapsFactor), field: field };
  }

  function glowFor(result, difficulty, trackDef, career) {
    if (result.place > 3) return 0;
    if ((result.fieldSize || 1) < 4) return 0; // a podium needs rivals to beat
    if (trackDef && !career && (result.laps || 0) < (trackDef.laps || 0)) return 0; // full distance
    var base = result.place === 1 ? 4 : result.place === 2 ? 2 : 1;
    return Math.max(1, Math.round(base * (0.55 + (difficulty || 2) * 0.15)));
  }

  function weeklySeed(date) {
    var d = date ? new Date(date) : new Date();
    var start = Date.UTC(d.getUTCFullYear(), 0, 1);
    var days = Math.floor((d.getTime() - start) / 86400000);
    return Math.floor(days / 7);
  }

  return {
    SEG_LEN: SEG_LEN, KMH_TO_SEG: KMH_TO_SEG, STEP: STEP,
    clamp: clamp, lerp: lerp, mulberry32: mulberry32, perf: perf,
    buildTrack: buildTrack, createRace: createRace, step: step, aiInput: aiInput,
    simulateRace: simulateRace, finishRace: finishRace, placeOf: placeOf,
    payoutFor: payoutFor, glowFor: glowFor, weeklySeed: weeklySeed,
    trackSegment: trackSegment, rivalPace: rivalPace
  };
});
