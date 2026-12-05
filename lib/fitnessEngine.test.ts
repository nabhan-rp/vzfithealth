import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBmi,
  calculateBmr,
  calculateDailyHydrationMl,
  calculatePaceMetrics,
  calculateTdee,
  calculateWorkoutCalories,
  evaluateOutdoorReadiness,
  formatStopwatchMs,
  parseGpxXml,
  summarizeMeals,
} from './fitnessEngine';
import { formatInteger, formatRelativeTime } from './i18n';
import { OFFICIAL_HEALTH_FEED_SOURCES, parseRssOrAtomXml, sanitizeExternalHttpUrl } from './rssParser';
import { SAMPLE_GPX_TRACK } from './seedData';

test('BMI classifies 23.5 differently between Asia-Pacific (Kemenkes) and WHO Global', () => {
  // 69.5 kg / (1.72m)^2 = 23.49 -> 23.5
  const asia = calculateBmi(69.5, 172, 'asia_pacific');
  const who = calculateBmi(69.5, 172, 'who_global');

  assert.equal(asia.bmi, 23.5);
  assert.equal(asia.category, 'overweight');
  assert.equal(who.bmi, 23.5);
  assert.equal(who.category, 'normal');
  assert.ok(asia.healthyMaxKg < who.healthyMaxKg);
});

test('Mifflin-St Jeor BMR, TDEE, and dynamic hydration scale accurately', () => {
  const bmrMale = calculateBmr(70, 175, 28, 'male');
  const bmrFemale = calculateBmr(60, 162, 28, 'female');
  assert.equal(bmrMale, 1659);
  assert.equal(bmrFemale, 1312);
  assert.equal(calculateTdee(bmrMale, 'moderate'), Math.round(1659 * 1.55));

  const coolHydration = calculateDailyHydrationMl(70, 0, 22, 55);
  const hotWorkoutHydration = calculateDailyHydrationMl(70, 45, 33, 80);
  assert.equal(coolHydration, 2450);
  assert.equal(hotWorkoutHydration, 2450 + 540 + 450);
});

test('MET calorie engine and running pace calculations are exact', () => {
  const runKcal = calculateWorkoutCalories('running', 'moderate', 30, 70);
  assert.equal(runKcal, Math.round(9.8 * 70 * 0.5));

  const pace = calculatePaceMetrics(30, 5);
  assert.equal(pace.paceMinPerKm, '6:00 /km');
  assert.equal(pace.speedKmh, 10);
});

test('GPX XML trackpoint parser computes Haversine distance, elevation gain, and duration', () => {
  const parsed = parseGpxXml(SAMPLE_GPX_TRACK);
  assert.ok(parsed);
  assert.equal(parsed.trackName, 'Senayan Sunrise 5K Loop');
  assert.equal(parsed.pointCount, 7);
  assert.ok(parsed.distanceKm > 2.5 && parsed.distanceKm < 6.0);
  assert.equal(parsed.elevationGainM, 17); // (16-12) + (22-16) + (26-19) = 4 + 6 + 7 = 17m
  assert.equal(parsed.durationMin, 31);
  assert.equal(parseGpxXml('<gpx></gpx>'), null);
});

test('Outdoor workout readiness drops to indoor_recommended under poor AQI and high heat', () => {
  const optimal = evaluateOutdoorReadiness({
    usAqi: 35,
    pm25: 9,
    temperatureC: 24,
    humidityPct: 65,
    uvIndex: 4,
  });
  const poor = evaluateOutdoorReadiness({
    usAqi: 162,
    pm25: 68,
    temperatureC: 35,
    humidityPct: 86,
    uvIndex: 9,
  });

  assert.equal(optimal.level, 'optimal');
  assert.ok(optimal.score >= 85);
  assert.equal(poor.level, 'indoor_recommended');
  assert.ok(poor.score < 45);
  assert.equal(poor.hydrationBonusMl, 450);
});

test('Nusantara meal summarizer aggregates kcal, macros, and VZ Green carbon footprint', () => {
  const summary = summarizeMeals([
    {
      id: '1',
      mealId: 'a',
      nameId: 'A',
      nameEn: 'A',
      caloriesKcal: 340,
      proteinG: 12,
      carbsG: 56,
      fatG: 8,
      carbonKgCo2e: 0.34,
      loggedAt: '2026-12-05T07:00:00Z',
    },
    {
      id: '2',
      mealId: 'b',
      nameId: 'B',
      nameEn: 'B',
      caloriesKcal: 485,
      proteinG: 39,
      carbsG: 54,
      fatG: 11,
      carbonKgCo2e: 1.05,
      loggedAt: '2026-12-05T12:00:00Z',
    },
  ]);

  assert.equal(summary.totalKcal, 825);
  assert.equal(summary.totalProteinG, 51);
  assert.equal(summary.totalCarbonKg, 1.39);
});

test('RSS XML parser decodes entities, strips HTML, and rejects unsafe javascript: URLs', () => {
  const xml = `
    <rss><channel>
      <item>
        <title><![CDATA[Panduan Olahraga &amp; Kesehatan Jantung]]></title>
        <link>javascript:alert(1)</link>
        <description>&lt;p&gt;Rutin berjalan 30 menit sehari.&lt;/p&gt;</description>
        <pubDate>Thu, 04 Dec 2026 08:00:00 GMT</pubDate>
      </item>
    </channel></rss>
  `;
  const source = OFFICIAL_HEALTH_FEED_SOURCES[0];
  const items = parseRssOrAtomXml(xml, source);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Panduan Olahraga & Kesehatan Jantung');
  assert.equal(items[0].summary, 'Rutin berjalan 30 menit sehari.');
  assert.equal(items[0].url, source.portalUrl);
  assert.equal(
    sanitizeExternalHttpUrl('https://tools.cdc.gov/api?m=132608&amp;c=766843', source.portalUrl),
    'https://tools.cdc.gov/api?m=132608&c=766843'
  );
});

test('formatInteger and formatRelativeTime are deterministic regardless of runtime locale/timezone', () => {
  assert.equal(formatInteger(2571, 'id'), '2.571');
  assert.equal(formatInteger(2571, 'en'), '2,571');
  assert.equal(formatInteger(1000000, 'id'), '1.000.000');
  assert.equal(formatRelativeTime('2026-12-04T19:30:00.000Z', 'id'), '5 Des 2026 · 02:30 WIB');
  assert.equal(formatRelativeTime('2026-12-04T19:30:00.000Z', 'en'), '4 Dec 2026 · 19:30 UTC');
});

test('formatStopwatchMs formats zero, sub-hour, multi-hour, and negative values with 3-digit ms', () => {
  assert.deepEqual(formatStopwatchMs(0), { main: '00:00', ms: '000', full: '00:00.000' });
  assert.deepEqual(formatStopwatchMs(-450), { main: '00:00', ms: '000', full: '00:00.000' });
  assert.deepEqual(formatStopwatchMs(65_042), { main: '01:05', ms: '042', full: '01:05.042' });
  assert.deepEqual(formatStopwatchMs(3_723_009), {
    main: '01:02:03',
    ms: '009',
    full: '01:02:03.009',
  });
});
