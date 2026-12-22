// Auto-generated from data/calc-buffs.json by scripts/sync_data_js.py for file:// fallback
window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};
window.TW_FALLBACK_DATA.calcBuffs = {
  "version": "2026.12",
  "excludeGroupLabels": {
    "happy_hour": "해피아워 택1",
    "stamp": "도장 택1",
    "club_scroll": "클럽 스크롤 택1",
    "isabel_exp": "이자벨(경험) 택1",
    "eos_shard": "에오스 파편 택1",
    "sweet_potato": "군고구마 택1",
    "title": "칭호 택1",
    "wing_crystal": "윙 크리스탈 택1"
  },
  "exp": {
    "title": "경험치 버프 계산기",
    "unitLabel": "획득 경험치",
    "addLabel": "일반 경험치 배율",
    "basePresets": [
      {
        "id": "siokahn",
        "name": "시오칸하임 대장간",
        "baseExp": 100000,
        "note": "기본 예시값 · 직접 수정 가능"
      },
      {
        "id": "golgoda",
        "name": "골고다 협곡 방어전",
        "baseExp": 200000,
        "note": "기본 예시값 · 직접 수정 가능"
      },
      {
        "id": "void",
        "name": "공허의 영역",
        "baseExp": 300000,
        "note": "기본 예시값 · 직접 수정 가능"
      },
      {
        "id": "custom",
        "name": "기타 (직접 입력)",
        "baseExp": 0,
        "isCustom": true,
        "note": "원하는 기본 경험치를 직접 입력하세요"
      }
    ],
    "buffs": [
      {
        "id": "happy_15",
        "name": "해피아워 1.5배",
        "section": "mult",
        "kind": "mult",
        "rate": 1.5,
        "excludeGroup": "happy_hour",
        "fallbackBadge": "×1.5"
      },
      {
        "id": "happy_20",
        "name": "해피아워 2배",
        "section": "mult",
        "kind": "mult",
        "rate": 2,
        "excludeGroup": "happy_hour",
        "fallbackBadge": "×2"
      },
      {
        "id": "pet_sanctuary",
        "name": "펫 스킬 (경험의 성소)",
        "section": "mult",
        "kind": "mult",
        "rate": 1.01,
        "iconKey": "buffs.펫_스킬_경험의_성소",
        "fallbackBadge": "펫"
      },
      {
        "id": "exp_heart",
        "name": "경험의 심장",
        "section": "offline_tick",
        "kind": "add",
        "rate": 400,
        "iconKey": "buffs.경험의_심장",
        "fallbackBadge": "심"
      },
      {
        "id": "exp_potato",
        "name": "경험의 군고구마",
        "section": "offline_tick",
        "kind": "add",
        "rate": 900,
        "excludeGroup": "sweet_potato",
        "iconKey": "buffs.경험의_군고구마",
        "fallbackBadge": "고"
      },
      {
        "id": "mentor_token",
        "name": "스승의 증표",
        "section": "offline_tick",
        "kind": "add",
        "rate": 80,
        "iconKey": "buffs.스승의_증표",
        "fallbackBadge": "스"
      },
      {
        "id": "challenge_stamp",
        "name": "도전 과제 완료 도장",
        "section": "offline_tick",
        "kind": "add",
        "rate": 400,
        "excludeGroup": "stamp",
        "iconKey": "buffs.도전_과제_완료_도장",
        "fallbackBadge": "도"
      },
      {
        "id": "good_job_100",
        "name": "참 잘했어요 (100%)",
        "section": "offline_tick",
        "kind": "add",
        "rate": 100,
        "excludeGroup": "stamp",
        "iconKey": "buffs.참_잘했어요_100%",
        "fallbackBadge": "참"
      },
      {
        "id": "good_job_150",
        "name": "참 잘했어요 (150%)",
        "section": "offline_tick",
        "kind": "add",
        "rate": 150,
        "excludeGroup": "stamp",
        "iconKey": "buffs.참_잘했어요_150%",
        "fallbackBadge": "참"
      },
      {
        "id": "illumi",
        "name": "일루미네이션 음료",
        "section": "online_only",
        "kind": "add",
        "rate": 15,
        "iconKey": "buffs.일루미네이션_축제_음료",
        "fallbackBadge": "음"
      },
      {
        "id": "snowman",
        "name": "눈사람족 특제 포션",
        "section": "online_only",
        "kind": "add",
        "rate": 100,
        "iconKey": "buffs.눈사람족_특제_포션",
        "fallbackBadge": "눈"
      },
      {
        "id": "club_e1",
        "name": "클럽 스크롤 E1",
        "section": "online_only",
        "kind": "add",
        "rate": 150,
        "excludeGroup": "club_scroll",
        "iconKey": "buffs.클럽_상점_버프_스크롤_Type_E1",
        "fallbackBadge": "E1"
      },
      {
        "id": "club_e2",
        "name": "클럽 스크롤 E2",
        "section": "online_only",
        "kind": "add",
        "rate": 200,
        "excludeGroup": "club_scroll",
        "iconKey": "buffs.클럽_상점_버프_스크롤_Type_E2",
        "fallbackBadge": "E2"
      },
      {
        "id": "warm_eos",
        "name": "따뜻한 에오스의 파편",
        "section": "online_only",
        "kind": "add",
        "rate": 100,
        "excludeGroup": "eos_shard",
        "iconKey": "buffs.따뜻한_에오스의_파편",
        "fallbackBadge": "에"
      },
      {
        "id": "isabel_exp_100",
        "name": "이자벨의 비법(경험)",
        "section": "online_only",
        "kind": "add",
        "rate": 100,
        "excludeGroup": "isabel_exp",
        "iconKey": "buffs.이자벨의_비법_경험",
        "fallbackBadge": "이"
      },
      {
        "id": "isabel_exp_500",
        "name": "이자벨의 묘약(경험)",
        "section": "online_only",
        "kind": "add",
        "rate": 500,
        "excludeGroup": "isabel_exp",
        "iconKey": "buffs.이자벨의_묘약_경험",
        "fallbackBadge": "이"
      },
      {
        "id": "isabel_exp_1000",
        "name": "이자벨의 선약(경험)",
        "section": "online_only",
        "kind": "add",
        "rate": 1000,
        "excludeGroup": "isabel_exp",
        "iconKey": "buffs.이자벨의_선약_경험",
        "fallbackBadge": "이"
      },
      {
        "id": "legend_potato",
        "name": "전설의 군고구마",
        "section": "online_only",
        "kind": "add",
        "rate": 1000,
        "excludeGroup": "sweet_potato",
        "iconKey": "buffs.전설의_군고구마",
        "fallbackBadge": "전"
      },
      {
        "id": "top_eos",
        "name": "최상급 에오스의 파편",
        "section": "online_only",
        "kind": "add",
        "rate": 500,
        "excludeGroup": "eos_shard",
        "iconKey": "buffs.최상급_에오스의_파편",
        "fallbackBadge": "최"
      },
      {
        "id": "early_bird",
        "name": "얼리버드 부스터",
        "section": "online_only",
        "kind": "add",
        "rate": 300,
        "iconKey": "buffs.얼리버드_경험치_부스터",
        "fallbackBadge": "얼"
      },
      {
        "id": "special_attend",
        "name": "스페셜 출석체크",
        "section": "online_only",
        "kind": "add",
        "rate": 100,
        "iconKey": "buffs.스페셜_출석체크",
        "fallbackBadge": "출"
      },
      {
        "id": "helm_exp",
        "name": "투구 부가 경험치",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "editable": true,
        "iconKey": "buffs.투구_부가_경험치",
        "fallbackBadge": "투"
      },
      {
        "id": "siokahn_core",
        "name": "시오칸 코어",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "editable": true,
        "iconKey": "buffs.시오칸_코어",
        "fallbackBadge": "코"
      },
      {
        "id": "title_rabbit",
        "name": "칭호(청아한 달토끼)",
        "section": "online_only",
        "kind": "add",
        "rate": 150,
        "excludeGroup": "title",
        "iconKey": "buffs.칭호_청아한_달토끼",
        "fallbackBadge": "칭"
      },
      {
        "id": "title_23rd",
        "name": "칭호(23주년)",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "excludeGroup": "title",
        "iconKey": "buffs.칭호_23주년",
        "fallbackBadge": "칭"
      },
      {
        "id": "explore_exp",
        "name": "탐험 포인트",
        "section": "online_only",
        "kind": "add",
        "rate": 100,
        "iconKey": "buffs.탐험_포인트_경험치_증가",
        "fallbackBadge": "탐"
      },
      {
        "id": "rune_crystal",
        "name": "룬 크리스탈 경험치",
        "section": "online_only",
        "kind": "add",
        "rate": 100,
        "iconKey": "buffs.룬_크리스탈_경험치",
        "fallbackBadge": "룬"
      },
      {
        "id": "nenyafle_cat",
        "name": "네냐플 고양이 버프",
        "section": "online_only",
        "kind": "add",
        "rate": 30,
        "iconKey": "buffs.네냐플_고양이_버프",
        "fallbackBadge": "고"
      },
      {
        "id": "pet_hatch",
        "name": "펫 부화 보너스",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "iconKey": "buffs.펫_부화_보너스_30일",
        "fallbackBadge": "펫"
      },
      {
        "id": "advice_flower",
        "name": "조언의 꽃",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "iconKey": "buffs.조언의_꽃_30일",
        "fallbackBadge": "조"
      },
      {
        "id": "card_exp",
        "name": "카드 (경험치 증가)",
        "section": "online_only",
        "kind": "add",
        "rate": 9,
        "iconKey": "buffs.카드_경험치_증가",
        "fallbackBadge": "카"
      },
      {
        "id": "event_etc",
        "name": "그외 이벤트 버프",
        "section": "online_only",
        "kind": "add",
        "rate": 0,
        "editable": true,
        "fallbackBadge": "E"
      }
    ]
  },
  "rare": {
    "title": "레어 버프 계산기",
    "unitLabel": "레어 획득 확률",
    "addLabel": "일반 레어 배율",
    "buffs": [
      {
        "id": "happy_15",
        "name": "해피아워 1.5배",
        "section": "mult",
        "kind": "mult",
        "rate": 1.5,
        "excludeGroup": "happy_hour",
        "fallbackBadge": "×1.5"
      },
      {
        "id": "happy_20",
        "name": "해피아워 2배",
        "section": "mult",
        "kind": "mult",
        "rate": 2,
        "excludeGroup": "happy_hour",
        "fallbackBadge": "×2"
      },
      {
        "id": "rare_heart",
        "name": "레어의 심장",
        "section": "offline_tick",
        "kind": "add",
        "rate": 250,
        "iconKey": "buffs.레어의_심장",
        "fallbackBadge": "레"
      },
      {
        "id": "mentor_token",
        "name": "스승의 증표",
        "section": "offline_tick",
        "kind": "add",
        "rate": 80,
        "iconKey": "buffs.스승의_증표",
        "fallbackBadge": "스"
      },
      {
        "id": "challenge_stamp",
        "name": "도전 과제 완료 도장",
        "section": "offline_tick",
        "kind": "add",
        "rate": 400,
        "excludeGroup": "stamp",
        "iconKey": "buffs.도전_과제_완료_도장",
        "fallbackBadge": "도"
      },
      {
        "id": "good_job_100",
        "name": "참 잘했어요 (100%)",
        "section": "offline_tick",
        "kind": "add",
        "rate": 100,
        "excludeGroup": "stamp",
        "iconKey": "buffs.참_잘했어요_100%",
        "fallbackBadge": "참"
      },
      {
        "id": "good_job_150",
        "name": "참 잘했어요 (150%)",
        "section": "offline_tick",
        "kind": "add",
        "rate": 150,
        "excludeGroup": "stamp",
        "iconKey": "buffs.참_잘했어요_150%",
        "fallbackBadge": "참"
      },
      {
        "id": "club_r1",
        "name": "클럽 스크롤 R1",
        "section": "online_only",
        "kind": "add",
        "rate": 150,
        "excludeGroup": "club_scroll",
        "iconKey": "buffs.클럽_상점_버프_스크롤_Type_R1",
        "fallbackBadge": "R1"
      },
      {
        "id": "club_r2",
        "name": "클럽 스크롤 R2",
        "section": "online_only",
        "kind": "add",
        "rate": 200,
        "excludeGroup": "club_scroll",
        "iconKey": "buffs.클럽_상점_버프_스크롤_Type_R2",
        "fallbackBadge": "R2"
      },
      {
        "id": "isabel_luck",
        "name": "이자벨의 비법(행운)",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "iconKey": "buffs.이자벨의_비법_행운",
        "fallbackBadge": "이"
      },
      {
        "id": "lotto_charm",
        "name": "로토의 부적",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "iconKey": "buffs.로토의_부적",
        "fallbackBadge": "로"
      },
      {
        "id": "pet_treasure",
        "name": "펫 스킬 - 보물찾기",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "iconKey": "buffs.펫_스킬_보물찾기",
        "fallbackBadge": "펫"
      },
      {
        "id": "helm_rare",
        "name": "투구 부가 레어",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "iconKey": "buffs.투구_부가_레어",
        "fallbackBadge": "투"
      },
      {
        "id": "nenyafle_cat",
        "name": "네냐플 고양이 버프",
        "section": "online_only",
        "kind": "add",
        "rate": 30,
        "iconKey": "buffs.네냐플_고양이_버프",
        "fallbackBadge": "고"
      },
      {
        "id": "tw_spirit",
        "name": "테일즈위버의 기운",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "iconKey": "buffs.테일즈위버의_기운",
        "fallbackBadge": "테"
      },
      {
        "id": "title_rune5",
        "name": "칭호(룬의 아이들V)",
        "section": "online_only",
        "kind": "add",
        "rate": 100,
        "excludeGroup": "title",
        "iconKey": "buffs.칭호_룬의_아이들V",
        "fallbackBadge": "칭"
      },
      {
        "id": "title_devil",
        "name": "칭호(빙고의 악마)",
        "section": "online_only",
        "kind": "add",
        "rate": 50,
        "excludeGroup": "title",
        "iconKey": "buffs.칭호_빙고의_악마",
        "fallbackBadge": "칭"
      },
      {
        "id": "title_angel",
        "name": "칭호(빙고의 천사)",
        "section": "online_only",
        "kind": "add",
        "rate": 80,
        "excludeGroup": "title",
        "iconKey": "buffs.칭호_빙고의_천사",
        "fallbackBadge": "칭"
      },
      {
        "id": "title_demonking",
        "name": "칭호(빙고의 마왕)",
        "section": "online_only",
        "kind": "add",
        "rate": 100,
        "excludeGroup": "title",
        "iconKey": "buffs.칭호_빙고의_마왕",
        "fallbackBadge": "칭"
      },
      {
        "id": "title_hero",
        "name": "칭호(빙고의 용사)",
        "section": "online_only",
        "kind": "add",
        "rate": 120,
        "excludeGroup": "title",
        "iconKey": "buffs.칭호_빙고의_용사",
        "fallbackBadge": "칭"
      },
      {
        "id": "explore_rare",
        "name": "탐험 포인트",
        "section": "online_only",
        "kind": "add",
        "rate": 100,
        "iconKey": "buffs.탐험_포인트_아이템_획득_확률_상승",
        "fallbackBadge": "탐"
      },
      {
        "id": "card_rare",
        "name": "카드 (레어)",
        "section": "online_only",
        "kind": "add",
        "rate": 20,
        "iconKey": "buffs.카드_레어",
        "fallbackBadge": "카"
      },
      {
        "id": "rune_legacy",
        "name": "룬 스킬 - 위대한 유산",
        "section": "online_only",
        "kind": "add",
        "rate": 40,
        "iconKey": "buffs.룬_스킬_위대한_유산",
        "fallbackBadge": "룬"
      },
      {
        "id": "clover",
        "name": "행운의 네잎클로버",
        "section": "online_only",
        "kind": "add",
        "rate": 100,
        "iconKey": "buffs.행운의_네잎클로버",
        "fallbackBadge": "행"
      },
      {
        "id": "wing_red",
        "name": "레드 윙",
        "section": "online_only",
        "kind": "add",
        "rate": 10,
        "excludeGroup": "wing_crystal",
        "iconKey": "buffs.레드_윙_크리스탈",
        "fallbackBadge": "윙"
      },
      {
        "id": "wing_blue",
        "name": "블루 윙",
        "section": "online_only",
        "kind": "add",
        "rate": 10,
        "excludeGroup": "wing_crystal",
        "iconKey": "buffs.블루_윙_크리스탈",
        "fallbackBadge": "윙"
      },
      {
        "id": "wing_yellow",
        "name": "옐로우 윙",
        "section": "online_only",
        "kind": "add",
        "rate": 10,
        "excludeGroup": "wing_crystal",
        "iconKey": "buffs.옐로우_윙_크리스탈",
        "fallbackBadge": "윙"
      },
      {
        "id": "wing_purple",
        "name": "퍼플 윙",
        "section": "online_only",
        "kind": "add",
        "rate": 10,
        "excludeGroup": "wing_crystal",
        "iconKey": "buffs.퍼플_윙_크리스탈",
        "fallbackBadge": "윙"
      },
      {
        "id": "wing_royal_red",
        "name": "로얄 레드 윙",
        "section": "online_only",
        "kind": "add",
        "rate": 20,
        "excludeGroup": "wing_crystal",
        "iconKey": "buffs.로얄_레드_윙_크리스탈",
        "fallbackBadge": "윙"
      },
      {
        "id": "wing_royal_blue",
        "name": "로얄 블루 윙",
        "section": "online_only",
        "kind": "add",
        "rate": 20,
        "excludeGroup": "wing_crystal",
        "iconKey": "buffs.로얄_블루_윙_크리스탈",
        "fallbackBadge": "윙"
      },
      {
        "id": "wing_royal_yellow",
        "name": "로얄 옐로우 윙",
        "section": "online_only",
        "kind": "add",
        "rate": 20,
        "excludeGroup": "wing_crystal",
        "iconKey": "buffs.로얄_옐로우_윙_크리스탈",
        "fallbackBadge": "윙"
      },
      {
        "id": "wing_royal_purple",
        "name": "로얄 퍼플 윙",
        "section": "online_only",
        "kind": "add",
        "rate": 20,
        "excludeGroup": "wing_crystal",
        "iconKey": "buffs.로얄_퍼플_윙_크리스탈",
        "fallbackBadge": "윙"
      },
      {
        "id": "wing_phantom",
        "name": "팬텀 윙",
        "section": "online_only",
        "kind": "add",
        "rate": 30,
        "excludeGroup": "wing_crystal",
        "iconKey": "buffs.팬텀_윙_크리스탈",
        "fallbackBadge": "윙"
      },
      {
        "id": "event_etc",
        "name": "그외 이벤트 버프",
        "section": "online_only",
        "kind": "add",
        "rate": 0,
        "editable": true,
        "fallbackBadge": "E"
      }
    ]
  }
};
