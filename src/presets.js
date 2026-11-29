/**
 * Built-in Preset Lego Models with step-by-step instructions
 */

export const PRESET_MODELS = [
  {
    id: 'duck',
    name: '노란 오리 (Classic Duck)',
    description: '레고의 영원한 상징! 귀여운 노란 아기 오리입니다.',
    icon: '🦆',
    difficulty: '초급 (14 조각)',
    bricks: [
      // Feet / Base (Orange)
      { defId: 'brick_2x4', colorId: 'orange', x: 0, layer: 0, z: 0, rotation: 0, step: 1, stepNote: '오리의 주황색 발 베이스를 놓습니다.' },
      // Body layer 1 (Yellow)
      { defId: 'brick_2x2', colorId: 'yellow', x: -1, layer: 3, z: 0, rotation: 0, step: 2, stepNote: '오리의 몸통 뒷부분을 올립니다.' },
      { defId: 'brick_2x2', colorId: 'yellow', x: 1, layer: 3, z: 0, rotation: 0, step: 2, stepNote: '오리의 가슴 부분을 올립니다.' },
      // Body layer 2 & Tail
      { defId: 'slope_2x2', colorId: 'yellow', x: -1.5, layer: 6, z: 0, rotation: 180, step: 3, stepNote: '오리의 꼬리 깃털을 만듭니다.' },
      { defId: 'brick_2x2', colorId: 'yellow', x: 0.5, layer: 6, z: 0, rotation: 0, step: 3, stepNote: '가슴 윗부분을 보강합니다.' },
      // Neck
      { defId: 'brick_2x2', colorId: 'yellow', x: 1, layer: 9, z: 0, rotation: 0, step: 4, stepNote: '오리의 목을 높입니다.' },
      // Head & Beak base
      { defId: 'brick_2x2', colorId: 'yellow', x: 1, layer: 12, z: 0, rotation: 0, step: 5, stepNote: '머리 중심부를 놓습니다.' },
      { defId: 'plate_2x2', colorId: 'orange', x: 2.5, layer: 12, z: 0, rotation: 0, step: 5, stepNote: '주황색 부리를 연결합니다.' },
      // Top of Head & Crown
      { defId: 'slope_2x2', colorId: 'yellow', x: 1, layer: 15, z: 0, rotation: 0, step: 6, stepNote: '머리 윗부분 슬로프로 완성합니다!' }
    ]
  },
  {
    id: 'house',
    name: '아늑한 미니 하우스 (Cozy House)',
    description: '붉은 지붕과 노란 굴뚝이 있는 예쁜 전원주택입니다.',
    icon: '🏡',
    difficulty: '중급 (20 조각)',
    bricks: [
      // Foundation (White walls)
      { defId: 'brick_2x4', colorId: 'white', x: -2, layer: 0, z: 0, rotation: 90, step: 1, stepNote: '집의 왼쪽 벽 기초를 놓습니다.' },
      { defId: 'brick_2x4', colorId: 'white', x: 2, layer: 0, z: 0, rotation: 90, step: 1, stepNote: '집의 오른쪽 벽 기초를 놓습니다.' },
      { defId: 'brick_1x4', colorId: 'white', x: 0, layer: 0, z: -1.5, rotation: 0, step: 2, stepNote: '뒷벽 기초를 연결합니다.' },
      { defId: 'brick_1x2', colorId: 'blue', x: 0, layer: 0, z: 1.5, rotation: 0, step: 2, stepNote: '앞쪽 푸른 문틀을 놓습니다.' },
      // Walls layer 2
      { defId: 'brick_2x4', colorId: 'white', x: -2, layer: 3, z: 0, rotation: 90, step: 3, stepNote: '왼쪽 벽 2단을 쌓습니다.' },
      { defId: 'brick_2x4', colorId: 'white', x: 2, layer: 3, z: 0, rotation: 90, step: 3, stepNote: '오른쪽 벽 2단을 쌓습니다.' },
      { defId: 'brick_1x4', colorId: 'azure', x: 0, layer: 3, z: -1.5, rotation: 0, step: 3, stepNote: '뒷벽 창문용 스카이블루 브릭입니다.' },
      { defId: 'brick_1x2', colorId: 'blue', x: 0, layer: 3, z: 1.5, rotation: 0, step: 3, stepNote: '문 윗부분을 닫습니다.' },
      // Ceiling plate
      { defId: 'plate_2x4', colorId: 'white', x: -1, layer: 6, z: 0, rotation: 90, step: 4, stepNote: '지붕을 받칠 천장 플레이트를 올립니다.' },
      { defId: 'plate_2x4', colorId: 'white', x: 1, layer: 6, z: 0, rotation: 90, step: 4, stepNote: '천장을 완전히 덮습니다.' },
      // Roof Slopes (Red)
      { defId: 'slope_2x2', colorId: 'red', x: -1.5, layer: 7, z: -1, rotation: 90, step: 5, stepNote: '왼쪽 지붕 경사면을 놓습니다.' },
      { defId: 'slope_2x2', colorId: 'red', x: -1.5, layer: 7, z: 1, rotation: 90, step: 5, stepNote: '지붕 앞부분을 덮습니다.' },
      { defId: 'slope_2x2', colorId: 'red', x: 1.5, layer: 7, z: -1, rotation: 270, step: 5, stepNote: '오른쪽 지붕 경사면을 올립니다.' },
      { defId: 'slope_2x2', colorId: 'red', x: 1.5, layer: 7, z: 1, rotation: 270, step: 5, stepNote: '오른쪽 지붕 앞부분을 덮습니다.' },
      // Ridge & Chimney
      { defId: 'brick_1x2', colorId: 'red', x: 0, layer: 10, z: -1, rotation: 90, step: 6, stepNote: '지붕 용마루 중앙을 잇습니다.' },
      { defId: 'brick_1x2', colorId: 'yellow', x: 0, layer: 10, z: 1, rotation: 90, step: 6, stepNote: '노란 벽돌 굴뚝을 세웁니다.' },
      { defId: 'round_1x1', colorId: 'light-gray', x: 0, layer: 13, z: 1, rotation: 0, step: 7, stepNote: '굴뚝 연기를 표현하는 둥근 브릭으로 완성!' }
    ]
  },
  {
    id: 'car',
    name: '스피드 레이싱카 (Speed Car)',
    description: '멋진 휠과 리어 스포일러가 달린 슈퍼 레이싱카입니다.',
    icon: '🏎️',
    difficulty: '중급 (16 조각)',
    bricks: [
      // Chassis with wheels
      { defId: 'wheel_base_2x2', colorId: 'black', x: 0, layer: 0, z: -2, rotation: 0, step: 1, stepNote: '뒷바퀴 차축 베이스를 놓습니다.' },
      { defId: 'brick_2x2', colorId: 'dark-gray', x: 0, layer: 0, z: 0, rotation: 0, step: 1, stepNote: '차체 중심 프레임을 연결합니다.' },
      { defId: 'wheel_base_2x2', colorId: 'black', x: 0, layer: 0, z: 2, rotation: 0, step: 1, stepNote: '앞바퀴 차축 베이스를 놓습니다.' },
      // Floor Plate
      { defId: 'plate_2x4', colorId: 'red', x: 0, layer: 3, z: -1, rotation: 0, step: 2, stepNote: '붉은색 차체 하판을 조립합니다.' },
      { defId: 'plate_2x4', colorId: 'red', x: 0, layer: 3, z: 1, rotation: 0, step: 2, stepNote: '차체 앞쪽 하판을 조립합니다.' },
      // Front Hood & Grille
      { defId: 'slope_2x2', colorId: 'red', x: 0, layer: 4, z: 2.5, rotation: 0, step: 3, stepNote: '날렵한 보닛 경사면을 얹습니다.' },
      { defId: 'plate_1x2', colorId: 'yellow', x: 0, layer: 4, z: 3.5, rotation: 90, step: 3, stepNote: '헤드라이트 범퍼를 부착합니다.' },
      // Cabin & Windshield
      { defId: 'brick_1x2', colorId: 'trans-green', x: 0, layer: 4, z: 0.5, rotation: 90, step: 4, stepNote: '초록빛 윈드실드 앞유리창을 끼웁니다.' },
      { defId: 'brick_2x2', colorId: 'red', x: 0, layer: 4, z: -1, rotation: 0, step: 4, stepNote: '운전석 뒤 엔진룸을 구성합니다.' },
      // Rear Spoiler Wings
      { defId: 'brick_1x1', colorId: 'white', x: -0.5, layer: 7, z: -2, rotation: 0, step: 5, stepNote: '스포일러 왼쪽 지지대입니다.' },
      { defId: 'brick_1x1', colorId: 'white', x: 0.5, layer: 7, z: -2, rotation: 0, step: 5, stepNote: '스포일러 오른쪽 지지대입니다.' },
      { defId: 'plate_1x4', colorId: 'yellow', x: 0, layer: 10, z: -2, rotation: 90, step: 6, stepNote: '스포일러 윙을 올려 레이싱카 완성!' }
    ]
  },
  {
    id: 'heart',
    name: '3D 픽셀 하트 (Pixel Heart)',
    description: '입체감 있는 사랑스러운 레드 & 핑크 하트 조형물입니다.',
    icon: '💖',
    difficulty: '초급 (12 조각)',
    bricks: [
      // Base tip
      { defId: 'brick_2x2', colorId: 'red', x: 0, layer: 0, z: 0, rotation: 0, step: 1, stepNote: '하트의 뾰족한 아래쪽 꼭짓점입니다.' },
      // Layer 2
      { defId: 'brick_2x4', colorId: 'red', x: 0, layer: 3, z: 0, rotation: 90, step: 2, stepNote: '가로로 넓어지는 2단을 쌓습니다.' },
      // Layer 3
      { defId: 'brick_2x6', colorId: 'red', x: 0, layer: 6, z: 0, rotation: 90, step: 3, stepNote: '하트의 가장 넓은 중심부입니다.' },
      // Layer 4 (Split lobes)
      { defId: 'brick_2x2', colorId: 'pink', x: -1.5, layer: 9, z: 0, rotation: 0, step: 4, stepNote: '왼쪽 볼록한 핑크 하트 봉우리입니다.' },
      { defId: 'brick_2x2', colorId: 'pink', x: 1.5, layer: 9, z: 0, rotation: 0, step: 4, stepNote: '오른쪽 볼록한 핑크 하트 봉우리입니다.' },
      // Layer 5 (Tops)
      { defId: 'slope_2x2', colorId: 'red', x: -1.5, layer: 12, z: 0, rotation: 90, step: 5, stepNote: '왼쪽 봉우리를 부드럽게 다듬습니다.' },
      { defId: 'slope_2x2', colorId: 'red', x: 1.5, layer: 12, z: 0, rotation: 270, step: 5, stepNote: '오른쪽 봉우리를 덮어 하트 완성!' }
    ]
  },
  {
    id: 'robot',
    name: '꼬마 로봇 (Mini Robot)',
    description: '가슴에 제어 패널이 달린 귀여운 우주 탐사 로봇입니다.',
    icon: '🤖',
    difficulty: '고급 (18 조각)',
    bricks: [
      // Feet
      { defId: 'brick_2x2', colorId: 'dark-gray', x: -1.5, layer: 0, z: 0, rotation: 0, step: 1, stepNote: '로봇의 튼튼한 왼쪽 발입니다.' },
      { defId: 'brick_2x2', colorId: 'dark-gray', x: 1.5, layer: 0, z: 0, rotation: 0, step: 1, stepNote: '로봇의 오른쪽 발입니다.' },
      // Legs
      { defId: 'brick_1x2', colorId: 'light-gray', x: -1.5, layer: 3, z: 0, rotation: 0, step: 2, stepNote: '왼쪽 다리를 올립니다.' },
      { defId: 'brick_1x2', colorId: 'light-gray', x: 1.5, layer: 3, z: 0, rotation: 0, step: 2, stepNote: '오른쪽 다리를 올립니다.' },
      // Torso / Pelvis plate
      { defId: 'brick_2x6', colorId: 'azure', x: 0, layer: 6, z: 0, rotation: 90, step: 3, stepNote: '로봇의 골반과 몸통 하단입니다.' },
      // Chest
      { defId: 'brick_2x4', colorId: 'azure', x: 0, layer: 9, z: 0, rotation: 90, step: 4, stepNote: '가슴 코어 블록을 올립니다.' },
      { defId: 'brick_1x2', colorId: 'yellow', x: 0, layer: 9, z: 1.1, rotation: 90, step: 4, stepNote: '가슴 에너지 표시등입니다.' },
      // Arms
      { defId: 'slope_1x2', colorId: 'red', x: -2.5, layer: 9, z: 0, rotation: 90, step: 5, stepNote: '왼쪽 어깨 아머를 장착합니다.' },
      { defId: 'slope_1x2', colorId: 'red', x: 2.5, layer: 9, z: 0, rotation: 270, step: 5, stepNote: '오른쪽 어깨 아머를 장착합니다.' },
      // Neck
      { defId: 'plate_2x2', colorId: 'black', x: 0, layer: 12, z: 0, rotation: 0, step: 6, stepNote: '목 관절 플레이트입니다.' },
      // Head & Eyes
      { defId: 'brick_2x4', colorId: 'white', x: 0, layer: 13, z: 0, rotation: 90, step: 7, stepNote: '로봇 얼굴 헤드 유닛입니다.' },
      { defId: 'round_1x1', colorId: 'trans-green', x: -0.7, layer: 16, z: 0.5, rotation: 0, step: 8, stepNote: '왼쪽 광학 센서(눈)입니다.' },
      { defId: 'round_1x1', colorId: 'trans-green', x: 0.7, layer: 16, z: 0.5, rotation: 0, step: 8, stepNote: '오른쪽 광학 센서(눈)입니다.' },
      // Antenna
      { defId: 'round_1x1', colorId: 'gold', x: 0, layer: 16, z: 0, rotation: 0, step: 9, stepNote: '머리 위 안테나를 꽂아 로봇 완성!' }
    ]
  }
];
