interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface RSIResult {
  period: number;
  values: number[];
  timestamps: number[];
}

interface MACDResult {
  macdLine: number[];
  signalLine: number[];
  histogram: number[];
  timestamps: number[];
}

interface EMAResult {
  period: number;
  values: number[];
  timestamps: number[];
}

export class TechnicalIndicatorsService {
  // Calculate Relative Strength Index (RSI)
  static calculateRSI(candles: Candle[], period: number = 14): RSIResult {
    if (candles.length < period + 1) {
      return {
        period,
        values: [],
        timestamps: []
      };
    }

    const closes = candles.map(candle => candle.close);
    const gains: number[] = [];
    const losses: number[] = [];

    // Calculate price changes
    for (let i = 1; i < closes.length; i++) {
      const change = closes[i] - closes[i - 1];
      gains.push(change > 0 ? change : 0);
      losses.push(change < 0 ? Math.abs(change) : 0);
    }

    const rsiValues: number[] = [];
    const timestamps: number[] = [];

    // Calculate initial average gain and loss
    let avgGain = gains.slice(0, period).reduce((sum, gain) => sum + gain, 0) / period;
    let avgLoss = losses.slice(0, period).reduce((sum, loss) => sum + loss, 0) / period;

    // Calculate RSI for remaining periods
    for (let i = period; i < gains.length; i++) {
      // Smoothed averages
      avgGain = (avgGain * (period - 1) + gains[i]) / period;
      avgLoss = (avgLoss * (period - 1) + losses[i]) / period;

      const rs = avgGain / avgLoss;
      const rsi = 100 - (100 / (1 + rs));
      
      rsiValues.push(parseFloat(rsi.toFixed(2)));
      timestamps.push(candles[i + 1].time);
    }

    return {
      period,
      values: rsiValues,
      timestamps
    };
  }

  // Calculate Moving Average Convergence Divergence (MACD)
  static calculateMACD(
    candles: Candle[],
    fastPeriod: number = 12,
    slowPeriod: number = 26,
    signalPeriod: number = 9
  ): MACDResult {
    if (candles.length < slowPeriod + signalPeriod) {
      return {
        macdLine: [],
        signalLine: [],
        histogram: [],
        timestamps: []
      };
    }

    const closes = candles.map(candle => candle.close);
    
    // Calculate EMAs
    const fastEMA = this.calculateEMA(closes, fastPeriod);
    const slowEMA = this.calculateEMA(closes, slowPeriod);

    // Calculate MACD line (fast EMA - slow EMA)
    const macdLine: number[] = [];
    const startIndex = slowPeriod - 1;
    
    for (let i = 0; i < slowEMA.values.length; i++) {
      macdLine.push(parseFloat((fastEMA.values[i] - slowEMA.values[i]).toFixed(5)));
    }

    // Calculate signal line (EMA of MACD line)
    const signalLine = this.calculateEMA(macdLine, signalPeriod);

    // Calculate histogram
    const histogram: number[] = [];
    for (let i = 0; i < signalLine.values.length; i++) {
      const hist = macdLine[signalLine.values.length - 1 - i] - signalLine.values[signalLine.values.length - 1 - i];
      histogram.unshift(parseFloat(hist.toFixed(5)));
    }

    const timestamps = candles.slice(startIndex + signalPeriod - 1).map(candle => candle.time);

    return {
      macdLine: macdLine.slice(signalPeriod - 1),
      signalLine: signalLine.values,
      histogram,
      timestamps
    };
  }

  // Calculate Exponential Moving Average (EMA)
  static calculateEMA(values: number[], period: number): EMAResult {
    if (values.length < period) {
      return {
        period,
        values: [],
        timestamps: []
      };
    }

    const emaValues: number[] = [];
    const timestamps: number[] = [];
    
    // Calculate multiplier
    const multiplier = 2 / (period + 1);
    
    // First EMA value is SMA
    let ema = values.slice(0, period).reduce((sum, val) => sum + val, 0) / period;
    emaValues.push(parseFloat(ema.toFixed(5)));

    // Calculate subsequent EMA values
    for (let i = period; i < values.length; i++) {
      ema = (values[i] - ema) * multiplier + ema;
      emaValues.push(parseFloat(ema.toFixed(5)));
    }

    return {
      period,
      values: emaValues,
      timestamps: [] // Will be filled by caller
    };
  }

  // Calculate Simple Moving Average (SMA)
  static calculateSMA(values: number[], period: number): number[] {
    if (values.length < period) {
      return [];
    }

    const smaValues: number[] = [];
    
    for (let i = period - 1; i < values.length; i++) {
      const sum = values.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      smaValues.push(parseFloat((sum / period).toFixed(5)));
    }

    return smaValues;
  }

  // Calculate Bollinger Bands
  static calculateBollingerBands(
    candles: Candle[],
    period: number = 20,
    stdDev: number = 2
  ): {
    upperBand: number[];
    middleBand: number[];
    lowerBand: number[];
    timestamps: number[];
  } {
    if (candles.length < period) {
      return {
        upperBand: [],
        middleBand: [],
        lowerBand: [],
        timestamps: []
      };
    }

    const closes = candles.map(candle => candle.close);
    const middleBand = this.calculateSMA(closes, period);
    
    const upperBand: number[] = [];
    const lowerBand: number[] = [];
    const timestamps: number[] = [];

    for (let i = period - 1; i < closes.length; i++) {
      // Calculate standard deviation for this period
      const periodValues = closes.slice(i - period + 1, i + 1);
      const mean = periodValues.reduce((sum, val) => sum + val, 0) / period;
      const variance = periodValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
      const standardDeviation = Math.sqrt(variance);

      upperBand.push(parseFloat((middleBand[i - period + 1] + (stdDev * standardDeviation)).toFixed(5)));
      lowerBand.push(parseFloat((middleBand[i - period + 1] - (stdDev * standardDeviation)).toFixed(5)));
      timestamps.push(candles[i].time);
    }

    return {
      upperBand,
      middleBand,
      lowerBand,
      timestamps
    };
  }

  // Calculate Average True Range (ATR)
  static calculateATR(candles: Candle[], period: number = 14): {
    values: number[];
    timestamps: number[];
  } {
    if (candles.length < period + 1) {
      return {
        values: [],
        timestamps: []
      };
    }

    const trValues: number[] = [];

    // Calculate True Range for each period
    for (let i = 1; i < candles.length; i++) {
      const candle = candles[i];
      const prevCandle = candles[i - 1];
      
      const tr1 = candle.high - candle.low;
      const tr2 = Math.abs(candle.high - prevCandle.close);
      const tr3 = Math.abs(candle.low - prevCandle.close);
      
      trValues.push(Math.max(tr1, tr2, tr3));
    }

    // Calculate ATR (SMA of TR values)
    const atrValues = this.calculateSMA(trValues, period);
    const timestamps = candles.slice(period).map(candle => candle.time);

    return {
      values: atrValues,
      timestamps
    };
  }

  // Check for RSI-based trading signals
  static getRSISignals(rsi: RSIResult): Array<{ timestamp: number; signal: 'OVERBOUGHT' | 'OVERSOLD' | 'NEUTRAL'; rsi: number }> {
    const signals: Array<{ timestamp: number; signal: 'OVERBOUGHT' | 'OVERSOLD' | 'NEUTRAL'; rsi: number }> = [];
    
    for (let i = 0; i < rsi.values.length; i++) {
      const value = rsi.values[i];
      let signal: 'OVERBOUGHT' | 'OVERSOLD' | 'NEUTRAL' = 'NEUTRAL';
      
      if (value > 70) {
        signal = 'OVERBOUGHT';
      } else if (value < 30) {
        signal = 'OVERSOLD';
      }
      
      signals.push({
        timestamp: rsi.timestamps[i],
        signal,
        rsi: value
      });
    }
    
    return signals;
  }

  // Check for MACD crossover signals
  static getMACDSignals(macd: MACDResult): Array<{ timestamp: number; signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL'; macd: number; signalLine: number }> {
    const signals: Array<{ timestamp: number; signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL'; macd: number; signalLine: number }> = [];
    
    for (let i = 1; i < macd.macdLine.length; i++) {
      const prevMacd = macd.macdLine[i - 1];
      const prevSignal = macd.signalLine[i - 1];
      const currentMacd = macd.macdLine[i];
      const currentSignal = macd.signalLine[i];
      
      let signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL' = 'NEUTRAL';
      
      // Bullish crossover: MACD crosses above signal line
      if (prevMacd <= prevSignal && currentMacd > currentSignal) {
        signal = 'BULLISH';
      }
      // Bearish crossover: MACD crosses below signal line
      else if (prevMacd >= prevSignal && currentMacd < currentSignal) {
        signal = 'BEARISH';
      }
      
      signals.push({
        timestamp: macd.timestamps[i],
        signal,
        macd: currentMacd,
        signalLine: currentSignal
      });
    }
    
    return signals;
  }

  // Get latest indicator values
  static getLatestValues(indicator: { values: number[]; timestamps: number[] }): { value: number | null; timestamp: number | null } {
    if (indicator.values.length === 0) {
      return { value: null, timestamp: null };
    }
    
    const lastIndex = indicator.values.length - 1;
    return {
      value: indicator.values[lastIndex],
      timestamp: indicator.timestamps[lastIndex]
    };
  }
}