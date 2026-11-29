/**
 * Procedural Isometric SVG Illustration Renderer for Lego Bricks
 * Renders authentic 2.5D visual preview of any Lego brick type with dynamic color
 */

function adjustColor(hex, percent) {
  let num = parseInt(hex.replace('#', ''), 16);
  let r = (num >> 16) + Math.round(255 * (percent / 100));
  let g = ((num >> 8) & 0x00FF) + Math.round(255 * (percent / 100));
  let b = (num & 0x0000FF) + Math.round(255 * (percent / 100));

  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));

  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function renderBrickSvg(brickDef, baseColor = '#d01012') {
  const { width = 1, length = 2, height = 1.2, type = 'standard' } = brickDef;

  // Colors for faces
  const topColor = adjustColor(baseColor, 12);
  const leftColor = adjustColor(baseColor, -12);
  const rightColor = adjustColor(baseColor, -25);
  const studTopColor = adjustColor(baseColor, 22);
  const studSideColor = adjustColor(baseColor, -10);

  // Isometric constants
  const cos30 = 0.866025;
  const sin30 = 0.5;

  // ViewBox & dimensions
  const vbW = 100;
  const vbH = 75;

  // Scale factor based on max dimension
  const maxDim = Math.max(width, length);
  const unit = maxDim > 8 ? 5.2 : (maxDim > 5 ? 7.2 : (maxDim > 3 ? 9.5 : (maxDim > 2 ? 11 : 14)));
  const brickHeightPx = height < 0.6 ? (unit * 0.45) : (unit * 1.2);

  const cx = vbW / 2;
  const cy = vbH / 2 + (brickHeightPx / 4);

  // Helper to project 3D point (x, y_down, z) to 2D isometric
  function iso(x, y, z) {
    const px = cx + (x * cos30 - z * cos30) * unit;
    const py = cy + (x * sin30 + z * sin30) * unit - y;
    return { x: Number(px.toFixed(1)), y: Number(py.toFixed(1)) };
  }

  const halfW = width / 2;
  const halfL = length / 2;

  let svgElements = '';

  if (type === 'cylinder') {
    // Round 1x1 cylinder
    const r = (unit * 0.85);
    const ry = r * sin30;
    const h = brickHeightPx;

    // Body
    svgElements += `
      <path d="M ${cx - r} ${cy} 
               A ${r} ${ry} 0 0 0 ${cx + r} ${cy} 
               L ${cx + r} ${cy + h} 
               A ${r} ${ry} 0 0 1 ${cx - r} ${cy + h} Z" 
            fill="${leftColor}" stroke="rgba(0,0,0,0.15)" stroke-width="0.8"/>
      <!-- Cylinder Top -->
      <ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${ry}" fill="${topColor}" stroke="rgba(0,0,0,0.12)" stroke-width="0.8"/>
      <!-- Stud -->
      <ellipse cx="${cx}" cy="${cy - 3}" rx="${r * 0.55}" ry="${ry * 0.55}" fill="${studTopColor}" stroke="rgba(0,0,0,0.15)" stroke-width="0.6"/>
    `;
  } else if (type === 'slope') {
    // 45 degree slope wedge
    const pTopBack = iso(-halfW, brickHeightPx, -halfL);
    const pTopRight = iso(halfW, brickHeightPx, -halfL);
    const pSlopeLeft = iso(-halfW, brickHeightPx * 0.35, halfL);
    const pSlopeRight = iso(halfW, brickHeightPx * 0.35, halfL);

    const pBotBack = iso(-halfW, 0, -halfL);
    const pBotLeft = iso(-halfW, 0, halfL);
    const pBotRight = iso(halfW, 0, halfL);
    const pBotBackRight = iso(halfW, 0, -halfL);

    // Left triangle face
    svgElements += `
      <polygon points="${pBotBack.x},${pBotBack.y} ${pTopBack.x},${pTopBack.y} ${pSlopeLeft.x},${pSlopeLeft.y} ${pBotLeft.x},${pBotLeft.y}" 
               fill="${leftColor}" stroke="rgba(0,0,0,0.15)" stroke-width="0.8"/>
      <polygon points="${pSlopeLeft.x},${pSlopeLeft.y} ${pSlopeRight.x},${pSlopeRight.y} ${pBotRight.x},${pBotRight.y} ${pBotLeft.x},${pBotLeft.y}" 
               fill="${rightColor}" stroke="rgba(0,0,0,0.15)" stroke-width="0.8"/>
      <!-- Sloped top face -->
      <polygon points="${pTopBack.x},${pTopBack.y} ${pTopRight.x},${pTopRight.y} ${pSlopeRight.x},${pSlopeRight.y} ${pSlopeLeft.x},${pSlopeLeft.y}" 
               fill="${topColor}" stroke="rgba(0,0,0,0.15)" stroke-width="0.8"/>
    `;

    // 1 row of studs at the top
    const studR = unit * 0.32;
    const studRy = studR * sin30;
    const studH = 3.5;
    for (let ix = 0; ix < width; ix++) {
      const sx = ix - (width - 1) / 2;
      const sz = -halfL + 0.5;
      const pt = iso(sx, brickHeightPx, sz);

      svgElements += `
        <path d="M ${pt.x - studR} ${pt.y} 
                 L ${pt.x - studR} ${pt.y - studH} 
                 A ${studR} ${studRy} 0 0 1 ${pt.x + studR} ${pt.y - studH} 
                 L ${pt.x + studR} ${pt.y} 
                 A ${studR} ${studRy} 0 0 1 ${pt.x - studR} ${pt.y} Z" 
              fill="${studSideColor}"/>
        <ellipse cx="${pt.x}" cy="${pt.y - studH}" rx="${studR}" ry="${studRy}" 
                 fill="${studTopColor}" stroke="rgba(0,0,0,0.15)" stroke-width="0.5"/>
      `;
    }
  } else {
    // Standard Brick or Plate or Wheel Base
    // 4 Top corners
    const p1 = iso(-halfW, brickHeightPx, -halfL); // Back
    const p2 = iso(halfW, brickHeightPx, -halfL);  // Right
    const p3 = iso(halfW, brickHeightPx, halfL);   // Front
    const p4 = iso(-halfW, brickHeightPx, halfL);  // Left

    // 3 Bottom visible corners
    const b2 = iso(halfW, 0, -halfL);
    const b3 = iso(halfW, 0, halfL);
    const b4 = iso(-halfW, 0, halfL);

    // Left face
    svgElements += `
      <polygon points="${p4.x},${p4.y} ${p3.x},${p3.y} ${b3.x},${b3.y} ${b4.x},${b4.y}" 
               fill="${leftColor}" stroke="rgba(0,0,0,0.15)" stroke-width="0.8"/>
      <!-- Right face -->
      <polygon points="${p3.x},${p3.y} ${p2.x},${p2.y} ${b2.x},${b2.y} ${b3.x},${b3.y}" 
               fill="${rightColor}" stroke="rgba(0,0,0,0.15)" stroke-width="0.8"/>
      <!-- Top face -->
      <polygon points="${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y} ${p4.x},${p4.y}" 
               fill="${topColor}" stroke="rgba(0,0,0,0.15)" stroke-width="0.8"/>
    `;

    // Add Studs on top in isometric order (back to front, right to left)
    const studR = unit * 0.32;
    const studRy = studR * sin30;
    const studH = 3.5;

    for (let iz = 0; iz < length; iz++) {
      for (let ix = 0; ix < width; ix++) {
        const sx = ix - (width - 1) / 2;
        const sz = iz - (length - 1) / 2;
        const pt = iso(sx, brickHeightPx, sz);

        svgElements += `
          <!-- Stud Side Wall -->
          <path d="M ${pt.x - studR} ${pt.y} 
                   L ${pt.x - studR} ${pt.y - studH} 
                   A ${studR} ${studRy} 0 0 1 ${pt.x + studR} ${pt.y - studH} 
                   L ${pt.x + studR} ${pt.y} 
                   A ${studR} ${studRy} 0 0 1 ${pt.x - studR} ${pt.y} Z" 
                fill="${studSideColor}"/>
          <!-- Stud Top Cap -->
          <ellipse cx="${pt.x}" cy="${pt.y - studH}" rx="${studR}" ry="${studRy}" 
                   fill="${studTopColor}" stroke="rgba(0,0,0,0.18)" stroke-width="0.5"/>
          <!-- Embossed Ring -->
          <ellipse cx="${pt.x}" cy="${pt.y - studH}" rx="${studR * 0.5}" ry="${studRy * 0.5}" 
                   fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="0.5"/>
        `;
      }
    }

    // Wheel decoration if wheel_base
    if (type === 'wheel') {
      const wheelR = unit * 0.75;
      const wheelRy = wheelR * sin30;
      const wPt = iso(-halfW - 0.2, 2, 0);
      svgElements += `
        <!-- Left Wheel -->
        <ellipse cx="${wPt.x}" cy="${wPt.y}" rx="${wheelR}" ry="${wheelRy * 1.5}" fill="#111" stroke="#333" stroke-width="1"/>
        <ellipse cx="${wPt.x}" cy="${wPt.y}" rx="${wheelR * 0.4}" ry="${wheelRy * 0.6}" fill="#888"/>
      `;
    }
  }

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" class="brick-svg-preview">
      ${svgElements}
    </svg>
  `;
}
