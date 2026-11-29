// Lego Dimensions & Constants
export const STUD_SPACING = 1.0;
export const BRICK_HEIGHT = 1.2;
export const PLATE_HEIGHT = 0.4;
export const STUD_RADIUS = 0.28;
export const STUD_HEIGHT = 0.18;
export const BASEPLATE_SIZE = 200; // 200x200 studs (40,000 real 3D studs): massive horizon-spanning baseplate!

// Authentic Lego Color Palette
export const LEGO_COLORS = [
  { id: 'red', name: '레드', hex: '#d01012', border: '#a00000' },
  { id: 'blue', name: '블루', hex: '#0055bf', border: '#003d8a' },
  { id: 'yellow', name: '옐로우', hex: '#f5cd2f', border: '#cfa212' },
  { id: 'green', name: '그린', hex: '#00852b', border: '#005c1e' },
  { id: 'white', name: '화이트', hex: '#f4f4f4', border: '#cccccc' },
  { id: 'black', name: '블랙', hex: '#1e2329', border: '#0f1215' },
  { id: 'orange', name: '오렌지', hex: '#fe8a18', border: '#cf6b08' },
  { id: 'lime', name: '라임', hex: '#58ab41', border: '#3e842b' },
  { id: 'azure', name: '스카이블루', hex: '#36aebf', border: '#228594' },
  { id: 'pink', name: '핑크', hex: '#f49ac2', border: '#d46b9a' },
  { id: 'purple', name: '퍼플', hex: '#81007b', border: '#5b0057' },
  { id: 'light-gray', name: '라이트 그레이', hex: '#a0a5a9', border: '#7e8387' },
  { id: 'dark-gray', name: '다크 그레이', hex: '#595d60', border: '#3f4245' },
  { id: 'brown', name: '브라운', hex: '#583927', border: '#3c2417' },
  { id: 'gold', name: '골드 옐로우', hex: '#e7ba35', border: '#b89122' },
  { id: 'trans-green', name: '네온 투명', hex: '#77e025', border: '#58b314', transparent: true, opacity: 0.65 }
];

// Brick definitions
export const BRICK_DEFINITIONS = [
  // Standard Bricks
  { id: 'brick_1x1', name: '1×1 브릭', category: 'brick', width: 1, length: 1, height: BRICK_HEIGHT, type: 'standard' },
  { id: 'brick_1x2', name: '1×2 브릭', category: 'brick', width: 1, length: 2, height: BRICK_HEIGHT, type: 'standard' },
  { id: 'brick_1x3', name: '1×3 브릭', category: 'brick', width: 1, length: 3, height: BRICK_HEIGHT, type: 'standard' },
  { id: 'brick_1x4', name: '1×4 브릭', category: 'brick', width: 1, length: 4, height: BRICK_HEIGHT, type: 'standard' },
  { id: 'brick_2x2', name: '2×2 브릭', category: 'brick', width: 2, length: 2, height: BRICK_HEIGHT, type: 'standard' },
  { id: 'brick_2x3', name: '2×3 브릭', category: 'brick', width: 2, length: 3, height: BRICK_HEIGHT, type: 'standard' },
  { id: 'brick_2x4', name: '2×4 브릭', category: 'brick', width: 2, length: 4, height: BRICK_HEIGHT, type: 'standard' },
  { id: 'brick_2x6', name: '2×6 브릭', category: 'brick', width: 2, length: 6, height: BRICK_HEIGHT, type: 'standard' },

  // Flat Plates - Extended Selection with Long & Wide Plates!
  { id: 'plate_1x1', name: '1×1 플레이트', category: 'plate', width: 1, length: 1, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_1x2', name: '1×2 플레이트', category: 'plate', width: 1, length: 2, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_1x4', name: '1×4 롱 플레이트', category: 'plate', width: 1, length: 4, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_1x6', name: '1×6 롱 플레이트', category: 'plate', width: 1, length: 6, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_1x8', name: '1×8 초장축 플레이트', category: 'plate', width: 1, length: 8, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_2x2', name: '2×2 플레이트', category: 'plate', width: 2, length: 2, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_2x4', name: '2×4 플레이트', category: 'plate', width: 2, length: 4, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_2x6', name: '2×6 롱 플레이트', category: 'plate', width: 2, length: 6, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_2x8', name: '2×8 롱 플레이트', category: 'plate', width: 2, length: 8, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_2x10', name: '2×10 대형 롱 플레이트', category: 'plate', width: 2, length: 10, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_4x4', name: '4×4 와이드 플레이트', category: 'plate', width: 4, length: 4, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_4x8', name: '4×8 대형 와이드 플레이트', category: 'plate', width: 4, length: 8, height: PLATE_HEIGHT, type: 'standard' },
  { id: 'plate_6x8', name: '6×8 대형 바닥판 플레이트', category: 'plate', width: 6, length: 8, height: PLATE_HEIGHT, type: 'standard' },

  // Special Bricks
  { id: 'slope_1x2', name: '1×2 지붕 슬로프', category: 'special', width: 1, length: 2, height: BRICK_HEIGHT, type: 'slope' },
  { id: 'slope_2x2', name: '2×2 지붕 슬로프', category: 'special', width: 2, length: 2, height: BRICK_HEIGHT, type: 'slope' },
  { id: 'round_1x1', name: '1×1 원형 브릭', category: 'special', width: 1, length: 1, height: BRICK_HEIGHT, type: 'cylinder' },

  // Doors, Windows & Fences (문 / 창문 / 울타리)
  { id: 'door_1x2x3', name: '1×2 콤팩트 문', category: 'doors_windows', width: 1, length: 2, height: BRICK_HEIGHT * 2, type: 'door' },
  { id: 'door_1x4x5', name: '1×3 하우스 문', category: 'doors_windows', width: 1, length: 3, height: BRICK_HEIGHT * 2, type: 'door' },
  { id: 'window_1x1', name: '1×1 미니 창문 (유리창)', category: 'doors_windows', width: 1, length: 1, height: BRICK_HEIGHT, type: 'window' },
  { id: 'window_1x2x2', name: '1×2 콤팩트 창문 (유리창)', category: 'doors_windows', width: 1, length: 2, height: BRICK_HEIGHT, type: 'window' },
  { id: 'window_1x4x3', name: '1×3 와이드 창문 (유리창)', category: 'doors_windows', width: 1, length: 3, height: BRICK_HEIGHT, type: 'window' },
  { id: 'glass_pane_1x2', name: '1×2 투명 유리 패널', category: 'doors_windows', width: 1, length: 2, height: BRICK_HEIGHT, type: 'glass' },
  { id: 'glass_pane_1x4', name: '1×4 슬림 통유리', category: 'doors_windows', width: 1, length: 4, height: BRICK_HEIGHT, type: 'glass' },
  { id: 'windshield_2x4', name: '2×4 자동차 투명 앞유리', category: 'doors_windows', width: 2, length: 4, height: BRICK_HEIGHT, type: 'windshield' },
  { id: 'fence_1x4', name: '1×4 클래식 울타리', category: 'doors_windows', width: 1, length: 4, height: BRICK_HEIGHT, type: 'fence' },
  { id: 'fence_1x4_lattice', name: '1×4 격자 난간 울타리', category: 'doors_windows', width: 1, length: 4, height: BRICK_HEIGHT, type: 'fence_lattice' },
  { id: 'fence_1x2', name: '1×2 미니 울타리', category: 'doors_windows', width: 1, length: 2, height: BRICK_HEIGHT, type: 'fence' },

  // Vehicle & Wheels (자동차 / 바퀴 부품 - 단일 바퀴 구성)
  { id: 'wheel_left_1x2', name: '1×2 좌측 단일 바퀴', category: 'vehicle', width: 1, length: 2, height: BRICK_HEIGHT, type: 'wheel_single_left' },
  { id: 'wheel_right_1x2', name: '1×2 우측 단일 바퀴', category: 'vehicle', width: 1, length: 2, height: BRICK_HEIGHT, type: 'wheel_single_right' },
  { id: 'wheel_left_large_1x2', name: '1×2 대형 좌측 단일 바퀴', category: 'vehicle', width: 1, length: 2, height: BRICK_HEIGHT, type: 'wheel_single_large_left' },
  { id: 'wheel_right_large_1x2', name: '1×2 대형 우측 단일 바퀴', category: 'vehicle', width: 1, length: 2, height: BRICK_HEIGHT, type: 'wheel_single_large_right' },
  { id: 'car_door_left_1x3', name: '1×3 자동차 좌측 문', category: 'vehicle', width: 1, length: 3, height: BRICK_HEIGHT * 2, type: 'car_door_left' },
  { id: 'car_door_right_1x3', name: '1×3 자동차 우측 문', category: 'vehicle', width: 1, length: 3, height: BRICK_HEIGHT * 2, type: 'car_door_right' },
  { id: 'car_door_left_1x2', name: '1×2 미니 자동차 좌측 문', category: 'vehicle', width: 1, length: 2, height: BRICK_HEIGHT * 2, type: 'car_door_left' },
  { id: 'car_door_right_1x2', name: '1×2 미니 자동차 우측 문', category: 'vehicle', width: 1, length: 2, height: BRICK_HEIGHT * 2, type: 'car_door_right' },
  { id: 'steering_wheel_1x2', name: '1×2 스티어링 운전대', category: 'vehicle', width: 1, length: 2, height: BRICK_HEIGHT, type: 'steering' },
  { id: 'headlight_1x1', name: '1×1 자동차 전조등 브릭', category: 'vehicle', width: 1, length: 1, height: BRICK_HEIGHT, type: 'headlight' },

  // Minifigures & Characters (미니피규어 부품)
  { id: 'minifig_complete', name: '미니피규어 (완성형)', category: 'minifig', width: 1, length: 2, height: BRICK_HEIGHT * 3, type: 'minifig_complete' },
  { id: 'minifig_head', name: '미니피규어 머리 (얼굴)', category: 'minifig', width: 1, length: 1, height: BRICK_HEIGHT, type: 'minifig_head' },
  { id: 'minifig_torso', name: '미니피규어 몸통 (팔/손)', category: 'minifig', width: 1, length: 2, height: BRICK_HEIGHT, type: 'minifig_torso' },
  { id: 'minifig_legs', name: '미니피규어 다리 (골반/발)', category: 'minifig', width: 1, length: 2, height: BRICK_HEIGHT, type: 'minifig_legs' },
  { id: 'minifig_cap', name: '미니피규어 캡 모자', category: 'minifig', width: 1, length: 1, height: PLATE_HEIGHT, type: 'minifig_cap' },
  { id: 'minifig_hair', name: '미니피규어 클래식 헤어', category: 'minifig', width: 1, length: 1, height: PLATE_HEIGHT * 2, type: 'minifig_hair' }
];

export const BRICK_MAP = new Map(BRICK_DEFINITIONS.map(b => [b.id, b]));
export const COLOR_MAP = new Map(LEGO_COLORS.map(c => [c.id, c]));
