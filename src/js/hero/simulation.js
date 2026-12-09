/**
 * Reines Simulationsmodell des Energieflusses im Hero.
 *
 * Ein simulierter Tag läuft schneller als die echte Zeit: eine simulierte
 * Stunde entspricht `HOURS_PER_SECOND` Sekunden, ein voller Tag dauert also
 * 96 Sekunden. Das Modell rechnet ausschliesslich mit einfachen
 * JavaScript-Objekten und Zahlen. Es importiert kein Three.js und greift auf
 * keine Umgebung zu, damit es ohne Browser testbar bleibt. Szene und HUD in
 * `scene.js` und `hud.js` lesen nur die hier berechneten Werte.
 */

/** Simulierte Stunden pro Sekunde Echtzeit (ein Tag = 96 s). */
export const HOURS_PER_SECOND = 0.25;

/** Parkposition des E-Autos in Weltkoordinaten. */
export const CAR_PARK_X = 4.5;

/** Schlüssel, die pro Frame weich nachgezogen werden (keine Sprünge im Bild). */
export const SMOOTHED_KEYS = Object.freeze([
  "rain",
  "irr",
  "pv",
  "load",
  "hp",
  "car",
  "charge",
  "dis",
  "exp",
  "imp",
  "direct",
  "base",
  "sunF",
]);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const bump = (h, center, width) => Math.exp(-(((h - center) / width) ** 2));
const easeOut = (x) => 1 - (1 - x) ** 3;

/**
 * Startzustand der Simulation. Alle Felder sind Zahlen bzw. Wahrheitswerte,
 * damit der Zustand direkt weitergegeben und getestet werden kann.
 */
export function createSimulation(overrides = {}) {
  return {
    sunF: 0.8,
    carX: 10,
    parked: false,
    h: 12.8,
    soc: 45,
    tank: 40,
    rain: 0,
    irr: 0,
    pv: 0,
    load: 0,
    hp: 0,
    car: 0,
    charge: 0,
    dis: 0,
    exp: 0,
    imp: 0,
    direct: 0,
    base: 0,
    ...overrides,
  };
}

/** Sonnenfaktor 0…1 für eine Tageszeit (Sonne zwischen 6 und 19 Uhr). */
export function solarFactor(h) {
  return Math.max(0, Math.sin((Math.PI * (h - 6)) / 13));
}

/** Leichte Wolkenbewegung über der Zeit; dämpft den Solarertrag. */
export function cloudFactor(t) {
  return 0.88 + 0.12 * Math.sin(t * 0.9);
}

/** Regenintensität 0…1: Schauer am Nachmittag, Niesel am frühen Morgen. */
export function rainIntensity(h) {
  return Math.min(1, bump(h, 15, 1.0) * 1.3 + 0.8 * bump(h, 3.5, 0.9));
}

/** Solarleistung in kW aus Sonnenstand, Wolken und Regen. */
export function solarPower(sunF, cloud, rain) {
  return 7.2 * sunF ** 1.2 * cloud * (1 - 0.75 * rain);
}

/** Bewässerung: morgens und abends, solange Regenwasser im Tank ist. */
export function irrigationDemand(h, tank) {
  const drySpell = bump(h, 7, 0.8) + bump(h, 19.5, 0.8) > 0.3;
  return drySpell && tank > 4 ? 1 : 0;
}

/** Grundlast des Hauses in kW (Morgen- und Abendspitze). */
export function baseLoad(h) {
  return 0.35 + 0.9 * bump(h, 7.5, 1.2) + 1.1 * bump(h, 19, 1.8);
}

/** Leistungsbedarf der Wärmepumpe in kW. */
export function heatPumpLoad(h) {
  return 0.6 + 0.7 * bump(h, 6, 2.5) + 0.7 * bump(h, 20.5, 2.5);
}

/**
 * Position des E-Autos: Es fährt um 9 Uhr heran, parkt bis 15.5 Uhr am
 * Carport und fährt danach wieder weg.
 */
export function carPosition(h) {
  const carX =
    h < 9
      ? 10
      : h < 9.9
        ? 10 - 5.5 * easeOut((h - 9) / 0.9)
        : h < 15.5
          ? CAR_PARK_X
          : h < 16.4
            ? CAR_PARK_X + 5.5 * easeOut((h - 15.5) / 0.9)
            : 10;
  return { carX, parked: Math.abs(carX - CAR_PARK_X) < 0.05 };
}

/**
 * Leistungsbilanz eines Zeitschritts. Direktverbrauch deckt zuerst die Last,
 * der Überschuss lädt den Speicher (max. 3 kW), ein Defizit entlädt ihn
 * (max. 3 kW). Der Rest wird eingespeist (`exp`) oder aus dem Netz bezogen
 * (`imp`). Es gilt `pv + discharge = load + charge + exp - imp`.
 */
export function energyBalance(pv, load, soc) {
  const direct = Math.min(pv, load);
  const surplus = pv - direct;
  const deficit = load - direct;
  const charge = surplus > 0 && soc < 98 ? Math.min(surplus, 3) : 0;
  const discharge = deficit > 0 && soc > 12 ? Math.min(deficit, 3) : 0;
  return {
    direct,
    charge,
    discharge,
    exp: surplus - charge,
    imp: deficit - discharge,
  };
}

/**
 * Ein Zeitschritt der Simulation. Der übergebene Zustand wird aktualisiert und
 * zurückgegeben; `dt` ist die Echtzeit in Sekunden, `t` die Laufzeit für die
 * Wolkenbewegung.
 */
export function stepSimulation(sim, dt, t) {
  const dh = dt * HOURS_PER_SECOND;
  const h = (sim.h + dh) % 24;

  const sunF = solarFactor(h);
  const rain = rainIntensity(h);
  const pv = solarPower(sunF, cloudFactor(t), rain);

  const irr = irrigationDemand(h, sim.tank);
  const tank = clamp(sim.tank + rain * dh * 30 - irr * dh * 22, 0, 100);

  const base = baseLoad(h);
  const hp = heatPumpLoad(h);
  const { carX, parked } = carPosition(h);
  const car = parked && pv > 3 ? 3.7 : 0;

  const load = base + hp + car;
  const { direct, charge, discharge, exp, imp } = energyBalance(pv, load, sim.soc);
  const soc = clamp(sim.soc + ((charge - discharge) * dh * 100) / 30, 0, 100);

  return Object.assign(sim, {
    h,
    sunF,
    rain,
    irr,
    tank,
    pv,
    base,
    hp,
    carX,
    parked,
    car,
    load,
    direct,
    charge,
    dis: discharge,
    exp,
    imp,
    soc,
  });
}

/**
 * Zieht die Anzeigewerte weich nach, damit Lastsprünge nicht flackern.
 * Zeit, Speicherstand und Tank werden direkt übernommen.
 */
export function smoothSimulation(smooth, sim, dt) {
  const k = Math.min(1, dt * 3);
  for (const key of SMOOTHED_KEYS) {
    smooth[key] += (sim[key] - smooth[key]) * k;
  }
  smooth.soc = sim.soc;
  smooth.tank = sim.tank;
  smooth.h = sim.h;
  return smooth;
}

/** Netzleistung in kW: positiv = Bezug, negativ = Einspeisung. */
export function gridNet(sim) {
  return sim.exp > sim.imp ? -sim.exp : sim.imp;
}

/** Stärke eines Flusses 0…1 aus einer Leistung in kW. */
export function levelOf(kw, max = 4) {
  return kw < 0.05 ? 0 : Math.min(1, 0.25 + kw / max);
}

/** Tageszeit als "HH:MM". */
export function formatTime(h) {
  const hh = Math.floor(h);
  const mm = Math.floor((h % 1) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** Kurzer Name der Tagesphase für das HUD. */
export function dayPhase(h) {
  return h < 5 ? "Nacht" : h < 10 ? "Morgen" : h < 14 ? "Mittag" : h < 18 ? "Nachmittag" : h < 22 ? "Abend" : "Nacht";
}

/**
 * Flussstärken 0…1 für alle Leitungen der Szene, berechnet aus dem aktuellen
 * (geglätteten) Zustand. `t` steuert die ruhige Bewegung der Politik-Flüsse.
 */
export function flowLevels(s, t) {
  return {
    sun: levelOf(s.pv, 7),
    pv: levelOf(s.pv, 7),
    charge: levelOf(s.charge),
    discharge: levelOf(s.dis),
    export: levelOf(s.exp),
    import: levelOf(s.imp),
    house: levelOf(s.base),
    pump: levelOf(s.hp),
    car: levelOf(s.car),
    polHouse: 0.25 + 0.2 * Math.sin(t * 1.3),
    polGrid: 0.2 + 0.2 * Math.sin(t * 1.3 + 2),
    gutter: s.rain > 0.08 && s.tank < 99 ? 0.3 + 0.7 * s.rain : 0,
    irrigate: s.irr > 0.3 ? 0.45 : 0,
  };
}
