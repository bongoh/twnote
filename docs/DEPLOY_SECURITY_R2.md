# Cloudflare R2 이미지 분리 및 비공개 배포 가이드

이 문서는 대용량 외형 이미지(`avatar/`, `ext_weapon/`, `ext_costume/`, `hair/`, `avatar_sim/`)를 Git/Pages 저장소에서 **Cloudflare R2**로 분리하고, **`js/asset-config.js` (`TWAsset`)**와 연동하는 절차를 정리합니다.

> 현재 기본값은 로컬 전용 모드(`R2_BASE = ""`, `deployFlags.r2Enabled = false`)입니다.

---

## 1. R2 버킷 경로 구조

`js/asset-config.js`의 `R2_PREFIXES`는 아래 5개 경로를 자동으로 R2 URL로 분기합니다.

```text
var R2_PREFIXES = ["avatar/", "ext_weapon/", "ext_costume/", "hair/", "avatar_sim/"];
```

버킷 내부 구조는 `assets/images/` 하위 폴더 구조와 동일하게 맞춥니다.

```text
<r2-bucket>/
└── images/
    ├── avatar/       # 아바타 썸네일 (.webp)
    ├── ext_weapon/   # 확장 무기 썸네일 (.webp)
    ├── ext_costume/  # 확장 의상 썸네일 (.webp)
    ├── hair/         # 헤어 썸네일 (.webp)
    └── avatar_sim/   # 코디 시뮬레이터 파츠/아틀라스
```

- `data/cosmetics.json`에는 `avatar/...`, `ext_weapon/...`, `ext_costume/...`, `hair/...` 상대 경로만 기록합니다.
- 로컬(`file://`, `localhost`)에서는 `./assets/images/<상대경로>`를 사용하고, 배포 환경(`https://`)에서 `r2Enabled = true`일 때만 `<R2_BASE><상대경로>`로 자동 변환됩니다.

---

## 2. 이미지 업로드 명령 예시

### 방법 A. `rclone sync` (대량 동기화 권장)

`rclone config`로 `r2` 리모트를 등록한 뒤 실행합니다.

```bash
rclone sync ./assets/images/avatar/      r2:<bucket-name>/images/avatar/      --transfers 16 --checkers 16 --progress
rclone sync ./assets/images/ext_weapon/  r2:<bucket-name>/images/ext_weapon/  --transfers 16 --checkers 16 --progress
rclone sync ./assets/images/ext_costume/ r2:<bucket-name>/images/ext_costume/ --transfers 16 --checkers 16 --progress
rclone sync ./assets/images/hair/        r2:<bucket-name>/images/hair/        --transfers 16 --checkers 16 --progress
rclone sync ./assets/images/avatar_sim/  r2:<bucket-name>/images/avatar_sim/  --transfers 16 --checkers 16 --progress
```

`tmp_avatar_dump/`에 모아둔 아바타 시뮬레이터용 전체 덤프를 올릴 때는:

```bash
rclone sync ./tmp_avatar_dump/ r2:<bucket-name>/images/avatar_sim/ --transfers 16 --progress
```

### 방법 B. `wrangler r2 object put` (단일/소수 파일 업로드)

```bash
npx wrangler r2 object put <bucket-name>/images/avatar/av_000__파일럿_캡.webp \
  --file ./assets/images/avatar/av_000__파일럿_캡.webp \
  --content-type image/webp \
  --cache-control "public, max-age=31536000, immutable"
```

---

## 3. R2 CORS 정책 JSON

배포 도메인에서 이미지 로드 및 코디 시뮬레이터 Canvas PNG 내보내기가 차단되지 않도록 R2 버킷 Settings → CORS Policy에 아래를 적용합니다.

```json
[
  {
    "AllowedOrigins": [
      "https://<your-pages-project>.pages.dev",
      "https://<your-custom-domain>"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag", "Content-Length"],
    "MaxAgeSeconds": 86400
  }
]
```

---

## 4. `js/asset-config.js` 활성화

업로드 및 공개 URL(또는 커스텀 도메인) 확인 후 `js/asset-config.js`에서 아래 값만 변경합니다.

```js
var R2_BASE = "https://pub-xxxxxxxxxxxxxxxx.r2.dev/images/";

var deployFlags = {
  pagesEnabled: true,
  accessEnabled: true, // Cloudflare Access 사용 시
  r2Enabled: true
};
```

> 주의: `R2_BASE` 끝의 `/images/`까지 정확히 맞춰야 `TWAsset.resolveImageUrl("avatar/...")`이 올바른 경로를 생성합니다.

---

## 5. Git 저장소 용량 절감 (`.gitignore`)

R2 업로드가 끝나고 배포 환경에서 이미지 정상 출력을 확인했다면, `.gitignore`의 아래 5줄 주석(`#`)을 해제합니다.

```gitignore
assets/images/avatar/
assets/images/ext_weapon/
assets/images/ext_costume/
assets/images/hair/
assets/images/avatar_sim/
```

---

## 6. 지연 로드 & 대용량 최적화 동작 확인

- `index.html`: `file://` 환경에서만 `./data/cosmetics.data.js`를 로드하고, `http:`/`https:` 환경에서는 초기 부팅 시 다운로드하지 않습니다.
- `js/app.js` / `js/items-db.js`: 배포(`http:`/`https:`) 환경에서 외형 탭(`아바타 DB`, `확장 무기 DB`, `확장 의상 DB`, `헤어 DB`)에 최초 진입할 때만 `./data/cosmetics.json`을 1회 `fetch`합니다.
- 외형 목록은 **페이지당 60개**(120개 전환 가능)로 슬라이싱되며, 모든 썸네일은 `loading="lazy"`, `decoding="async"`, 인라인 `onerror` 없는 캡처 이벤트 폴백으로 동작합니다.

---

## 7. 카탈로그 재생성 절차

새로운 외형 덤프나 CSV/JSON을 추가한 뒤 아래 순서로 갱신합니다.

```bash
python3 scripts/build_cosmetics_catalog.py --dry-run
python3 scripts/build_cosmetics_catalog.py
python3 scripts/sync_data_js.py
python3 scripts/audit_all.py
```

- 다른 폴더의 CSV/JSON 카탈로그를 쓸 때는 `--source-dir <경로>` 옵션을 넘깁니다.
