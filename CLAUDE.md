# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## 프로젝트 개요

**목표품질 기술서 관리 앱** — 잉크·화학 제품 개발 시 반복 작성하는 "목표품질 기술서(Ink Quality Inspection Check List)"를 검토항목 DB에서 골라 조립하고, 원본 엑셀 양식 그대로 `.xlsx`로 내보내는 단일 사용자용 오프라인 웹앱.

- **기술 스택**: 순수 HTML / CSS / JavaScript (빌드 도구 없음, 프레임워크 없음)
- **외부 라이브러리**: SheetJS(`xlsx.js`) 1개만 허용 — 로컬 파일로 포함, CDN 사용 금지
- **데이터 저장**: `localStorage` 전용 (서버·백엔드 없음)
- **진입점**: `index.html` 브라우저에서 직접 열어 사용 (파일 프로토콜 또는 로컬 서버 무관)

---

## 실행 방법

빌드 스텝 없음. `index.html`을 브라우저에서 직접 열면 된다.

개발 중 빠른 확인이 필요하면:
```
# Python이 있는 경우
python -m http.server 8080
# 이후 브라우저에서 http://localhost:8080 접속
```

---

## 아키텍처

### 파일 구조 (목표)

```
index.html          ← 전체 앱의 단일 HTML 진입점
css/
  style.css         ← 전체 스타일
js/
  store.js          ← localStorage 읽기/쓰기 전담 (qspec_items, qspec_specs, qspec_meta)
  items.js          ← 검토항목 CRUD + 버전 이력 로직
  specs.js          ← 기술서 작성·저장·스냅샷 로직
  export.js         ← SheetJS로 .xlsx 생성 + JSON 백업/복원
  ui.js             ← 화면 전환, 탭, 검색, 폼 렌더링
lib/
  xlsx.min.js       ← SheetJS 로컬 번들 (CDN 미사용)
```

### 핵심 설계 원칙

**스냅샷 격리**: 기술서 저장 시 선택된 항목의 내용을 통째로 복사(`items` 배열에 전체 필드 포함). 이후 DB 항목이 수정되어도 기술서는 저장 시점 그대로 유지된다.

**버전 이력**: 검토항목 수정 시 기존 내용을 `history` 배열에 push한 뒤 필드를 업데이트. 실삭제 없음 — `isActive: false`로 숨김 처리.

**localStorage 키 3개만 사용**:
- `qspec_items` — 검토항목 전체 (이력 포함)
- `qspec_specs` — 기술서 전체 (스냅샷 포함)
- `qspec_meta` — 앱 버전, 마지막 백업 일시

---

## 데이터 모델 요약

### QualityCheckItem
```js
{
  id: "uuid",
  category: "physical" | "functional" | "stability",
  no: "1.0",           // 엑셀 No. 열
  itemName: "점도",     // 검사항목(대)
  subItemName: "",      // 검사항목(소) — 없으면 빈 문자열
  criteria: "* Rheo stress 600...",  // 검사기준 (측정방법+합부판정 통합)
  isActive: true,
  version: 1,
  createdAt: "ISO8601",
  updatedAt: "ISO8601",
  history: [
    { version: 0, changedAt: "ISO8601", memo: "", snapshot: { /* 이전 필드 전체 */ } }
  ]
}
```

### QualitySpec
```js
{
  id: "uuid",
  productName: "타이어 데코마카",
  status: "draft" | "final",
  createdAt: "ISO8601",
  finalizedAt: "ISO8601" | null,
  items: [
    {
      itemId: "uuid",           // 원본 항목 참조용
      snapshotVersion: 1,
      overrideCriteria: "",     // 이번 제품 전용 기준 (빈 문자열이면 원본 사용)
      // ...저장 시점 QualityCheckItem 필드 전체 복사
    }
  ]
}
```

### category 값

| 값 | 엑셀 섹션 |
|----|-----------|
| `physical` | 1. 물성평가 |
| `functional` | 2. 기능성 평가 |
| `stability` | 3. 제품 안정성 평가 (보관성능) |

---

## 엑셀 출력 형식

`export.js`에서 SheetJS로 생성하는 `.xlsx`는 원본 양식(`목표 품질 기술서_2021.02.xls`)과 동일한 구조를 따른다:

```
행 1: 목표 품질 기술서 < Ink Quality Inspection Check List >
행 2: 테 마 : {productName}
행 3: 목 적 : (고정 문구)
행 4: (공백)
행 5: 1. 물성평가
행 6: No. | 검사 항목 | (소항목) | 검 사 기 준 | 체크 사항
행 7~: physical 카테고리 항목들
...이하 functional, stability 섹션 동일 구조 반복
```

파일명: `목표품질기술서_{productName}_{YYYYMMDD}.xlsx`

---

## 주요 제약사항 (반드시 지켜야 함)

- **외부 네트워크 요청 금지** — fetch, CDN 링크, 외부 폰트 등 모두 금지. 완전 오프라인 동작.
- **빌드 도구 도입 금지** — webpack, vite, npm 등 금지. `<script src="...">` 직접 로드만 사용.
- **localStorage만 사용** — IndexedDB, sessionStorage, 쿠키 등 다른 저장소 혼용 금지.
- **항목 실삭제 금지** — 반드시 `isActive: false`로만 처리. 이력 보존이 핵심 요건.
- **기술서 저장 후 항목 스냅샷 불변** — 기술서의 `items`는 저장 시점 복사본이므로, 이후 원본 DB 항목 수정 시 기존 기술서에 반영하지 않는다.

---

## Out of Scope

서버/백엔드, 멀티유저, 엑셀 임포트(.xls 파일 읽기), PDF 직접 생성, 전자서명·결재 흐름, 클라우드 동기화는 이번 버전에서 구현하지 않는다.
