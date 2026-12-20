import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Input validation patterns
const TMDB_ID_PATTERN = /^\d{1,10}$/;
const IMDB_ID_PATTERN = /^tt\d{7,8}$/;
const MAX_TITLE_LENGTH = 500;

interface FetchSeriesRequest {
  tmdbId: string;
  title: string;
  imdbId?: string;
}

// Validation function
function validateInput(tmdbId: string, title: string, imdbId?: string): { valid: boolean; error?: string } {
  if (!tmdbId || !TMDB_ID_PATTERN.test(tmdbId)) {
    return { valid: false, error: 'Invalid TMDB ID format' };
  }
  
  if (!title || title.length > MAX_TITLE_LENGTH) {
    return { valid: false, error: 'Invalid title length' };
  }
  
  if (imdbId && !IMDB_ID_PATTERN.test(imdbId)) {
    return { valid: false, error: 'Invalid IMDb ID format' };
  }
  
  return { valid: true };
}

interface SeriesResponse {
  success: boolean;
  message: string;
  data?: {
    tmdbId: string;
    title: string;
    imdbId?: string;
    fetchedAt: string;
    downloadLinks?: Array<{ label: string; url: string }>;
  };
}

/** Normalize the different response formats returned by the series provider. */
function extractSeriesInviteText(value: unknown, depth = 0): string[] {
  if (depth > 5 || value == null) return [];
  if (typeof value === 'string') {
    return /https?:\\/\\/(?:t\\.me|telegram\\.dog|telegram\\.me)\\//i.test(value) ? [value] : [];
  }
  if (Array.isArray(value)) return value.flatMap((item) => extractSeriesInviteText(item, depth + 1));
  if (typeof value !== 'object') return [];
  const obj = value as Record<string, unknown>;
  const found: string[] = [];
  for (const [key, item] of Object.entries(obj)) {
    if (/^(invite_link|invite_links|downloadlinks|download_links|links|url|link|message|text)$/i.test(key)) {
      found.push(...extractSeriesInviteText(item, depth + 1));
    } else if (/^(data|result|results|response|downloads)$/i.test(key)) {
      found.push(...extractSeriesInviteText(item, depth + 1));
    }
  }
  return found;
}

function parseTelegramInviteLinks(inviteLink: string): Array<{ label: string; url: string }> {
  if (!inviteLink || typeof inviteLink !== 'string') return [];
  const urlRegex = /(https?:\\/\\/(?:t\\.me|telegram\\.dog|telegram\\.me)\\/[^\\s|<>"']+)/gi;
  const links: Array<{ label: string; url: string }> = [];
  for (const rawLine of inviteLink.split(/\\n+/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const matches = [...line.matchAll(urlRegex)];
    for (let i = 0; i < matches.length; i++) {
      const match = matches[i];
      const url = match[1].replace(/[),.;]+$/, '').replace('telegram.dog', 't.me');
      const prevEnd = i > 0 ? (matches[i - 1].index! + matches[i - 1][0].length) : 0;
      let label = line.substring(prevEnd, match.index!).trim();
      label = label.replace(/[-–—:|]+\\s*$/g, '').replace(/^[-–—:|]+\\s*/g, '').trim();
      if (!label) label = 'Download';
      if (!links.some((item) => item.url === url)) links.push({ label, url });
    }
  }
  return links;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ success: false, message: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const { tmdbId, title, imdbId }: FetchSeriesRequest = await req.json();

    // Validate inputs
    const validation = validateInput(tmdbId, title, imdbId);
    if (!validation.valid) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: validation.error || 'Invalid input parameters' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`Fetching series: ${title} (TMDB ID: ${tmdbId})`);

    // Get TMDB API token from environment
    const TMDB_ACCESS_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIxMTc3ZGU0OGNkNDQ5NDNlNjAyNDAzMzdiYWM4MDg3NyIsIm5iZiI6MTY3MjEyMTIxOS40NzksInN1YiI6IjYzYWE4YjgzN2VmMzgxMDA4MjM4ODkyYSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.sf2ZTREEsHrFWMtvGfms47vqB-WSRtaTXsnD1wHypZc';

    // Fetch detailed series information from TMDB
    const tmdbController = new AbortController();
    const tmdbTimer = setTimeout(() => tmdbController.abort(), 10000);
    let tmdbResponse: Response;
    try {
      tmdbResponse = await fetch(
        `https://api.themoviedb.org/3/tv/${tmdbId}?append_to_response=external_ids,seasons`,
        {
          headers: {
            'Authorization': `Bearer ${TMDB_ACCESS_TOKEN}`,
            'Content-Type': 'application/json;charset=utf-8'
          },
          signal: tmdbController.signal,
        }
      );
    } finally {
      clearTimeout(tmdbTimer);
    }

    if (!tmdbResponse.ok) {
      console.error('Failed to fetch from TMDB:', tmdbResponse.status);
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Failed to fetch series information' 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const seriesData = await tmdbResponse.json();
    console.log(`Series data fetched for: ${seriesData.name}`);

    // Get IMDb ID if not provided (TV puts it under external_ids, not top-level)
    const rawImdbId = imdbId || seriesData.external_ids?.imdb_id || seriesData.imdb_id;\n    const finalImdbId = rawImdbId ? (String(rawImdbId).startsWith('tt') ? String(rawImdbId) : `tt${rawImdbId}`) : undefined;

    // Try to fetch from Telegram / series download API
    let telegramLinks: Array<{ label: string; url: string }> = [];
    if (finalImdbId) {
      try {
        const formattedImdbId = finalImdbId.startsWith('tt') ? finalImdbId : `tt${finalImdbId}`;
        const seriesController = new AbortController();
        const seriesTimer = setTimeout(() => seriesController.abort(), 12000);
        try {
          const telegramResponse = await fetch(
            `https://api.t4tsa.cc/get-series/?imdb_id=${encodeURIComponent(formattedImdbId)}`,
            { headers: { Accept: 'application/json' }, signal: seriesController.signal }
          );
          if (telegramResponse.ok) {
            const telegramData = await telegramResponse.json();
            const inviteText = extractSeriesInviteText(telegramData).join('\\n');
            telegramLinks = parseTelegramInviteLinks(inviteText);
            console.log(`Parsed ${telegramLinks.length} Telegram URLs from series provider`);
            if (telegramLinks.length === 0) {
              console.warn('Series provider returned no recognized Telegram links');
            }
          } else {
            console.warn('Series download API status:', telegramResponse.status);
          }
        } finally {
          clearTimeout(seriesTimer);
        }
      } catch (error) {
        console.warn('Failed to fetch Telegram URL:', error);
      }
    } else {
      console.warn('No IMDb ID available for series; cannot fetch download links');
    }


    // Prepare response data
    const responseData: SeriesResponse = {
      success: true,
      message: telegramLinks.length > 0
        ? `Series "${seriesData.name}" fetched successfully`
        : `Series "${seriesData.name}" found but no download links available`,
      data: {
        tmdbId,
        title: seriesData.name || title,
        imdbId: finalImdbId,
        fetchedAt: new Date().toISOString(),
        downloadLinks: telegramLinks
      }
    };

    // Log the successful fetch
    console.log(`Successfully processed series fetch for: ${seriesData.name}`);
    console.log(`Number of seasons: ${seriesData.seasons?.length || 0}`);
    console.log(`First air date: ${seriesData.first_air_date}`);
    console.log(`Status: ${seriesData.status}`);
    console.log(`Download links: ${telegramLinks.length}`);

    return new Response(
      JSON.stringify(responseData),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in fetch-series function:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        message: 'Internal server error' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
