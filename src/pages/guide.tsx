import { Link, useParams } from 'react-router';
import { EmptyState } from '@/components/common/empty-state';
import { Icon, type IconName } from '@/components/common/icon';
import { LabelTile } from '@/components/common/label-card';
import { Card, Section, Stack } from '@/components/common/section';
import { Text } from '@/components/common/text';
import { LabelHeader, Page, PageHeader } from '@/components/layout/page';
import { getGuideArticle, getGuideArticles, type GuideBlock } from '@/constants/guide';
import { LABEL_COLORS } from '@/constants/label-colors';
import { useTranslation } from '@/hooks/use-language';
import s from './guide.module.css';

const ARTICLE_ICONS: Record<string, IconName> = {
  'v60-basics': 'coffee',
  'dial-in-grind': 'sliders',
  'water-and-ratio': 'droplets',
  'taste-troubleshooting': 'alert-circle',
  'beans-and-freshness': 'compass',
  'pour-technique': 'droplets',
  'grinder-calibration': 'disc',
  'four-six-method': 'layers',
  'choose-a-dripper': 'coffee',
  'switch-technique': 'sliders',
  'iced-pour-over': 'snowflake',
};

export function GuidePage() {
  const { lang, t } = useTranslation();
  const articles = getGuideArticles(lang);
  const reference = [
    { label: t.guide.coffee, value: '15 g' },
    { label: t.guide.water, value: '250 g' },
    { label: t.guide.ratio, value: '1:16.7' },
    { label: t.guide.target, value: '3:00' },
  ];

  return (
    <Page title={t.guide.title} width="read">
      <PageHeader title={t.guide.title} subtitle={t.guide.subtitle} back="/" inSideNav />

      <Stack>
        <Text tone="muted">{t.guide.intro}</Text>
        <Card>
          <Text as="h2" variant="h3">
            {t.guide.oneCupRef}
          </Text>
          <dl className={s.quick}>
            {reference.map((fact) => (
              <div key={fact.label} className={s.fact}>
                <Text as="dt" variant="caption" tone="muted">
                  {fact.label}
                </Text>
                <Text as="dd" variant="metricSmall">
                  {fact.value}
                </Text>
              </div>
            ))}
          </dl>
          <Text variant="caption" tone="muted">
            {t.guide.quickSummary}
          </Text>
        </Card>
      </Stack>

      <Section title={t.guide.allGuides} subtitle={t.guide.articlesCount(articles.length)}>
        <Card rows>
          {articles.map((article, index) => (
            <Link key={article.slug} to={`/guide/${article.slug}`} data-haptic="selection" className={s.article}>
              <LabelTile label={LABEL_COLORS[index % LABEL_COLORS.length]}>
                <Icon name={ARTICLE_ICONS[article.slug] ?? 'book-open'} size={22} />
              </LabelTile>
              <div className={s.grow}>
                <Text as="h3" variant="bodyStrong" className={s.name}>
                  {article.title}
                </Text>
                <Text variant="caption" tone="muted">
                  {article.summary}
                </Text>
              </div>
              <Icon name="chevron-right" size={16} />
            </Link>
          ))}
        </Card>
      </Section>

      <Section title={t.guide.whereItComesFrom}>
        <Stack>
          <Text variant="small" tone="muted">
            {t.guide.sourcesSummary}
          </Text>
          <Text variant="caption" tone="faint">
            {t.guide.footnote}
          </Text>
        </Stack>
      </Section>
    </Page>
  );
}

export function ArticlePage() {
  const { lang, t } = useTranslation();
  const { slug = '' } = useParams();
  const article = getGuideArticle(slug, lang);

  if (!article) {
    return (
      <Page title={t.guide.pageTitle} width="read">
        <PageHeader title={t.guide.pageTitle} back="/guide" />
        <EmptyState
          icon="alert-circle"
          title={t.guide.articleNotFoundTitle}
          description={t.guide.articleNotFoundDesc}
          actionLabel={t.guide.backToGuide}
          actionTo="/guide"
        />
      </Page>
    );
  }

  // Same colour as the article's tile in the guide list.
  const position = getGuideArticles(lang).findIndex((item) => item.slug === article.slug);
  const label = LABEL_COLORS[Math.max(0, position) % LABEL_COLORS.length];

  return (
    <Page title={article.title} width="read" label={label}>
      <LabelHeader label={label} back="/guide">
        <Text as="h1" variant="display" className={s.title}>
          {article.title}
        </Text>
        <Text tone="labelMuted" className={s.summary}>
          {article.summary}
        </Text>
      </LabelHeader>

      {article.sections.map((section) => (
        <Section key={section.heading} title={section.heading}>
          <Stack>
            {section.blocks.map((block, index) => (
              <Block key={index} block={block} />
            ))}
          </Stack>
        </Section>
      ))}

      <Section title={t.guide.sourcesTitle}>
        <Card rows>
          {article.sources.map((source) => (
            <div key={source.label} className={s.source}>
              <Text variant="small">{source.label}</Text>
              <Text variant="caption" tone="muted">
                {source.detail}
              </Text>
            </div>
          ))}
        </Card>
        <Text variant="caption" tone="faint" className={s.footnote}>
          {t.guide.articleFootnote}
        </Text>
      </Section>
    </Page>
  );
}

function Block({ block }: { block: GuideBlock }) {
  switch (block.type) {
    case 'paragraph':
      return <Text className={s.running}>{block.text}</Text>;
    case 'bullets':
      return (
        <ul className={s.bullets}>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case 'steps':
      return (
        <ol className={s.steps}>
          {block.items.map((item) => (
            <li key={`${item.label}-${item.title}`} className={s.step}>
              <span className={s.stepLabel}>{item.label}</span>
              <div className={s.grow}>
                <Text variant="bodyStrong">{item.title}</Text>
                <Text variant="small" tone="muted">
                  {item.text}
                </Text>
              </div>
            </li>
          ))}
        </ol>
      );
    case 'table':
      return (
        <Card>
          <dl>
            {block.rows.map((row) => (
              <div key={row.label} className={s.tableRow}>
                <Text as="dt" variant="small" tone="muted">
                  {row.label}
                </Text>
                <Text as="dd" variant="metricSmall">
                  {row.value}
                </Text>
                {row.hint ? (
                  <Text as="dd" variant="caption" tone="faint" className={s.hint}>
                    {row.hint}
                  </Text>
                ) : null}
              </div>
            ))}
          </dl>
        </Card>
      );
    default:
      return (
        <Text variant="small" className={s.note}>
          {block.text}
        </Text>
      );
  }
}
