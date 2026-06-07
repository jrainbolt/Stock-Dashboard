const MOCK_PROFILES = {
  AAPL: {
    name: "Apple Inc.",
    type: "Stock",
    price: 196.45,
    dailyChangePercent: 0.84,
    marketCap: 3010000000000,
    peRatio: 30.8,
    weekHigh: 237.23,
    weekLow: 164.08,
    volume: 51200000,
    seed: 11,
    trend: 0.18,
    volatility: 2.2
  },
  MSFT: {
    name: "Microsoft Corporation",
    type: "Stock",
    price: 468.12,
    dailyChangePercent: 0.37,
    marketCap: 3480000000000,
    peRatio: 36.2,
    weekHigh: 481.25,
    weekLow: 362.9,
    volume: 22100000,
    seed: 23,
    trend: 0.26,
    volatility: 3.3
  },
  NVDA: {
    name: "NVIDIA Corporation",
    type: "Stock",
    price: 142.83,
    dailyChangePercent: 1.92,
    marketCap: 3510000000000,
    peRatio: 54.7,
    weekHigh: 153.13,
    weekLow: 86.62,
    volume: 198400000,
    seed: 37,
    trend: 0.34,
    volatility: 3.9
  },
  SPY: {
    name: "SPDR S&P 500 ETF Trust",
    type: "ETF",
    price: 596.31,
    dailyChangePercent: 0.22,
    marketCap: 626000000000,
    peRatio: 24.1,
    weekHigh: 609.7,
    weekLow: 493.86,
    volume: 64200000,
    seed: 41,
    trend: 0.12,
    volatility: 2.0
  },
  QQQ: {
    name: "Invesco QQQ Trust",
    type: "ETF",
    price: 524.74,
    dailyChangePercent: 0.58,
    marketCap: 319000000000,
    peRatio: 31.6,
    weekHigh: 540.81,
    weekLow: 402.39,
    volume: 38400000,
    seed: 53,
    trend: 0.2,
    volatility: 2.7
  },
  IWM: {
    name: "iShares Russell 2000 ETF",
    type: "ETF",
    price: 207.68,
    dailyChangePercent: -0.31,
    marketCap: 63600000000,
    peRatio: 16.9,
    weekHigh: 244.98,
    weekLow: 171.73,
    volume: 29800000,
    seed: 67,
    trend: -0.02,
    volatility: 2.4
  }
};

const FALLBACK_TICKERS = new Set(["TSLA", "AMZN", "GOOGL", "META", "AMD", "AVGO", "DIA"]);

const elements = {
  form: document.querySelector("#searchForm"),
  input: document.querySelector("#tickerInput"),
  message: document.querySelector("#message"),
  dashboard: document.querySelector("#dashboard"),
  watchlist: document.querySelector(".watchlist"),
  stockTicker: document.querySelector("#stockTicker"),
  stockName: document.querySelector("#stockName"),
  assetType: document.querySelector("#assetType"),
  currentPrice: document.querySelector("#currentPrice"),
  dailyChange: document.querySelector("#dailyChange"),
  marketCap: document.querySelector("#marketCap"),
  peRatio: document.querySelector("#peRatio"),
  weekHigh: document.querySelector("#weekHigh"),
  weekLow: document.querySelector("#weekLow"),
  volume: document.querySelector("#volume"),
  sma20: document.querySelector("#sma20"),
  sma50: document.querySelector("#sma50"),
  rsi: document.querySelector("#rsi"),
  ratingBadge: document.querySelector("#ratingBadge"),
  signalTitle: document.querySelector("#signalTitle"),
  signalSummary: document.querySelector("#signalSummary"),
  signalReasons: document.querySelector("#signalReasons"),
  chart: document.querySelector("#priceChart")
};

let activeData = null;

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  showMessage("Search a ticker or choose one from the watchlist to load mock analysis.");
  loadTicker("AAPL");
});

function bindEvents() {
  elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
    loadTicker(elements.input.value);
  });

  elements.input.addEventListener("input", () => {
    elements.input.value = elements.input.value.toUpperCase();
  });

  elements.watchlist.addEventListener("click", (event) => {
    const button = event.target.closest("[data-ticker]");
    if (button) loadTicker(button.dataset.ticker);
  });

  window.addEventListener("resize", debounce(() => {
    if (activeData) renderChart(activeData);
  }, 120));
}

async function loadTicker(rawTicker) {
  const ticker = normalizeTicker(rawTicker);

  if (!ticker) {
    elements.dashboard.classList.add("hidden");
    showMessage("Enter a ticker symbol to begin.", "empty");
    return;
  }

  elements.input.value = ticker;
  showMessage(`Loading ${ticker} analysis...`, "loading");

  try {
    const data = await getStockData(ticker);
    activeData = data;
    renderDashboard(data);
    showMessage("");
  } catch (error) {
    activeData = null;
    elements.dashboard.classList.add("hidden");
    showMessage(error.message, "error");
  }
}

// Replace this function with a real API adapter later. Keep the returned shape stable.
async function getStockData(ticker) {
  const normalizedTicker = normalizeTicker(ticker);
  const isKnownTicker = MOCK_PROFILES[normalizedTicker] || FALLBACK_TICKERS.has(normalizedTicker);

  await wait(180);

  if (!isKnownTicker) {
    throw new Error(`No sample data found for ${normalizedTicker}. Try AAPL, MSFT, NVDA, SPY, QQQ, or IWM.`);
  }

  const profile = MOCK_PROFILES[normalizedTicker] || createFallbackProfile(normalizedTicker);
  const prices = generateMockPriceHistory(normalizedTicker);
  const latestClose = prices.at(-1).close;
  const previousClose = prices.at(-2).close;
  const sma20Series = calculateSMA(prices, 20);
  const sma50Series = calculateSMA(prices, 50);
  const rsiSeries = calculateRSI(prices, 14);
  const enrichedData = {
    ...profile,
    ticker: normalizedTicker,
    price: latestClose,
    dailyChangePercent: ((latestClose - previousClose) / previousClose) * 100,
    prices,
    sma20Series,
    sma50Series,
    rsiSeries,
    latestSma20: latestValue(sma20Series),
    latestSma50: latestValue(sma50Series),
    latestRsi: latestValue(rsiSeries)
  };

  return {
    ...enrichedData,
    signal: calculateSignal(enrichedData)
  };
}

function generateMockPriceHistory(ticker) {
  const profile = MOCK_PROFILES[ticker] || createFallbackProfile(ticker);
  const days = 140;
  const prices = [];
  const random = seededRandom(profile.seed);
  let close = profile.price - profile.trend * days + (random() - 0.5) * 8;

  for (let index = 0; index < days; index += 1) {
    const wave = Math.sin(index / 8 + profile.seed) * profile.volatility;
    const noise = (random() - 0.5) * profile.volatility * 1.8;
    close = Math.max(8, close + profile.trend + wave * 0.12 + noise);

    prices.push({
      day: index + 1,
      close: Number(close.toFixed(2))
    });
  }

  const finalClose = prices.at(-1).close;
  const adjustment = profile.price - finalClose;

  return prices.map((point, index) => ({
    ...point,
    close: Number((point.close + adjustment * ((index + 1) / days)).toFixed(2))
  }));
}

function calculateSMA(prices, period) {
  return prices.map((point, index) => {
    if (index < period - 1) return { day: point.day, value: null };

    const window = prices.slice(index - period + 1, index + 1);
    const sum = window.reduce((total, item) => total + item.close, 0);

    return {
      day: point.day,
      value: Number((sum / period).toFixed(2))
    };
  });
}

function calculateRSI(prices, period = 14) {
  const rsi = prices.map((point) => ({ day: point.day, value: null }));
  let gains = 0;
  let losses = 0;

  for (let index = 1; index <= period; index += 1) {
    const change = prices[index].close - prices[index - 1].close;
    if (change >= 0) gains += change;
    else losses += Math.abs(change);
  }

  let averageGain = gains / period;
  let averageLoss = losses / period;
  rsi[period].value = formatRsi(averageGain, averageLoss);

  for (let index = period + 1; index < prices.length; index += 1) {
    const change = prices[index].close - prices[index - 1].close;
    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);

    averageGain = (averageGain * (period - 1) + gain) / period;
    averageLoss = (averageLoss * (period - 1) + loss) / period;
    rsi[index].value = formatRsi(averageGain, averageLoss);
  }

  return rsi;
}

function calculateSignal(data) {
  const latestClose = data.prices.at(-1).close;
  const latestSma20 = data.latestSma20;
  const latestSma50 = data.latestSma50;
  const latestRsi = data.latestRsi;
  let score = 0;
  const reasons = [];

  if (latestClose > latestSma20) {
    score += 1;
    reasons.push("Latest close is above the 20-day moving average.");
  } else {
    reasons.push("Latest close is below the 20-day moving average.");
  }

  if (latestSma20 > latestSma50) {
    score += 1;
    reasons.push("20-day moving average is above the 50-day moving average.");
  } else {
    reasons.push("20-day moving average is not above the 50-day moving average.");
  }

  if (latestRsi >= 50 && latestRsi <= 70) {
    score += 1;
    reasons.push("RSI is in the constructive 50 to 70 range.");
  }

  if (latestRsi > 75) {
    score -= 1;
    reasons.push("RSI is above 75, which can indicate overextension.");
  }

  if (latestClose < latestSma50) {
    score -= 1;
    reasons.push("Latest close is below the 50-day moving average.");
  }

  const rating = score >= 2 ? "Bullish" : score >= 0 ? "Neutral" : "Bearish";

  return {
    score,
    rating,
    reasons,
    summary: `${rating} technical setup with a score of ${score}.`
  };
}

function renderDashboard(data) {
  elements.dashboard.classList.remove("hidden");
  setActiveWatchlistButton(data.ticker);

  elements.stockTicker.textContent = data.ticker;
  elements.stockName.textContent = data.name;
  elements.assetType.textContent = data.type;
  elements.currentPrice.textContent = formatCurrency(data.price);
  elements.dailyChange.textContent = `${data.dailyChangePercent >= 0 ? "+" : ""}${data.dailyChangePercent.toFixed(2)}% today`;
  elements.dailyChange.className = data.dailyChangePercent >= 0 ? "positive" : "negative";
  elements.marketCap.textContent = formatLargeNumber(data.marketCap);
  elements.peRatio.textContent = data.peRatio.toFixed(1);
  elements.weekHigh.textContent = formatCurrency(data.weekHigh);
  elements.weekLow.textContent = formatCurrency(data.weekLow);
  elements.volume.textContent = formatLargeNumber(data.volume);
  elements.sma20.textContent = formatCurrency(data.latestSma20);
  elements.sma50.textContent = formatCurrency(data.latestSma50);
  elements.rsi.textContent = data.latestRsi.toFixed(1);

  renderSignal(data.signal);
  renderChart(data);
}

function renderSignal(signal) {
  const ratingClass = signal.rating.toLowerCase();

  elements.ratingBadge.textContent = signal.rating;
  elements.ratingBadge.className = `rating-badge ${ratingClass}`;
  elements.signalTitle.textContent = signal.rating;
  elements.signalTitle.className = ratingClass;
  elements.signalSummary.textContent = signal.summary;
  elements.signalReasons.innerHTML = "";

  signal.reasons.forEach((reason) => {
    const item = document.createElement("li");
    item.textContent = reason;
    elements.signalReasons.appendChild(item);
  });
}

function renderChart(data) {
  const canvas = elements.chart;
  const context = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const width = Math.max(320, rect.width);
  const height = Math.max(280, rect.height);
  const padding = { top: 24, right: 58, bottom: 42, left: 58 };

  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);

  const series = [
    data.prices.map((point) => ({ day: point.day, value: point.close })),
    data.sma20Series,
    data.sma50Series
  ];
  const values = series.flat().map((point) => point.value).filter((value) => value !== null);
  const min = Math.min(...values) * 0.985;
  const max = Math.max(...values) * 1.015;
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const xForIndex = (index) => padding.left + (index / (data.prices.length - 1)) * plotWidth;
  const yForValue = (value) => padding.top + ((max - value) / (max - min)) * plotHeight;

  drawGrid(context, width, height, padding, min, max, data.prices.length);
  drawLine(context, data.sma50Series, xForIndex, yForValue, "#b18cff", 2);
  drawLine(context, data.sma20Series, xForIndex, yForValue, "#41d99b", 2);
  drawLine(context, data.prices.map((point) => ({ value: point.close })), xForIndex, yForValue, "#58c8ff", 3);
  drawLatestMarker(context, data.prices.at(-1).close, xForIndex(data.prices.length - 1), yForValue(data.prices.at(-1).close));
}

function drawGrid(context, width, height, padding, min, max, historyLength) {
  context.save();
  context.strokeStyle = "rgba(255, 255, 255, 0.08)";
  context.fillStyle = "rgba(201, 214, 232, 0.72)";
  context.lineWidth = 1;
  context.font = "12px Inter, sans-serif";

  for (let index = 0; index <= 4; index += 1) {
    const y = padding.top + ((height - padding.top - padding.bottom) / 4) * index;
    const value = max - ((max - min) / 4) * index;

    context.beginPath();
    context.moveTo(padding.left, y);
    context.lineTo(width - padding.right, y);
    context.stroke();
    context.fillText(formatCurrency(value), width - padding.right + 10, y + 4);
  }

  context.fillText(`${historyLength} mock trading days`, padding.left, height - 14);
  context.fillText("Latest", width - padding.right - 34, height - 14);
  context.restore();
}

function drawLine(context, points, xForIndex, yForValue, color, lineWidth) {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();

  points.forEach((point, index) => {
    if (point.value === null) return;

    const x = xForIndex(index);
    const y = yForValue(point.value);

    if (index === 0 || points[index - 1].value === null) context.moveTo(x, y);
    else context.lineTo(x, y);
  });

  context.stroke();
  context.restore();
}

function drawLatestMarker(context, value, x, y) {
  context.save();
  context.fillStyle = "#58c8ff";
  context.strokeStyle = "rgba(88, 200, 255, 0.28)";
  context.lineWidth = 8;
  context.beginPath();
  context.arc(x, y, 5, 0, Math.PI * 2);
  context.stroke();
  context.fill();
  context.fillStyle = "#edf4ff";
  context.font = "700 12px Inter, sans-serif";
  context.fillText(formatCurrency(value), x - 58, y - 14);
  context.restore();
}

function normalizeTicker(ticker) {
  return String(ticker || "").trim().toUpperCase().replace(/[^A-Z.]/g, "");
}

function createFallbackProfile(ticker) {
  const seed = ticker.split("").reduce((total, char) => total + char.charCodeAt(0), 0);
  const basePrice = 80 + (seed % 360);

  return {
    name: `${ticker} Sample Equity`,
    type: "Stock",
    price: basePrice,
    dailyChangePercent: 0,
    marketCap: (seed % 900 + 50) * 1000000000,
    peRatio: 14 + (seed % 32),
    weekHigh: basePrice * 1.22,
    weekLow: basePrice * 0.78,
    volume: (seed % 60 + 8) * 1000000,
    seed,
    trend: ((seed % 9) - 3) / 20,
    volatility: 1.8 + (seed % 16) / 5
  };
}

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function formatRsi(averageGain, averageLoss) {
  if (averageLoss === 0) return 100;
  const relativeStrength = averageGain / averageLoss;
  return Number((100 - 100 / (1 + relativeStrength)).toFixed(1));
}

function latestValue(series) {
  return [...series].reverse().find((point) => point.value !== null).value;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(value);
}

function formatLargeNumber(value) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2
  }).format(value);
}

function showMessage(text, type = "") {
  elements.message.textContent = text;
  elements.message.className = `message ${type}`.trim();
}

function setActiveWatchlistButton(ticker) {
  document.querySelectorAll("[data-ticker]").forEach((button) => {
    button.classList.toggle("active", button.dataset.ticker === ticker);
  });
}

function debounce(callback, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => callback(...args), delay);
  };
}

function wait(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}
