import { getIssueDescriptor, type AuditIssueType } from "@/shared/audit-issues";

type IssueCopy = Pick<
  NonNullable<ReturnType<typeof getIssueDescriptor>>,
  "title" | "explanation" | "howToFix"
>;

const chinese: Record<AuditIssueType, IssueCopy> = {
  "blocked-page": {
    title: "抓取程序被拦截",
    explanation:
      "网站返回了机器人验证或拒绝访问（例如 Cloudflare 验证或 403），因此无法审计该页面。搜索引擎等其他抓取程序也可能遇到类似限制。",
    howToFix:
      "如果你是网站管理员，请在防火墙或机器人防护中允许用户代理 OpenSEO-Audit，然后重新审计。Shopify 商店可在「在线商店 → 偏好设置 → 抓取授权」生成签名，并在 OpenSEO 的「设置 → 抓取授权」中粘贴。操作和验证方法：https://openseo.so/docs/crawler",
  },
  "javascript-rendering-suspected": {
    title: "内容可能依赖 JavaScript",
    explanation:
      "页面的 HTML 只有 JavaScript 容器和少量可读内容，缺少标题、链接和图片。内容可能由浏览器加载，也可能在渲染结束时尚未加载完成，因此跳过了内容检查。",
    howToFix:
      "如果本次审计未渲染 JavaScript，请启用该选项后重新审计。建议通过服务端渲染或预渲染，将重要内容和导航放入初始 HTML。此警告本身无法判定搜索引擎是否会收录页面。",
  },
  "rate-limited-page": {
    title: "请求受限（429）",
    explanation:
      "服务器返回了 429（请求过多），所以无法审计该页面。抓取程序根据 Retry-After 等待并重试一次后继续。",
    howToFix:
      "提高抓取请求速率上限，或在速率限制规则中允许用户代理 OpenSEO-Audit，然后重新审计。限制较严格时可减少页数。Shopify 还可以尝试启用 JavaScript 渲染。操作指南：https://openseo.so/docs/crawler",
  },
  "crawl-rate-limited": {
    title: "抓取提前停止：请求受限",
    explanation:
      "网站连续返回 429（请求过多），或让抓取程序等待过久，因此抓取已停止。报告不完整，未访问的网址没有被计为失效或受限。",
    howToFix:
      "请在网站的限流重置后重新审计，或请网站管理员允许 OpenSEO-Audit 抓取：https://openseo.so/docs/crawler 。Shopify 商店也可尝试启用 JavaScript 渲染。",
  },
  "crawl-time-limit": {
    title: "抓取提前停止：达到时间上限",
    explanation:
      "启用 JavaScript 渲染的审计达到时间上限后会停止抓取。此次报告不完整，未访问的网址没有被计为失效。",
    howToFix:
      "降低页数上限后重新审计。如果网站内容和链接已在初始 HTML 中，可以关闭 JavaScript 渲染后再试。只有实际渲染的页面才会计费。",
  },
  "crawl-credits-exhausted": {
    title: "抓取提前停止：达到费用上限",
    explanation:
      "此网站有许多页面需要高级渲染，审计达到费用上限后已停止。只有实际渲染的页面才会计费。",
    howToFix: "如果网站显示内容不依赖 JavaScript，可以关闭渲染后重新审计。",
  },
  "crawl-page-limit": {
    title: "抓取提前停止：达到页数上限",
    explanation:
      "尚未访问所有已发现的网址就达到了页数上限，因此报告仅涵盖部分网站。部分抓取不检查孤立页面。",
    howToFix:
      "提高页数上限后重新审计。如果已达到最大值，可在 robots.txt 中为 OpenSEO-Audit 添加规则，排除标签归档、筛选列表等无需审计的区域：https://openseo.so/docs/crawler",
  },
  "server-error": {
    title: "服务器错误（5xx）",
    explanation:
      "页面返回了 5xx 服务器错误。搜索引擎反复收到服务器错误后，可能会降低抓取频率，甚至从索引中移除页面。",
    howToFix:
      "检查此网址的服务器日志并修复错误。如果页面已删除，请返回 404 或 410，或重定向至相关页面。",
  },
  "broken-internal-link": {
    title: "内部链接失效",
    explanation:
      "此页面包含返回 4xx 或 5xx 错误的内部链接。失效链接会浪费抓取配额、损失链接权重并影响用户体验。",
    howToFix:
      "将链接更新为有效网址，或删除该链接。如果目标页面已迁移，优先直接链接到新网址。",
  },
  "missing-title": {
    title: "缺少标题标签",
    explanation:
      "页面没有 <title>。标题是页面相关性的重要信号，也是搜索结果通常显示的标题。缺失时，搜索引擎会自行生成。",
    howToFix:
      "添加一个独特且能描述页面主题的 <title>。原始建议长度约为 50–60 个字符，发布时请结合语言和实际展示宽度。",
  },
  "broken-page": {
    title: "页面返回错误（4xx）",
    explanation:
      "此网址返回了客户端错误，例如 404。如果网站地图或其他页面仍引用它，抓取程序将反复访问无效网址。",
    howToFix:
      "如果页面应存在，请恢复它。如果已确定删除，请从网站地图和内部链接移除，并考虑做 301 重定向到最接近的有效页面。",
  },
  "duplicate-title": {
    title: "标题重复",
    explanation:
      "多个页面使用了同一个标题标签。搜索引擎依靠标题区分页面，重复可能使页面彼此竞争，并降低点击率。",
    howToFix:
      "为每个页面编写能概括其内容的独特标题。模板页面可加入名称、分类或位置等区分信息。",
  },
  "duplicate-meta-description": {
    title: "元描述重复",
    explanation:
      "多个页面使用了同一条元描述，可能导致搜索结果展示相同摘要，用户难以区分。",
    howToFix:
      "为每个页面编写独特的元描述，或删除重复的描述，让搜索引擎从页面内容生成摘要。",
  },
  "duplicate-content": {
    title: "页面内容重复",
    explanation:
      "两个或更多网址提供了完全相同的可见文本。搜索引擎通常只选择其中一个版本收录，排名信号可能分散到多个网址。",
    howToFix:
      "选择一个规范网址，从其他版本使用 rel=canonical 指向它，并在可行时以 301 重定向合并重复网址。",
  },
  "missing-meta-description": {
    title: "缺少元描述",
    explanation:
      "页面没有元描述。搜索引擎会从页面内容生成摘要，可能影响搜索结果的吸引力和点击率。",
    howToFix:
      "添加简洁的元描述，概括页面内容并说明为什么值得点击。原始建议长度约为 70–160 个字符。",
  },
  "missing-h1": {
    title: "缺少 H1 标题",
    explanation: "页面没有 H1。H1 帮助用户和搜索引擎理解页面的主题。",
    howToFix: "添加一个与标题标签一致、能表达页面主要主题的 H1。",
  },
  "multiple-h1": {
    title: "存在多个 H1 标题",
    explanation:
      "页面使用了多个 H1，可能弱化主要主题信号，并且通常表明页面模板需要调整。",
    howToFix: "保留一个作为页面主标题，其余使用 H2、H3 或适当的非标题元素。",
  },
  "redirect-chain": {
    title: "重定向链",
    explanation:
      "到达最终页面之前需要连续跳转两次或更多。每次跳转都会增加延迟、损耗链接权重并消耗抓取配额。",
    howToFix: "将起始网址和内部链接直接指向最终目标，使重定向最多只有一次。",
  },
  "redirect-loop": {
    title: "重定向循环",
    explanation: "重定向最终指回自身，浏览器和抓取程序无法打开该网址。",
    howToFix: "检查此网址的重定向规则并打断循环，让最终目标返回 HTTP 200。",
  },
  "canonical-conflict": {
    title: "规范网址声明冲突",
    explanation:
      "页面 HTML 中的 <link rel=canonical> 和 HTTP Link 响应头声明了不同的规范网址。搜索引擎可能忽略这些冲突的声明并自行选择。",
    howToFix:
      "选择一个规范网址，统一或删除另一个声明。常见做法是在 HTML head 中声明。",
  },
  "thin-content": {
    title: "内容过少",
    explanation:
      "页面可见文字很少。内容单薄可能影响排名或网站质量评估，也可能表明内容只对执行 JavaScript 的浏览器可见。",
    howToFix:
      "补充有用内容，设置 noindex，或将页面合并到更完善的页面。若内容由 JavaScript 渲染，建议采用服务端渲染或预渲染。",
  },
  "images-missing-alt": {
    title: "图片缺少替代文本",
    explanation:
      "一个或多个图片没有 alt 属性。替代文本对无障碍访问很重要，也有助于搜索引擎理解图片内容。",
    howToFix:
      "为有意义的图片编写能描述内容的 alt 文本。只有纯装饰图片可以用空的 alt 属性。",
  },
  "orphan-page": {
    title: "孤立页面",
    explanation:
      "已抓取的页面都没有链接到此网址，只能通过网站地图发现。此类页面难以被用户浏览到，也缺少内部链接的支持。",
    howToFix:
      "在导航、相关内容或专题页中添加指向此页面的相关链接。如果不希望它被收录，请将其移出网站地图。",
  },
  "no-outgoing-links": {
    title: "页面没有出站链接",
    explanation:
      "此页面没有任何链接。抓取程序和用户访问此页面后都没有后续去向，链接权重也无法继续传递。",
    howToFix:
      "添加相关页面、上级分类或首页的链接。如果导航由 JavaScript 生成，请确保服务端返回的 HTML 也含这些链接。",
  },
  "title-too-long": {
    title: "标题过长",
    explanation: "标题超过约 60 个字符，在搜索结果中可能被截断。",
    howToFix: "缩短标题，把最重要的词放在前面。原始建议长度约为 50–60 个字符。",
  },
  "title-too-short": {
    title: "标题过短",
    explanation: "标题少于约 10 个字符，通常难以准确描述页面或吸引点击。",
    howToFix:
      "将标题扩充为能说明页面内容的描述性短语。原始建议长度约为 30–60 个字符。",
  },
  "meta-description-too-long": {
    title: "元描述过长",
    explanation: "元描述超过约 160 个字符，搜索引擎可能截断摘要。",
    howToFix:
      "保留核心内容和行动提示，将描述压缩到合适长度。原始建议长度约为 70–160 个字符。",
  },
  "meta-description-too-short": {
    title: "元描述过短",
    explanation:
      "元描述少于约 70 个字符，没能充分利用搜索结果摘要空间，搜索引擎也可能改用页面正文。",
    howToFix:
      "补充页面摘要，并说明为什么值得点击。原始建议长度约为 70–160 个字符。",
  },
  "heading-order-skip": {
    title: "标题层级跳跃",
    explanation:
      "标题层级没有逐级排列，例如 H2 后直接出现 H4。这会影响辅助技术和内容提取工具理解文档结构。",
    howToFix: "按顺序使用标题级别，例如 H1 → H2 → H3，避免跳级。",
  },
  "slow-response": {
    title: "服务器响应缓慢",
    explanation:
      "HTML 响应超过 1.5 秒。首字节时间较长会影响后续性能指标，也可能降低大型网站的抓取频率。",
    howToFix:
      "检查此页面的服务器和数据库处理耗时以及缓存设置。通常可通过缓存或静态生成 HTML 改善。",
  },
  "noindex-page": {
    title: "页面设置为不收录",
    explanation:
      "页面通过 robots 元标签或 X-Robots-Tag 响应头请求搜索引擎不将它加入索引。这也可能是有意设置的。",
    howToFix:
      "如果希望此页面参与排名，请移除 noindex。如果管理、感谢或筛选页面本就不应被收录，则无需处理。",
  },
  "canonicalized-page": {
    title: "规范网址指向其他页面",
    explanation:
      "页面将另一网址声明为规范网址，告诉搜索引擎优先收录该网址。参数页面或转载页面可能有意如此。",
    howToFix:
      "如果希望此页面独立参与排名，请把其规范网址设为自身。否则无需处理。",
  },
  "deep-page": {
    title: "页面在网站结构中层级过深",
    explanation:
      "从首页到达此页面至少要点击 5 次。深层页面较少被抓取，收到的链接权重也较少。",
    howToFix:
      "从专题页、分类页或导航等上一级页面增加链接，缩短到达此页面的路径。",
  },
};

const chineseByType = new Map<string, IssueCopy>(Object.entries(chinese));

/** Localized copy for the audit UI; export and prompt builders use the original registry. */
export function auditIssueCopy(
  issueType: string,
  locale: string,
): IssueCopy | undefined {
  return (
    (locale === "zh-CN" ? chineseByType.get(issueType) : undefined) ??
    getIssueDescriptor(issueType) ??
    undefined
  );
}
