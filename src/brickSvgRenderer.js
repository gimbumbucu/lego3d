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

    // Decorations based on part type
    if (type.includes('wheel')) {
      const wheelR = type === 'wheel_large' ? unit * 1.05 : unit * 0.72;
      const wheelRy = wheelR * sin30;

      if (type === 'wheel_single_left') {
        const wPt = iso(-halfW - 0.2, 2, 0);
        svgElements += `
          <!-- Single Left Wheel -->
          <ellipse cx="${wPt.x}" cy="${wPt.y}" rx="${wheelR}" ry="${wheelRy * 1.4}" fill="#1a1a1a" stroke="#333" stroke-width="1"/>
          <ellipse cx="${wPt.x}" cy="${wPt.y}" rx="${wheelR * 0.45}" ry="${wheelRy * 0.6}" fill="#777"/>
        `;
      } else if (type === 'wheel_single_right') {
        const wPt = iso(halfW + 0.2, 2, 0);
        svgElements += `
          <!-- Single Right Wheel -->
          <ellipse cx="${wPt.x}" cy="${wPt.y}" rx="${wheelR}" ry="${wheelRy * 1.4}" fill="#1a1a1a" stroke="#333" stroke-width="1"/>
          <ellipse cx="${wPt.x}" cy="${wPt.y}" rx="${wheelR * 0.45}" ry="${wheelRy * 0.6}" fill="#777"/>
        `;
      } else {
        const wPt1 = iso(-halfW - 0.2, 2, -halfL * 0.5);
        const wPt2 = iso(-halfW - 0.2, 2, halfL * 0.5);
        svgElements += `
          <!-- Wheels -->
          <ellipse cx="${wPt1.x}" cy="${wPt1.y}" rx="${wheelR}" ry="${wheelRy * 1.4}" fill="#1a1a1a" stroke="#333" stroke-width="1"/>
          <ellipse cx="${wPt1.x}" cy="${wPt1.y}" rx="${wheelR * 0.45}" ry="${wheelRy * 0.6}" fill="#777"/>
          <ellipse cx="${wPt2.x}" cy="${wPt2.y}" rx="${wheelR}" ry="${wheelRy * 1.4}" fill="#1a1a1a" stroke="#333" stroke-width="1"/>
          <ellipse cx="${wPt2.x}" cy="${wPt2.y}" rx="${wheelR * 0.45}" ry="${wheelRy * 0.6}" fill="#777"/>
        `;
      }
    } else if (type === 'door') {
      // Door panel inset and knob
      const dPt = iso(0, brickHeightPx * 0.45, halfL);
      svgElements += `
        <!-- Door Inset -->
        <rect x="${dPt.x - unit * 1.2}" y="${dPt.y - brickHeightPx * 0.35}" width="${unit * 2.4}" height="${brickHeightPx * 0.7}" 
              rx="2" fill="rgba(0,0,0,0.18)" stroke="rgba(255,255,255,0.2)" stroke-width="0.8"/>
        <!-- Door Knob -->
        <circle cx="${dPt.x + unit * 0.6}" cy="${dPt.y}" r="${unit * 0.2}" fill="#ffd700" stroke="#b8860b" stroke-width="0.6"/>
      `;
    } else if (type === 'window' || type === 'windshield' || type === 'glass') {
      // Window glass pane + mullions
      const wPt = iso(0, brickHeightPx * 0.5, halfL);
      svgElements += `
        <!-- Window Frame -->
        <rect x="${wPt.x - unit * 1.2}" y="${wPt.y - brickHeightPx * 0.35}" width="${unit * 2.4}" height="${brickHeightPx * 0.7}" 
              rx="1" fill="#7fd3ed" fill-opacity="0.6" stroke="rgba(255,255,255,0.6)" stroke-width="1"/>
        <!-- Window Cross -->
        <line x1="${wPt.x}" y1="${wPt.y - brickHeightPx * 0.35}" x2="${wPt.x}" y2="${wPt.y + brickHeightPx * 0.35}" stroke="rgba(255,255,255,0.8)" stroke-width="0.8"/>
        <line x1="${wPt.x - unit * 1.2}" y1="${wPt.y}" x2="${wPt.x + unit * 1.2}" y2="${wPt.y}" stroke="rgba(255,255,255,0.8)" stroke-width="0.8"/>
      `;
    } else if (type === 'car_door_left' || type === 'car_door_right') {
      // Car door with window opening and handle
      const cPt = iso(0, brickHeightPx * 0.4, halfL);
      svgElements += `
        <!-- Window Opening -->
        <polygon points="${cPt.x - unit},${cPt.y - brickHeightPx * 0.3} ${cPt.x + unit},${cPt.y - brickHeightPx * 0.3} ${cPt.x + unit * 0.8},${cPt.y} ${cPt.x - unit},${cPt.y}" 
                 fill="#1e2329" fill-opacity="0.7" stroke="rgba(255,255,255,0.3)" stroke-width="0.8"/>
        <!-- Car Door Handle -->
        <rect x="${cPt.x}" y="${cPt.y + 4}" width="${unit * 0.6}" height="2.5" rx="1" fill="#eee" stroke="#666" stroke-width="0.5"/>
      `;
    } else if (type === 'steering') {
      // Steering wheel
      const sPt = iso(0, brickHeightPx * 0.7, 0);
      svgElements += `
        <!-- Steering Column -->
        <line x1="${sPt.x}" y1="${sPt.y}" x2="${sPt.x - 3}" y2="${sPt.y - 7}" stroke="#222" stroke-width="2"/>
        <!-- Steering Wheel -->
        <circle cx="${sPt.x - 3}" cy="${sPt.y - 7}" r="${unit * 0.6}" fill="none" stroke="#111" stroke-width="2"/>
      `;
    } else if (type === 'fence' || type === 'fence_lattice') {
      const fPt = iso(0, brickHeightPx * 0.5, halfL);
      svgElements += `
        <!-- Fence Pickets -->
        <line x1="${fPt.x - unit * 1.2}" y1="${fPt.y - brickHeightPx * 0.35}" x2="${fPt.x + unit * 1.2}" y2="${fPt.y - brickHeightPx * 0.35}" stroke="${topColor}" stroke-width="2"/>
        <line x1="${fPt.x - unit * 1.2}" y1="${fPt.y + brickHeightPx * 0.35}" x2="${fPt.x + unit * 1.2}" y2="${fPt.y + brickHeightPx * 0.35}" stroke="${topColor}" stroke-width="2"/>
        <line x1="${fPt.x - unit * 0.8}" y1="${fPt.y - brickHeightPx * 0.45}" x2="${fPt.x - unit * 0.8}" y2="${fPt.y + brickHeightPx * 0.45}" stroke="${topColor}" stroke-width="2"/>
        <line x1="${fPt.x}" y1="${fPt.y - brickHeightPx * 0.45}" x2="${fPt.x}" y2="${fPt.y + brickHeightPx * 0.45}" stroke="${topColor}" stroke-width="2"/>
        <line x1="${fPt.x + unit * 0.8}" y1="${fPt.y - brickHeightPx * 0.45}" x2="${fPt.x + unit * 0.8}" y2="${fPt.y + brickHeightPx * 0.45}" stroke="${topColor}" stroke-width="2"/>
      `;
    } else if (type === 'headlight') {
      // Side headlight stud
      const hPt = iso(0, brickHeightPx * 0.5, halfL);
      svgElements += `
        <circle cx="${hPt.x}" cy="${hPt.y}" r="${unit * 0.35}" fill="#ffeb3b" stroke="#f57f17" stroke-width="0.8"/>
      `;
    } else if (type === 'minifig_head') {
      // Minifigure yellow head with smiley face
      const hPt = iso(0, brickHeightPx * 0.45, 0);
      svgElements += `
        <rect x="${hPt.x - unit}" y="${hPt.y - unit * 1.1}" width="${unit * 2}" height="${unit * 2.2}" rx="3" fill="#f5cd2f" stroke="#cfa212" stroke-width="0.8"/>
        <!-- Eyes -->
        <circle cx="${hPt.x - unit * 0.4}" cy="${hPt.y - unit * 0.2}" r="${unit * 0.18}" fill="#111"/>
        <circle cx="${hPt.x + unit * 0.4}" cy="${hPt.y - unit * 0.2}" r="${unit * 0.18}" fill="#111"/>
        <!-- Smile -->
        <path d="M ${hPt.x - unit * 0.45} ${hPt.y + unit * 0.3} Q ${hPt.x} ${hPt.y + unit * 0.75} ${hPt.x + unit * 0.45} ${hPt.y + unit * 0.3}" 
              stroke="#111" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      `;
    } else if (type === 'minifig_torso') {
      // Minifigure torso with arms and claw hands
      const tPt = iso(0, brickHeightPx * 0.4, 0);
      svgElements += `
        <!-- Torso Trapezoid -->
        <polygon points="${tPt.x - unit * 0.7},${tPt.y - unit * 1.2} ${tPt.x + unit * 0.7},${tPt.y - unit * 1.2} ${tPt.x + unit * 1.1},${tPt.y + unit * 0.8} ${tPt.x - unit * 1.1},${tPt.y + unit * 0.8}" 
                 fill="${topColor}" stroke="rgba(0,0,0,0.2)" stroke-width="0.8"/>
        <!-- Neck post -->
        <rect x="${tPt.x - unit * 0.25}" y="${tPt.y - unit * 1.5}" width="${unit * 0.5}" height="${unit * 0.35}" fill="#f5cd2f"/>
        <!-- Hands -->
        <circle cx="${tPt.x - unit * 1.3}" cy="${tPt.y + unit * 0.4}" r="${unit * 0.3}" fill="none" stroke="#f5cd2f" stroke-width="2"/>
        <circle cx="${tPt.x + unit * 1.3}" cy="${tPt.y + unit * 0.4}" r="${unit * 0.3}" fill="none" stroke="#f5cd2f" stroke-width="2"/>
      `;
    } else if (type === 'minifig_legs') {
      // Minifigure legs & hips
      const lPt = iso(0, brickHeightPx * 0.5, 0);
      svgElements += `
        <!-- Hips -->
        <rect x="${lPt.x - unit * 1.1}" y="${lPt.y - unit}" width="${unit * 2.2}" height="${unit * 0.45}" fill="${leftColor}" stroke="#333" stroke-width="0.6"/>
        <!-- Left Leg -->
        <rect x="${lPt.x - unit * 1.05}" y="${lPt.y - unit * 0.55}" width="${unit * 0.95}" height="${unit * 1.5}" rx="1" fill="${topColor}" stroke="#333" stroke-width="0.6"/>
        <!-- Right Leg -->
        <rect x="${lPt.x + unit * 0.1}" y="${lPt.y - unit * 0.55}" width="${unit * 0.95}" height="${unit * 1.5}" rx="1" fill="${rightColor}" stroke="#333" stroke-width="0.6"/>
      `;
    } else if (type === 'minifig_complete') {
      // Complete Minifigure (Hat, Head with smile, Torso, Legs)
      const mPt = iso(0, brickHeightPx * 0.45, 0);
      svgElements += `
        <!-- Cap -->
        <ellipse cx="${mPt.x}" cy="${mPt.y - unit * 2.2}" rx="${unit * 0.9}" ry="${unit * 0.45}" fill="#d01012"/>
        <path d="M ${mPt.x - unit * 0.8} ${mPt.y - unit * 2.1} L ${mPt.x + unit * 1.3} ${mPt.y - unit * 1.9}" stroke="#d01012" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Head -->
        <rect x="${mPt.x - unit * 0.7}" y="${mPt.y - unit * 2.0}" width="${unit * 1.4}" height="${unit * 1.2}" rx="2" fill="#f5cd2f" stroke="#cfa212" stroke-width="0.6"/>
        <!-- Eyes & Smile -->
        <circle cx="${mPt.x - unit * 0.25}" cy="${mPt.y - unit * 1.5}" r="${unit * 0.12}" fill="#111"/>
        <circle cx="${mPt.x + unit * 0.25}" cy="${mPt.y - unit * 1.5}" r="${unit * 0.12}" fill="#111"/>
        <path d="M ${mPt.x - unit * 0.3} ${mPt.y - unit * 1.15} Q ${mPt.x} ${mPt.y - unit * 0.9} ${mPt.x + unit * 0.3} ${mPt.y - unit * 1.15}" stroke="#111" stroke-width="0.8" fill="none"/>
        <!-- Torso -->
        <polygon points="${mPt.x - unit * 0.6},${mPt.y - unit * 0.7} ${mPt.x + unit * 0.6},${mPt.y - unit * 0.7} ${mPt.x + unit * 0.9},${mPt.y + unit * 0.6} ${mPt.x - unit * 0.9},${mPt.y + unit * 0.6}" 
                 fill="#0055bf" stroke="#003d8a" stroke-width="0.6"/>
        <!-- Hands -->
        <circle cx="${mPt.x - unit * 1.1}" cy="${mPt.y + unit * 0.2}" r="${unit * 0.2}" fill="none" stroke="#f5cd2f" stroke-width="1.5"/>
        <circle cx="${mPt.x + unit * 1.1}" cy="${mPt.y + unit * 0.2}" r="${unit * 0.2}" fill="none" stroke="#f5cd2f" stroke-width="1.5"/>
        <!-- Legs -->
        <rect x="${mPt.x - unit * 0.8}" y="${mPt.y + unit * 0.65}" width="${unit * 0.75}" height="${unit * 1.2}" fill="#1e2329"/>
        <rect x="${mPt.x + unit * 0.05}" y="${mPt.y + unit * 0.65}" width="${unit * 0.75}" height="${unit * 1.2}" fill="#1e2329"/>
      `;
    } else if (type === 'minifig_cap') {
      const cPt = iso(0, brickHeightPx * 0.5, 0);
      svgElements += `
        <ellipse cx="${cPt.x}" cy="${cPt.y}" rx="${unit * 1.2}" ry="${unit * 0.6}" fill="${topColor}" stroke="rgba(0,0,0,0.2)" stroke-width="0.8"/>
        <path d="M ${cPt.x - unit * 1.1} ${cPt.y} Q ${cPt.x + unit * 1.6} ${cPt.y + 4} ${cPt.x + unit * 1.4} ${cPt.y - 3}" stroke="${topColor}" stroke-width="3" stroke-linecap="round"/>
      `;
    } else if (type === 'minifig_hair') {
      const hPt = iso(0, brickHeightPx * 0.5, 0);
      svgElements += `
        <ellipse cx="${hPt.x}" cy="${hPt.y}" rx="${unit * 1.1}" ry="${unit * 0.7}" fill="#583927" stroke="#3c2417" stroke-width="0.8"/>
        <path d="M ${hPt.x - unit} ${hPt.y} Q ${hPt.x} ${hPt.y + unit * 0.6} ${hPt.x + unit} ${hPt.y - unit * 0.3}" stroke="#3c2417" stroke-width="1.5" fill="none"/>
      `;
    }
  }

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" class="brick-svg-preview">
      ${svgElements}
    </svg>
  `;
}
