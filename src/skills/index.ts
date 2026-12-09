import { SkillsExtension, memorySkillFiles } from '@modelcontextprotocol/server/ext/skills';
import type { SkillCatalog } from '@modelcontextprotocol/server/ext/skills';
import { BILLS_INTERPRETATION_SKILL } from './bills-interpretation';
import { LEGISLATOR_BILL_ANALYSIS_SKILL } from './legislator-bill-analysis';
import { BILL_STATUS_TRACKING_SKILL } from './bill-status-tracking';

/**
 * Skills over MCP (SEP-2640, 공개 베타). 서버가 도구와 함께 스킬을 배포한다.
 *
 * 스킬 본문은 문자열로 코드에 포함한다(memorySkillFiles). Vercel 서버리스에서 런타임에
 * 파일을 읽으면 번들 추적 문제가 생기기 때문이다. 카탈로그는 메타데이터만 들고 있으므로
 * 모듈 레벨에서 한 번만 만들어 요청마다 재사용한다(서버 인스턴스는 요청마다 새로 만들어진다).
 *
 * 스킬은 클라이언트가 지원할 때만 보인다. 경계 문구는 스킬이 아니라 도구 쪽에 둔다.
 */
let catalogPromise: Promise<SkillCatalog> | undefined;

export function getSkillCatalog(): Promise<SkillCatalog> {
  catalogPromise ??= SkillsExtension.load(
    memorySkillFiles({
      'bills-interpretation/SKILL.md': BILLS_INTERPRETATION_SKILL,
      'legislator-bill-analysis/SKILL.md': LEGISLATOR_BILL_ANALYSIS_SKILL,
      'bill-status-tracking/SKILL.md': BILL_STATUS_TRACKING_SKILL,
    }),
    // 스킬 내용은 배포 단위로만 바뀐다. 5분 공개 캐시.
    // strict 를 끄는 이유: 스킬은 부가 기능이라, 스킬 파일에 문제가 생겨도 도구는 계속 제공해야 한다.
    { strict: false, cacheHint: { ttlMs: 300_000, cacheScope: 'public' } }
  );
  return catalogPromise;
}
