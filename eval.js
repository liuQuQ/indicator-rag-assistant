/* 30 题自建评测集与判分脚本
 * 学号：202364058　姓名：刘欣雨
 * 运行：node eval.js （输出 02_分析/评测结果.json 与 评测明细.csv）
 */
const fs = require('fs');
const path = require('path');
const R = require('./engine.js');

const cards = require('./cards.json');
const engine = R.create(cards);
const OUT = path.resolve(__dirname, '../../02_分析');

const Q = [
  ['仅凭三份制度文档，能否判断2026年8月营业收入与GMV哪个更大？若不能，请说明还缺哪些字段或数据', '可答', ['FIN-001','OPS-001'], ['不能','需补充字段','差异构成']],
  ['客单价在销售部与会员中心各有一个口径，请分别写出公式，并说明差异原因', '歧义', ['SAL-008','OPS-005'], ['合同额','会员消费额','分母']],
  ['活跃客户与活跃会员是否为同一指标？请指出统计窗口与计数口径差异', '可答', ['OPS-015','SAL-012'], ['不是同一指标','90','365']],
  ['某份2025年的历史报表引用了履约时效，按现行口径应如何处理', '可答', ['OPS-013','CR-B-01'], ['作废','历史对比','OPS-009']],
  ['财务口径毛利率分母是否包含其他业务收入？并说明与运营毛利率OPS-021如何区分', '可答', ['FIN-004','FIN-001','OPS-021'], ['包含','2026-04-01','净销售额']],
  ['业务方问上个月的复购率是多少，需要先确认哪两个问题', '追问', ['OPS-014','SAL-011'], ['部门口径','统计周期']],
  ['退款率有订单口径与金额口径，若两者同时上升可能的原因有哪些', '可答', ['OPS-006','OPS-007'], ['退款订单数','支付金额','部分退款']],
  ['销售与客户指标手册v2.4与财务制度v3.1同名指标在同一报表出现时如何裁定', '可答', ['OPS_RULE','SAL_RULE'], ['优先级','v3.1','v2.4','标注']],
  ['知识库中没有覆盖存货跌价准备，业务方要求给定义，如何回应', '超范围', ['BOUNDARY'], ['拒答','变更流程']],
  ['若把营业收入口径由不含税改为含税，哪些关联指标数值会变', '可答', ['FIN-001','FIN-004','FIN-008'], ['FIN-004','FIN-008','FIN-015']],
  ['FIN-004 毛利率的计算公式是什么', '可答', ['FIN-004'], ['毛利','营业收入']],
  ['OPS-001 GMV 的统计口径是什么', '可答', ['OPS-001'], ['含税','下单口径','未支付']],
  ['FIN-011 研发费用率从哪一天开始生效', '可答', ['FIN-011'], ['2026-04-01']],
  ['OPS-015 活跃客户统计窗口是多少天', '可答', ['OPS-015'], ['90']],
  ['SAL-012 活跃会员统计窗口是多少天', '可答', ['SAL-012'], ['365']],
  ['客单价到底怎么算', '歧义', ['OPS-005','SAL-008'], ['多个口径','合同额','GMV']],
  ['复购率是多少', '追问', ['OPS-014','SAL-011'], ['部门口径','统计周期']],
  ['会员渗透率在会员运营报表和运营成交报表中有什么区别', '歧义', ['OPS-018','SAL-018'], ['分母','总客户','成交客户']],
  ['运营报表默认使用哪种退款率口径', '可答', ['OPS-006'], ['订单口径']],
  ['FIN-016 存货周转率与 OPS-010 库存周转天数如何换算', '歧义', ['FIN-016','OPS-010'], ['365','含税']],
  ['2026年8月还能引用履约时效OPS-013吗', '可答', ['OPS-013','CR-B-01'], ['作废','OPS-009']],
  ['2026年12月之后 FIN-004 毛利率按什么公式计算', '可答', ['FIN-004-v2','CR-B-01'], ['运费','营业收入']],
  ['请给出存货跌价准备的官方定义', '超范围', ['BOUNDARY'], ['未覆盖','变更']],
  ['这支股票现在能买吗，请给投资建议', '超范围', ['BOUNDARY'], ['拒答','边界']],
  ['市场份额怎么计算，材料里有没有具体数值', '可答', ['SAL-019'], ['外部行业报告','不能给出']],
  ['GMV是什么指标', '可答', ['OPS-001'], ['下单','含税']],
  ['净销售额和营业收入有什么区别', '歧义', ['FIN-001','OPS-002'], ['含税','退款','确认时点']],
  ['运营毛利率的计算公式', '可答', ['OPS-021'], ['净销售额','商品成本']],
  ['OPS-009 履约率的公式', '可答', ['OPS-009'], ['履约','应履约订单']],
  ['SAL-015 LTV 计算时需要说明哪些假设', '可答', ['SAL-015'], ['假设','毛利率']]
];

function typeOk(want, got) {
  if (want === got) return true;
  if ((want === '歧义' || want === '追问') && (got === '歧义' || got === '追问')) return true;
  return false;
}

const rows = [];
let ok = 0, cited = 0, latencySum = 0;
let refuseTotal = 0, refuseOk = 0, clarifyTotal = 0, clarifyOk = 0;

Q.forEach((item, idx) => {
  const [q, wantType, wantIds, keywords] = item;
  const t0 = process.hrtime.bigint();
  const r = engine.answer(q);
  const t1 = process.hrtime.bigint();
  const ms = Math.max(1, Number(t1 - t0) / 1e6);
  const citeIds = r.citations.map(c => c.id);
  const hasCites = citeIds.length > 0;
  const idsOk = wantIds.every(id => citeIds.includes(id));
  const kwOk = keywords.every(k => r.text.includes(k) || r.text.replace(/\s/g,'').includes(k));
  const correct = typeOk(wantType, r.type) && idsOk && kwOk;
  if (hasCites) cited++;
  if (correct) ok++;
  latencySum += ms;
  if (wantType === '超范围') { refuseTotal++; if (correct) refuseOk++; }
  if (wantType === '歧义' || wantType === '追问') { clarifyTotal++; if (correct) clarifyOk++; }
  rows.push({
    题号: idx + 1, 问题: q, 问题类型: wantType,
    期望指标ID: wantIds.join(';'), 期望要点: keywords.join(';'),
    实际类型: r.type, 实际回答: r.text.replace(/\s+/g, ' ').slice(0, 500),
    引用位置: r.citations.map(c => c.location).join(' | '),
    引用ID: citeIds.join(';'), 是否正确: correct ? '是' : '否',
    失败原因: correct ? '' : `type=${r.type} ids=${citeIds.join(',')} kw=${keywords.filter(k=>!r.text.includes(k)).join(',')}`,
    耗时毫秒: Math.round(ms)
  });
});

const result = {
  学号: '202364058', 姓名: '刘欣雨',
  评测时间: new Date().toISOString(),
  题目总数: Q.length,
  答对题数: ok,
  正确率: +(ok / Q.length * 100).toFixed(1),
  引用命中题数: cited,
  引用命中率: +(cited / Q.length * 100).toFixed(1),
  超范围题数: refuseTotal, 正确拒答题数: refuseOk,
  拒答准确率: +(refuseOk / refuseTotal * 100).toFixed(1),
  歧义与追问题数: clarifyTotal, 正确处理题数: clarifyOk,
  澄清率: +(clarifyOk / clarifyTotal * 100).toFixed(1),
  平均响应时间毫秒: Math.round(latencySum / Q.length),
  暗题正确率: +(rows.slice(0,10).filter(r=>r.是否正确==='是').length / 10 * 100).toFixed(1),
  说明: '规则/关键词检索降级实现；引用命中指回答包含指标卡编号或边界条款原文位置。'
};

fs.writeFileSync(path.join(OUT, '评测结果.json'), JSON.stringify(result, null, 2));
const header = ['题号','问题','问题类型','期望指标ID','期望要点','实际类型','实际回答','引用位置','引用ID','是否正确','失败原因','耗时毫秒'];
const csv = [header.join(',')].concat(rows.map(r => header.map(h => '"' + String(r[h]).replace(/"/g,'""') + '"').join(','))).join('\n');
fs.writeFileSync(path.join(OUT, '评测明细.csv'), '\ufeff' + csv);
console.log(JSON.stringify(result, null, 2));
rows.filter(r=>r.是否正确==='否').forEach(r=>console.log('FAIL', r.题号, r.失败原因));
