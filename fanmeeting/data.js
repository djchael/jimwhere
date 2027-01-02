// 팬미팅·팬콘 데이터 — 주간 수집으로 이 파일만 갱신한다.
// 수집 절차: 공식 공지·예매처·KOPIS에서 다음 4주 팬미팅/팬콘을 확인해 events에 추가하고,
// 지난 공연은 제거한 뒤 meta.updated와 meta.sources를 갱신한다. 좌표는 장소 검색/지오코딩으로 확인한 값만 넣는다.
window.FANMEETING_DATA={
meta:{updated:"2027-01-02",cadence:"weekly",sources:[
{name:"MICROWAVE K-pop picks",url:"https://microwave.ai.kr/picks/ko/kpop/"},
{name:"Soompi 2027 K-Pop Tour Masterlist",url:"https://www.soompi.com/article/1880039wpp/2027-k-pop-tour-masterlist-"},
{name:"timeoff korea Seoul Music",url:"https://timeoffkorea.com/en/seoul/music"},
{name:"kpoptrips 2027-01 calendar",url:"https://kpoptrips.com/ko/calendar/2027-01/"}]},
events:[
{id:1,date:"2027-01-06",artist:"JAY B",show:"2027 Birthday Mini Fan Meeting",venue:"서울권 (당첨자 개별 안내)",addr:"장소 미공개",times:["19:00"],run:90,pop:4,basis:"GOT7 글로벌 팬덤·해외 투어 이력",station:"홍대입구",spots:["홍대 거리","연남동 카페거리"]},
{id:2,date:"2027-01-08",end:"2027-01-10",artist:"EXO-KASE (카이·세훈)",show:"Fancon Tour SILENT CITY",venue:"고려대학교 화정체육관",addr:"서울 성북구 안암로 145",lat:37.59263405,lng:127.02477108,times:["1/8 19:00","1/9 18:00","1/10 17:00"],run:150,pop:5,basis:"EXO 글로벌 팬덤, 해외 팬 유입 최상위권",station:"안암",spots:["안암동 카페거리","대학로","동대문"]},
{id:3,date:"2027-01-09",artist:"ZZONE",show:"ZZONE's Warning ZONE",venue:"구름아래소극장",addr:"서울 마포구 와우산로29가길 15",lat:37.55339,lng:126.92924,times:["14:00"],run:100,pop:2,basis:"해외 활동 정보 제한적",station:"홍대입구",spots:["홍대 거리","연트럴파크","합정 카페거리"]},
{id:4,date:"2027-01-09",artist:"차우민",show:"2027 CHA WOOMIN FANMEETING [WRITTEN BY:TAKE 3]",venue:"큐브컨벤션센터",addr:"서울 마포구 상암산로 34",lat:37.57633231,lng:126.89006187,times:["17:00"],run:100,pop:3,basis:"드라마 해외 시청층 기반",station:"디지털미디어시티",spots:["상암 DMC","하늘공원","망원시장"]},
{id:5,date:"2027-01-09",artist:"ForceBook",show:"내한 팬미팅",venue:"GB가빈아트홀",addr:"서울 강남구 삼성로 534",lat:37.5096777,lng:127.0555363,times:["17:00"],run:120,pop:4,basis:"태국 BL 글로벌 팬덤, 내한 공연 자체가 해외 수요",station:"삼성중앙",spots:["코엑스","봉은사","청담 카페거리"]},
{id:6,date:"2027-01-09",end:"2027-01-10",artist:"iKON",show:"FAN CONCERT FOUREVER HOMECOMING",venue:"세종대학교 대양홀",addr:"서울 광진구 능동로 209",lat:37.54927594,lng:127.07410519,times:["1/9 17:00","1/10 16:00"],run:150,pop:5,basis:"일본·동남아 투어 이력, 해외 팬덤 강함",station:"어린이대공원",spots:["건대 맛의거리","어린이대공원","성수 카페거리"]},
{id:7,date:"2027-01-13",artist:"PRIMROSE",show:"4th Anniversary Fan Meeting",venue:"스페이스홍",addr:"서울 마포구 서교동 463-28",lat:37.55516591,lng:126.91808927,times:["20:00"],run:80,pop:2,basis:"해외 활동 정보 제한적",station:"홍대입구",spots:["홍대 거리","연남동"]},
{id:8,date:"2027-01-15",end:"2027-01-17",artist:"이준호",show:"팬콘서트 Twilight",venue:"티켓링크 라이브 아레나",addr:"서울 송파구 올림픽로 424",lat:37.5154371,lng:127.1288645,times:["1/15 19:30","1/16 18:00","1/17 16:00"],run:150,pop:5,basis:"2PM·배우 활동으로 일본·아시아 팬덤 강함",station:"올림픽공원",spots:["올림픽공원","석촌호수","잠실 롯데월드타워"]},
{id:9,date:"2027-01-16",artist:"영훈",show:"NOT GOODBYE, GOOD 밤",venue:"블루스퀘어 우리WON뱅킹홀",addr:"서울 용산구 이태원로 294",lat:37.5408676,lng:127.0025451,times:["14:00","19:00"],run:120,pop:4,basis:"더보이즈 해외 투어·글로벌 팬덤",station:"한강진",spots:["한남동 카페거리","이태원","리움미술관"]},
{id:10,date:"2027-01-16",artist:"김우석",show:"FANMEETING Nice to WOO You",venue:"XSCALA",addr:"서울 중구 회현동1가 204",lat:37.56037198,lng:126.97961674,times:["17:00"],run:100,pop:3,basis:"아시아 팬미팅 이력",station:"회현",spots:["명동","남대문시장","남산타워"]},
{id:11,date:"2027-01-17",artist:"DKB",show:"FAN MEET-UP [BB 새.복.많]",venue:"슈피겐홀",addr:"서울 강남구 봉은사로 446",lat:37.5113795,lng:127.0485208,times:["13:00","17:00"],run:100,pop:3,basis:"일본 활동·해외 팬미팅 이력",station:"선정릉",spots:["코엑스","봉은사","선릉 카페거리"]},
{id:12,date:"2027-01-17",artist:"유아",show:"ASIA FANMEETING TOUR FROM YOOA, TO YOOA",venue:"GB성암아트홀",addr:"서울 강남구 선릉로111길 6",lat:37.5104829,lng:127.0416912,times:["14:00","18:00"],run:100,pop:4,basis:"오마이걸·아시아 투어 팬미팅",station:"선정릉",spots:["코엑스","청담","선릉 카페거리"]},
{id:13,date:"2027-01-17",artist:"ARTBEAT",show:"1ST FAN CONCERT",venue:"송해아트홀",addr:"서울 구로구 신도림동 436-10",lat:37.5069009,lng:126.88359164,times:["17:00"],run:100,pop:2,basis:"댄스 크루, 해외 온라인 팬층 중심",station:"신도림",spots:["디큐브시티","문래 창작촌"]},
{id:14,date:"2027-01-23",end:"2027-01-24",artist:"fromis_9",show:"2nd FANMEETING [FROMIS ON AIR : 친구]",venue:"경희대학교 평화의전당",addr:"서울 동대문구 경희대로 26",lat:37.5986413,lng:127.05279284,times:["1/23 18:00","1/24 16:00"],run:120,pop:4,basis:"해외 투어·글로벌 팬덤 성장",station:"회기",spots:["회기 카페거리","대학로","동대문"]},
{id:15,date:"2027-01-23",end:"2027-01-24",artist:"SUPER JUNIOR-83z",show:"FANCON TOUR 1983",venue:"부산 KBS홀",addr:"부산 수영구 남천동 63",lat:35.14512553,lng:129.10850587,times:["1/23 19:00","1/24 16:00"],run:150,pop:5,basis:"슈퍼주니어 아시아·남미 팬덤 최상위권",station:"남천",spots:["광안리 해변","해운대","민락수변공원"]},
{id:16,date:"2027-01-24",artist:"키노",show:"1st Fanmeeting 〈KINOVEL〉",venue:"GB가빈아트홀",addr:"서울 강남구 삼성로 534",lat:37.5096777,lng:127.0555363,times:["14:00","18:00"],run:100,pop:3,basis:"펜타곤 해외 팬덤",station:"삼성중앙",spots:["코엑스","봉은사"]},
{id:17,date:"2027-01-30",artist:"뉴",show:"FAN MEETING NEW Chapter [EP.1 Prologue]",venue:"GB가빈아트홀",addr:"서울 강남구 삼성로 534",lat:37.5096777,lng:127.0555363,times:["13:00","18:00"],run:100,pop:3,basis:"더보이즈 해외 팬덤",station:"삼성중앙",spots:["코엑스","봉은사","청담"]},
{id:18,date:"2027-01-30",artist:"케이",show:"KEI'S FANMEET-UP [LITTLE PLANET]",venue:"홍대 H-STAGE",addr:"서울 마포구 와우산로 97",lat:37.5531044,lng:126.9243583,times:["14:00","18:00"],run:100,pop:3,basis:"러블리즈 일본 활동 이력",station:"홍대입구",spots:["홍대 거리","연트럴파크"]},
{id:19,date:"2027-01-30",artist:"안효섭",show:"FANMEETING 〈In Orbit〉 in SEOUL",venue:"세종대학교 대양홀",addr:"서울 광진구 능동로 209",lat:37.54927594,lng:127.07410519,times:["18:00"],run:120,pop:4,basis:"드라마 해외 시청층, 아시아 팬미팅 이력",station:"어린이대공원",spots:["건대 맛의거리","성수 카페거리"]},
{id:20,date:"2027-01-30",end:"2027-01-31",artist:"EVAN",show:"FAN LIVE EVERLASTING IN KOREA",venue:"네이버 아레나 앳 인스파이어",addr:"인천 중구 공항문화로 127",lat:37.46545,lng:126.38663,times:["1/30 18:00","1/31 17:00"],run:120,pop:3,basis:"해외 팬 대상 내한 공연",station:"인천공항",spots:["인스파이어 리조트","파라다이스시티","을왕리 해변"]},
{id:21,date:"2027-01-31",artist:"임나영",show:"NAYOUNG'S RE:SIGNAL IN SEOUL",venue:"홍대 H-STAGE",addr:"서울 마포구 와우산로 97",lat:37.5531044,lng:126.9243583,times:["13:00","17:00"],run:100,pop:2,basis:"해외 활동 정보 제한적",station:"홍대입구",spots:["홍대 거리","합정"]},
{id:22,date:"2027-01-31",artist:"TeeTeePor",show:"1st Korea Fanmeeting 〈My Beautiful, On A Shining Day〉",venue:"성신여자대학교 운정그린캠퍼스",addr:"서울 강북구 도봉로76가길 55",lat:37.64348842,lng:127.01118243,times:["17:00"],run:120,pop:4,basis:"태국 BL 글로벌 팬덤, 내한 공연",station:"미아",spots:["수유 카페거리","북한산 둘레길"]},
{id:23,date:"2027-01-31",artist:"미연",show:"FAN-CON [this is MY scene]",venue:"예스24 라이브홀",addr:"서울 광진구 구천면로 20",lat:37.54576388,lng:127.10788637,times:["18:00"],run:120,pop:4,basis:"(여자)아이들 글로벌 팬덤",station:"광나루",spots:["한강공원 광나루","건대 맛의거리","성수"]},
{id:24,date:"2027-02-13",artist:"NamtanFilm",show:"1st Fan Meeting in Seoul",venue:"큐브컨벤션센터",addr:"서울 마포구 상암산로 34",lat:37.57633231,lng:126.89006187,times:["15:00"],run:120,pop:4,basis:"태국 BL 글로벌 팬덤, 내한 공연",station:"디지털미디어시티",spots:["상암 DMC","하늘공원","망원시장"]},
{id:25,date:"2027-02-13",end:"2027-02-14",artist:"허남준",show:"HEO's NEXT? Final Lap in SEOUL",venue:"KBS아레나",addr:"서울 강서구 공항대로 376",lat:37.556807,lng:126.847826,times:["2/13 18:00","2/14 16:00"],run:100,pop:3,basis:"드라마 해외 시청층, 팬미팅 투어 피날레",station:"발산",spots:["서울식물원","마곡 카페거리","한강공원 강서"]},
{id:26,date:"2027-02-14",artist:"타테이시 린",show:"TATEISHI RIN FANMEETING in SEOUL 「Valenta-Rin♡」",venue:"GB성암아트홀",addr:"서울 강남구 선릉로111길 6",lat:37.5104829,lng:127.0416912,times:["14:00","18:00"],run:90,pop:3,basis:"일본 성우, 첫 내한 팬미팅",station:"선정릉",spots:["코엑스","청담","선릉 카페거리"]}
]
};
