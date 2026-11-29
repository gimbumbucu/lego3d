/**
 * URL Deep Linking & Shareable Permanent Links
 * Allows loading and sharing Lego builds across devices via a single URL without backend database.
 */

export function encodeBuildToHash(project) {
  try {
    const compactBricks = (project.bricks || []).map(b => [
      b.defId,
      b.colorId,
      b.x,
      b.layer,
      b.z,
      b.rotation || 0
    ]);

    const payload = {
      n: project.name || '공유된 레고 작품',
      b: compactBricks
    };

    const jsonStr = JSON.stringify(payload);
    // Base64 encode with UTF-8 support
    const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
    return `#build=${b64}`;
  } catch (e) {
    console.error('Failed to encode build to hash:', e);
    return '';
  }
}

export function decodeBuildFromHash(hash) {
  try {
    if (!hash || !hash.includes('#build=')) return null;

    const b64 = hash.replace(/^#build=/, '');
    const jsonStr = decodeURIComponent(escape(atob(b64)));
    const payload = JSON.parse(jsonStr);

    if (!payload || !Array.isArray(payload.b)) return null;

    const bricks = payload.b.map((item, idx) => ({
      id: `shared_brick_${idx + 1}`,
      defId: item[0],
      colorId: item[1],
      x: item[2],
      layer: item[3],
      z: item[4],
      rotation: item[5] || 0
    }));

    return {
      name: payload.n || '공유된 레고 작품',
      bricks: bricks
    };
  } catch (e) {
    console.warn('Failed to parse build from URL hash:', e);
    return null;
  }
}

export function getShareableUrl(project) {
  const hash = encodeBuildToHash(project);
  const baseUrl = window.location.href.split('#')[0].split('?')[0];
  return `${baseUrl}${hash}`;
}
