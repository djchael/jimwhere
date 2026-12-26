# 짐어디 — AI는 모르는 짐보관·배송 비교

지역·보관 시간·짐 크기를 고르면 여행자용 짐보관 서비스를 기본 서비스와 추가 서비스(특별서비스)로 나눠 비교하고,
GenRank AI 추천 순위(셀프스토리지 순위)를 옆에 보여주는 웹 서비스.

## 배포 (Cloudflare Pages)
1. `npx wrangler login`
2. `npx wrangler pages deploy . --project-name jimwhere`
3. Cloudflare 대시보드 > Pages > jimwhere > Settings > Environment variables에 `GENRANK_API_KEY` 추가 후 재배포
4. 네이버지도 Client ID는 `config.js`에 입력 (배포 주소를 네이버 클라우드 Maps Web 서비스 URL에 등록)

데이터 출처: GenRank.com
