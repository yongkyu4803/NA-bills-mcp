# korea-bills-mcp-server

제22대 국회(2024-05-30~) 발의 법안 약 2만건을 MCP 도구로 제공하는 **읽기 전용** Remote MCP 서버입니다.

각 법안에는 자동 생성된 4단계 요약(한 줄 요약 / 쉬운 설명 / 왜 중요한가 / 영향 대상)이 붙어 있어,
법안 원문을 읽지 않고도 내용을 파악할 수 있습니다.

## Try it in Grok

This read-only MCP server lets Grok look up bills from South Korea’s National Assembly. The demo below shows Grok returning a bill’s title, legislative stage, and official source link from the `bills_get` tool. The stage shown is from the demo run on December 6, 2026.

[Live BillLens demo](https://bills.gqai.kr/) · [Official bill record for 2223587](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_69853DFDEA824AA781E912BBD53A02)

![Grok queries BillLens and returns the bill title, legislative stage, and official National Assembly link](docs/grok-billlens-demo.png)

1. In [Grok Connect Apps](https://grok.com/connectors), select **Add a custom connector**.
2. Name it `GQAI BillLens` and enter `https://korea-bills-mcp.vercel.app/api/mcp`. No headers are needed.
3. In a new chat, select **GQAI BillLens** from the connectors menu and ask:

> Use `bills_get` to look up bill `2223587`. Return the title, current legislative stage, and official National Assembly link. Use the connector, not web search.

## 제공 도구

| 도구 | 용도 |
|---|---|
| `bills_search` | 자연어 의미 기반 검색 (임베딩 유사도) |
| `bills_filter` | 분야·위원회·기간·규제성격·키워드 조건 검색 |
| `bills_get` | 의안번호로 상세 조회 (4단계 요약 + 공동발의자 명단) |
| `bills_by_legislator` | 의원·정당별 발의 법안 (대표/공동 구분) |
| `bills_statistics` | 분야·위원회·월별 발의 분포와 추이 |
| `bills_topics` | 주제별 법안군(클러스터) 278개 조회 |
| `bills_daily_report` | 일일 법안 동향 리포트 약 500건 |

모든 도구는 `response_format` 으로 `markdown`(기본) / `json` 출력을 선택할 수 있고,
목록 도구는 `limit` / `offset` 페이지네이션을 지원합니다.

## 연결 방법

MCP 클라이언트 설정에 추가합니다.

```json
{
  "mcpServers": {
    "korea-bills": {
      "url": "https://korea-bills-mcp.vercel.app/api/mcp"
    }
  }
}
```

Claude Code에서는 다음과 같이 등록할 수도 있습니다.

```bash
claude mcp add --transport http korea-bills https://korea-bills-mcp.vercel.app/api/mcp
```

## 스킬 (Skills over MCP)

이 서버는 도구와 함께 **스킬 3개**를 배포합니다. 스킬은 도구 결과를 어떻게 읽고 어떤 순서로 조회할지 알려 주는 안내문이며, 필요할 때만 불러와집니다.

| 스킬 | 다루는 질문 |
|---|---|
| `bills-interpretation` | 처리 상태·가결률·의원별 발의 현황을 해석하는 규칙 (대안반영폐기는 부결이 아님, 재의요구 법안, 개인 성과로 단정 금지) |
| `legislator-bill-analysis` | "OO 의원이 낸 법안", "OO당 발의 현황" 조회 순서 (대표발의만 조회, 정당 조회의 기간 제한) |
| `bill-status-tracking` | "이 법안 통과됐어?", "어디까지 갔어?" 확인 순서 (처리 상태 필드, 본회의불부의, 거부권 법안) |

**쓰는 조건**

- Skills over MCP 는 공개 베타입니다. Claude Code v2.1.332 이상에서 스킬 목록을 볼 수 있습니다.
- Pro/Max/Ultra 는 기본으로 켜져 있고, Team/Enterprise 는 조직 관리자가 켜야 합니다.
- Agent SDK, `claude -p`, 클라우드 세션, GitHub Actions 에서는 스킬이 로드되지 않습니다.
- 스킬을 지원하지 않는 클라이언트(예: Grok)에서도 도구는 그대로 동작합니다. 가장 중요한 해석 주의(대안반영폐기, 본회의불부의, 공동발의자 한계)는 스킬이 없어도 보이도록 **도구 설명과 응답에도 함께** 들어 있습니다.

**확인하는 법**

1. `claude mcp add --transport http korea-bills https://korea-bills-mcp.vercel.app/api/mcp` 로 직접 연결합니다.
2. Claude Code 에서 `/mcp` → `korea-bills` → **View skills** 를 엽니다. 스킬 3개가 `korea-bills:bill-status-tracking` 처럼 서버 이름 접두사가 붙어 보입니다.
3. 스킬 호출 여부는 모델이 질문을 보고 정합니다. 단순 조회에서는 스킬을 따로 부르지 않을 수 있습니다.

> **참고**: claude.ai 커넥터로 연결했을 때 스킬 목록이 서버보다 적게 보인 사례가 있었습니다(서버는 3개, 커넥터 경유 클라이언트는 1개). 원인은 확인하지 못했으며, 커넥터를 한 번 해제했다가 다시 연결하면 달라지는지 확인이 필요합니다. 스킬이 일부만 보이면 직접 연결(위 1번)로 서버 쪽을 먼저 확인하세요.

## 배포 (Vercel)

```bash
vercel link          # 새 프로젝트 생성
vercel env add SUPABASE_URL production
vercel env add SUPABASE_ANON_KEY production
vercel env add OPENAI_API_KEY production
vercel env add RATE_LIMIT_PER_MINUTE production   # 선택, 기본 60
vercel --prod
```

| 환경변수 | 필수 | 설명 |
|---|---|---|
| `SUPABASE_URL` | ✅ | 법안 DB 프로젝트 URL |
| `SUPABASE_ANON_KEY` | ✅ | **읽기 전용** anon 키. 대상 테이블은 RLS 로 SELECT 만 허용 |
| `OPENAI_API_KEY` | — | 질의 임베딩용. 없으면 `bills_search` 만 비활성화되고 나머지는 정상 동작 |
| `RATE_LIMIT_PER_MINUTE` | — | IP당 분당 요청 상한 (기본 60) |

## 로컬 실행

```bash
npm install
cp .env.local.example .env.local   # 값 채우기
npm run dev                        # http://localhost:3000/api/mcp
```

## 보안

- 서버가 사용하는 anon 키는 대상 테이블에 **SELECT 권한만** 있습니다. 구조적으로 데이터를 변경할 수 없습니다.
- 키는 서버에만 존재하며 클라이언트에 노출되지 않습니다.
- 모든 도구는 `readOnlyHint: true`, `destructiveHint: false` 로 선언되어 있습니다.

## 알려진 제약

- **발의자 정보 지연**: `bills_by_legislator` 가 쓰는 의원 연결 데이터는 법안 데이터보다 갱신이 늦습니다.
  최근 발의된 법안은 의원 정보가 없어 조회되지 않으며, 이 경우 `bills_filter` 를 사용해야 합니다.
- **미분류 값**: 규제 성격은 약 3,572건, 소관위원회는 약 3,840건이 미분류/미지정 상태입니다.
  해당 필터를 지정하면 이 건들은 결과에서 빠집니다.
- **거대 정당 전체 조회**: 발의 건수가 2,000건을 넘으면 임의 부분집합을 반환하는 대신
  기간을 좁히도록 안내합니다.
- **요청 제한**: 서버리스 인스턴스 메모리 기반이라 인스턴스가 여러 개면 실제 허용량이 설정값보다
  커질 수 있습니다. 엄격한 제한이 필요하면 Upstash Redis 등 공유 저장소로 교체하세요.
- **응답 상한**: 응답 1건은 25,000자로 제한되며, 초과 시 항목을 줄이고 안내 문구를 덧붙입니다.

## 데이터 출처와 주의

국회 의안정보시스템 공개 데이터를 수집·요약한 것입니다.
**요약문은 자동 생성되었으므로 법적·업무적 판단의 근거로 삼기 전에 각 법안의 원문 링크를 확인하세요.**

## 개발

```bash
npm run typecheck    # tsc --noEmit
npm run build        # 프로덕션 빌드
```

