import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { AdminProductDetail } from '@sbg/shared/schemas';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { UnsavedChangesGuard } from '@/components/ui/UnsavedChangesGuard';
import { errorText, isStaleVersionError } from '@/lib/admin/products/errors';
import { useFeatureProduct } from '@/lib/admin/products/hooks';
import { toastError, toastSuccess } from '@/lib/toast';
import { ProductCommandDialog } from '../ProductCommandDialog';
import { quoted } from '../product-labels';
import { targetFromDetail, useProductCommands } from '../use-product-commands';
import { ConflictBanner, TrashBanner } from './Banners';
import { DetailsTab } from './DetailsTab';
import { DiscountsTab } from './DiscountsTab';
import { EditorHeader } from './EditorHeader';
import { ImagesTab } from './ImagesTab';
import { SpecsTab } from './SpecsTab';
import { StatusTab } from './StatusTab';
import { VariantsTab } from './VariantsTab';
import { SECTION_OF_TAB, TAB_IDS, TAB_LABELS, TAB_OF_SECTION, isTabId } from './tabs';
import type { TabId } from './tabs';
import { useDetailsSection } from './use-details-section';
import { useEditorContext } from './use-editor-context';
import { useImagesSection } from './use-images-section';
import { usePricingSection } from './use-pricing-section';
import { useSpecsSection } from './use-specs-section';
import type { SectionId, SectionState } from './section';
import '../admin-common.css';
import './product-editor.css';

/**
 * The tab shown first (`?tab=images` links, the redirect after creating a product) is read once;
 * switching tabs afterwards is plain state, mirrored into the address with `replaceState`. Going
 * through the router would count as a navigation and trip the "leave without saving?" guard for
 * what is only a change of tab.
 */
function useTab(): [TabId, (next: TabId) => void] {
  const [params] = useSearchParams();
  const [tab, setTabState] = useState<TabId>(() => {
    const requested = params.get('tab');
    return isTabId(requested) ? requested : 'details';
  });
  const setTab = (next: TabId): void => {
    setTabState(next);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', next);
    window.history.replaceState(window.history.state as unknown, '', url);
  };
  return [tab, setTab];
}

export interface ProductEditorProps {
  product: AdminProductDetail;
}

/**
 * The product editor: header (name, status, Save, actions), banners (conflict, trash), and six tabs —
 * Details, Variants & prices, Images, Specs, Discounts, Status. Four of them are forms that each
 * save by themselves (and show their own "unsaved" dot); Discounts and Status act per click. Every
 * write sends the version that was loaded, and a stale one is a Reload banner, never an overwrite.
 */
export function ProductEditor({ product }: ProductEditorProps) {
  const navigate = useNavigate();
  const { ctx, conflict, reload, raiseConflict } = useEditorContext(product);
  const details = useDetailsSection(ctx);
  const pricing = usePricingSection(ctx);
  const images = useImagesSection(ctx);
  const specs = useSpecsSection(ctx);
  const feature = useFeatureProduct();
  const [tab, setTab] = useTab();

  const commands = useProductCommands({
    onDeleted: () => {
      void navigate('/admin/products');
    },
    onDuplicated: (copy) => {
      void navigate(`/admin/products/${copy.id}`);
    },
    onError: (error) => {
      if (isStaleVersionError(error)) raiseConflict();
    },
  });

  const sections: Record<SectionId, SectionState> = {
    details: details.section,
    pricing: pricing.section,
    images: images.section,
    specs: specs.section,
  };
  const unsaved = Object.values(sections).some((section) => section.dirty);
  const activeSection = SECTION_OF_TAB[tab];
  const publishProblems = product.publishIssues.length;
  const trashed = product.deletedAt !== null;

  const onFeature = (featured: boolean): void => {
    feature.mutate(
      { id: product.id, version: product.version, featured },
      {
        onSuccess: () => {
          toastSuccess(
            featured
              ? `${quoted(product.name)} is now featured`
              : `${quoted(product.name)} is no longer featured`,
            featured ? 'It leads the home page.' : undefined,
          );
        },
        onError: (error) => {
          if (isStaleVersionError(error)) raiseConflict();
          toastError('Could not change the featured setting', errorText(error));
        },
      },
    );
  };

  return (
    <>
      <UnsavedChangesGuard when={unsaved} />
      <EditorHeader
        product={product}
        section={activeSection ? sections[activeSection] : undefined}
        readOnly={ctx.readOnly}
        busy={ctx.busy}
        commands={commands}
        publishProblems={publishProblems}
      />
      {conflict ? <ConflictBanner onReload={reload} /> : null}
      {trashed ? (
        <TrashBanner
          busy={commands.busy}
          onRestore={() => {
            commands.request('restore', targetFromDetail(product));
          }}
        />
      ) : null}

      <Tabs
        value={tab}
        onValueChange={(next) => {
          if (isTabId(next)) setTab(next);
        }}
      >
        <TabsList className="adm-pe__tabs" aria-label="Product sections">
          {TAB_IDS.map((id) => {
            const section = SECTION_OF_TAB[id];
            const dirty = section ? sections[section].dirty : false;
            return (
              <TabsTrigger key={id} value={id}>
                {TAB_LABELS[id]}
                {dirty ? (
                  <>
                    <span className="adm-dirty" aria-hidden="true" />
                    <span className="sr-only"> (unsaved changes)</span>
                  </>
                ) : null}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value="details">
          <DetailsTab
            details={details}
            ctx={ctx}
            featuring={feature.isPending || ctx.busy}
            onFeature={onFeature}
          />
        </TabsContent>
        <TabsContent value="variants">
          <VariantsTab pricing={pricing} ctx={ctx} />
        </TabsContent>
        <TabsContent value="images">
          <ImagesTab images={images} ctx={ctx} />
        </TabsContent>
        <TabsContent value="specs">
          <SpecsTab specs={specs} ctx={ctx} />
        </TabsContent>
        <TabsContent value="discounts">
          <DiscountsTab ctx={ctx} />
        </TabsContent>
        <TabsContent value="status">
          <StatusTab
            ctx={ctx}
            commands={commands}
            unsaved={unsaved}
            onFix={(section) => {
              setTab(TAB_OF_SECTION[section]);
            }}
          />
        </TabsContent>
      </Tabs>
      <ProductCommandDialog commands={commands} />
    </>
  );
}
