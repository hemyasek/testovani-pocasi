import {
  findClosestRadarFrameIndex,
  formatDay,
  formatHour,
  formatNumber,
  formatRadarNowLabel,
  getAqiBand,
  getHeatLineStyle,
  getRadarTimelineAvailability,
  getRadarTimelineTargetEpoch,
  getWeatherIcon,
  getWindDirectionLabel,
  pickNextHours,
  shouldRenderRadarLayer,
  weatherCodeToText,
} from "./src/weather-utils.mjs";

const LOCATION = {
  name: "Valašské Meziříčí",
  latitude: 49.4718,
  longitude: 17.9711,
  timezone: "Europe/Prague",
};

const selectors = {
  updatedAt: document.querySelector("#updatedAt"),
  currentTemp: document.querySelector("#currentTemp"),
  currentText: document.querySelector("#currentText"),
  apparentTemp: document.querySelector("#apparentTemp"),
  conditionIcon: document.querySelector("#conditionIcon"),
  currentRain: document.querySelector("#currentRain"),
  dailyRain: document.querySelector("#dailyRain"),
  windSpeed: document.querySelector("#windSpeed"),
  windDirection: document.querySelector("#windDirection"),
  windGust: document.querySelector("#windGust"),
  humidity: document.querySelector("#humidity"),
  pressure: document.querySelector("#pressure"),
  sunrise: document.querySelector("#sunrise"),
  sunset: document.querySelector("#sunset"),
  hourlyForecast: document.querySelector("#hourlyForecast"),
  dailyForecast: document.querySelector("#dailyForecast"),
  rainProbability: document.querySelector("#rainProbability"),
  rainBars: document.querySelector("#rainBars"),
  maxPrecip: document.querySelector("#maxPrecip"),
  windTrend: document.querySelector("#windTrend"),
  avgWind: document.querySelector("#avgWind"),
  windCanvas: document.querySelector("#windCanvas"),
  aqiRing: document.querySelector("#aqiRing"),
  aqiLabel: document.querySelector("#aqiLabel"),
  aqiHint: document.querySelector("#aqiHint"),
  pollutants: document.querySelector("#pollutants"),
  connectionState: document.querySelector("#connectionState"),
  radarRange: document.querySelector("#radarRange"),
  timeline: document.querySelector(".timeline"),
  timelineFutureLabel: document.querySelector("#timelineFutureLabel"),
  timelineFutureFoot: document.querySelector("#timelineFutureFoot"),
  radarTime: document.querySelector("#radarTime"),
  playRadar: document.querySelector("#playRadar"),
  prevRadar: document.querySelector("#prevRadar"),
  refreshData: document.querySelector("#refreshData"),
  radarToggle: document.querySelector("#radarToggle"),
  baseStyle: document.querySelector("#baseStyle"),
  map: document.querySelector("#map"),
  contactForm: document.querySelector("#contactForm"),
  contactName: document.querySelector("#contactName"),
  contactEmail: document.querySelector("#contactEmail"),
  contactMessage: document.querySelector("#contactMessage"),
  contactWebsite: document.querySelector("#contactWebsite"),
  contactSubmit: document.querySelector("#contactSubmit"),
  contactStatus: document.querySelector("#contactStatus"),
};

let map;
let baseLayer;
let radarLayer;
let radarFrames = [];
let radarFrameIndex = 0;
let radarTimelineValue = 90;
let radarTimelineAvailableMaxValue = 90;
let radarTimer;
let recaptchaSiteKeyPromise;
let recaptchaScriptPromise;

const RADAR_TIMELINE_MINUTES = 180;
const RADAR_TIMELINE_NOW_VALUE = 90;
const RADAR_TIMELINE_STEP_MINUTES = 10;

const fallbackWeather = {
  current: {
    time: new Date().toISOString(),
    temperature_2m: 16.3,
    apparent_temperature: 15.2,
    precipitation: 0.4,
    rain: 0.4,
    weather_code: 61,
    relative_humidity_2m: 86,
    pressure_msl: 1014,
    wind_speed_10m: 14,
    wind_direction_10m: 315,
    wind_gusts_10m: 24,
  },
  hourly: {
    time: Array.from({ length: 28 }, (_, index) => {
      const date = new Date();
      date.setHours(date.getHours() + index, 0, 0, 0);
      return date.toISOString();
    }),
    temperature_2m: [16, 17, 17, 18, 19, 19, 18, 17, 16, 15, 14, 14, 13, 13, 14, 16, 18, 20, 21, 21, 20, 18, 17, 16, 15, 15, 14, 14],
    precipitation_probability: [68, 72, 80, 76, 61, 48, 38, 30, 26, 22, 18, 16, 12, 10, 8, 12, 18, 22, 24, 30, 36, 42, 44, 38, 28, 20, 18, 16],
    precipitation: [2.4, 2.1, 1.8, 1.2, 0.8, 0.6, 0.3, 0.2, 0.1, 0.1, 0, 0, 0, 0, 0, 0.1, 0.2, 0.1, 0, 0.1, 0.2, 0.4, 0.3, 0.1, 0, 0, 0, 0],
    weather_code: [61, 61, 61, 51, 2, 2, 2, 2, 3, 3, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 2, 61, 61, 51, 3, 3, 2, 2],
    wind_speed_10m: [14, 15, 16, 18, 17, 16, 15, 14, 12, 11, 10, 10, 12, 13, 14, 15, 16, 16, 15, 14, 14, 13, 12, 11, 10, 10, 11, 12],
    wind_direction_10m: Array(28).fill(315),
  },
  daily: {
    time: Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() + index);
      return date.toISOString();
    }),
    weather_code: [61, 2, 0, 61, 80, 2, 0],
    temperature_2m_min: [13, 11, 9, 12, 11, 10, 9],
    temperature_2m_max: [19, 21, 23, 20, 17, 18, 20],
    precipitation_sum: [8.7, 1.2, 0, 3.6, 6.1, 0.4, 0],
    precipitation_probability_max: [80, 35, 5, 58, 72, 28, 8],
    sunrise: [new Date().toISOString()],
    sunset: [new Date(Date.now() + 13 * 60 * 60 * 1000).toISOString()],
  },
};

const fallbackAir = {
  current: {
    european_aqi: 32,
    pm2_5: 12,
    pm10: 21,
    nitrogen_dioxide: 14,
    ozone: 46,
    sulphur_dioxide: 6,
    carbon_monoxide: 0.4,
  },
};

boot();

function boot() {
  initMap();
  bindControls();
  updateRadarNowLabel();
  setInterval(updateRadarNowLabel, 5000);
  refreshAllData();
}

function initMap() {
  if (!window.L) {
    selectors.connectionState.textContent = "Mapa běží ve zjednodušeném režimu";
    return;
  }

  map = window.L.map("map", {
    zoomControl: true,
    attributionControl: true,
    scrollWheelZoom: true,
  }).setView([LOCATION.latitude, LOCATION.longitude], 10);

  baseLayer = window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    opacity: 0.78,
    attribution: "&copy; OpenStreetMap",
  }).addTo(map);

  window.L.circleMarker([LOCATION.latitude, LOCATION.longitude], {
    radius: 8,
    weight: 3,
    color: "#f6f2e8",
    fillColor: "#45c7ff",
    fillOpacity: 0.9,
  })
    .addTo(map)
    .bindTooltip("Valašské Meziříčí", { permanent: true, direction: "top", offset: [0, -10] });
}

function bindControls() {
  selectors.refreshData.addEventListener("click", refreshAllData);
  selectors.radarRange.addEventListener("input", (event) => {
    setRadarTimelineValue(Number(event.target.value));
  });
  selectors.prevRadar.addEventListener("click", () => {
    if (!radarFrames.length) return;
    setRadarTimelineValue(radarTimelineValue - RADAR_TIMELINE_STEP_MINUTES);
  });
  selectors.playRadar.addEventListener("click", toggleRadarAnimation);
  selectors.radarToggle.addEventListener("change", renderRadarFrame);
  selectors.contactForm?.addEventListener("submit", handleContactSubmit);
  selectors.baseStyle.addEventListener("change", () => {
    const filter = selectors.baseStyle.value === "dark" ? "brightness(0.55) saturate(0.9)" : selectors.baseStyle.value === "street" ? "brightness(0.9)" : "brightness(0.68) contrast(1.1) saturate(0.85)";
    selectors.map.style.filter = filter;
  });
}

async function refreshAllData() {
  selectors.connectionState.textContent = "Načítám živá data";
  selectors.refreshData.disabled = true;

  const [weatherResult, airResult, radarResult] = await Promise.allSettled([
    fetchWeather(),
    fetchAirQuality(),
    fetchRadarFrames(),
  ]);

  const weather = weatherResult.status === "fulfilled" ? weatherResult.value : fallbackWeather;
  const air = airResult.status === "fulfilled" ? airResult.value : fallbackAir;

  renderWeather(weather);
  renderAirQuality(air);

  if (radarResult.status === "fulfilled") {
    radarFrames = radarResult.value;
    updateRadarTimelineAvailability();
    radarTimelineValue = RADAR_TIMELINE_NOW_VALUE;
    selectors.radarRange.min = 0;
    selectors.radarRange.max = RADAR_TIMELINE_MINUTES;
    selectors.radarRange.step = 1;
    selectors.radarRange.value = radarTimelineValue;
    radarFrameIndex = getRadarFrameIndexForTimeline(radarTimelineValue);
    updateRadarTimelineState();
    renderRadarFrame();
  } else {
    selectors.radarTime.textContent = "Radar nedostupný";
  }

  const degraded = weatherResult.status !== "fulfilled" || airResult.status !== "fulfilled" || radarResult.status !== "fulfilled";
  selectors.connectionState.textContent = degraded
    ? "Některý živý zdroj neodpověděl, používám záložní data"
    : "Živá data aktualizována";
  selectors.refreshData.disabled = false;
}

async function handleContactSubmit(event) {
  event.preventDefault();

  const payload = {
    name: selectors.contactName.value.trim(),
    email: selectors.contactEmail.value.trim(),
    message: selectors.contactMessage.value.trim(),
    website: selectors.contactWebsite.value,
  };

  if (payload.name.length < 2 || !selectors.contactEmail.checkValidity() || payload.message.length < 8) {
    setContactStatus("Zkontroluj prosím jméno, e-mail a zprávu.", "error");
    return;
  }

  selectors.contactSubmit.disabled = true;
  setContactStatus("Odesílám zprávu...", "");

  try {
    const recaptchaToken = await getRecaptchaToken();
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({ ...payload, recaptchaToken }),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.ok) {
      throw new Error(result.message || "Zprávu se nepodařilo odeslat.");
    }

    selectors.contactForm.reset();
    setContactStatus("Zpráva je odeslaná. Díky.", "success");
  } catch (error) {
    setContactStatus(error.message || "Zprávu se nepodařilo odeslat.", "error");
  } finally {
    selectors.contactSubmit.disabled = false;
  }
}

function setContactStatus(message, tone) {
  if (!selectors.contactStatus) return;
  selectors.contactStatus.textContent = message;
  selectors.contactStatus.className = `contact-status ${tone || ""}`.trim();
}

async function getRecaptchaToken() {
  const siteKey = await getRecaptchaSiteKey();
  if (!siteKey) {
    throw new Error("Kontaktní formulář zatím není nastavený.");
  }

  await loadRecaptcha(siteKey);

  return new Promise((resolve, reject) => {
    window.grecaptcha.ready(() => {
      window.grecaptcha
        .execute(siteKey, { action: "contact_submit" })
        .then(resolve)
        .catch(reject);
    });
  });
}

async function getRecaptchaSiteKey() {
  if (!recaptchaSiteKeyPromise) {
    recaptchaSiteKeyPromise = fetch("/api/contact-config", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { recaptchaSiteKey: "" })
      .then((config) => config.recaptchaSiteKey || "");
  }

  return recaptchaSiteKeyPromise;
}

function loadRecaptcha(siteKey) {
  if (window.grecaptcha) return Promise.resolve();

  if (!recaptchaScriptPromise) {
    recaptchaScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
      script.async = true;
      script.defer = true;
      script.addEventListener("load", resolve, { once: true });
      script.addEventListener("error", () => reject(new Error("reCAPTCHA se nepodařilo načíst.")), { once: true });
      document.head.append(script);
    });
  }

  return recaptchaScriptPromise;
}

async function fetchWeather() {
  const params = new URLSearchParams({
    latitude: LOCATION.latitude,
    longitude: LOCATION.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
    hourly: "temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_direction_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max",
    timezone: LOCATION.timezone,
    forecast_days: "7",
    past_days: "1",
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) throw new Error(`Open-Meteo weather failed: ${response.status}`);
  return response.json();
}

async function fetchAirQuality() {
  const params = new URLSearchParams({
    latitude: LOCATION.latitude,
    longitude: LOCATION.longitude,
    current: "european_aqi,pm10,pm2_5,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide",
    timezone: LOCATION.timezone,
  });
  const response = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${params}`);
  if (!response.ok) throw new Error(`Open-Meteo air failed: ${response.status}`);
  return response.json();
}

async function fetchRadarFrames() {
  const response = await fetch("https://api.rainviewer.com/public/weather-maps.json");
  if (!response.ok) throw new Error(`RainViewer failed: ${response.status}`);
  const data = await response.json();
  const past = data.radar?.past ?? [];
  const future = data.radar?.nowcast ?? [];
  return [...past, ...future].map((frame) => ({
    ...frame,
    host: data.host,
  }));
}

function renderWeather(weather) {
  const current = weather.current;
  const today = weather.daily;
  const hours = pickNextHours(weather.hourly, current.time, 8);
  const nextDayHours = pickNextHours(weather.hourly, current.time, 24);

  selectors.updatedAt.textContent = `Aktualizováno ${formatHour(current.time)}`;
  selectors.currentTemp.textContent = formatNumber(current.temperature_2m, 1);
  selectors.currentText.textContent = weatherCodeToText(current.weather_code);
  selectors.apparentTemp.textContent = formatNumber(current.apparent_temperature, 1);
  selectors.conditionIcon.className = getWeatherIcon(current.weather_code);
  selectors.currentRain.textContent = formatNumber(current.precipitation ?? current.rain, 1);
  selectors.dailyRain.textContent = formatNumber(today.precipitation_sum?.[0], 1);
  selectors.windSpeed.textContent = formatNumber(current.wind_speed_10m);
  selectors.windDirection.textContent = getWindDirectionLabel(current.wind_direction_10m);
  selectors.windGust.textContent = `${formatNumber(current.wind_gusts_10m)} km/h`;
  selectors.humidity.textContent = formatNumber(current.relative_humidity_2m);
  selectors.pressure.textContent = formatNumber(current.pressure_msl);
  selectors.sunrise.textContent = today.sunrise?.[0] ? formatHour(today.sunrise[0]) : "--:--";
  selectors.sunset.textContent = today.sunset?.[0] ? formatHour(today.sunset[0]) : "--:--";

  selectors.hourlyForecast.innerHTML = hours
    .map(
      (hour) => `
        <div class="hour-card">
          <small>${formatHour(hour.time)}</small>
          <i class="${getWeatherIcon(hour.weather_code)}"></i>
          <strong>${formatNumber(hour.temperature_2m)}°</strong>
          <span class="hour-plot" style="--hour-level:${getHourLevel(hour.temperature_2m)}%">
            <span></span>
          </span>
          <small>${formatNumber(hour.precipitation_probability)} %</small>
          <small>${formatNumber(hour.wind_speed_10m)} km/h</small>
        </div>
      `
    )
    .join("");

  selectors.dailyForecast.innerHTML = weather.daily.time
    .map((time, index) => {
      const min = weather.daily.temperature_2m_min[index];
      const max = weather.daily.temperature_2m_max[index];
      const rain = weather.daily.precipitation_sum[index];
      const heat = getHeatLineStyle(max);
      return `
        <div class="daily-row">
          <strong>${capitalize(formatDay(time))}</strong>
          <span class="daily-values"><i class="${getWeatherIcon(weather.daily.weather_code[index])}"></i> ${formatNumber(min)}° → ${formatNumber(max)}°</span>
          <span class="heat-track" aria-label="Teplotní intenzita ${formatNumber(max)} °C">
            <span class="${heat.tone}" style="width:${heat.width}%;background:${heat.color}"></span>
          </span>
          <span class="rain-value"><i class="ri-drop-line"></i> ${formatNumber(rain, 1)} mm</span>
        </div>
      `;
    })
    .join("");

  const rainProbability = Math.max(...nextDayHours.map((hour) => Number(hour.precipitation_probability) || 0));
  const maxPrecip = Math.max(...nextDayHours.map((hour) => Number(hour.precipitation) || 0));
  selectors.rainProbability.textContent = formatNumber(rainProbability);
  selectors.maxPrecip.textContent = `${formatNumber(maxPrecip, 1)} mm/h`;
  selectors.rainBars.innerHTML = nextDayHours
    .filter((_, index) => index % 2 === 0)
    .slice(0, 12)
    .map((hour) => `<span style="height:${Math.max(8, Number(hour.precipitation_probability) || 0)}%"></span>`)
    .join("");

  const windValues = nextDayHours.map((hour) => Number(hour.wind_speed_10m) || 0);
  selectors.windTrend.textContent = formatNumber(windValues[0]);
  selectors.avgWind.textContent = `${formatNumber(average(windValues))} km/h`;
  drawWindChart(windValues);
}

function renderAirQuality(air) {
  const current = air.current;
  const aqi = current.european_aqi;
  const band = getAqiBand(aqi);

  selectors.aqiRing.textContent = formatNumber(aqi);
  selectors.aqiRing.className = `aqi-ring ${band.tone}`;
  selectors.aqiLabel.textContent = band.label;
  selectors.aqiHint.textContent = band.tone === "good" || band.tone === "fair"
    ? "Vzduch je vhodný pro běžné venkovní aktivity."
    : "Citlivější lidé by měli sledovat vývoj koncentrací.";

  const pollutants = [
    ["PM2.5", current.pm2_5, "µg/m³"],
    ["PM10", current.pm10, "µg/m³"],
    ["O3", current.ozone, "µg/m³"],
    ["NO2", current.nitrogen_dioxide, "µg/m³"],
    ["SO2", current.sulphur_dioxide, "µg/m³"],
    ["CO", current.carbon_monoxide, "mg/m³"],
  ];

  selectors.pollutants.innerHTML = pollutants
    .map(
      ([label, value, unit]) => `
        <div class="pollutant-row">
          <span>${label}</span>
          <strong>${formatNumber(value, label === "CO" ? 1 : 0)}</strong>
          <span>${unit}</span>
        </div>
      `
    )
    .join("");
}

function renderRadarFrame() {
  if (!map || !radarFrames.length) return;
  if (radarLayer) {
    map.removeLayer(radarLayer);
    radarLayer = null;
  }

  const frame = radarFrames[radarFrameIndex];
  if (!frame) return;

  const visible = shouldRenderRadarLayer({
    radar: selectors.radarToggle.checked,
  });
  updateRadarNowLabel();

  if (!visible) return;

  const tileUrl = `${frame.host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`;
  radarLayer = window.L.tileLayer(tileUrl, {
    tileSize: 256,
    maxNativeZoom: 7,
    maxZoom: 19,
    opacity: 0.72,
    zIndex: 10,
    attribution: "&copy; RainViewer",
  }).addTo(map);
}

function toggleRadarAnimation() {
  if (radarTimer) {
    clearInterval(radarTimer);
    radarTimer = null;
    selectors.playRadar.innerHTML = '<i class="ri-play-fill"></i>';
    return;
  }

  selectors.playRadar.innerHTML = '<i class="ri-pause-fill"></i>';
  radarTimer = setInterval(() => {
    if (!radarFrames.length) return;
    const nextValue = radarTimelineValue >= radarTimelineAvailableMaxValue
      ? 0
      : radarTimelineValue + RADAR_TIMELINE_STEP_MINUTES;
    setRadarTimelineValue(nextValue);
  }, 850);
}

function setRadarTimelineValue(value) {
  const numeric = Number(value);
  radarTimelineValue = Math.max(0, Math.min(radarTimelineAvailableMaxValue, Number.isFinite(numeric) ? numeric : RADAR_TIMELINE_NOW_VALUE));
  selectors.radarRange.value = radarTimelineValue;
  radarFrameIndex = getRadarFrameIndexForTimeline(radarTimelineValue);
  updateRadarTimelineState();
  renderRadarFrame();
}

function getRadarFrameIndexForTimeline(value) {
  const targetEpoch = getRadarTimelineTargetEpoch(value);
  return findClosestRadarFrameIndex(radarFrames, targetEpoch);
}

function updateRadarTimelineState() {
  if (!selectors.timeline) return;
  const selectedPosition = Math.round((radarTimelineValue / RADAR_TIMELINE_MINUTES) * 100);
  selectors.timeline.style.setProperty("--now-position", "50%");
  selectors.timeline.style.setProperty("--selected-position", `${selectedPosition}%`);
  selectors.timeline.style.setProperty("--available-position", `${Math.round((radarTimelineAvailableMaxValue / RADAR_TIMELINE_MINUTES) * 100)}%`);
}

function updateRadarTimelineAvailability() {
  const availability = getRadarTimelineAvailability(radarFrames);
  radarTimelineAvailableMaxValue = availability.availableMaxValue;
  selectors.timeline?.setAttribute("data-nowcast", availability.hasFuture ? "available" : "unavailable");
  selectors.timeline?.style.setProperty("--available-position", `${availability.availablePosition}%`);

  if (selectors.timelineFutureLabel) {
    selectors.timelineFutureLabel.textContent = availability.hasFuture
      ? `+${availability.futureMinutes} min`
      : "Bez předpovědi";
  }

  if (selectors.timelineFutureFoot) {
    selectors.timelineFutureFoot.textContent = availability.hasFuture
      ? "Předpověď"
      : "Předpověď nedostupná";
  }
}

function updateRadarNowLabel() {
  if (!selectors.radarTime) return;
  selectors.radarTime.textContent = formatRadarNowLabel();
}

function getHourLevel(value) {
  const temperature = Number(value);
  if (!Number.isFinite(temperature)) return 20;
  return Math.max(8, Math.min(92, Math.round(((temperature - 10) / 25) * 100)));
}

function drawWindChart(values) {
  const canvas = selectors.windCanvas;
  const context = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const padding = 18;
  const max = Math.max(30, ...values);
  const points = values.slice(0, 16).map((value, index, arr) => {
    const x = padding + (index / Math.max(1, arr.length - 1)) * (width - padding * 2);
    const y = height - padding - (value / max) * (height - padding * 2);
    return [x, y];
  });

  context.clearRect(0, 0, width, height);
  context.strokeStyle = "rgba(255,255,255,0.12)";
  context.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    const y = padding + i * ((height - padding * 2) / 3);
    context.beginPath();
    context.moveTo(padding, y);
    context.lineTo(width - padding, y);
    context.stroke();
  }

  context.strokeStyle = "#45c7ff";
  context.lineWidth = 3;
  context.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.stroke();
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function capitalize(value) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}
