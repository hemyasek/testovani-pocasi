import test from "node:test";
import assert from "node:assert/strict";

import {
  findClosestRadarFrameIndex,
  getRadarTimelineAvailability,
  getRadarTimelineTargetEpoch,
  getHeatLineStyle,
  getAqiBand,
  getWindDirectionLabel,
  formatRadarNowLabel,
  pickNextHours,
  shouldRenderRadarLayer,
  weatherCodeToText,
} from "../src/weather-utils.mjs";

test("weatherCodeToText maps common Open-Meteo weather codes to Czech labels", () => {
  assert.equal(weatherCodeToText(0), "Jasno");
  assert.equal(weatherCodeToText(61), "Déšť");
  assert.equal(weatherCodeToText(95), "Bouřka");
  assert.equal(weatherCodeToText(999), "Neznámý stav");
});

test("getAqiBand returns practical European AQI quality bands", () => {
  assert.deepEqual(getAqiBand(18), { label: "Dobrá", tone: "good" });
  assert.deepEqual(getAqiBand(64), { label: "Zhoršená", tone: "moderate" });
  assert.deepEqual(getAqiBand(126), { label: "Špatná", tone: "poor" });
});

test("getWindDirectionLabel converts degrees to Czech compass labels", () => {
  assert.equal(getWindDirectionLabel(0), "S");
  assert.equal(getWindDirectionLabel(90), "V");
  assert.equal(getWindDirectionLabel(225), "JZ");
  assert.equal(getWindDirectionLabel(null), "--");
});

test("pickNextHours starts from the requested time and returns the requested count", () => {
  const hourly = {
    time: [
      "2026-06-29T08:00",
      "2026-06-29T09:00",
      "2026-06-29T10:00",
      "2026-06-29T11:00",
    ],
    temperature_2m: [18, 19, 21, 22],
    weather_code: [3, 51, 61, 0],
  };

  assert.deepEqual(pickNextHours(hourly, "2026-06-29T09:15", 2), [
    { time: "2026-06-29T10:00", temperature_2m: 21, weather_code: 61 },
    { time: "2026-06-29T11:00", temperature_2m: 22, weather_code: 0 },
  ]);
});

test("shouldRenderRadarLayer depends only on the real radar layer toggle", () => {
  assert.equal(shouldRenderRadarLayer({ radar: true }), true);
  assert.equal(shouldRenderRadarLayer({ radar: false }), false);
});

test("getHeatLineStyle makes hotter days longer and redder", () => {
  assert.deepEqual(getHeatLineStyle(20), { width: 43, tone: "orange", color: "#f59e0b" });
  assert.deepEqual(getHeatLineStyle(33), { width: 89, tone: "red", color: "#ef4444" });
  assert.ok(getHeatLineStyle(33).width > getHeatLineStyle(20).width);
});

test("formatRadarNowLabel uses the real current clock time instead of a radar frame timestamp", () => {
  assert.equal(formatRadarNowLabel(new Date("2026-06-29T02:30:00+02:00")), "02:30");
});

test("getRadarTimelineTargetEpoch keeps current time fixed in the middle of a +/- 90 minute axis", () => {
  const now = new Date("2026-06-29T02:30:00+02:00");
  const nowEpoch = now.getTime() / 1000;

  assert.equal(getRadarTimelineTargetEpoch(0, now), nowEpoch - 90 * 60);
  assert.equal(getRadarTimelineTargetEpoch(90, now), nowEpoch);
  assert.equal(getRadarTimelineTargetEpoch(180, now), nowEpoch + 90 * 60);
});

test("findClosestRadarFrameIndex selects the radar frame nearest to the requested timeline time", () => {
  const frames = [{ time: 100 }, { time: 160 }, { time: 260 }];

  assert.equal(findClosestRadarFrameIndex(frames, 170), 1);
  assert.equal(findClosestRadarFrameIndex(frames, 250), 2);
});

test("getRadarTimelineAvailability does not expose future controls when no future radar frames exist", () => {
  const now = new Date("2026-06-29T20:00:00+02:00");
  const nowEpoch = now.getTime() / 1000;
  const frames = [
    { time: nowEpoch - 30 * 60 },
    { time: nowEpoch - 10 * 60 },
  ];

  assert.deepEqual(getRadarTimelineAvailability(frames, now), {
    availableMaxValue: 90,
    availablePosition: 50,
    futureMinutes: 0,
    hasFuture: false,
  });
});

test("getRadarTimelineAvailability limits future controls to real available nowcast frames", () => {
  const now = new Date("2026-06-29T20:00:00+02:00");
  const nowEpoch = now.getTime() / 1000;
  const frames = [
    { time: nowEpoch - 30 * 60 },
    { time: nowEpoch + 10 * 60 },
    { time: nowEpoch + 35 * 60 },
  ];

  assert.deepEqual(getRadarTimelineAvailability(frames, now), {
    availableMaxValue: 125,
    availablePosition: 69,
    futureMinutes: 35,
    hasFuture: true,
  });
});
