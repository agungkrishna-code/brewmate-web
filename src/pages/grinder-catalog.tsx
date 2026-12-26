import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { EmptyState } from '@/components/common/empty-state';
import { TextField } from '@/components/common/field';
import { Icon } from '@/components/common/icon';
import { RowLink } from '@/components/common/row-link';
import { Card, Stack } from '@/components/common/section';
import { Text } from '@/components/common/text';
import { Page, PageHeader } from '@/components/layout/page';
import { draftFromCatalog, searchCatalog, type CatalogGrinder } from '@/constants/grinder-catalog';
import { useDialog } from '@/contexts/dialog-context';
import { useSettings } from '@/contexts/settings-context';
import { useDatabase } from '@/hooks/use-database';
import { useHaptics } from '@/hooks/use-haptics';
import { useTranslation } from '@/hooks/use-language';
import { createGrinder } from '@/services/grinders';
import { formatRange } from '@/utils/grinder';
import s from './grinder-catalog.module.css';

/** Catalogue entries under their brand, brands from A to Z. */
function groupByBrand(entries: CatalogGrinder[]): [brand: string, entries: CatalogGrinder[]][] {
  const groups = new Map<string, CatalogGrinder[]>();
  for (const entry of entries) {
    groups.set(entry.brand, [...(groups.get(entry.brand) ?? []), entry]);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}

export function GrinderCatalogPage() {
  const haptics = useHaptics();
  const dialog = useDialog();
  const db = useDatabase();
  const navigate = useNavigate();
  const { lang, t } = useTranslation();
  const { setLastGrinderId } = useSettings();
  const [query, setQuery] = useState('');
  // A second click before the page closes would add the grinder twice.
  const adding = useRef(false);

  const groups = useMemo(() => groupByBrand(searchCatalog(query)), [query]);

  const add = async (entry: CatalogGrinder) => {
    if (adding.current) return;
    adding.current = true;
    try {
      const id = await createGrinder(db, draftFromCatalog(entry));
      await setLastGrinderId(id);
      haptics.success();
      navigate('/grinder', { replace: true });
    } catch (caught) {
      adding.current = false;
      haptics.error();
      dialog.notify({
        title: t.grinder.saveError,
        message: caught instanceof Error ? caught.message : t.timer.tryAgain,
        tone: 'error',
      });
    }
  };

  const detailOf = (entry: CatalogGrinder) => {
    if (!entry.range) return t.grinder.noPublishedRange;
    const range = formatRange(entry.unit, entry.range[0], entry.range[1], lang);
    return `${range} · ${entry.source === 'maker' ? t.grinder.makerShort : t.grinder.testedShort}`;
  };

  return (
    <Page title={t.grinder.newTitle}>
      <PageHeader title={t.grinder.newTitle} subtitle={t.grinder.newSubtitle} back="/grinder" />

      <div className={s.search}>
        <Stack>
          <TextField
            type="search"
            label={t.grinder.searchLabel}
            value={query}
            onChange={setQuery}
            placeholder={t.grinder.searchPlaceholder}
            icon="search"
            maxLength={40}
          />
          <RowLink
            to="/grinders/custom"
            lead="edit"
            title={t.grinder.otherTitle}
            description={t.grinder.otherDesc}
          />
        </Stack>
      </div>

      {groups.length === 0 ? (
        <EmptyState compact icon="disc" title={t.grinder.noMatchTitle} description={t.grinder.noMatchDesc} />
      ) : (
        <div className={s.brands}>
          {groups.map(([brand, entries]) => (
            <section key={brand}>
              <Text as="h2" variant="h3" className={s.brand}>
                {brand}
              </Text>
              <Card rows>
                {entries.map((entry) => (
                  <button key={entry.slug} type="button" onClick={() => add(entry)} className={s.entry}>
                    <span>
                      <Text as="div" variant="bodyStrong">
                        {entry.name}
                      </Text>
                      <Text as="div" variant="caption" tone="muted" tabular>
                        {detailOf(entry)}
                      </Text>
                    </span>
                    <Icon name="plus" />
                  </button>
                ))}
              </Card>
            </section>
          ))}
        </div>
      )}
    </Page>
  );
}
