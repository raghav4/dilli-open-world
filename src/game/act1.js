// Act 1 of "Ek Aur Chakkar": from the station to stealing the taxi back.
// Everybody here is invented, and so is the company Nazar Parking.
import { clamp, wrap, lerp } from '../core/util.js';
import { makeLook } from '../entities/peds.js';
import { POSE, rgb } from '../entities/human.js';
import { YARD, at, into } from '../world/nazar.js';
import { clock } from './missions.js';
import { rupees } from './hud.js';

export const PLATE = 'DL1TC1994';
const NAVY = [...rgb('#22365e'), 0.95];
export const body = (kind, av, top, bot, o = {}) => ({ ...makeLook(kind), av, scale: 1, hat: null, hatCol: null, top: top && [...rgb(top), 0.94], bot: bot && [...rgb(bot), 0.92], ...o });
// Bhaiya's taxi: slow, and hard to break
export const old = v => { if (v.ustad) return v; v.T = Object.assign(Object.create(v.T), { acc: 3.6, top: 18.5, damageTaken: 0.42 }); v.ustad = true; return v; };
export function act1(M) {
  const G = M.G, T = M.story, W = G.world, N = G.nazar, H = G.hud, A = G.audio, P = () => G.player, PL = W.places, turn = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);

  // ---- the cast. They wait where they belong, and always look the same
  const near = (g, x, z, h = 0) => { const [X, Z] = at(g, x, z); return { x: X, z: Z, h: g.h + h }; }, stand = { x: 181.8, z: -88.6 }, sharma = M.spot(180.8, -88.6), race = M.ring(-1.2), bittu = M.spot(Math.cos(-1.2) * 116, Math.sin(-1.2) * 116), pinky = M.spot(-235.2, 282), front = near(N.cart, 0, 1.15), bay = { x: N.bay.x * 0.978, z: N.bay.z * 0.978 };
  const uniform = { hat: 'cap', hatCol: rgb('#16243f'), top: NAVY, bot: [...rgb('#1c222d'), 0.95] };
  T.cast({
    ramu: { ...near(N.cart, 0.1, -0.78), look: body('man', 'm14', '#e6dcc4', '#6b5540'), st: 'idle', gap: 1.95, fixed: true },
    clerk: { ...near(N.kiosk, 0, -0.2), look: body('man', 'm08', null, null, uniform), st: 'idle', gap: 1.72, fixed: true, booth: true },
    copy: { ...near(N.copy, 0.5, -0.8), look: body('man', 'm08', '#6f86a8', '#38404e'), st: 'phone', gap: 1.75, fixed: true },
    typist: { ...near(N.stamp, 0, -0.78), look: body('man', 'm02', '#8a8f86', '#4a4038'), st: 'sit', gap: 1.8, fixed: true, tall: 1.2 },
    desk: { ...near(N.desk, 0, 0.42), look: body('man', 'm14', null, null, uniform), st: 'idle', gap: 1.6, fixed: true, booth: true },
    sharma: { x: sharma.x + 1.5, z: sharma.z, h: -1.5, look: body('man', 'm03', null, null), st: 'phone', on: () => T.ch === 3 || T.ch > 3 },
    bittu: { ...bittu, h: turn(bittu, race), look: body('man', 'm10', '#5e2730'), st: 'idle', on: () => T.ch >= 4 },
    pinky: { x: pinky.x + 1.5, z: pinky.z, h: -1.5, look: body('woman', 'f05', '#7a2f3a'), st: 'phone', on: () => T.ch >= 5 && !(M.job?.id === 'getaway' && T.gone) },
  });
  const man = id => T.actor(id), talk = (id, name, lines, o) => T.scene({ [name]: man(id) }, lines, o), S_ = 'Sunny', R_ = 'Ramu kaka';

  T.calls = {
    stand: { who: R_, lines: [[R_, 'Sunny beta? This is Ramu, from the chai cart at the taxi stand.'], [S_, 'Kaka! Bhaiya talked about your chai all the time.'], [R_, 'Come to the stand. It is about his taxi. Come now.']], gist: 'Come to the stand. It is about the taxi.' },
    sharma: { who: 'Unknown number', lines: [['Unknown number', 'You were at that window at five o’clock. I was behind you in the line.'], [S_, 'Who is this?'], ['Unknown number', 'Sharma. People add the ji. Come and see me, beta. I know another way into that yard.']], gist: 'Sharma ji. He knows another way into the yard.' },
    bittu: { who: 'Bittu', lines: [['Bittu', 'Ustad’s little brother? Bittu here. I kept that taxi alive for nine years.'], ['Bittu', 'The yard gate has a chain, and Chhotu has the only key to it. He drives their tow truck.'], [S_, 'And he will just give it to me?'], ['Bittu', 'He races on the Inner Circle tonight. He bets anything. Bring something fast.']], gist: 'Chhotu races on the Inner Circle. Bring something fast.' },
    pinky: { who: 'Pinky', lines: [['Pinky', 'You are the one who beat Chhotu. Good. I need a driver.'], [S_, 'I need a taxi.'], ['Pinky', 'I know. I also know where every camera in that yard is looking. Come, we will trade.']], gist: 'She knows where the yard’s cameras look. She wants a driver.' },
    ramu: { who: R_, lines: [[R_, 'The yard is quiet now, beta. The night guards have come.'], [S_, 'Kaka, if I am not back…'], [R_, 'Then I will say I never met you. Go. Keep your head low, and bring him home.']], gist: 'The yard is quiet. Keep your head low.' },
    end: { who: 'Unknown number', lines: [['Unknown number', 'Good evening, Sunny. You left my gate lying on the road.'], [S_, 'You were in his taxi that night.'], ['Unknown number', 'Your brother listened too much. Go home, beta. Your mother has one son left.'], [S_, 'I tore up the ticket.'], ['Unknown number', 'Then happy birthday for Tuesday. I would not make plans for Wednesday.']], gist: 'He was in the taxi that night. “Happy birthday for Tuesday.”' },
  };
  const spend = n => { const k = Math.min(n, G.player.money); G.player.money -= k; A.coin(); H.message(k ? `Paid ${rupees(k)}` : 'He lets it go', 2); };
  // press E a few times to get something old to work
  function* pull(n, text, spot, noise) { let k = 0; while (k < n) { M.goal = { ...spot, r: 1.6 }; const close = Math.hypot(P().x - spot.x, P().z - spot.z) < 2.6 && !P().veh; H.task(text); M.prompt = close ? `[E] ${text}   ${k} of ${n}` : ''; if (close && T.hit('KeyE')) { k++; noise(k / n); yield* M.wait(0.32); } yield; } M.prompt = ''; M.goal = null; }

  // ================================================================ 0. Arrival
  const st = N.station, metro = { x: st.gate.x, z: st.gate.z };
  const arrive = { id: 'arrive', ch: 0, hi: 'एक दिन का काम', name: 'Ek Din Ka Kaam', sub: 'One day’s work', quiet: true, hour: [7.6, 10], rate: 0.25, get at() { return T.step < 2 ? st.start : bay; }, steps: [
    ['the station', function* (S, L, back) {
      if (back) return; H.guide([]); T.card('एक और चक्कर', 'Ek Aur Chakkar', 'One more round', 5.5);
      yield* T.scene({}, [['', 'My big brother phoned every evening at eight. Every evening Bhaiya said the same thing.', { from: [150, 30, -1000], at: [62, 5, -1200], fov: 44, push: 0.10, s: 5.2 }], ['', '“Bas, ek aur chakkar.” Just one more round, then home.', { from: [250, 22, -1060], at: [120, 4, -1160], fov: 42, push: 0.10, s: 4.4 }], ['', 'Three weeks ago, he did not phone. His heart, they told us. He was thirty-four.', { still: true }], [S_, 'One day. Sell his taxi, sign the paper, 9:40 train home.', { still: true }]]);
      H.message('₹500, one key, one return ticket', 4.5);
    }],
    ['the Metro', function* () {
      H.guide([['W A S D', 'walk'], ['Shift', 'run'], ['Mouse', 'look'], ['Space', 'jump, climb'], ['F', 'get in or out'], ['Q', 'phone'], ['N', 'Sunny’s diary'], ['M', 'map'], ['Esc', 'pause and all keys']]);
      const trip = function* () { for (;;) { const p = P(), m = G.metro, far = Math.hypot(p.x, p.z) > 420; if (m.on) { M.goal = null; H.task(m.gate.hub ? 'Rajiv Chowk. Go up to the street by any exit' : m.paid ? 'Follow the passage to the platform, then press E' : 'Go through the ticket gates'); } else { M.goal = far ? { ...metro, r: 2.4 } : { ...bay, r: 2.4 }; H.task(far ? 'Take the Metro. Walk down into New Delhi station' : 'Walk to Bhaiya’s taxi stand on the Inner Circle'); if (!far && Math.hypot(p.x - bay.x, p.z - bay.z) < 9) return true; } yield; } };
      const ring = function* () { while (G.metro.on || Math.hypot(P().x, P().z) > 420) yield; yield* M.wait(3); yield* T.call(R_, T.calls.stand.lines, { gist: T.calls.stand.gist }); };
      yield* M.along(trip(), ring());
    }],
    ['the taxi stand', function* () {
      if (!(yield* M.reach(bay, 'Go to Bhaiya’s taxi stand on the Inner Circle', { r: 2.4, foot: true }))) return false; const r = man('ramu'); G.player.h = turn(G.player, N.bay);
      yield* T.scene({ [R_]: r }, [['', 'The board says taxi stand. The space says something else.', { from: N.view(5.6, 3.2, -5.4), at: [N.bay.x, 0.4, N.bay.z], fov: 46, push: 0.07, s: 4.4 }], [S_, 'Ramu kaka? I am Sunny. Where is Bhaiya’s taxi?', { wide: true }], [R_, 'You have his face, beta. Three weeks he is gone, and I still pour his chai.'], [R_, 'They took the taxi one hour ago. They wash the road at seven. See, it is still dry where he stood.'], ['', '', { from: N.view(3.2, 3.0, 3.6), at: [N.bay.x, 0, N.bay.z], fov: 52, push: 0.08, s: 2.6 }], [R_, 'A tow truck came. NAZAR, written on the door. Nine years he parked in that space.'], [S_, 'I have a buyer at noon, kaka. And a train at 9:40.'], [R_, 'And no breakfast. Sit. Nobody ever found a taxi on an empty stomach.']]);
      T.fact(R_, 'Nine years in the same parking space.'); H.message('Press N for Sunny’s diary', 4);
    }]] };

  // ================================================================ 1. Cutting Chai
  const desks = [[-150, 60], [-60, -150], [120, -110], [165, 50], [60, 165]].map(p => M.spot(...p)), who = [
    ['Office clerk', body('man', 'm08', '#8fb0c9', '#38404e'), 'You are Ustad’s little brother? He drove my mother to hospital at three in the morning. He never started the meter.', 'Drove a sick woman to hospital. Never started the meter.'],
    ['Shop girl', body('woman', 'f07', '#262a31'), 'He used to wait here until my bus came. Every night. He said the taxi was resting.', 'Waited until her bus came, every night.'],
    ['Lily ji', body('suit', 'f06', '#5a7a3a', '#e6c9b4'), 'Sunny! I had no money for the fare, so I sang. He said it was a fair price.', 'She sang instead of paying. He called it a fair price.'],
    ['Accountant', body('man', 'm02', '#4b3550', '#24262b'), 'People forget the driver has ears. Nine years, he heard everything. Not everybody liked that.', 'He heard everything. Not everybody liked that.'],
    ['Newspaper man', body('kurta', 'm15', '#8a9a86'), 'Strange thing. That last night the taxi was parked straight. Your brother never once parked straight.', 'On the last night the taxi was parked straight. Bhaiya never parked straight.']];
  const round = (a, b) => function* (S) {
    let left = S.left ?? 175; S.tips ??= 0; for (let i = a; i < b; i++) { const p = desks[i], c = M.person(p.x + 1.2, p.z, -1.5, who[i][1], 'idle'); if (!(yield* M.reach(p, `Chai ${i + 1} of 5`, { r: 2.6, limit: left, note: 'The chai went cold', slow: true }))) return false; left = M.left + 9; S.tips += 40; c.st = 'talk'; c.h = turn(c, G.player); H.say(who[i][0], who[i][2], 7); T.fact(who[i][0], who[i][3]); setLater(c); } S.left = left;
  };
  const setLater = c => { M.props.push(() => { c.st = 'walk'; c.stay = false; }); };
  const chai = { id: 'chai', ch: 1, hi: 'कटिंग चाय', name: 'Cutting Chai', by: R_, at: front, hour: [9.4, 11.5], rate: 0.5, replay: true, steps: [
    ['the cart', function* () { yield* talk('ramu', R_, T.ch > 1 ? [[R_, 'The morning round again? My knees thank you.'], [R_, 'Five offices, five chais. Hot.']] : [[R_, 'The Nazar office drinks my chai. I will ask them where they took him.'], [R_, 'You take my morning round. Five offices, five chais.'], [S_, 'That is all?'], [R_, 'Hot, beta. Cold chai is an insult. Run!']]); }],
    ['the first chai', round(0, 3)], ['the fourth chai', round(3, 5)],
    ['Ramu kaka’s cart', function* (S) {
      S.pay = 300 + S.tips + Math.round(Math.max(0, S.left)) * 2; S.note = 'with tips'; if (T.ch > 1) return; if (!(yield* M.reach(front, 'Go back to Ramu kaka', { r: 2, foot: true }))) return false;
      yield* talk('ramu', R_, [[R_, 'He is in their yard, off Barakhamba Road. You need a slip, a photocopy, a stamp and a signature.'], [S_, 'Four papers, to get back my own taxi?'], [R_, 'Four counters. They shut at five. Start at their kiosk, just off the Inner Circle.'], [S_, 'Kaka, the newspaper man said the taxi was parked straight that night.'], [R_, '…', { s: 2.2 }], [R_, 'Drink your chai, beta. It is getting cold.']]);
    }]] };

  // ================================================================ 2. Kal Aana
  const SHUT = 17, papers = near(N.kiosk, 0, 1.6), copyAt = near(N.copy, 0.5, 1.1), stampAt = near(N.stamp, 0, 1.05), deskAt = near(N.desk, 0, 2.1), gen = near(N.copy, 1.35, 0.45);
  const rush = () => { G.traffic.rush = 0.97; M.props.push(() => { G.traffic.rush = 0; N.shut(0); }); N.shut(0); M.watch = () => { const left = (SHUT - G.hour) * 60; G.timer = clock(left); N.shut(left < 25 ? 0.6 * (1 - left / 25) : 0); if (left < 10 && left > 0 && Math.ceil(left) !== Math.ceil(left + M.dt)) A.tick(); if (left <= 0) { N.shut(1); A.crash?.(6, 12); M.fail('The shutter came down. Kal aana.'); } }; };
  const go = function* (p, text, o) { rush(); const r = yield* M.reach(p, text, { r: 1.9, foot: true, ...o }); if (r) { M.watch = null; } return r; };
  const kal = { id: 'kal', ch: 2, hi: 'कल आना', name: 'Kal Aana', sub: 'Come tomorrow', at: papers, hour: [12.45, 12.55], steps: [
    ['the slip', function* () {
      yield* talk('clerk', 'Clerk', [['Clerk', 'Name. Father’s name. Vehicle number.'], [S_, 'Sunny. DL 1T C 1994. You towed it this morning.'], ['Clerk', 'Twenty rupees. Slip, photocopy, stamp, signature. In that order.'], [S_, 'Where do I get the photocopy?'], ['Clerk', 'Not my department. The yard counter shuts at five.']]); spend(20);
    }],
    ['the photocopy', function* () {
      if (!(yield* go(copyAt, 'Get the slip photocopied before five'))) return false; yield* talk('copy', 'Copy man', [[S_, 'One photocopy.'], ['Copy man', 'No light.'], [S_, 'When will it come back?'], ['Copy man', 'When it comes back. Or you can pull the generator.']]); rush();
      yield* pull(5, 'Pull the starter cord', gen, k => { A.burst({ t: 0.28, f: 240 + k * 160, to: 90, Q: 0.8, g: 0.8 }); if (k === 1) { A.burst({ t: 1.1, f: 130, to: 150, type: 'lowpass', g: 0.9 }); A.ok(); } }); if (!M.run) return false; M.watch = null; A.burst({ t: 0.9, f: 900, to: 1700, Q: 3, g: 0.2 });
      N.paper.visible = true; yield* talk('copy', 'Copy man', [['Copy man', 'Two rupees. Next!', { s: 2 }]]); spend(2);
    }, { latest: 12.8 }],
    ['the stamp', function* () {
      N.paper.visible = true; if (!(yield* go(stampAt, 'Get the photocopy stamped at the typist’s table'))) return false;
      yield* talk('typist', 'Typist', [['Typist', 'Stamp is fifty rupees. Whose vehicle?'], [S_, 'My brother’s. A taxi. DL 1T C 1994.'], ['Typist', '…Ustad?', { s: 1.8 }], ['Typist', 'Forty. And tell nobody I gave a discount.']]); A.thud(); spend(40);
    }, { latest: 13.8 }],
    ['the yard counter', function* () {
      N.paper.visible = true; if (!(yield* go(deskAt, 'Take the papers to the counter at the tow yard'))) return false;
      yield* talk('desk', 'Counter man', [['Counter man', 'Slip.'], [S_, 'Here.'], ['Counter man', 'This is a photocopy.'], [S_, 'You people asked for a photocopy!'], ['Counter man', 'With the original. Where is the original?'], ['', 'It is still lying on the glass of the photocopier.', { from: N.glass(), at: N.glassAt(), fov: 38, push: 0.12, s: 3.6 }]]);
    }, { latest: 14.3 }],
    ['the original slip', function* () {
      N.paper.visible = true; if (!(yield* go(copyAt, 'Run back for the original slip'))) return false; N.paper.visible = false;
      yield* talk('copy', 'Copy man', [['Copy man', 'This? I was about to wrap pakoras in it.', { s: 3 }]]);
    }, { latest: 14.75 }],
    ['the last counter', function* () {
      if (!(yield* go(deskAt, 'Back to the tow yard before the shutter comes down'))) return false; N.shut(0);
      yield* talk('desk', 'Counter man', [['Counter man', 'Slip. Photocopy. Stamp. Signature. Very good.'], ['Counter man', 'Amount due, ₹18,500. Towing, parking, and parking while being towed.'], [S_, 'The buyer is paying me less than that!'], ['Counter man', 'Then it goes for auction.'], ['Counter man', 'Kal aana.', { s: 1.8, act: () => { N.shut(1); A.crash(5, 10); A.burst({ t: 0.5, f: 700, to: 200, Q: 0.7, g: 0.7 }); } }], ['', 'He is right there, behind the wire.', { from: N.wire(), at: [N.slot.x, 0.7, N.slot.z], fov: 11, push: 0.08, s: 3.8 }]]);
    }, { latest: 15.6 }]], after: () => T.later('sharma', 6) };

  // ================================================================ 3. The Parcel
  const boy = M.spot(PL.statesman[0] - 26, PL.statesman[1] - 14), buyer = M.spot(PL.palika[0], PL.palika[1] - 24);
  const parcel = { id: 'parcel', ch: 3, hi: 'पार्सल', name: 'The Parcel', by: 'Sharma ji', at: sharma, hour: [16.9, 18.4], rate: 0.3, replay: true, pay: 1500, steps: [
    ['Sharma ji', function* () { yield* talk('sharma', 'Sharma ji', T.ch > 3 ? [['Sharma ji', 'Another packet, beta. Same corner, same rule.'], ['Sharma ji', 'Do not open it.']] : [['Sharma ji', 'Eighteen thousand five hundred. They charge what they like, no?'], [S_, 'You said there is another way in.'], ['Sharma ji', 'There is always another way in. First, a small packet, from the corner by Statesman House.'], [S_, 'What is in it?'], ['Sharma ji', 'A packet. Take any vehicle. Do not open it.']]); }],
    ['the packet', function* () { if (!(yield* M.reach(boy, 'Go to the corner by Statesman House, on Barakhamba Road', { r: 3.4 }))) return false; const m = M.person(boy.x + 1.6, boy.z + 0.6, -1.8, 'man', 'phone'); yield* M.say('Office boy', 'Here. And you did not see me.'); m.st = 'walk'; m.stay = false; yield* M.wait(1.2); }],
    ['losing the police', function* () { G.police.set(2); yield* M.along((function* () { while (G.police.stars) { H.task('Lose the police'); M.goal = null; yield; } return true; })(), T.call('Sharma ji', [['Sharma ji', 'Somebody talked! Lose the police first, then take it to Palika.'], [S_, 'What is in this box?'], ['Sharma ji', 'Drive, beta. Drive.']], { ring: 2.5 })); }],
    ['Palika Bazaar', function* (S) {
      if (!(yield* M.reach(buyer, 'Take the packet to Palika Bazaar', { r: 2.6, foot: true, limit: 240, note: 'The buyer left' }))) return false; const b = M.person(buyer.x, buyer.z + 1.6, 3.1, body('man', 'm02', '#a58a5c', '#38404e'), 'idle');
      yield* T.scene({ Buyer: b }, [['Buyer', 'Finally! The best samosa masala in Dilli.'], [S_, 'Masala? I had the police behind me for masala?'], ['Buyer', 'Three shops want this recipe. What did you think it was?'], ...(T.ch > 3 ? [] : [['Buyer', 'Wait. This is for you, under the packet.'], ['', 'A brass key. The tag says NAZAR, YARD, SMALL LOCK.', { wide: true }], ['Buyer', 'Sharma ji says the lock is the easy part. The chain is somebody else’s problem.']])]); T.fact('Sharma ji', 'Pays in keys, not in answers.');
    }]], after: () => T.later('bittu', 7) };

  // ================================================================ 4. Inner Circle Sprint
  const sprint = { id: 'race', ch: 4, hi: 'इनर सर्कल', name: 'Inner Circle Sprint', by: 'Bittu', at: race, veh: true, hour: [18.2, 20], rate: 0.2, replay: true, steps: [
    ['the start line', function* () {
      const v = P().veh; if (!v) return; v.vx = v.vz = 0; const b = man('bittu'), s = Math.sin(v.h), c = Math.cos(v.h), q = { x: v.x - c * (v.T.W / 2 + 0.95) + s * 0.5, z: v.z + s * (v.T.W / 2 + 0.95) + c * 0.5 }; Object.assign(b, { x: q.x, z: q.z, h: turn(q, v) }); const face = { from: [v.x - c * 0.1 + s * 2.4, 1.75, v.z + s * 0.1 + c * 2.4], at: [q.x, 1.62, q.z], fov: 40 };
      yield* T.scene({ Bittu: b }, (T.ch > 4 ? [['Bittu', 'Back again? Three laps, clockwise.']] : [['Bittu', 'Three laps, clockwise. Three drivers. The blue one is Chhotu.'], ['Bittu', 'By day he drives Nazar’s tow truck. He took your brother’s taxi this morning.'], ['Bittu', 'The loser does one thing for the winner. That is the rule here.'], [S_, 'Then tonight he forgets to lock a gate.']]).map(l => [l[0], l[1], face]), { veh: true, stay: true, lift: 1.5 }); T.home('bittu');
    }],
    ['the race', function* (S) {
      const me = P().veh; if (!me) { M.stop(); return false; } const o0 = M.ring(-1.2); if (Math.hypot(me.x - o0.x, me.z - o0.z) > 3 || Math.abs(wrap(me.h - Math.atan2(-Math.sin(-1.2), Math.cos(-1.2)))) > 0.5) { me.x = o0.x; me.z = o0.z; me.h = Math.atan2(-Math.sin(-1.2), Math.cos(-1.2)); G.rig.yaw = me.h; G.rig.first = true; } me.vx = me.vz = me.w = 0; const T0 = me.T; me.T = Object.assign(Object.create(T0), { damageTaken: (T0.damageTaken ?? 1) * 0.5 }); M.props.push(() => { me.T = T0; }); // a race is a scrape, not a demolition
      const col = ['#b3202c', '#e0a81c', '#1f4e9c'], R = [0, 1, 2].map(i => { const a = -1.2 - 0.055 * (i + 1) - 0.03, o = M.ring(a, i % 2 ? 2.4 : -2.2), v = M.car(['swift', 'baleno', 'dzire'][i], o.x, o.z, Math.atan2(-Math.sin(a), Math.cos(a)), col[i]); v.driver = i === 2 ? body('man', 'm08', null, null, { top: NAVY }) : makeLook('man'); v.ai = { k: 'race' }; v.pace = 16.4 + i * 1.3; v.line = i % 2 ? 2.2 : -2.0; v.prog = -0.02; return v; });
      for (const v of G.fleet.live) if (v !== me && !R.includes(v) && !v.keep && [me, ...R].some(q => Math.hypot(q.x - v.x, q.z - v.z) < 6)) v.x += 1e4; G.fleet.live = G.fleet.live.filter(v => v.x < 5e3);
      G.traffic.target = 14; M.props.push(() => { G.traffic.target = G.traffic.base; for (const v of R) { v.ai = null; v.driver = null; v.keep = false; } });
      for (const n of ['3', '2', '1']) { H.message(n, 0.9); A.tick(); for (let t = 0; t < 1; t += M.dt) { me.vx *= 0.2; me.vz *= 0.2; yield; } } H.message('GO!', 1.2); A.ok(); for (const v of R) v.last = Math.atan2(v.z, v.x);
      let k = 0, t = 0, out = 0, truck = null; const n = 8, LAPS = 3, TA = 1.0;
      for (;;) { t += M.dt; if (P().veh !== me) { out += M.dt; H.task('Get back in your vehicle'); if (out > 12) { M.fail('You left the race'); return false; } } else out = 0; if (me.hp <= 0) { M.fail('Your vehicle is finished'); return false; }
        for (const v of R) { const a = Math.atan2(v.z, v.x); v.prog += wrap(a - v.last) / (Math.PI * 2); v.last = a; const by = truck && wrap(TA - a) > -0.06 && wrap(TA - a) < 0.42, L = (7 + v.speed * 0.55) / M.R, q = M.ring(a + L, by ? -4.4 : v.line), e = wrap(Math.atan2(q.x - v.x, q.z - v.z) - v.h), gap = k / n - v.prog, want = v.prog > LAPS ? 4 : v.pace + clamp(gap * 18, -3.5, 4.5); v.steer = clamp(e * 2.2 / (v.T.steer * lerp(1, 0.17, clamp(v.speed / 27))), -1, 1); if (v.speed < 0.7 && t > 3) { v.jam = (v.jam || 0) + M.dt; if (v.jam > 1.5) { v.back = 1.2; v.jam = 0; v.line = -v.line; } } if (v.back > 0) { v.back -= M.dt; v.thr = -1; v.steer *= -1; } else v.thr = clamp((want - v.fwd) * 0.7, -1, 1); }
        const c = M.ring(-1.2 + (k + 1) / n * Math.PI * 2); M.goal = { ...c, r: 6, race: true }; if (Math.hypot(P().x - c.x, P().z - c.z) < 11) { k++; A.coin(); if (k === n * 2) { const o = M.ring(TA, 4.4); truck = M.car('truck', o.x, o.z, Math.atan2(Math.cos(TA), Math.sin(TA)), '#e9ae12'); truck.hazard = true; H.say('Bittu', 'He has called his truck! It is parked across the road. Keep to the park side!', 5); } }
        const pos = 1 + R.filter(v => v.prog > k / n + 0.021).length; H.task(`Lap ${Math.min(LAPS, Math.floor(k / n) + 1)} of ${LAPS}   Position ${pos} of 4`); G.timer = clock(t);
        if (k >= n * LAPS) { const place = 1 + R.filter(v => v.prog >= LAPS).length; me.hp = Math.max(me.hp, 30); if (place > 1) { M.fail(`You finished ${['', '', 'second', 'third', 'last'][place]}`); return false; } S.pay = 1000 + Math.max(0, 150 - t | 0) * 10; S.note = 'First place'; G.timer = ''; M.goal = null; H.task(''); break; } yield; }
      if (T.ch > 4) return; yield* M.wait(1); yield* M.say('Chhotu', 'Nobody beats me on this circle. Nobody.'); yield* M.say('Chhotu', 'Fine. Tonight the chain on the gate will only look locked. The cameras are your problem.');
    }]], after: () => T.later('pinky', 7) };

  // ================================================================ 5. Lose the Sirens
  const drop = M.spot(PL.baoli[0], PL.baoli[1] - 36, true), getIn = function* (v, text) { while (P().veh !== v || P().st !== 'drive') { M.goal = { x: v.x, z: v.z, r: 2.6 }; H.task(text); if (v.hp <= 0) { M.fail('The SUV was wrecked'); return false; } yield; } M.goal = null; return true; };
  const siren = { id: 'getaway', ch: 5, hi: 'सायरन', name: 'Lose the Sirens', by: 'Pinky', at: pinky, hour: [19.3, 21], rate: 0.25, replay: true, steps: [
    ['Pinky', function* () { yield* talk('pinky', 'Pinky', T.ch > 5 ? [['Pinky', 'She got it back. Take it again. She enjoys it, I think.']] : [['Pinky', 'Your brother drove me home once, at two in the morning. He never asked one question.'], ['Pinky', 'So I will tell you about the yard. After you bring me a car.'], [S_, 'Whose car?'], ['Pinky', 'Somebody who can afford another. Black Creta, by the kerb. Bring it to the lane by Agrasen ki Baoli, in one piece.']], { lift: 1.7 }); }],
    ['the black Creta', function* (S, L) { const r = M.spot(pinky.x, pinky.z, true), o = {}, v = L.v = M.car('creta', r.x, r.z, 0, '#101114'); W.roadGrad(r.x, r.z, o); v.h = Math.atan2(-o.z, o.x); if (!(yield* getIn(v, 'Get in the black Creta'))) return false; }],
    ['the sirens', function* (S, L) {
      const v = L.v; T.gone = true; M.props.push(() => { T.gone = false; }); G.police.set(3); let lost = false;
      const run = function* () { while (G.police.stars) { M.goal = P().veh === v ? null : { x: v.x, z: v.z, r: 2.6 }; H.task(P().veh === v ? 'Lose the police. Stay away from cameras' : 'Get back in the Creta'); if (v.hp <= 0) { M.fail('The Creta was wrecked'); lost = true; return false; } yield; } return true; };
      yield* M.along(run(), T.call('Pinky', [['Pinky', 'One small thing. It belongs to a police inspector.'], [S_, 'You are telling me this now?']], { ring: 1.6 })); if (lost) return false;
    }],
    ['the drop', function* (S, L) {
      const v = L.v, ring = function* () { if (T.ch > 5) return; yield* M.wait(4); yield* T.call('Unknown number', [['Unknown number', 'Do not hang up. You are sitting in my car.'], [S_, '…', { s: 1.4 }], ['Inspector Meera', 'Inspector Meera. I never forget a car, and I never forget a driver.'], ['Inspector Meera', 'Do not scratch it.']], { ring: 6, gist: 'Inspector Meera. “Do not scratch it.”' }); };
      if (!(yield* M.along(M.reach(drop, 'Park the Creta in the lane by Agrasen ki Baoli', { veh: v, slow: true, r: 4 }), ring()))) return false; S.pay = 1200 + Math.round(v.hp) * 10; S.note = `with the Creta at ${Math.round(v.hp)}%`; if (T.ch > 5) return;
      P().leave(true); yield; const q = M.spot(v.x, v.z), p = M.person(q.x, q.z, 0, T.look('pinky'), 'idle'); yield* T.scene({ Pinky: p }, [['Pinky', 'Nice. Now, the yard. Three cameras, and they swing like table fans. Two guards, who walk in squares.'], ['Pinky', 'Stay out of the light on the ground. Behind a parked car, bent low, nobody sees you.'], ['Pinky', 'And that taxi is slow. Do not race anybody. Take the lanes that have no cameras.'], [S_, 'She phoned me. The inspector.'], ['Pinky', 'Then she likes you. Go.']], { lift: 1.5 }); T.fact('Pinky', 'He drove her home at two in the morning, and never asked.');
    }]], after: () => T.later('ramu', 7) };

  // ================================================================ 6. Kaali Peeli
  const G_ = (x, z) => { const [X, Z] = at(YARD, x, z); return { x: X, z: Z }; }, outside = G_(-6.4, 17.6);
  const beats = [[[-17.5, 3.4], [3.1, 3.4], [3.1, -5.3], [-17.5, -5.3]], [[3.4, 10.6], [12.8, 9.6], [12.8, -4.6], [12.8, 9.6]]];
  const guards = L => { L.guards = beats.map((B, i) => { const s = G_(...B[i ? 1 : 2]), p = M.person(s.x, s.z, YARD.h, body('man', 'm14', null, null, uniform), 'idle', { hp: 200 }); let k = i ? 2 : 3, rest = 0; p.ctl = (p, dt) => { const Q = P(), T_ = performance.now() / 1000 + p.seed; if (p.st === 'fall' || p.st === 'down') return; if (L.alarm) { const d = Math.hypot(Q.x - p.x, Q.z - p.z); if (d > 1.5 && N.inYard(p.x, p.z, 6)) G.peds.move(p, turn(p, Q), 4.3, dt); else { p.h = turn(p, Q); POSE.talk(p.pose, T_ * 1.6, 0.2); } return; } if (L.look > 0.45 && !rest) { p.h += wrap(turn(p, Q) - p.h) * Math.min(1, dt * 1.4); POSE.idle(p.pose, T_, 0.1); return; } if (rest > 0) { rest = Math.max(0, rest - dt); p.h += Math.sin(T_ * 1.3) * dt * 0.7; POSE.idle(p.pose, T_, 0.1); return; } const c = G_(...B[k]); if (Math.hypot(c.x - p.x, c.z - p.z) < 0.7 || p.block > 1.2) { k = (k + 1) % B.length; p.block = 0; rest = 1.4 + Math.random() * 1.2; } else G.peds.move(p, turn(p, c), 1.25, dt); }; N.guard(p); return p; }); };
  const night = (L, sneak) => { N.gate(1, true); if (sneak) N.watch(true); guards(L); G.police.off = true; T.was = true; M.props.push(() => { N.watch(false); G.police.off = false; T.was = false; T.eye(null); }); };
  const taxiGone = v => { if (v.hp > 0) return false; M.fail('Bhaiya’s taxi was wrecked'); return true; };
  const kaali = { id: 'kaali', ch: 6, hi: 'काली पीली', name: 'Kaali Peeli', sub: 'Black and yellow', at: outside, hour: [20.3, 20.7], rate: 0.08, steps: [
    ['the yard gate', function* (S, L) {
      N.ustad('yard'); night(L, true); L.look = 0; M.props.push(() => { if (M.G.player.veh?.ustad) return; N.gate(0, true); }); H.say(S_, 'Chhotu kept his word. The gate is open a hand’s width.', 4.5); let shut = 0;
      for (;;) { const p = P(), v = p.veh, k = N.sight(p), wasIn = N.inYard(p.x, p.z, 0.5); L.look = clamp(L.look + (k > 0 ? k * (p.speed > 3 ? 1.6 : p.low ? 0.75 : 1.05) : -0.32) * M.dt); if (k > 0) L.by = N.by; if (wasIn && p.speed > 4.6) for (const g of L.guards) if (Math.hypot(g.x - p.x, g.z - p.z) < 9) { L.look = clamp(L.look + 0.5 * M.dt); L.by = 'A guard'; } T.eye(wasIn || L.look > 0 ? L.look : null, L.look > 0.45 ? 'Somebody is looking' : p.low ? 'Hidden' : 'Quiet');
        if (L.look >= 1) { for (const w of [0, 0.22, 0.44]) A.tone(2350, 0.16, 0.10, 'square', 2500, w); M.fail(`${L.by || 'Somebody'} saw you`); return false; }
        if (v?.pl?.text === PLATE && p.st !== 'foot') { L.v = old(v); break; } const near_ = Math.hypot(p.x - N.slot.x, p.z - N.slot.z) < 4; M.goal = wasIn ? { x: N.slot.x, z: N.slot.z, r: 1.8 } : { ...G_(-2.5, 13.6), r: 0.9 }; H.task(wasIn ? near_ ? 'Get in Bhaiya’s taxi' : 'Reach Bhaiya’s taxi. X to bend low, stay out of the light' : 'Slip in through the gap in the gate'); if (Math.hypot(p.x - YARD.x, p.z - YARD.z) > 160) { shut += M.dt; H.task('Go back to the tow yard'); if (shut > 25) { M.fail('You walked away'); return false; } } else shut = 0; yield; }
      while (P().st !== 'drive') yield;
    }],
    ['the taxi', function* (S, L, back) {
      if (back) { N.ustad(null); night(L, false); old(L.v); } N.watch(false); T.eye(null); const v = L.v, T0 = v.T; v.keep = true; M.goal = { ...G_(0, 13.5), r: 3 }; H.task('Bhaiya’s key still fits'); v.T = Object.assign(Object.create(T0), { acc: 0 });
      for (const [f, s] of [[95, 0.7], [105, 0.8], [120, 0.5]]) { A.burst({ t: s, f, to: f * 0.8, type: 'lowpass', g: 1.1 }); for (let i = 0; i < 5; i++) A.tone(f, 0.07, 0.10, 'sawtooth', f * 0.9, i * 0.13); yield* M.wait(s + 0.25); } A.burst({ t: 0.8, f: 210, to: 90, type: 'lowpass', g: 1.3 }); v.T = T0; L.alarm = true; H.say('Guard', 'Oye! Who is there? Who started that car?', 3.5); for (const w of [0, 0.25]) A.tone(2350, 0.18, 0.09, 'square', 2500, w); let t = 0;
      for (;;) { t += M.dt; if (taxiGone(v)) return false; const inIt = P().veh === v, [a, b] = into(YARD, v.x, v.z); M.goal = inIt ? { ...G_(0, 13.5), r: 3 } : { x: v.x, z: v.z, r: 2 }; H.task(inIt ? 'Drive out through the gate' : 'Get back in the taxi'); if (!inIt && L.guards.some(g => Math.hypot(g.x - P().x, g.z - P().z) < 1.4)) { M.fail('The guards caught you'); return false; } if (N.open !== 2 && Math.abs(a) < 2.9 && b > 10.3 && b < 13.5 && v.speed > 1) { N.gate(2); A.crash(14, 2); A.burst({ t: 1.2, f: 500, to: 90, Q: 0.5, g: 1 }); G.rig.kick(0.8); G.fx.sparks(...at(YARD, 0, 13.5), 18); v.vx *= 0.7; v.vz *= 0.7; v.damage(5, 1); } if (b > 17 || !N.inYard(v.x, v.z, 3.5)) break; if (t > 40) { M.fail('The guards shut you in'); return false; } yield; }
    }],
    ['the lanes', function* (S, L, back) {
      if (back) { N.ustad(null); N.gate(2); old(L.v); } G.police.off = false; T.was = false; const v = L.v; v.keep = true; L.alarm = false; G.police.set(2); G.police.cool = 5; G.police.easy = true; M.props.push(() => { G.police.easy = false; }); H.say(S_, 'Sixty, on a good day, Bhaiya used to say. This is not a good day.', 5); M.props.push(() => { N.gate(0, true); });
      let t = 0; while (G.police.stars) { t += M.dt; if (taxiGone(v)) return false; const cap = t > 70 ? 1 : 2; /* an old taxi cannot outrun a whole police station */ if (G.police.stars > cap) { const u = G.police.unseen; if (cap === 1 && !L.told) { L.told = true; H.say('Police radio', 'Black and yellow taxi? Sir, there are four hundred of them.', 4.5); } G.police.set(cap); G.police.unseen = u; } const inIt = P().veh === v; M.goal = inIt ? null : { x: v.x, z: v.z, r: 2 }; H.task(inIt ? 'Lose the police. Use the lanes that have no cameras' : 'Get back in Bhaiya’s taxi'); yield; }
    }],
    ['the drive home', function* (S, L, back) { if (back) { N.ustad(null); old(L.v); } if (!(yield* M.reach({ x: N.bay.x, z: N.bay.z }, 'Bring the taxi home to the stand', { veh: L.v, slow: true, r: 2.8 }))) return false; }],
    ['the notebook', function* (S, L) {
      yield* T.black(true, 0.9); G.police.clear(); const v = L.v || P().veh; if (P().veh) P().leave(true); if (v) G.fleet.remove(v); G.hour = 21.4; G.place(front.x, front.z, front.h + Math.PI); G.populate(); N.ustad('stand'); G.sky.set(G.hour, true); const r = man('ramu'), taxi = { from: N.view(1.95, 1.5, 0.75), at: N.view(0, 0.72, 0.3), fov: 44, push: 0.12 }, stay = s => ({ from: N.view(3.0, 1.6, -1.2), at: [N.bay.x, 0.95, N.bay.z], fov: 34, push: 0.03, s }), page = (n, s) => ({ ...stay(s), act: () => T.pages(2, n) }); yield* T.black(false, 0.4);
      yield* T.scene({ [R_]: r }, [[R_, 'Older than you, this taxi, and he still coughs on the left side.'], [S_, 'The buyer will come tomorrow, kaka. He can take it from you.'], ['', 'There is something under the driver’s seat.', taxi], ['', 'His notebook. One line for every ride.', page(3, 5.5)], ['', 'Who, where, how much. Mostly how little.', page(5, 5.5)], [R_, 'He wrote in it after every chakkar.', { act: () => T.pages(0) }], ['', 'And then the last page.', page(7, 4)], [S_, '“9:40 pm. Barakhamba. One passenger. No fare.”', page(8, 6)], [S_, 'That is the night he died.', stay(3)], [S_, 'Kaka. This last line is not his handwriting.', stay(4.6)], [R_, '…', { s: 2.4, act: () => T.pages(0) }], [R_, 'A heart attack, they said. At thirty-four. But I saw the taxi that night, beta. Somebody else had parked it.'], [S_, 'He killed my brother. Then he sat in his seat, and wrote him down like a fare.'], [R_, 'Do not say it aloud. They own the cameras, the yard, half the road. Take your train, and live.']], { hold: true });
      const ink = T.stub(true); const p0 = P(), side = (a, s, y) => [p0.x + Math.sin(p0.h) * a + Math.cos(p0.h) * s, y, p0.z + Math.cos(p0.h) * a - Math.sin(p0.h) * s], shot = { from: side(-0.35, 2.3, 1.62), at: side(-0.72, 0, 1.42), fov: 38 }; M.prompt = '[E] Tear up the ticket'; H.say('', '', 0); T.mute = false; G.input.hit.clear(); for (let t = 0; ; t += M.dt) { P().speed = 0; if (t > 0.6 && T.hit('KeyE')) break; if (t > 45) break; T.view = T.frame(P(), null, shot); T.view.t = t; yield; } M.prompt = ''; T.mute = true; ink.classList.add('torn'); A.burst({ t: 0.35, f: 3200, to: 1100, Q: 0.6, g: 0.5 }); yield* M.wait(1.5); T.stub(false); T.fact(R_, 'Somebody else parked the taxi that night.');
      yield* T.scene({ [R_]: r }, [[S_, 'The man in the back seat. And everybody who helped him. One by one.'], [R_, 'And then you will go home?'], [S_, 'Bas, kaka. Ek aur chakkar.', { s: 3.4 }], ['', '', { from: N.view(6.5, 3.4, -7), at: [N.bay.x, 1.2, N.bay.z], fov: 46, push: 0.12, s: 3.2 }]]); T.card('एक और चक्कर', 'End of Act 1', 'Bhaiya’s taxi is yours. Press N for his notebook', 7);
    }, { latest: 21.2 }]], still: true, after: () => { N.ustad('stand'); N.gate(0, true); T.later('end', 14); } };

  // ================================================================ the joke ending: take the train, any night before the taxi is back
  const train = { id: 'train', name: 'the 9:40 train', get at() { return st.start; }, quiet: true, still: true, hi: '', when: () => T.ch > 0 && T.ch < 7 && G.hour > 20.8 && G.hour < 21.68, tip: '[E] Take the 9:40 train home', steps: [
    ['the train', function* () { yield* T.black(true, 1); A.radio?.(false); yield* T.roll(); G.hour = 7.9; G.place(front.x, front.z, front.h + Math.PI); G.populate(); G.sky.set(G.hour, true); yield* T.black(false, 0.5); H.message('One more round, then', 3.5); }]] };

  return [arrive, chai, kal, parcel, sprint, siren, kaali, train];
}
