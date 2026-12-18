# 🛠️ 방울방울 공방 — 만드는 사람을 위한 안내

예전 README에 있던 자세한 내용을 옮겨 왔어요. (프로젝트 개요는 `summary.md`, 고친 버그는 `bugs.md`)

새 방은 `js/rooms.js`의 방 목록에, 새 장난감은 `js/rooms/asmr/asmr-room.js`의 장난감 목록에 추가해요. `howto` 줄에 "어떻게 놀아요?" 설명을 2~4줄 적으면 ❓ 버튼이 저절로 생겨요.

## 파일 설명

| 파일 | 하는 일 |
|---|---|
| `index.html` | 화면 뼈대 |
| `style.css` | 파스텔 색, 둥근 모양 꾸미기 (맨 위 `:root`에서 색을 바꿀 수 있어요) |
| `js/app.js` | 시작점. 화면 전환(책장 ↔ 앨범 ↔ 꾸미기), 앨범 관리, 내보내기/불러오기, 영구 보관 요청 |
| `js/rooms.js` | 🚪 공방의 방 목록 (방 추가는 여기서) |
| `js/home.js` | 🫧 공방 홈페이지 (방 카드, 비눗방울) |
| `js/rooms/asmr/asmr-room.js` | 🎧 ASMR 방: 장난감 목록, 색 고르기 |
| `js/rooms/asmr/sound.js` | 🔊 소리 만들기 (소리 파일 없음) + 소리 켜기/끄기 |
| `js/rooms/asmr/malang.js` | 🍡 말랑이 |
| `js/rooms/asmr/slang.js` | 🫠 슬랑이 (슬라임) |
| `js/rooms/asmr/wax.js` | 🔮 왁뿌볼 (여러 겹 왁스 공) |
| `js/rooms/asmr/bubblewrap.js` | 🫧 뽁뽁이 (에어캡) |
| `js/rooms/asmr/keycap.js` | ⌨️ 키캡 딸깍 (진짜 버튼, 자판 Q~B 연결) |
| `js/rooms/asmr/sand.js` | 🏖️ 키네틱 샌드 (자르기·누르기·부수기·다시 뭉치기) |
| `js/bug-mail.js` | 📮 버그 우편함 (보내는 주소는 이 파일 맨 위 한 곳에만) |
| `js/polaroid.js` | 🖼️ 폴라로이드 인화 (꾸민 페이지 → PNG 저장·공유) |
| `js/howto.js` | ❓ 어떻게 놀아요? 창. 설명 글은 `js/rooms.js`(방)와 `js/rooms/asmr/asmr-room.js`(장난감)의 `howto` 줄에 적어요. 비밀은 쓰지 않기! |
| `js/secrets.js` | 🥚 비밀 도감 (이스터에그 목록·찾은 기록·축하 효과) |
| `js/rooms/stars/stars-room.js` | 🌌 별자리 방 (밤하늘·별 잇기·진짜 별자리·별똥별·하늘 사진) |
| `js/rooms/pot/pot-room.js` | 🌱 화분 방 (씨앗 심기·하루 한 번 물 주기·꽃 기념 도감). 꽃 그림은 `js/stickers.js` |
| `js/rooms/fortune/fortune-room.js` | 🔮 오늘의 운세 방 (포춘 쿠키·하루 한 번 운세·카드 사진). 문장/색/아이템 목록도 여기 |
| `js/rooms/claw/claw-room.js` | 🧸 인형 뽑기 방 (집게·등급 5단계·하루 10번·내 인형 선반). 인형/확률 목록도 여기 |
| `js/photo-retry.js` | 🖼️ 깨진 사진 다시 불러오기 (안전망) |
| `documents/summary.md` | 📄 프로젝트 개요 (방 목록, 기술, 폴더 구조, 업데이트 방법) |
| `documents/bugs.md` | 🐞 고친 버그 기록 (새 버그는 맨 아래에 추가) |
| `js/shelf.js` | 📚 책장 화면 (나무 선반에 책등으로 꽂힌 앨범, 꺼내서 펼치는 효과) |
| `js/dialogs.js` | 앨범 만들기/바꾸기 창, 페이지 옮기기 창, 표지 색 목록 |
| `js/editor.js` | 꾸미기 화면 (글씨, 스티커, 옮기기, 크기/방향, 저장) |
| `js/book.js` | 앨범 하나를 책처럼 넘겨 보기 |
| `js/render.js` | 사진 위에 글씨/스티커를 그리기 (두 화면이 같이 씀) |
| `js/camera.js` | 📷 웹캠으로 사진 찍기 (카운트다운, 거울 모드, 카메라 바꾸기, 오류 안내) |
| `js/image.js` | 사진 줄이기 (긴 쪽 1600px, JPEG) |
| `js/stickers.js` | 스티커 모음. 계절 탭(봄·여름·가을·겨울) 목록에 `{ id: "계절-이름", name, body }` 를 추가하면 새 스티커가 생겨요. 예전 id는 바꾸지 마세요 |
| `js/util.js` | 작은 도우미 함수들 |
| `js/storage/index.js` | 저장소 스위치 + 영구 보관 요청 |
| `js/storage/local-storage.js` | 브라우저(IndexedDB)에 저장하는 코드 |

## 내 컴퓨터에서 실행하기 (VS Code + Live Server)

`index.html`을 더블클릭하면 **화면은 보이지만 아무 것도 작동하지 않아요.**
JS 파일을 여러 개로 나눠 서로 불러 쓰는 방식(`type="module"`)은 보안 때문에
`file://` 주소에서는 막혀 있어서, 작은 "내 컴퓨터용 서버"로 열어야 해요.

1. VS Code 왼쪽의 **확장(Extensions)** 아이콘(네모 4개)을 눌러요.
2. 검색창에 `Live Server`를 입력하고, 만든 사람이 **Ritwick Dey**인 것을 **Install** 해요.
3. VS Code에서 **File → Open Folder…** 로 `picture_journal_website` 폴더를 열어요.
4. 왼쪽 파일 목록에서 `index.html`을 **오른쪽 클릭 → Open with Live Server**.
   (또는 VS Code 맨 아래 오른쪽의 **Go Live** 버튼)
5. 브라우저가 `http://127.0.0.1:5500/` 같은 주소로 열리면 성공! 🎉
   파일을 고치고 저장하면 브라우저가 자동으로 새로고침돼요.
6. 끝낼 때는 아래쪽 **Port : 5500** 버튼을 누르면 꺼져요.

> 참고: 저장된 사진은 "주소별"로 따로 보관돼요. Live Server 주소에서 만든 페이지는
> GitHub Pages 주소에서는 안 보여요. 옮기고 싶으면 **내보내기 → 불러오기**를 쓰세요.

## GitHub Pages에 올리기 (무료)

1. https://github.com 에 가입하고 로그인해요.
2. 오른쪽 위 **+** → **New repository**.
   - Repository name: 예) `photobook`
   - **Public** 선택 (무료 Pages는 공개 저장소에서 돼요)
   - **Create repository** 클릭
3. 새 저장소 화면에서 **uploading an existing file** 링크를 눌러요.
4. `picture_journal_website` 폴더 **안의** 파일과 폴더(`index.html`, `style.css`, `js` 폴더, `README.md`)를
   모두 끌어다 놓아요. (폴더 자체가 아니라 안의 내용물! `index.html`이 맨 위에 있어야 해요)
5. 아래 **Commit changes** 버튼을 눌러요.
6. 저장소의 **Settings** → 왼쪽 **Pages** 메뉴로 가요.
7. **Build and deployment → Source: Deploy from a branch**,
   **Branch: `main`**, 폴더 **`/ (root)`** 를 고르고 **Save**.
8. 1~3분 기다린 뒤 새로고침하면 위쪽에
   `https://내아이디.github.io/photobook/` 주소가 나와요. 그게 내 사이트예요! 🎉

고친 내용을 다시 올리고 싶으면 3~5번처럼 파일을 다시 올리면 돼요 (같은 이름은 덮어써져요).

## 데이터 보관에 대해

- 사진은 **그 브라우저 안에만** 저장돼요. 다른 기기, 다른 브라우저에서는 안 보여요.
- 사이트를 열 때와 페이지를 저장할 때 **영구 보관**을 요청해요. 화면 맨 아래에 상태가 보여요.
  - 🔒 켜짐: 공간이 부족해도 브라우저가 마음대로 지우지 않아요.
  - ⚠️ 아직 안 됨: 크롬은 자주 방문하거나 즐겨찾기/홈 화면에 추가한 사이트에 허락해 줘요.
    파이어폭스는 팝업으로 물어봐요. 사파리는 보통 자동으로 결정해요.
  - 영구 보관이 켜져 있어도 **사용자가 브라우저 기록/데이터를 지우면 사라져요.** 가끔 **💾 내보내기**로 백업하세요.

## 나중에 회원가입 + Supabase 붙이기 메모

1. Supabase에서 프로젝트를 만들고, `albums` 테이블(id, user_id, name, color, created_at, updated_at),
   `pages` 테이블(id, user_id, album_id, title, date, width, height, items(jsonb), photo_path, created_at, updated_at)과
   사진을 넣을 Storage 버킷을 만들어요. Row Level Security로 "내 것만 보기"를 켜요.
2. `js/storage/supabase-storage.js`를 만들고 `local-storage.js`와 **같은 함수 12개**를 만들어요.
   앨범: `listAlbums`(pageCount, coverPhoto 포함), `getAlbum`, `saveAlbum`, `deleteAlbum`
   페이지: `listPages(albumId)`, `getPage`, `savePage`, `deletePage`, `movePage`
   파일: `exportAll`, `exportAlbum`, `importData`
   `photo`는 지금처럼 Blob으로 주고받으면 나머지 코드는 그대로 작동해요.
3. `js/storage/index.js`에서 `storage = supabaseAdapter`로 한 줄 바꿔요.
4. 로그인 화면(Supabase Auth)을 추가해요.

## 🌐 여러 나라 말 (번역) 넣는 법

- 한국어는 코드 안에 그대로 써요. 영어·일본어·중국어(简体)는 `js/i18n/en.js`, `js/i18n/ja.js`, `js/i18n/zh.js` 사전에 적어요.
- 코드에서는 `t('키', '한국어 글')` 로 써요. 사전에 그 키가 없으면 한국어가 대신 나와요.
- HTML에서는 `data-i18n="키"` (글자), `data-i18n-html="키"` (`<br>` 포함), `data-i18n-attr="title:키"` (속성).
- 새 방을 만들면: 한국어로 먼저 만들고 → 키 이름을 `room.<방id>.…`, `howto.<방id>.<번호>` 처럼 지어서 → 세 사전에 같은 키로 번역을 넣어요.
- 글씨체: 한국어·영어 Jua, 일본어 Zen Maru Gothic, 중국어 ZCOOL KuaiLe (일본어·중국어 글씨체는 그 언어를 골랐을 때만 불러와요).
- 새 언어를 넣으려면: `js/i18n/<언어>.js`를 만들고 `js/i18n.js`의 `LANGS`, `DICTS`(필요하면 `FONTS`)에 한 줄씩 더해요.
- 고른 언어는 `bubble-lang` 에 기억돼요. 사용자가 만든 글(앨범 제목, 페이지 글, 별자리 이름)은 번역하지 않아요.
