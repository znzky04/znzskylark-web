import Image from '@tiptap/extension-image'

export const LocalImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      assetId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-asset-id'),
        renderHTML: (attributes) => (
          attributes.assetId ? { 'data-asset-id': attributes.assetId } : {}
        ),
      },
    }
  },
})
