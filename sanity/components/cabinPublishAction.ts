import { useDocumentOperation, type DocumentActionComponent } from "sanity";

type CabinDoc = { slug?: { current?: string }; previousSlugs?: string[] } | null;

/** Wraps the normal Publish button on cabins: when the page address changed since the last
 * publish, the old address is saved in "Old page addresses" so the site can redirect it. */
export function withPreviousSlug(original: DocumentActionComponent): DocumentActionComponent {
  const CabinPublish: DocumentActionComponent = (props) => {
    const { patch } = useDocumentOperation(props.id, props.type);
    const result = original(props);
    if (!result) return result;
    return {
      ...result,
      onHandle: () => {
        const published = props.published as CabinDoc;
        const draft = props.draft as CabinDoc;
        const oldSlug = published?.slug?.current;
        const newSlug = draft?.slug?.current;
        if (oldSlug && newSlug && oldSlug !== newSlug) {
          const previous = Array.from(new Set([...(draft?.previousSlugs ?? []), oldSlug])).filter((s) => s !== newSlug);
          patch.execute([{ set: { previousSlugs: previous } }]);
        }
        result.onHandle?.();
      },
    };
  };
  CabinPublish.action = original.action;
  return CabinPublish;
}
