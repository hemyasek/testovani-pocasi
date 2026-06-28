import test from "node:test";
import assert from "node:assert/strict";

import {
  getHeatLineStyle,
  getAqiBand,
  getWindDirectionLabel,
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
