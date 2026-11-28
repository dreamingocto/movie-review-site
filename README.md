# 나는 문어 — 영화 리뷰 아카이브

## 새 리뷰 올리기
1. 포스터 이미지를 `posters/` 폴더에 넣습니다. (예: `posters/her.jpg`)
2. `js/movies.js`를 열고, 영화 묶음 `{ ... },` 하나를 복사해서 맨 위에 붙여넣은 뒤 내용을 바꿉니다.
   - `palette` 첫 번째 색이 그 영화의 **대표 색**이고, 색 분류는 이 색으로 자동으로 됩니다.
   - `poster`를 비워두면 팔레트 색으로 만든 포스터가 대신 나옵니다.
3. GitHub 저장소에 바뀐 파일을 올리면 1~2분 뒤 사이트에 반영됩니다.

## 처음 배포하기 (GitHub Pages)
1. github.com에서 `movie-review-site` 이름으로 **Public** 저장소를 만듭니다.
2. 저장소에서 **Add file → Upload files**를 누르고, 이 폴더 **안의** 파일과 폴더(`index.html`, `.nojekyll`, `css`, `js`, `bg`, `posters`, `stills`, `people`)를 끌어다 놓고 Commit합니다.
   - 웹에서는 한 번에 100개까지만 올라가므로 몇 번에 나눠 올립니다.
3. 저장소 **Settings → Pages**에서 Branch를 `main` / `(root)`로 고르고 Save합니다.
4. 1~2분 뒤 `https://dreamingocto.github.io/movie-review-site/`에서 열립니다.
- 파일 이름은 대소문자까지 movies.js에 적은 것과 똑같아야 합니다. (내 컴퓨터에서는 열려도 GitHub에서는 깨짐)

## 주의
- 포스터와 장면 이미지는 저작권이 있습니다. 리뷰용으로 몇 장 쓰는 정도로만 사용하세요.
- 내 컴퓨터에서 `index.html`을 더블클릭해도 열리지만, 일부 효과는 GitHub에 올린 뒤에 제대로 보입니다.
