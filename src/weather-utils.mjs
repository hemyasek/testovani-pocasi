export function weatherCodeToText(code) {
  const labels = {
    0: "Jasno",
    1: "Převážně jasno",
    2: "Polojasno",
    3: "Zataženo",
    45: "Mlha",
    48: "Namrzající mlha",
    51: "Mrholení",
    53: "Mrholení",
    55: "Silné mrholení",
    56: "Namrzající mrholení",
    57: "Silné namrzající mrholení",
    61: "Déšť",
    63: "Déšť",
    65: "Silný déšť",
    66: "Namrzající déšť",
    67: "Silný namrzající déšť",
    71: "Sněžení",
    73: "Sněžení",
    75: "Silné sněžení",
    77: "Sněhová zrna",
    80: "Přeháňky",
    81: "Přeháňky",
    82: "Silné přeháňky",
    85: "Sněhové přeháňky",
    86: "Silné sněhové přeháňky",
    95: "Bouřka",
    96: "Bouřka s kroupami",
    99: "Silná bouřka s kroupami",
  };

  return labels[Number(code)] ?? "Neznámý stav";
}

export function getWeatherIcon(code) {
  const numeric = Number(code);
  if ([0, 1].includes(numeric)) return "ri-sun-line";
  if ([2, 3].includes(numeric)) return "ri-cloudy-line";
  if ([45, 48].includes(numeric)) return "ri-mist-line";
  if (numeric >= 51 && numeric <= 67) return "ri-rainy-line";
  if (numeric >= 71 && numeric <= 86) return "ri-snowy-line";
  if (numeric >= 95) return "ri-thunderstorms-line";
  return "ri-cloud-line";
}

export function getAqiBand(value) {
  const aqi = Number(value);
  if (!Number.isFinite(aqi)) return { label: "Neznámá", tone: "unknown" };
  if (aqi <= 20) return { label: "Dobrá", tone: "good" };
  if (aqi <= 40) return { label: "Uspokojivá", tone: "fair" };
  if (aqi <= 80) return { label: "Zhoršená", tone: "moderate" };
  if (aqi <= 120) return { label: "Špatná", tone: "bad" };
  return { label: "Špatná", tone: "poor" };
}

export function getWindDirectionLabel(degrees) {
  if (degrees === null || degrees === undefined || Number.isNaN(Number(degrees))) {
    return "--";
  }

  const labels = ["S", "SV", "V", "JV", "J", "JZ", "Z", "SZ"];
  const index = Math.round((((Number(degrees) % 360) + 360) % 360) / 45) % 8;
  return labels[index];
}

export function pickNextHours(hourly, isoTime, count = 10) {
  const start = new Date(isoTime).getTime();
  const firstIndex = hourly.time.findIndex((time) => new Date(time).getTime() >= start);
  const safeStart = firstIndex >= 0 ? firstIndex : 0;

  return hourly.time.slice(safeStart, safeStart + count).map((time, offset) => {
    const index = safeStart + offset;
    return Object.fromEntries(
      Object.entries(hourly).map(([key, values]) => [key, Array.isArray(values) ? values[index] : values])
    );
  });
}

export function shouldRenderRadarLayer(layerState) {
  return Boolean(layerState?.radar);
}

export function getRadarTimelineTargetEpoch(value, now = new Date()) {
  const minutes = Number(value);
  const safeMinutes = Number.isFinite(minutes) ? minutes : 90;
  const offsetMinutes = safeMinutes - 90;
  return now.getTime() / 1000 + offsetMinutes * 60;
}

export function findClosestRadarFrameIndex(frames, targetEpochSeconds) {
  if (!frames.length) return 0;

  let bestIndex = 0;
  let bestDistance = Infinity;
  frames.forEach((frame, index) => {
    const distance = Math.abs(Number(frame.time) - targetEpochSeconds);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  });

  return bestIndex;
}

export function getRadarTimelineAvailability(frames, now = new Date()) {
  const nowEpoch = now.getTime() / 1000;
  const futureMinutes = frames.reduce((latest, frame) => {
    const minutes = Math.floor((Number(frame.time) - nowEpoch) / 60);
    return minutes > latest ? minutes : latest;
  }, 0);
  const safeFutureMinutes = Math.max(0, Math.min(90, futureMinutes));
  const availableMaxValue = 90 + safeFutureMinutes;

  return {
    availableMaxValue,
    availablePosition: Math.round((availableMaxValue / 180) * 100),
    futureMinutes: safeFutureMinutes,
    hasFuture: safeFutureMinutes > 0,
  };
}

export function getHeatLineStyle(maxTemperature) {
  const temperature = Number(maxTemperature);
  if (!Number.isFinite(temperature)) {
    return { width: 0, tone: "unknown", color: "#64748b" };
  }

  const width = Math.max(12, Math.min(100, Math.round(((temperature - 8) / 28) * 100)));

  if (temperature >= 30) {
    return { width, tone: "red", color: "#ef4444" };
  }

  if (temperature >= 20) {
    return { width, tone: "orange", color: "#f59e0b" };
  }

  if (temperature >= 12) {
    return { width, tone: "yellow", color: "#eab308" };
  }

  return { width, tone: "blue", color: "#38bdf8" };
}

export function formatNumber(value, digits = 0) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "--";
  return new Intl.NumberFormat("cs-CZ", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(numeric);
}

export function formatHour(isoTime) {
  return new Intl.DateTimeFormat("cs-CZ", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoTime));
}

export function formatRadarNowLabel(now = new Date()) {
  return formatHour(now.toISOString());
}

export function formatDay(isoTime) {
  const today = new Date();
  const date = new Date(isoTime);
  if (date.toDateString() === today.toDateString()) return "Dnes";

  return new Intl.DateTimeFormat("cs-CZ", {
    weekday: "long",
  }).format(date);
}
