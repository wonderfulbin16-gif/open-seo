export const INSTRUCTIONS_PLACEHOLDER = `Audience: the client's marketing lead, not technical.
Sections, in order: Where we are / What we did this month / What moved / What to expect next.
Tone: plain and confident. Gloss every SEO term. No exclamation points.
Sign off as: Acme SEO
Accent: #1C4ED8`;

export const INSTRUCTIONS_PLACEHOLDER_ZH = `受众：客户的营销负责人，非技术人员。
章节顺序：当前进展 / 本月工作 / 主要变化 / 下一步计划。
风格：简洁、自信。解释每个 SEO 术语，避免感叹号。
署名：Acme SEO
强调色：#1C4ED8`;

/**
 * The lines a good brief has, from the placeholder above. Each one the
 * instructions lack is offered as a chip that starts the line.
 */
export const OUTLINE = [
  { label: "Audience", labelZh: "受众", start: "Audience: " },
  { label: "Sections", labelZh: "章节", start: "Sections, in order: " },
  { label: "Tone", labelZh: "语气", start: "Tone: " },
  { label: "Sign-off", labelZh: "署名", start: "Sign off as: " },
  { label: "Accent colour", labelZh: "强调色", start: "Accent: #" },
];
