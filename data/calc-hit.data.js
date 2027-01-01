// Auto-generated from data/calc-hit.json by scripts/sync_data_js.py for file:// fallback
window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};
window.TW_FALLBACK_DATA.calcHit = {
  "version": "2026.12",
  "calcTypes": [
    "찌르기",
    "베기",
    "물리 복합",
    "마법 베기",
    "마법 공격",
    "마법 방어"
  ],
  "relicDefaults": {
    "name": "신조의 렐릭",
    "baseAcc": 17,
    "abilityLabel": "불사의 적중검",
    "iconKey": "hit.relic"
  },
  "avatarDefaults": {
    "baseAcc": 15,
    "baseCrit": 0,
    "iconKey": "hit.avatar"
  },
  "titleIconKey": "hit.title",
  "titles": [
    {
      "id": "none",
      "name": "없음",
      "acc": 0,
      "crit": 0
    },
    {
      "id": "dawn_lord",
      "name": "새벽의 군주",
      "acc": 60,
      "crit": 0
    },
    {
      "id": "eclipse",
      "name": "이클립스",
      "acc": 40,
      "crit": 0
    },
    {
      "id": "children_rune_5",
      "name": "룬의 아이들 V",
      "acc": 11,
      "crit": 0
    },
    {
      "id": "burning_rush_master",
      "name": "Burning Rush Master (버닝 · 올스탯+10 · 경치+30%)",
      "acc": 10,
      "crit": 10
    }
  ],
  "dexBuffs": [
    {
      "id": "bless",
      "name": "축복",
      "kind": "dexPct",
      "value": 10,
      "group": "bless",
      "iconKey": "buff.bless",
      "note": "기본 축복 버프"
    },
    {
      "id": "isabelBless",
      "name": "이자벨의 비법 · 비율 능력치",
      "kind": "dexPct",
      "value": 10,
      "group": "",
      "iconKey": "buff.isabelBless",
      "note": "DEX/AGI +10% · 특선 묘약과 중복 가능"
    },
    {
      "id": "club",
      "name": "클럽 버프",
      "kind": "dexPct",
      "value": 5,
      "group": "club",
      "iconKey": "buff.club",
      "note": "기본 클럽 능력치 버프"
    },
    {
      "id": "clubS",
      "name": "클럽 버프 · 강화",
      "kind": "dexPct",
      "value": 10,
      "group": "club",
      "iconKey": "buff.clubS",
      "note": "일반 클럽 버프와 중복 불가"
    },
    {
      "id": "petS",
      "name": "펫 집중 · 스탯",
      "kind": "dexPct",
      "value": 10,
      "iconKey": "buff.petS",
      "note": "펫 스킬 배율"
    },
    {
      "id": "runeDex",
      "name": "룬 스킬 · 스탯 증폭",
      "kind": "dexPct",
      "value": 5,
      "iconKey": "buff.runeDex",
      "note": "룬 정원 스탯 배율"
    },
    {
      "id": "insight",
      "name": "통찰의 비약 (대)",
      "kind": "dexFlat",
      "value": 100,
      "group": "insight",
      "iconKey": "buff.insight",
      "note": "DEX +100 · 5분 (통찰/민첩 비약 택1)"
    },
    {
      "id": "insightXL",
      "name": "통찰의 비약 (특대)",
      "kind": "dexFlat",
      "value": 200,
      "group": "insight",
      "iconKey": "buff.insightXL",
      "note": "DEX +200 · 1분 (통찰/민첩 비약 택1)"
    },
    {
      "id": "trust",
      "name": "改-신뢰의 물약",
      "kind": "dexFlat",
      "value": 30,
      "iconKey": "buff.trust",
      "note": "올스탯 +6~34 (친밀도 기준)"
    },
    {
      "id": "samijin",
      "name": "사미선령지채",
      "kind": "allStatFlat",
      "value": 30,
      "iconKey": "buff.samijin",
      "note": "올스탯 +30"
    },
    {
      "id": "isabelFixed",
      "name": "이자벨의 비법 · 고정 능력치",
      "kind": "allStatFlat",
      "value": 20,
      "group": "",
      "iconKey": "buff.isabelFixed",
      "note": "올스탯 +20 · 특선 묘약과 중복 가능"
    },
    {
      "id": "crown",
      "name": "크라운 내실",
      "kind": "dexFlat",
      "value": 20,
      "iconKey": "buff.crown",
      "note": "크라운 능력치 보정"
    },
    {
      "id": "card",
      "name": "몬스터 카드",
      "kind": "dexFlat",
      "value": 15,
      "iconKey": "buff.card",
      "note": "카드 DEX 보정"
    },
    {
      "id": "isabelHit",
      "name": "이자벨의 비법 · 명중",
      "kind": "hitFlat",
      "value": 50,
      "group": "isabelHit",
      "iconKey": "buff.isabelHit",
      "note": "특선 묘약과 중복 불가"
    },
    {
      "id": "isabelHitSpecial",
      "name": "이자벨의 특선 묘약 · 명중",
      "kind": "hitFlat",
      "value": 80,
      "group": "isabelHit",
      "iconKey": "buff.isabelHitSpecial",
      "note": "일반 비법과 중복 불가"
    },
    {
      "id": "runeHit",
      "name": "룬 스킬 · 예리한 눈",
      "kind": "hitFlat",
      "value": 30,
      "iconKey": "buff.runeHit",
      "note": "룬 스킬 명중 보정"
    },
    {
      "id": "excavation",
      "name": "발굴지 중앙 비석",
      "kind": "hitFlat",
      "value": 140,
      "finalCrit": 140,
      "iconKey": "buff.excavation",
      "note": "발굴지 비석 명중 +140 · 최종 크리 +140"
    },
    {
      "id": "isabelRatioSpecial",
      "name": "이자벨의 특선 묘약 · 비율 능력치",
      "kind": "dexPct",
      "value": 50,
      "group": "",
      "iconKey": "buff.isabelBless",
      "note": "DEX/AGI +50% · 비법과 중복 가능"
    }
  ],
  "huntingGrounds": [
    {
      "id": "abandon_5",
      "group": "어밴던 로드",
      "name": "어밴던로드 5단계",
      "minAcc": 1050,
      "maxAcc": 1050
    },
    {
      "id": "abandon_6",
      "group": "어밴던 로드",
      "name": "어밴던로드 6단계",
      "minAcc": 1600,
      "maxAcc": 1650
    },
    {
      "id": "abyss_phoenix_hard",
      "group": "어비스 계열",
      "name": "신조의 둥지(어려움)",
      "minAcc": 1300,
      "maxAcc": 1350
    },
    {
      "id": "abyss_deep_hell",
      "group": "어비스 계열",
      "name": "어비스 심층(지옥)",
      "minAcc": 1350,
      "maxAcc": 1400
    },
    {
      "id": "abyss_coremaster",
      "group": "어비스 계열",
      "name": "어비스 코어마스터 던전",
      "minAcc": 1450,
      "maxAcc": 1500
    },
    {
      "id": "abyss_ex",
      "group": "어비스 계열",
      "name": "어비스 EX",
      "minAcc": 1500,
      "maxAcc": 1550
    },
    {
      "id": "palsaek_wrath",
      "group": "팔색조",
      "name": "번뜩이는 분노",
      "minAcc": 1000,
      "maxAcc": 1000
    },
    {
      "id": "palsaek_desire",
      "group": "팔색조",
      "name": "분노하는 갈망",
      "minAcc": 1450,
      "maxAcc": 1500
    },
    {
      "id": "palsaek_gramzon",
      "group": "팔색조",
      "name": "팔색조의 꿈(그람존)",
      "minAcc": 1550,
      "maxAcc": 1550
    },
    {
      "id": "eclipse_6_boss",
      "group": "주요 보스 · 사냥터",
      "name": "이클립스 6보스",
      "minAcc": 1600,
      "maxAcc": 1650,
      "questId": "eclipse_boss",
      "critCut": 3150
    },
    {
      "id": "siokahn_mid",
      "group": "주요 보스 · 사냥터",
      "name": "시오칸하임 중간보스",
      "minAcc": 1680,
      "maxAcc": 1680
    },
    {
      "id": "siokahn_odin",
      "group": "주요 보스 · 사냥터",
      "name": "시오칸하임 오딘",
      "minAcc": 1700,
      "maxAcc": 1700
    },
    {
      "id": "taskforce_boss",
      "group": "주요 보스 · 사냥터",
      "name": "별동대 토벌 보스",
      "minAcc": 1700,
      "maxAcc": 1700
    },
    {
      "id": "moon_queen_train",
      "group": "주요 보스 · 사냥터",
      "name": "달의 여왕 군대 훈련소",
      "minAcc": 1700,
      "maxAcc": 1750
    },
    {
      "id": "vestige",
      "group": "주요 보스 · 사냥터",
      "name": "베스티지",
      "minAcc": 1800,
      "maxAcc": 1850
    },
    {
      "id": "supply_reclaim",
      "group": "주요 보스 · 사냥터",
      "name": "보급품 탈환",
      "minAcc": 2100,
      "maxAcc": 2150
    },
    {
      "id": "chaos_land",
      "group": "주요 보스 · 사냥터",
      "name": "혼란의 대지",
      "minAcc": 2150,
      "maxAcc": 2150
    },
    {
      "id": "apeteria_norm",
      "group": "주요 보스 · 사냥터",
      "name": "아페테리아 일반",
      "minAcc": 2150,
      "maxAcc": 2200,
      "questId": "apeteria_normal",
      "critCut": 4000
    },
    {
      "id": "orly_defense",
      "group": "주요 보스 · 사냥터",
      "name": "오를리 방어전",
      "minAcc": 2150,
      "maxAcc": 2200
    },
    {
      "id": "architect_mine",
      "group": "주요 보스 · 사냥터",
      "name": "설계자의 채굴장",
      "minAcc": 2150,
      "maxAcc": 2200
    },
    {
      "id": "eclipse_raid",
      "group": "주요 보스 · 사냥터",
      "name": "이클립스 토벌전",
      "minAcc": 2300,
      "maxAcc": 2350,
      "questId": "eclipse_raid",
      "critCut": 4300
    },
    {
      "id": "apeteria_hard_hg",
      "group": "주요 보스 · 사냥터",
      "name": "아페테리아 어려움",
      "minAcc": 2400,
      "maxAcc": 2450,
      "questId": "apeteria_hard",
      "critCut": 4300
    },
    {
      "id": "golgoda_mob",
      "group": "주요 보스 · 사냥터",
      "name": "골고다 협곡 방어전 잡몹",
      "minAcc": 2400,
      "maxAcc": 2450
    },
    {
      "id": "apeteria_ex",
      "group": "주요 보스 · 사냥터",
      "name": "아페테리아 EX",
      "minAcc": 2450,
      "maxAcc": 2500
    },
    {
      "id": "final_battle",
      "group": "주요 보스 · 사냥터",
      "name": "최후의 결전",
      "minAcc": 2450,
      "maxAcc": 2500
    },
    {
      "id": "void_realm",
      "group": "주요 보스 · 사냥터",
      "name": "공허의 영역",
      "minAcc": 2500,
      "maxAcc": 2550
    },
    {
      "id": "joy_normal",
      "group": "주요 보스 · 사냥터",
      "name": "추종하는 환희 일반",
      "minAcc": 2650,
      "maxAcc": 2700
    },
    {
      "id": "sorrow_normal",
      "group": "주요 보스 · 사냥터",
      "name": "응시하는 슬픔 일반",
      "minAcc": 2650,
      "maxAcc": 2700
    },
    {
      "id": "joy_afterimage",
      "group": "주요 보스 · 사냥터",
      "name": "환희의 잔상",
      "minAcc": 2800,
      "maxAcc": 2850
    },
    {
      "id": "joy_hard",
      "group": "주요 보스 · 사냥터",
      "name": "추종하는 환희 어려움",
      "minAcc": 2950,
      "maxAcc": 3000
    },
    {
      "id": "sorrow_hard",
      "group": "주요 보스 · 사냥터",
      "name": "응시하는 슬픔 어려움",
      "minAcc": 2950,
      "maxAcc": 3000
    },
    {
      "id": "relic_sanc_7_10",
      "group": "고대 렐릭의 성소",
      "name": "렐릭 성소 7~10단계",
      "minAcc": 1700,
      "maxAcc": 1700
    },
    {
      "id": "relic_sanc_11_13",
      "group": "고대 렐릭의 성소",
      "name": "렐릭 성소 11~13단계",
      "minAcc": 2400,
      "maxAcc": 2450
    },
    {
      "id": "relic_sanc_14_16",
      "group": "고대 렐릭의 성소",
      "name": "렐릭 성소 14~16단계",
      "minAcc": 2450,
      "maxAcc": 2500
    },
    {
      "id": "relic_sanc_17_20",
      "group": "고대 렐릭의 성소",
      "name": "렐릭 성소 17~20단계",
      "minAcc": 2450,
      "maxAcc": 2500
    },
    {
      "id": "colorless_land",
      "group": "주요 보스 · 사냥터",
      "name": "색을 잃은 땅 (명중 컷 없음)",
      "minAcc": 0,
      "maxAcc": 0
    },
    {
      "id": "golgoda_vanguard",
      "group": "주요 보스 · 사냥터",
      "name": "골고다 협곡 선봉대",
      "minAcc": 2450,
      "maxAcc": 2500
    },
    {
      "id": "siokahn_forge",
      "group": "주요 보스 · 사냥터",
      "name": "형제의 대장간",
      "minAcc": 1750,
      "maxAcc": 1800
    },
    {
      "id": "origin_of_ruin",
      "group": "주요 보스 · 사냥터",
      "name": "파멸의 기원",
      "minAcc": 2150,
      "maxAcc": 2200
    },
    {
      "id": "relic_sanc_1_3",
      "group": "고대 렐릭의 성소",
      "name": "렐릭 성소 1~3단계",
      "minAcc": 1480,
      "maxAcc": 1480
    },
    {
      "id": "relic_sanc_4_6",
      "group": "고대 렐릭의 성소",
      "name": "렐릭 성소 4~6단계",
      "minAcc": 1550,
      "maxAcc": 1550
    }
  ],
  "bossCutlines": [
    {
      "id": "abyss_shinjo",
      "name": "어비스 지옥 · 신조 어려움",
      "acc": 1350,
      "crit": 2400,
      "questId": "abyss_treasure",
      "sub": "4각 핵심 파밍 컷라인 (ver.261105)",
      "tone": "mint"
    },
    {
      "id": "eclipse_6",
      "name": "이클립스 6보스",
      "acc": 1650,
      "crit": 3150,
      "questId": "eclipse_boss",
      "sub": "체력 60만+ · 장비 주스탯 1500~1700+",
      "tone": "peach"
    },
    {
      "id": "apeteria_normal",
      "name": "아페테리아 (일반)",
      "acc": 2150,
      "crit": 4000,
      "questId": "apeteria_normal",
      "sub": "에타 Lv.5+ · 방어구 연마 5 / 체력 연마 10",
      "tone": "sky"
    },
    {
      "id": "apeteria_hard",
      "name": "토벌전 · 아페테리아 (어려움)",
      "acc": 2400,
      "crit": 4300,
      "questId": "apeteria_hard",
      "sub": "최상위 보스 풀도핑 컷라인 (ver.261105)",
      "tone": "lavender"
    },
    {
      "id": "orly_vestige",
      "name": "오방베스 (오방헬 · 베스티지)",
      "acc": 2150,
      "crit": 4000,
      "questId": "orly_hell_vestige",
      "sub": "베스티지(명중 1,800+) + 오를리 방어전 지옥(명중 2,150 / 크리 4,000) 묶음 파티",
      "tone": "sky"
    },
    {
      "id": "joy_sorrow_normal",
      "name": "추종하는 환희 · 응시하는 슬픔 (일반 · 주화단)",
      "acc": 2650,
      "crit": 4300,
      "questId": "rubicona_end",
      "sub": "주화단 진입 구간 (에타 41+ · 마을 스탯 3,100+ · 공허 2,500+)",
      "tone": "peach"
    },
    {
      "id": "joy_sorrow_hard",
      "name": "추종하는 환희 · 응시하는 슬픔 (어려움)",
      "acc": 2950,
      "crit": 4600,
      "questId": "rubicona_end",
      "sub": "최상위 엔드 세크리드 구간 (감정 격리실 2,950 / 4,800 · 주간 SEED 한도 공유)",
      "tone": "lavender"
    }
  ]
};
