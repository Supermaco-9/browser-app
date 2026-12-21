export type ArbBet = {
  bookmaker: string;
  selection: string;
  odds: string;
  stake: string;
};

export type ArbAlert = {
  profit: string;
  sport: string;
  league: string;
  event: string;
  start: string;
  bets: ArbBet[];
  raw: string;
};

const BOOKMAKER_URLS: Record<string, string> = {
  sportiumco: 'https://sports.sportium.com.co/',
  sportium: 'https://sports.sportium.com.co/',
  yajuego: 'https://sports.yajuego.co/',
  rushbet: 'https://rushbet.co/',
  betplay: 'https://betplay.com.co/',
  betsson: 'https://betsson.co/',
  codere: 'https://codere.com.co/',
  wplay: 'https://wplay.co/',
  rivalo: 'https://rivalo.co/',
  stake: 'https://stake.com.co/',
  betano: 'https://betano.co/',
};

export function bookmakerUrl(name: string): string | null {
  const key = name.toLowerCase().replace(/[^a-z]/g, '');
  return BOOKMAKER_URLS[key] || null;
}

export function parseArb(text: string): ArbAlert | null {
  if (!/profit/i.test(text)) return null;
  const profit = (text.match(/Profit:\\s*([^\\n]+)/i) || [])[1]?.trim() || '';
  const sport = (text.match(/Sport:\\s*([^\\n]+)/i) || [])[1]?.trim() || '';
  const league = (text.match(/League:\\s*([^\\n]+)/i) || [])[1]?.trim() || '';
  const event = (text.match(/Event:\\s*([^\\n]+)/i) || [])[1]?.trim() || '';
  const start = (text.match(/Start at\\s*:\\s*([^\\n]+)/i) || [])[1]?.trim() || '';

  // parse bookmaker blocks: "Name:\n▫️SEL → ODDS\n▫️Stake: $X"
  const bets: ArbBet[] = [];
  const lines = text.split('\\n');
  let current: ArbBet | null = null;
  for (const raw of lines) {
    const line = raw.trim();
    // bookmaker header line ends with ":" and contains no odds
    const headerMatch = line.match(/^([A-Za-z0-9 .]+):$/);
    if (headerMatch) {
      if (current) bets.push(current);
      current = { bookmaker: headerMatch[1].trim(), selection: '', odds: '', stake: '' };
      continue;
    }
    if (current) {
      const selOdds = line.match(/[▫️\\s]*([^\\s→]+)\\s*→\\s*([\\d.,]+)/);
      if (selOdds) {
        current.selection = selOdds[1].trim();
        current.odds = selOdds[2].trim();
      }
      const stake = line.match(/Stake:\\s*\\$?\\s*([\\d.,]+)/i);
      if (stake) current.stake = stake[1].trim();
    }
  }
  if (current) bets.push(current);

  if (bets.length === 0) return null;
  return { profit, sport, league, event, start, bets, raw: text };
}
