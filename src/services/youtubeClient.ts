const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/+$/, '');

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export async function lookupYoutubeOembed(url: string): Promise<{
  title: string;
  author_name: string;
  thumbnail_url: string;
}> {
  try {
    const res = await fetch(apiUrl(`/api/youtube/oembed?url=${encodeURIComponent(url)}`));
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && contentType.includes('application/json')) {
      return (await res.json()) as {
        title: string;
        author_name: string;
        thumbnail_url: string;
      };
    }
  } catch {
    // Fallback below when hosted statically
  }

  const direct = await fetch(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`
  );
  if (!direct.ok) {
    throw new Error('Gagal mengambil info video YouTube');
  }
  return (await direct.json()) as {
    title: string;
    author_name: string;
    thumbnail_url: string;
  };
}
