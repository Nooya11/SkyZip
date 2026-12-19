# 펀딩 상세페이지

- `images/` — 업로드용 섹션 이미지 15장 (1720px 폭, 07-2 운세 · 08-2 업데이트 예정 · 08-3 후원자 트로피 포함)
- `copy.md` — 본문 글, 참고문헌, 리워드 아이디어, 올리기 전 체크리스트
- `detail.html` — 이미지의 원본 페이지 (글/배치 수정 후 다시 렌더링)
- `screens/` — 실제 앱 화면 캡처 (직접 찍은 하늘 사진으로 채운 데이터), `assets/` — 고양이 이미지(cat-종이름.png, cat-design-N.png), 탄생 증명서 샘플, `assets/skies/` — 시간대별로 고른 하늘 사진 (dawn·morning·noon·evening·night·snow)

## 다시 렌더링하기
1. 저장소 루트에서 `python3 -m http.server 5174`
2. 브라우저로 `http://localhost:5174/funding/detail.html` 을 열어 확인
3. 섹션 이미지는 Playwright 로 각 `section[id]` 를 860px 폭, 2배율로 캡처

직접 찍은 하늘로 바꾸려면 폰에서 앱을 쓰다가 스크린샷을 찍어 `screens/` 의 같은 이름 파일을 덮어쓰고 다시 렌더링하면 돼요.
