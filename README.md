# MUKEUNJI 수업용 앱 모음

묵은지 선생님(MUKEUNJI)의 수업용 웹앱을 모아 두는 저장소예요. Vercel에 연결되어 있어서, 이 저장소에 변경이 올라가면 자동으로 다시 배포돼요.

## 앱 목록

| 폴더 | 앱 | 주소 |
| --- | --- | --- |
| (루트) | 메인화면 (앱 모음, `index.html` + `assets/`) | `/` |
| `helper/` | 수업 도우미 (돌림판·랜덤 뽑기·사다리 타기·타이머·노래 미션) | `/helper/` |
| `character/` | 코딩장금이 캐릭터 수라간 (나만의 캐릭터 만들기) | `/character/` |
| `gamedev/` | 나는야 게임개발자 고르는 화면 (메인의 게임개발자 카드가 여기로 옴. `gamechar/` → `gamestory/` → `game/` 차례로 고르고, 넷째는 조이스틱 게임을 만드는 `joystick/`. 앱을 더하려면 `.pick` 칸을 하나 더 복사) | `/gamedev/` |
| `game/` | 나는야 게임개발자 (게임 만들기 프롬프트. 2번 주인공은 `gamechar/`에서 만든 그림을 가져올 수 있음. 고른 기획은 sessionStorage `mk-game-plan`, 넘어오는 주인공은 `mk-game-hero` {name, desc, genre, img}) | `/game/` |
| `campaign/` | 디지털 안전 캠페인송 만들기 (가사 프롬프트 → 다듬기 → Suno) | `/campaign/` |
| `taja/` | 타자 검정 (방 번호 입장, 긴 글·낱말 시험, 반 순위) | `/taja/` |
| `draw/` | 쓱쓱 그림 퀴즈 (학생 기기로 함께: 방 번호·QR 입장, 돌아가며 그리고 맞히기 / 칠판 하나로: 팀 점수) | `/draw/` |
| `keys/` | 코딩장금이의 특수키 학당 (키 살펴보기·연습장, 눌러 보기 수련 17개, 과거 시험 10문제) | `/keys/` |
| `card/` | 묵은지 선생님 온라인 명함 (강의 분야·자격·경력·연락처, QR) | `/card/` |
| `account/` | 아이디 쏙쏙 (엑셀·붙여넣기로 명단 넣기 → 학생이 번호를 눌러 아이디·비밀번호 복사. 이 화면에서 쓰기 / 방 번호로 학생 기기에 보내기, 명단은 암호로 잠가 전달하고 방을 닫으면 지움) | `/account/` |
| `designer/` | 나는야 캐릭터 디자이너! (묵은지의 작업실, 색은 `mk.css`. 우리 고장만 코딩장금이의 화방 그대로. 메뉴 카드 → 디지털 안전 캐릭터 만들기 `safety.html`, 우리 고장 캐릭터 만들기 `town.html`(고장·자랑거리는 `gojang/towns.js`를 같이 쓰고, 자랑거리별 예시는 `town-ideas.js`, 패들렛은 `room.js`의 우리 반 번호), 나는야 굿즈 디자이너 `goods.html`(캐릭터 배경 지우기, 굿즈 입히기, A4 인쇄 도안, 굿즈 가게. 굿즈는 `goods.js`의 `GOODS`, 도안은 `SHEETS`에 하나씩 더하기). 새 메뉴는 `designer/index.html`의 `MENUS`에 한 줄 + `safety.html`처럼 `window.MAKER` 설정 페이지 하나, 화면·주문서는 `maker.js`가 같이 써요) | `/designer/` |
| `gamechar/` | 뚝딱! 게임 캐릭터 공작소 (메인에는 카드가 없고 `gamedev/`와 캐릭터 디자이너 메뉴에서 들어감. AI로 만들기 `ai.js`: 질문마다 답을 눌러 골라 프롬프트 만들기(직접 쓰기도 됨) → 제미나이·캔바에서 받은 그림의 배경을 지우고 PNG로 저장 → 다른 동작 4개를 한 장에 받아 자동으로 나누기. 질문·고를 수 있는 답·프롬프트 글은 `plan.js`, 배경 지우기와 한 장 나누기는 `cut.js`. 조립해서 만들기 `app.js`: AI 없이 `rig.js`가 캔버스로 그림. 같이 쓰는 도구는 `kit.js`) | `/gamechar/` |
| `gamestory/` | 뽑아라! 게임 스토리 (불꽃 묵은지. 1 카드 다섯 장 뽑기(주인공·장소·악당·사라진 물건·비밀 무기, 직접 고르기·쓰기) → 2 스테이지 지도 다섯 곳 채우기 → 3 게임 포스터(캔바·제미나이에 통째로 부탁 / AI 그림에 앱이 제목 넣기 / 도트 그림, PNG 저장·인쇄)와 8쪽 이야기책(글 고쳐 쓰기, 그림책 프롬프트, 도트 그림책은 A4 한 장 접는 책 인쇄·PNG 저장). 게임을 만드는 프롬프트는 `game/`에서만 나옴. 포스터·책 그리기는 `book.js`. 타자 없이 끝까지 됨. 낱말·질문·답은 `words.js`(`{물:이}`처럼 쓰면 조사를 알아서 고름), 도트 그림·장면과 장소별 지도 색은 `pixel.js`의 `THEMES`, 흐름은 `app.js`. 주인공은 `gamechar/`에서 만든 캐릭터를 불러올 수 있고, 완성한 이야기는 `game/?story=1`로 넘겨 기획서의 [이야기]·[스테이지]에 들어감. 글은 그 기기 localStorage에만) | `/gamestory/` |
| `joystick/` | 조이스틱 게임 공장 (묵은지. 메인에는 카드가 없고 `gamedev/`에서 들어감. 네오코딩 게임테마 보드로 하는 게임 만들기: 미로 탐험·점프 모험·하늘 날기 중 하나를 고름 → 16×9칸 지도를 마우스나 조이스틱으로 그리기(판 3개까지) → 버튼 1~4번이 할 일과 조종 방법(조이스틱 / 기울이기=마우스 따라가기) 정하기 → 전체 화면으로 해 보기 → 게임이 통째로 담긴 주소·QR로 친구에게 보내기. 보드는 자판과 마우스처럼 들어옴(스틱=화살표, 1번=Space, 2번=Enter, 3번=마우스 왼쪽, 4번=마우스 오른쪽으로 어림). 다르게 눌리면 첫 화면 '조이스틱 확인하기'에서 하나씩 맞춤. 넷째 길은 바이브코딩: 만들고 싶은 게임과 버튼이 할 일을 쓰면(마이크로도 됨) 캔바 코드에 붙여 넣을 부탁할 글을 만들어 주고, 캔바에서 복사한 코드를 붙여 넣으면 바로 실행(다른 AI의 답도 됨) 또는 캔바에 게시한 주소를 새 창으로 열기, 고칠 말과 오류를 모아 다시 부탁할 글을 만듦. `vibe.js` 화면과 프롬프트 글·아이디어(`IDEAS`)·고칠 말(`FIXES`), `frame.js` 코드 골라내기와 떨어진 틀(sandbox iframe, 서버로 보내기 막음)에서 돌리기, `sample.html` 예시 게임. `input.js` 조이스틱 읽기, `parts.js` 고르는 것 목록·예시 지도·주소 담기, `game.js` 규칙·난이도(맨 위 값)·그리기, `app.js` 화면. 그림은 `mygame/`·`delivery/`·`basket/`·`assets/icons/`, 소리는 `basket/sound.js`를 같이 씀. 만든 게임은 그 컴퓨터 localStorage에만) | `/joystick/` |
| `mouse/` | 마우스도령의 마우스 학당 (코딩장금이와 짝인 마우스도령 캐릭터, 10단계 마우스 연습: 살펴보기·클릭·웹 페이지 미션·두 번 클릭·오른쪽 클릭·도령 색칠하기·끌어서 놓기·휠·길 따라가기·과거 시험. 기록은 그 컴퓨터 localStorage에만) | `/mouse/` |
| `delivery/` | 마우스도령의 떡 배달 (첫 코딩 길 찾기. 앞으로·돌기·여러 칸·반복 묶음·만약 묶음 카드를 놓아 떡 배달, 7단계 28문제 + 내가 만드는 마을(QR·주소로 친구에게 보내기, 마을은 주소 안에 담김). 소리 없음. 문제는 `maps.js`의 `STAGES`에 지도 한 줄(묶음 문제는 정답 `ans`도)을 더하면 늘고, 화면은 `app.js`. 기록은 그 컴퓨터 localStorage에만) | `/delivery/` |
| `gwageo/` | 코딩장금이 과거시험 (방 번호·QR로 함께 푸는 도전 골든벨·OX 퀴즈·몸으로 OX(카메라로 왼쪽 O·오른쪽 X, 인식 파일은 ski/vendor 같이 씀), 탈락 또는 점수 방식 / 칠판 하나로. draw와 같은 Firebase rooms/{4자리}) | `/gwageo/` |
| `cookie/` | 우리 반 포춘쿠키 (묵은지. 방 번호·QR로 들어와 한 줄을 쿠키에 넣고 함께 깸. 응원 쿠키 / 나를 맞혀 봐. 선생님이 통과시킨 글만 나오고, 확인은 이 화면이나 선생님 휴대폰 `?room=번호&check=1`. `words.js` 예시·기본 응원 문구, `net.js` 방 연결(Firebase rooms/{4자리}), `app.js` 흐름. 방을 닫으면 글도 지움) | `/cookie/` |
| `data/` | 우리 반 데이터 모으기 (묵은지. 선생님이 고르기·숫자·낱말 질문을 만들어 방을 열고, 학생이 방 번호·QR로 답하면 낱말 구름·스티커·막대·원·띠그래프·표로 바로 나옴. 낱말 합치기·가리기, 엑셀용 CSV. `sets.js` 예시 질문지와 가릴 말, `charts.js` 세기와 그리기(색 `PAL`), `app.js` 흐름. 방 연결은 `cookie/net.js`를 같이 씀(Firebase rooms/{4자리}). 모은 답은 이름 없이 그 컴퓨터 localStorage에 남고, 방을 닫으면 서버에서는 지움) | `/data/` |
| `motion/` | 인공지능 모션게임 (카메라 몸짓 게임을 모아 고르는 화면. 새 모션게임은 여기에 `.game` 칸으로 더함. 지금은 `ski/`, `snow/`, `mugunghwa/`, `basket/`, `smash/`, `run/`) | `/motion/` |
| `teach/` | AI야, 이걸 배워 봐! (묵은지. 카메라(가위바위보·손 신호·수어·교실 물건)나 그림 카드로 예시를 보여 주며 AI를 가르치고 시험함. `topics.js` 주제·이름·실험 문구(`TOPICS`에 하나 더하면 첫 화면에 나옴), `brain.js` 가장 비슷한 예시로 답 고르기, `eye.js` 그림을 숫자로 바꾸는 일꾼(손 주제는 MediaPipe hand_landmarker로 손 모양만, 나머지는 그림 전체), `app.js` 화면 흐름(사진 찍는 속도 `GAP`, 장수 `SHOTS`)과 가위바위보 게임, `hands.js` 묵은지 손 그림, `bee.js` 손 신호로 하는 꿀벌 게임(빠르기 `SPEED`, '빠르게' 신호 배수 `FAST`, 장애물 수 `COUNT`, 기회 `HEARTS`), `sign.js` 수어(동작 `SIGNS`, 묵은지와의 대화 `CHAT`, 움직이는 동작 견주기. 그림과 영상 `assets/sign/`은 국립국어원 한국수어사전의 저작자표시-비영리-변경금지 자료라 고치거나 돈을 받는 곳에 쓰지 않음). `ski/vendor/`의 MediaPipe를 같이 쓰고, 모델은 MobileNet V3 small(Apache 2.0). 사진은 기기 안에서만 쓰고 저장·전송하지 않음) | `/teach/` |
| `mygame/` | 움직여라! 내 게임 (메인에는 카드가 없고 `teach/` 첫 화면 맨 아래 긴 카드로 들어감. 1 게임 고르기(달리기·날기·받기, 주인공·장소·피할 것·모을 것) → 2 카메라로 '가만히'와 동작 두 가지를 AI에게 가르치기(몸 동작·손 모양·소품) → 3 그 동작으로 게임하기 → 게임 설정만 담은 주소와 QR로 친구에게 보내기. `game.js` 고르는 것 목록(`HEROES`·`PLACES`·`FOES`·`ITEMS`에 한 줄 더하면 칸이 늘어남)과 게임, 난이도는 맨 위 `HEARTS`·`LENGTH`·`LEAD`·`GAP`. AI는 `teach/brain.js`·`teach/eye.js`, 소리는 `basket/sound.js`, 그림은 `delivery/`·`basket/`·`assets/icons/`를 같이 씀) | `/mygame/` |
| `prompt/` | 콕 집어 말해 줘! (묵은지. 프롬프트의 기초. 1 하나씩 더하기(강아지 그림 5장) → 2 똑같이 그리기(목표 그림 5개, 말하지 않은 것은 네 장이 서로 다르게 나옴) → 3 글 부탁하기(누구로서·읽는 사람·모양) → 4 내 프롬프트 쓰기(복사해서 제미나이·챗GPT에 붙여 넣기). 1~3은 AI를 부르지 않는 연습용. 1번 그림은 `assets/dog1~5.webp`(제미나이로 만든 그림)이고 문장은 `words.js`의 `ADD`. 글·문제·목표 그림은 `words.js`, 2번 연습용 그림은 `scene.js`가 코드로 그림, 화면은 `app.js`. 쓴 글은 그 기기 localStorage에만) | `/prompt/` |
| `smash/` | 불꽃 묵은지 격파왕 (주먹을 뻗어 날아오는 송판을 깨고 김치 항아리는 지키는 게임. 50초 뒤 8초 동안 기왓장 격파, 점수에 따라 띠. 카메라 / 마우스·키보드·터치. `game.js` 흐름·조작, `smash.js` 규칙·세기(`LEVELS`)·띠(`BELTS`)·그리기, `punch-body.js` 주먹 뻗는 몸짓. 몸 읽기는 `ski/motion.js`를 같이 씀) | `/smash/` |
| `mugunghwa/` | 무궁화 꽃이 피었습니다 (나는 마우스도령, 술래는 묵은지. 카메라 앞에서 뛰거나 앉아서 들썩이면 달리고, 돌아볼 때 움직이면 걸림. 마우스·키보드·터치는 꾹 누르면 달리기. 세 판, 하트 3개, 걸린 시간이 기록. `game.js` 흐름·조작, `match.js` 규칙과 판마다 세기(`LEVELS`), `still-body.js` 달리기·멈추기 읽기, `garden.js` 무궁화 마당. 캐릭터와 한옥 도형은 `snow/dolls.js`·`snow/yard.js`, 자세 인식과 three.js는 `ski/`를 같이 씀) | `/mugunghwa/` |
| `basket/` | 냠냠 바구니 (흰둥이가 떨어지는 음식을 받고 폭탄을 피하는 60초 게임. 카메라 / 마우스·키보드·터치. `game.js` 흐름·조작, `catch.js` 규칙·세기(`LEVELS`)·그리기. 그림은 `assets/{이름}.webp`를 바꾸면 됨. 몸 읽기는 `ski/motion.js`와 `snow/throw-body.js`를 같이 씀) | `/basket/` |
| `snow/` | 펑펑 눈싸움 (묵은지·마우스도령 고르고, 카메라 / 마우스·키보드 고르기. 컴퓨터 상대와 세 판. `game.js` 흐름·조작, `match.js` 규칙과 판마다 상대 세기(`rounds`), `dolls.js` 3D 캐릭터, `yard.js` 한옥 마당, `throw-body.js` 던지기 몸짓. 자세 인식과 three.js는 `ski/motion.js`, `ski/pose-worker.js`, `ski/vendor/`를 같이 씀) | `/snow/` |
| `ski/` | 쌩쌩 스키 (마우스도령·묵은지 고르고, 카메라 / 마우스·키보드 고르기. 카메라는 MediaPipe 자세 인식으로 기울이기·점프(두 팔 번쩍)·숙이기를 읽고, 영상은 저장·전송하지 않음. 코스는 날짜마다 하나라 같은 날은 모두 같은 코스. `game.js` 흐름·조작, `rider.js` 규칙·그리기, `world.js` 코스, `skier-dr.js` 마우스도령(그림 6장), `skier.js` 3D 묵은지, `motion.js`+`pose-worker.js` 몸짓 읽기, `vendor/`는 three.js 0.188.0과 MediaPipe tasks-vision 1.5.0) | `/ski/` |
| `run/` | 불꽃 묵은지 달리기 (팔을 흔들수록 빨리 달림. 100미터 달리기는 내 최고 기록을 마우스도령이 그대로 달려 겨루고, 우리 반 이어달리기는 한 명이 10초씩 달려 모둠 거리를 겨룸. 카메라 / 마우스 좌우 흔들기·키보드 ← → 번갈아·터치. `game.js` 흐름·조작, `race.js` 거리·시간·빠르기 규칙(`GOAL`·`LEG`·`TOP`)과 그리기, `arm-body.js` 팔 흔드는 빠르기 읽기(쉽게 하려면 `FAST`를 줄임). 묵은지 머리와 몸은 `assets/runner.webp`, 팔다리는 코드로 그려 움직임. 몸 읽기는 `ski/motion.js`를 같이 씀) | `/run/` |
| (외부 링크) | 칠판 게임 | https://xn--9u5b9hn2ofmf.com/ (전자칠판.com) |

## 공용 장식 아이콘 (`assets/icons/`)

모든 앱에서 같이 쓰는 MUKEUNJI 장식 아이콘 30종이에요. 256×256 투명 WebP예요. 앱 폴더 안에서는 `../assets/icons/이름.webp`, 메인화면에서는 `assets/icons/이름.webp`로 불러요. 원본(512px PNG)은 프로젝트 파일 `아이콘/` 폴더에 있어요.

heart, double-heart, star, rainbow-star, sparkles, crown, exclamation, double-exclamation, question, question-exclamation, lightbulb, lightning, chat-bubble, heart-bubble, thought-bubble, burst-bubble, check, cross, thumbs-up, clap, trophy, medal, calendar, checklist, open-book, coding-laptop, gear, rainbow, flower, bow

```html
<img src="../assets/icons/star.webp" alt="" width="40" height="40">
```

### 웹 기능 아이콘 35종 (`assets/icons/ui/`)

버튼·도구에 쓰는 아이콘이에요. 앱 폴더 안에서는 `../assets/icons/ui/이름.webp`로 불러요. 원본(512px PNG)은 프로젝트 파일 `아이콘/` 폴더에 있어요.

clock, pencil, eraser, brush, scissors, crop, image, undo, redo, play, pause, stop, record, refresh, folder, document, save, trash, settings, search, home, plus, minus, ok, cancel, star, heart, bell, calendar, download, upload, share, link, print, sound

## 새 앱 추가 방법

1. 앱마다 폴더를 하나 만들고 그 안에 `index.html`과 그림 파일을 넣어요.
2. 위 표에 한 줄 추가해요.
3. 메인화면 `index.html`의 수업 앱에서 맞는 묶음(수업 진행 · 컴퓨터 기초 · 만들기·AI · 함께 놀이 · 우리 고장)의 `.bento` 안에 카드를 하나 추가해요. 카드의 `data-k`는 묶음 이름(basic·class·make·play·town)으로 적고, 가로로 긴 카드(`grid-column:1/-1`)는 쓰지 않아요.
