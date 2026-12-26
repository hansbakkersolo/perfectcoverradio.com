// GENERATED: copied from hansbakkersolo/apcr-integration packages/player-runtime at 4bc891b. Do not edit; copy it again instead.
export function parseM3u(bytes) {
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    text = new TextDecoder('windows-1252').decode(bytes);
  }

  let title;
  const entries = [];
  for (const rawLine of text.split(/\r\n|\n|\r/)) {
    const line = rawLine.trim();
    if (line.startsWith('#EXT-X-')) throw new Error('Use an M3U playlist with audio files. This is an HLS stream.');
    if (line.startsWith('#EXTINF:')) {
      const comma = line.indexOf(',');
      title = comma < 0 ? undefined : line.slice(comma + 1).trim();
      continue;
    }
    if (!line || line.startsWith('#')) continue;
    const isFileUrl = /^file:/i.test(line);
    if (!isFileUrl && /^[a-z][a-z\d+.-]*:/i.test(line) && !/^[a-z]:[\\/]/i.test(line)
      && !/^https?:/i.test(line)) {
      throw new Error(`Use a local audio file: ${line}`);
    }
    const pathname = isFileUrl ? decodeURIComponent(new URL(line).pathname) : line;
    entries.push({ pathname: pathname.replaceAll('\\', '/'), title });
    title = undefined;
  }
  if (entries.length === 0) throw new Error('The M3U contains no audio files.');
  return entries;
}
