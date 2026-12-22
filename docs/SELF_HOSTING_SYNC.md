# 자가 호스팅 & 자동 동기화 가이드 (방안 3 · 2단계 하이브리드)

이 문서는 외부 CDN 핫링크 없이 `tw-db`를 **시놀로지 NAS / Nginx / Docker** 등 본인 서버에서 운영하고,
외형 DB · 아바타 시뮬레이터 · 이벤트 달력 · 업데이트 현황을 주기적으로 갱신하는 방법을 정리합니다.

---

## 1. 기본 폴더 계약 (Phase 1 정적 서빙 ↔ Phase 2 API 승격 호환)

모든 데이터는 `data/*.json`과 `assets/images/*`에 **상대 경로**로 저장됩니다.
`scripts/sync_data_js.py`가 `http://` · `https://` 이미지 URL 유입을 자동으로 차단합니다.

```text
tw-db/
├─ assets/images/
│  ├─ avatar/                 # 아바타 DB 로컬 WebP/PNG
│  ├─ ext_weapon/             # 확장 무기 DB 로컬 WebP/PNG
│  ├─ ext_costume/            # 확장 의상 DB 로컬 WebP/PNG
│  ├─ hair/                   # 헤어 DB 로컬 WebP/PNG
│  ├─ events/                 # 이벤트 달력 로컬 배너 이미지
│  └─ avatar_sim/
│     ├─ lucian_preview.png   # 기본 캐릭터 스테이지 프리뷰
│     ├─ lucian_portrait.png  # 캐릭터 초상화
│     ├─ slot_*.png           # 슬롯 아이콘
│     └─ sprites/<charId>/<slot>/<itemId>/<frame>.png
├─ data/
│  ├─ cosmetics.json          # 외형 DB (avatar, ext_weapon, hair, ext_costume)
│  ├─ events-updates.json     # 이벤트 달력 + 업데이트 현황
│  └─ avatar-sim-manifest.json # 아바타 시뮬레이터 메타데이터 & 염색 팔레트
└─ scripts/
   ├─ extract_cosmetics_events.py  # 저장된 HTML 스냅샷에서 초기 리소스 추출
   ├─ sync_nexon_updates.py        # 공지 수집 / 로컬 에셋 스캔 / CLI 등록
   └─ sync_data_js.py              # 검증 및 file:// 폴백 *.data.js 재생성
```

---

## 2. 시놀로지 NAS / Nginx 정적 배포

1. `tw-db` 폴더 전체를 NAS 웹 공유 폴더(예: `/volume1/web/tw-db`) 또는 Nginx DocumentRoot에 업로드합니다.
2. Web Station(또는 Nginx)에서 정적 사이트로 연결합니다. 별도 빌드나 Node/DB 서버는 필요하지 않습니다.
3. 캐시 권장 설정:
   - `data/*.json`: `Cache-Control: no-cache` (업데이트 즉시 반영)
   - `assets/images/*`: `Cache-Control: public, max-age=604800`

---

## 3. 자동 업데이트 스케줄러 (NAS 작업 스케줄러 / Cron)

매일 1회(또는 점검일 목요일) 아래 명령을 실행하면 공식 공지를 파싱하고 배너 이미지를 **로컬에 다운로드**한 뒤 `*.data.js`까지 검증·재생성을 완료합니다.

```bash
cd /volume1/web/tw-db
python3 scripts/sync_nexon_updates.py --fetch-nexon --scan-assets --run-sync
```

예시 crontab (매일 오전 9시 30분 KST):
```cron
30 9 * * * cd /volume1/web/tw-db && /usr/bin/python3 scripts/sync_nexon_updates.py --fetch-nexon --scan-assets --run-sync >> /volume1/web/tw-db/sync.log 2>&1
```

수동으로 업데이트/이벤트를 추가할 때:
```bash
python3 scripts/sync_nexon_updates.py \
  --add-update --kind live --date 2026-12-24 --version "Ver.9.6x" \
  --title "크리스마스 이벤트 및 패치" \
  --summary "요약 설명" \
  --highlights "항목1|항목2" \
  --run-sync
```

---

## 4. 외형 이미지 & 아바타 시뮬레이터 스프라이트 추가 방법

### A. 외형 DB 썸네일 추가
1. PNG/WebP/JPG 파일을 `assets/images/{avatar,ext_weapon,ext_costume,hair}/`에 복사합니다.
2. 파일명에서 `_`를 공백으로 바꾼 값이 아이템 이름으로 자동 등록됩니다.
3. 실행: `python3 scripts/sync_nexon_updates.py --scan-assets --run-sync`
   (또는 메타데이터 JSON을 `--merge-json <파일>`로 병합: `python3 scripts/extract_cosmetics_events.py --merge-json extra.json --scan-assets`)

### B. 아바타 시뮬레이터 애니메이션 스프라이트 추가
다음 규칙으로 프레임 PNG를 넣으면 `customSprites`에 자동 등록되고 캔버스에서 프레임 애니메이션으로 재생됩니다:
```text
assets/images/avatar_sim/sprites/0_Lucian/costume/my_outfit/01.png
assets/images/avatar_sim/sprites/0_Lucian/costume/my_outfit/02.png
```
실행 후: `python3 scripts/sync_nexon_updates.py --scan-assets --run-sync`

---

## 5. 향후 2단계 (경량 API 서버) 확장 경로

에셋이 수만 장으로 늘어나거나 웹 관리자 UI가 필요해질 때, 프론트엔드 코드 변경 없이 다음만 추가하면 됩니다:
1. FastAPI/Node.js 서버가 기존 `data/*.json`과 `assets/images/*`를 그대로 서빙
2. `/api/cosmetics?tab=avatar&page=1` 등 페이지네이션 엔드포인트 추가
3. 관리자 업로드 폼에서 WebP 변환 후 동일 폴더에 저장하고 `sync_data_js.py` 트리거
